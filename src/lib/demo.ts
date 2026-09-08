import type { Channel, Video, Dataset } from '@/types/domain';
import { analyzeTopic } from './analyze';
import { TOPIC_RULES } from './clustering';
export const DEMO_TIME = '2026-09-05T12:00:00.000Z';
const now = Date.parse(DEMO_TIME);
export const demoChannels: Channel[] = [
  'Frame by Frame',
  'The Leonida Report',
  'Next Level Gaming',
  'Open World Journal',
  'Vice City Briefing',
  'Pixel Perspective',
  'Daily Game Theory',
].map((title, i) => ({
  id: `demo-channel-${i}`,
  youtube_channel_id: `demo-${i}`,
  title,
  subscriber_count: [8000, 24500, 146000, 62000, 18000, 312000, 48000][i],
  video_count: 120 + i * 31,
  is_demo: true,
  updated_at: DEMO_TIME,
}));
export function demoDataset(): Dataset {
  const topics = TOPIC_RULES.slice(0, 8)
    .map((rule, t) => {
      const videos: Video[] = Array.from({ length: [5, 8, 4, 24, 3, 15, 13, 19][t] }, (_, i) => {
        const channel = demoChannels[(i + (t === 4 ? 3 : 0)) % demoChannels.length];
        const published = now - (60 + i * 1.5) * 3600000;
        const multiplier = (t === 4 ? 15000 : (8 - t) * 1700) / (1 + i * 0.28);
        return {
          id: `demo-video-${t}-${i}`,
          youtube_video_id: `demo-${t}-${i}`,
          channel_id: channel.id,
          channel,
          title: [
            `${rule.name}: what the footage could tell us`,
            `${rule.name} explained — facts vs speculation`,
            `A closer look at ${rule.name.toLowerCase()}`,
            `The overlooked question about ${rule.name.toLowerCase()}`,
          ][i % 4],
          description:
            'Synthetic video for demonstrating analytics. This is not a real upload or evidence about GTA VI.',
          published_at: new Date(published).toISOString(),
          thumbnail_url: null,
          duration: 'PT8M42S',
          is_demo: true,
          topic_slug: rule.slug,
          baseline_views: null,
          snapshots: Array.from({ length: 11 }, (_, s) => ({
            is_demo: true,
            views: Math.round(
              multiplier * (1 + s * 0.16 + Math.pow(Math.max(0, s - 5), 2) * (1.8 - t * 0.19)),
            ),
            likes: null,
            comments: null,
            captured_at: new Date(now - (10 - s) * 6 * 3600000).toISOString(),
          })),
        };
      });
      const topic = analyzeTopic(
        {
          id: `demo-topic-${t}`,
          slug: rule.slug,
          name: rule.name,
          is_demo: true,
          videos,
          confidence: t === 0 ? 'ANALYSIS' : t === 1 ? 'RUMOR' : 'UNVERIFIED',
        },
        now,
      );
      topic.previous_score = analyzeTopic({ ...topic, videos }, now - 6 * 3600000).score.total;
      return topic;
    })
    .sort((a, b) => b.score.total - a.score.total);
  return {
    mode: 'demo',
    topics,
    channels: demoChannels,
    updated_at: DEMO_TIME,
    tracked_channel_ids: demoChannels.slice(0, 3).map((c) => c.id),
    watched_topic_ids: [topics[0].id, topics[2].id],
    plan: 'pro',
    usage: 0,
    generation_limit: 150,
    total_signals: topics.length,
    is_admin: false,
  };
}
