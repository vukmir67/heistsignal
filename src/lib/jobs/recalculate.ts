import 'server-only';
import { adminClient, checked } from '@/lib/supabase/server';
import { analyzeTopic } from '@/lib/analyze';
import { ageMatchedBaseline, DEFAULT_WEIGHTS, opportunityScore } from '@/lib/scoring';
import type { Json } from '@/types/database';
import type { Video, Weights } from '@/types/domain';
export async function recalculate() {
  const db = adminClient();
  const now = Date.now();
  const weightsRecord = checked(
    await db.from('app_config').select('*').eq('key', 'score_weights').maybeSingle(),
  );
  const weights = (weightsRecord?.value as Weights) || DEFAULT_WEIGHTS;
  opportunityScore(DEFAULT_WEIGHTS, weights);
  const topics = checked(await db.from('topics').select('*').eq('is_demo', false)) || [];
  const records: import('@/types/database').DbVideo[] = [];
  for (let offset = 0; offset < 2000; offset += 1000) {
    const page =
      checked(
        await db
          .from('videos')
          .select('*')
          .eq('is_demo', false)
          .gte('published_at', new Date(now - 29 * 86400000).toISOString())
          .order('published_at', { ascending: false })
          .range(offset, offset + 999),
      ) || [];
    records.push(...page);
    if (page.length < 1000) break;
  }
  const channelIds = [...new Set(records.map((v) => v.channel_id))];
  const channels: import('@/types/database').DbChannel[] = [];
  for (let i = 0; i < channelIds.length; i += 100)
    channels.push(
      ...(checked(
        await db
          .from('channels')
          .select('*')
          .in('id', channelIds.slice(i, i + 100))
          .eq('is_demo', false),
      ) || []),
    );
  const videos: Video[] = [];
  for (let i = 0; i < records.length; i += 40) {
    const chunk = records.slice(i, i + 40);
    let offset = 0;
    const snapshots: (Video['snapshots'][number] & { video_id: string })[] = [];
    for (;;) {
      const page =
        checked(
          await db
            .from('video_snapshots')
            .select('*')
            .in(
              'video_id',
              chunk.map((v) => v.id),
            )
            .gte('captured_at', new Date(now - 29 * 86400000).toISOString())
            .order('captured_at')
            .range(offset, offset + 999),
        ) || [];
      snapshots.push(...page);
      if (page.length < 1000) break;
      offset += 1000;
    }
    for (const record of chunk) {
      const channel = channels.find((c) => c.id === record.channel_id);
      if (channel)
        videos.push({
          ...record,
          channel,
          topic_slug: '',
          snapshots: snapshots.filter((s) => s.video_id === record.id),
        });
    }
  }
  const links: { topic_id: string; video_id: string }[] = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    const page =
      checked(
        await db
          .from('topic_videos')
          .select('topic_id,video_id')
          .order('topic_id')
          .order('video_id')
          .range(offset, offset + 999),
      ) || [];
    links.push(...page);
    if (page.length < 1000) break;
  }
  for (const video of videos) video.baseline_views = ageMatchedBaseline(video, videos);
  let count = 0;
  for (const topic of topics) {
    const ids = new Set(links.filter((l) => l.topic_id === topic.id).map((l) => l.video_id));
    const topicVideos = videos
      .filter((v) => ids.has(v.id))
      .map((v) => ({ ...v, topic_slug: topic.slug }));
    const result = analyzeTopic({ ...topic, videos: topicVideos }, now, weights);
    if (!result.videos.some((v) => v.snapshots.length >= 2)) continue;
    const prior = checked(
      await db
        .from('signals')
        .select('opportunity_score')
        .eq('topic_id', topic.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
    result.previous_score = prior?.opportunity_score ?? null;
    // Aggregates are computed above from full history. The UI only needs recent source observations.
    result.videos = result.videos.map((v) => ({ ...v, snapshots: v.snapshots.slice(-3) }));
    checked(
      await db.from('topic_snapshots').insert({
        topic_id: topic.id,
        video_count: result.video_count,
        views_gained: result.views_gained,
        velocity: result.velocity,
        breakout_score: result.score.components.breakout,
        competition_score: 100 - result.score.components.competition,
      }),
    );
    checked(
      await db.from('signals').insert({
        topic_id: topic.id,
        opportunity_score: result.score.total,
        velocity_score: result.score.components.velocity,
        breakout_score: result.score.components.breakout,
        competition_score: result.score.components.competition,
        freshness_score: result.score.components.freshness,
        confidence_score: result.score.components.confidence,
        explanation: result.score as unknown as Json,
        analytics: result as unknown as Json,
      }),
    );
    count++;
  }
  return { topics: count, videos: videos.length };
}
