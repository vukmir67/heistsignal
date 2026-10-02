import 'server-only';
import { YoutubeClient } from '@/lib/youtube/client';
import { adminClient, checked } from '@/lib/supabase/server';
import { AppError } from '@/lib/auth';
import { isDemo } from '@/lib/env';
import { clusterVideos } from './cluster-videos';
import { recalculate } from './recalculate';
import {
  channelsNeedingRefresh,
  collectionCapacity,
  collectionPages,
  selectCollectionIds,
} from './selection';
import type { DbChannel, DbVideo } from '@/types/database';
export async function ingest(kind: 'discovery' | 'snapshots' = 'discovery') {
  if (isDemo()) throw new AppError('Live ingestion is disabled in demo mode.', 409);
  if (!process.env.YOUTUBE_API_KEY) throw new AppError('YouTube API is not connected.', 503);
  const db = adminClient();
  const started = new Date().toISOString();
  checked(
    await db
      .from('job_runs')
      .update({ status: 'failed', error: 'Previous worker timed out', finished_at: started })
      .eq('status', 'running')
      .lt('started_at', new Date(Date.now() - 15 * 60000).toISOString()),
  );
  const lock = await db.from('job_runs').insert({ job_type: 'ingestion' }).select('id').single();
  if (lock.error || !lock.data) throw new AppError('An ingestion scan is already running.', 409);
  const jobId = lock.data.id;
  try {
    const usage =
      checked(
        await db
          .from('job_runs')
          .select('search_calls,read_calls')
          .gte('started_at', new Date(Date.now() - 24 * 3600000).toISOString()),
      ) || [];
    const budget = Math.max(
      0,
      Number(process.env.YOUTUBE_DAILY_SEARCH_LIMIT || 90) -
        usage.reduce((s, j) => s + j.search_calls, 0),
    );
    // Keep collector reads under 900 per rolling day, leaving room even under
    // the legacy shared 10,000-unit quota with 90 searches costing 100 each.
    const readBudget = Math.max(0, 900 - usage.reduce((sum, j) => sum + j.read_calls, 0));
    const capacity = collectionCapacity(readBudget);
    if (!capacity) throw new AppError('YouTube read budget exhausted for collection.', 429);
    const yt = new YoutubeClient(Math.min(20, budget), async () => {
      checked(
        await db
          .from('job_runs')
          .update({ search_calls: yt.searchCalls, read_calls: yt.readCalls })
          .eq('id', jobId),
      );
    });
    const game = checked(
      await db.from('games').select('*').eq('slug', 'gta-vi').eq('active', true).single(),
    );
    if (!game) throw new AppError('GTA VI tracking is not enabled.');
    const ids = new Set<string>();
    if (kind === 'discovery') {
      if (!budget)
        throw new AppError(
          'YouTube search budget exhausted. Statistics refreshes can still run.',
          429,
        );
      const queries =
        checked(
          await db
            .from('search_queries')
            .select('*')
            .eq('game_id', game.id)
            .eq('enabled', true)
            .order('last_searched_at', { ascending: true, nullsFirst: true })
            .limit(Math.min(15, budget)),
        ) || [];
      for (const query of queries) {
        (await yt.search(query.query)).forEach((id) => ids.add(id));
        checked(
          await db.from('search_queries').update({ last_searched_at: started }).eq('id', query.id),
        );
      }
      const tracked =
        checked(await db.from('tracked_channels').select('channel_id').limit(1000)) || [];
      const trackedIds = [...new Set(tracked.map((t) => t.channel_id))];
      if (trackedIds.length && yt.searchCalls < Math.min(20, budget)) {
        const scanOffset = (Math.floor(Date.now() / (6 * 3600000)) * 5) % trackedIds.length;
        const rotated = [...trackedIds.slice(scanOffset), ...trackedIds.slice(0, scanOffset)].slice(
          0,
          Math.min(5, budget - yt.searchCalls),
        );
        const channels =
          checked(await db.from('channels').select('youtube_channel_id').in('id', rotated)) || [];
        for (const c of channels)
          (await yt.search('gta 6', c.youtube_channel_id)).forEach((id) => ids.add(id));
      }
    }
    const existing = await collectionPages(
      kind === 'discovery' ? capacity - Math.min(250, Math.floor(capacity / 4)) : capacity,
      async (from, to) =>
        checked(
          await db
            .from('videos')
            .select('youtube_video_id')
            .eq('is_demo', false)
            .gte('published_at', new Date(Date.now() - 7 * 86400000).toISOString())
            .order('updated_at')
            .order('id')
            .range(from, to),
        ) || [],
    );
    const allIds = selectCollectionIds(
      existing.map((v) => v.youtube_video_id),
      ids,
      capacity,
    );
    const videos = await yt.videos(allIds);
    // Deleted or unavailable videos must not continue influencing cached analytics.
    const returnedIds = new Set(videos.map((v) => v.id));
    const missing = allIds.filter((id) => !returnedIds.has(id));
    for (let i = 0; i < missing.length; i += 100)
      checked(
        await db
          .from('videos')
          .delete()
          .in('youtube_video_id', missing.slice(i, i + 100)),
      );
    const channelIds = [
      ...new Set(videos.map((v) => v.snippet.channelId).filter((id): id is string => !!id)),
    ];
    const existingChannels: DbChannel[] = [];
    for (let i = 0; i < channelIds.length; i += 100)
      existingChannels.push(
        ...(checked(
          await db
            .from('channels')
            .select('*')
            .in('youtube_channel_id', channelIds.slice(i, i + 100))
            .eq('is_demo', false),
        ) || []),
      );
    // Subscriber counts change slowly relative to video statistics. Refresh each
    // channel daily instead of spending read quota on it every two-hour scan.
    const channelSource = await yt.channels(channelsNeedingRefresh(channelIds, existingChannels));
    if (channelSource.length)
      checked(
        await db.from('channels').upsert(
          channelSource.map((c) => ({
            youtube_channel_id: c.id,
            title: c.snippet.title,
            subscriber_count: c.statistics.hiddenSubscriberCount
              ? null
              : (c.statistics.subscriberCount ?? null),
            video_count: c.statistics.videoCount || 0,
            updated_at: started,
          })),
          { onConflict: 'youtube_channel_id' },
        ),
      );
    const channels = new Map(
      existingChannels.map((channel) => [channel.youtube_channel_id, channel]),
    );
    for (let i = 0; i < channelSource.length; i += 100)
      for (const channel of checked(
        await db
          .from('channels')
          .select('*')
          .in(
            'youtube_channel_id',
            channelSource.slice(i, i + 100).map((c) => c.id),
          ),
      ) || [])
        channels.set(channel.youtube_channel_id, channel);
    const videoRows = videos.flatMap((v) => {
      const c = channels.get(v.snippet.channelId || '');
      return c
        ? [
            {
              youtube_video_id: v.id,
              channel_id: c.id,
              title: v.snippet.title,
              description: v.snippet.description.slice(0, 5000),
              published_at: v.snippet.publishedAt,
              thumbnail_url:
                v.snippet.thumbnails?.medium?.url || v.snippet.thumbnails?.default?.url || null,
              duration: v.contentDetails.duration,
              updated_at: started,
            },
          ]
        : [];
    });
    for (let i = 0; i < videoRows.length; i += 100)
      checked(
        await db
          .from('videos')
          .upsert(videoRows.slice(i, i + 100), { onConflict: 'youtube_video_id' }),
      );
    const stored: DbVideo[] = [];
    for (let i = 0; i < videoRows.length; i += 100)
      stored.push(
        ...(checked(
          await db
            .from('videos')
            .select('*')
            .in(
              'youtube_video_id',
              videoRows.slice(i, i + 100).map((v) => v.youtube_video_id),
            ),
        ) || []),
      );
    const snapshots = stored.flatMap((v) => {
      const source = videos.find((s) => s.id === v.youtube_video_id);
      return source?.statistics.viewCount === undefined
        ? []
        : [
            {
              video_id: v.id,
              views: source.statistics.viewCount,
              likes: source.statistics.likeCount ?? null,
              comments: source.statistics.commentCount ?? null,
              captured_at: started,
            },
          ];
    });
    for (let i = 0; i < snapshots.length; i += 100)
      checked(
        await db
          .from('video_snapshots')
          .upsert(snapshots.slice(i, i + 100), { onConflict: 'video_id,captured_at' }),
      );
    await clusterVideos(stored, game.id, started);
    checked(await db.rpc('retain_youtube_data', {}));
    const result = await recalculate();
    checked(
      await db
        .from('job_runs')
        .update({
          status: 'success',
          finished_at: new Date().toISOString(),
          metadata: {
            ...result,
            discovered: videoRows.length,
            snapshot_count: snapshots.length,
            selected_count: allIds.length,
            collection_capacity: capacity,
            kind,
          },
        })
        .eq('id', jobId),
    );
    return {
      ...result,
      discovered: videoRows.length,
      search_calls: yt.searchCalls,
      read_calls: yt.readCalls,
    };
  } catch (error) {
    await db
      .from('job_runs')
      .update({
        status: error instanceof AppError && error.status === 429 ? 'quota_exhausted' : 'failed',
        finished_at: new Date().toISOString(),
        error: error instanceof Error ? error.message.slice(0, 500) : 'Unknown ingestion error',
      })
      .eq('id', jobId);
    throw error;
  }
}
