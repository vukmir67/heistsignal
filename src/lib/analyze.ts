import type { Topic, Video, Weights, Confidence } from '@/types/domain';
import {
  velocity,
  breakout,
  competition,
  opportunityScore,
  clamp,
  titleSimilarity,
  DEFAULT_WEIGHTS,
} from './scoring';
export function analyzeTopic(
  input: {
    id: string;
    slug: string;
    name: string;
    summary?: string;
    game_id?: string;
    confidence?: Confidence;
    is_demo: boolean;
    videos: Video[];
  },
  now = Date.now(),
  weights: Weights = DEFAULT_WEIGHTS,
): Topic {
  const videos = input.videos
    .filter(
      (v) => Date.parse(v.published_at) <= now && now - Date.parse(v.published_at) <= 7 * 86400000,
    )
    .map((v) => ({ ...v, snapshots: v.snapshots.filter((s) => Date.parse(s.captured_at) <= now) }));
  const metrics = videos.map((v) => velocity(v.snapshots, now));
  const recent = videos.filter((v) => now - Date.parse(v.published_at) <= 72 * 3600000);
  const breaks = videos.map((v) =>
    breakout(v.snapshots.at(-1)?.views || 0, v.channel.subscriber_count, v.baseline_views),
  );
  const perHour = metrics.reduce((s, v) => s + v.per_hour, 0);
  const acceleration = metrics.length
    ? metrics.reduce((s, v) => s + v.acceleration * v.per_hour, 0) / Math.max(1, perHour)
    : 0;
  const saturation = competition({
    videos: recent.length,
    established: new Set(
      recent.filter((v) => (v.channel.subscriber_count || 0) >= 100000).map((v) => v.channel_id),
    ).size,
    per_day: recent.length / 3,
    similarity: titleSimilarity(recent.map((v) => v.title)),
  });
  const latest =
    videos
      .flatMap((v) => v.snapshots)
      .sort((a, b) => Date.parse(b.captured_at) - Date.parse(a.captured_at))[0]?.captured_at ||
    new Date(now).toISOString();
  const covered = metrics.filter((v) => v.samples >= 3).length / Math.max(1, metrics.length);
  const dataAgeHours = Math.max(0, (now - Date.parse(latest)) / 3600000);
  const freshnessMultiplier = Math.exp(-Math.max(0, dataAgeHours - 4) / 24);
  const confidence = clamp(
    (covered * 55 +
      Math.min(25, new Set(videos.map((v) => v.channel_id)).size * 5) +
      Math.max(0, 20 - dataAgeHours)) *
      freshnessMultiplier,
  );
  const score = opportunityScore(
    {
      velocity: covered
        ? clamp(
            (Math.log10(1 + perHour) * 19 + Math.max(-30, Math.min(30, acceleration / 8))) *
              freshnessMultiplier,
          )
        : 0,
      breakout: breaks.length ? breaks.reduce((s, b) => s + b.score, 0) / breaks.length : 0,
      competition: saturation.low_competition,
      freshness: videos.length
        ? videos.reduce(
            (s, v) => s + 100 * Math.exp(-(now - Date.parse(v.published_at)) / (7 * 86400000)),
            0,
          ) / videos.length
        : 0,
      confidence,
    },
    weights,
  );
  const history = Array.from({ length: 9 }, (_, i) => {
    const point = now - (8 - i) * 6 * 3600000;
    const vs = videos.map((v) =>
      velocity(
        v.snapshots.filter((s) => Date.parse(s.captured_at) <= point),
        point,
      ),
    );
    return {
      time: new Date(point).toISOString(),
      velocity: Math.round(vs.reduce((s, v) => s + v.per_hour, 0)),
      views: vs.reduce((s, v) => s + v.views_gained, 0),
      videos: videos.filter(
        (v) =>
          Date.parse(v.published_at) > point - 6 * 3600000 && Date.parse(v.published_at) <= point,
      ).length,
      score: 0,
    };
  });
  return {
    ...input,
    game_id: input.game_id || 'gta-vi',
    confidence: input.confidence || 'UNVERIFIED',
    summary:
      input.summary ||
      `Creator coverage of ${input.name.toLowerCase()}, measured from public video statistics.`,
    updated_at: latest,
    score,
    previous_score: null,
    momentum: covered ? Math.round(acceleration) : null,
    velocity: Math.round(perHour),
    views_gained: metrics.reduce((s, v) => s + v.views_gained, 0),
    competition: saturation.level,
    breakout_count: breaks.filter((b) => b.is_breakout).length,
    video_count: recent.length,
    videos,
    history,
    statistical_confidence: Math.round(confidence),
    observed_coverage: videos.slice(0, 3).map((v) => v.title),
    content_gap: `Consider an evidence-first explainer on ${input.name.toLowerCase()} that separates visible details from unverified claims. Compare this angle with the source videos before deciding it is under-covered.`,
  };
}
