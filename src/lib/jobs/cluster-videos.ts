import 'server-only';
import { adminClient, checked } from '@/lib/supabase/server';
import { cluster, normalizeTitle } from '@/lib/clustering';
import { assistClustering } from '@/lib/ai/cluster';
import type { DbVideo, Database } from '@/types/database';
export async function clusterVideos(videos: DbVideo[], gameId: string, timestamp: string) {
  const db = adminClient();
  const titles = [...new Set(videos.map((v) => normalizeTitle(v.title)))];
  const cached = new Map<string, Database['public']['Tables']['clustering_cache']['Row']>();
  for (let i = 0; i < titles.length; i += 30) {
    const rows =
      checked(
        await db
          .from('clustering_cache')
          .select('*')
          .in('normalized_title', titles.slice(i, i + 30))
          .eq('version', 1),
      ) || [];
    for (const row of rows) cached.set(row.normalized_title, row);
  }
  const assignments = videos.map((video) => {
    const existing = cached.get(normalizeTitle(video.title));
    return {
      video,
      title: video.title,
      assignment: existing
        ? {
            slug: existing.topic_slug,
            name: existing.topic_name,
            relevance: existing.relevance,
            method: existing.method,
          }
        : cluster(video.title, video.description),
    };
  });
  const assisted = await assistClustering(
    assignments.filter((a) => !cached.has(normalizeTitle(a.title))),
  );
  for (const item of assignments) {
    const ai = assisted.get(normalizeTitle(item.title));
    if (ai) item.assignment = ai;
  }
  const newCache = [
    ...new Map(
      assignments
        .filter((a) => !cached.has(normalizeTitle(a.title)))
        .map((a) => [
          normalizeTitle(a.title),
          {
            normalized_title: normalizeTitle(a.title),
            topic_slug: a.assignment.slug,
            topic_name: a.assignment.name,
            relevance: a.assignment.relevance,
            method: a.assignment.method,
            updated_at: timestamp,
          },
        ]),
    ).values(),
  ];
  for (let i = 0; i < newCache.length; i += 100)
    checked(await db.from('clustering_cache').upsert(newCache.slice(i, i + 100)));
  const topicRows = [
    ...new Map(
      assignments.map((a) => [
        a.assignment.slug,
        { game_id: gameId, slug: a.assignment.slug, name: a.assignment.name },
      ]),
    ).values(),
  ];
  if (topicRows.length)
    checked(await db.from('topics').upsert(topicRows, { onConflict: 'game_id,slug' }));
  const topics = checked(await db.from('topics').select('*').eq('game_id', gameId)) || [];
  const links = assignments.flatMap((a) => {
    const topic = topics.find((t) => t.slug === a.assignment.slug);
    return topic
      ? [{ topic_id: topic.id, video_id: a.video.id, relevance_score: a.assignment.relevance }]
      : [];
  });
  for (let i = 0; i < links.length; i += 100)
    checked(
      await db.from('topic_videos').upsert(links.slice(i, i + 100), { onConflict: 'video_id' }),
    );
  return { clustered: links.length, ai_assisted: assisted.size };
}
