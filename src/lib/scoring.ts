import type { Snapshot, Weights, Score, Video } from '@/types/domain';
export const DEFAULT_WEIGHTS: Weights = {
  velocity: 0.35,
  breakout: 0.25,
  competition: 0.2,
  freshness: 0.1,
  confidence: 0.1,
};
export const clamp = (n: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
export function opportunityScore(components: Weights, weights = DEFAULT_WEIGHTS): Score {
  const keys = Object.keys(weights) as (keyof Weights)[];
  if (
    keys.some((k) => !Number.isFinite(weights[k]) || weights[k] < 0) ||
    Math.abs(keys.reduce((s, k) => s + weights[k], 0) - 1) > 0.0001
  )
    throw new Error('Score weights must be nonnegative and total 100%.');
  const normalized = Object.fromEntries(keys.map((k) => [k, clamp(components[k])])) as Weights;
  return {
    total: Math.round(keys.reduce((s, k) => s + normalized[k] * weights[k], 0)),
    components: normalized,
    weights,
    explanations: {
      velocity:
        'Recent views per hour and acceleration between historical snapshots; lifetime views do not drive this score.',
      breakout:
        'Performance against age-matched channel history when available, with a lower-confidence subscriber fallback.',
      competition:
        'Inverse saturation from recent uploads, established channels, publishing frequency and title overlap. Higher means more room.',
      freshness: 'Recency of publication, decaying over seven days.',
      confidence:
        'Snapshot coverage, distinct sources and data freshness. This is data confidence, not confirmation of game features.',
    },
  };
}
export function normalizeSnapshots(snapshots: Snapshot[], now = Date.now()) {
  const byTime = new Map<number, Snapshot>();
  for (const snapshot of snapshots) {
    const time = Date.parse(snapshot.captured_at);
    if (
      Number.isFinite(time) &&
      time <= now &&
      Number.isFinite(snapshot.views) &&
      snapshot.views >= 0
    )
      byTime.set(time, snapshot);
  }
  return [...byTime.entries()].sort(([a], [b]) => a - b).map(([, snapshot]) => snapshot);
}
export function velocity(snapshots: Snapshot[], now = Date.now()) {
  const items = normalizeSnapshots(snapshots, now);
  const last = items.at(-1);
  if (!last || items.length < 2)
    return {
      views_gained: 0,
      per_hour: 0,
      acceleration: null as number | null,
      growth: null as number | null,
      samples: items.length,
    };
  const cutoff = Date.parse(last.captured_at) - 24 * 3600000;
  const first = items.find((s) => Date.parse(s.captured_at) >= cutoff) || items[0];
  const base = first === last ? items.at(-2)! : first;
  const hours = Math.max(
    1 / 60,
    (Date.parse(last.captured_at) - Date.parse(base.captured_at)) / 3600000,
  );
  const gained = Math.max(0, last.views - base.views);
  let comparisonBase = base;
  let prior = items.filter(
    (s) =>
      Date.parse(s.captured_at) < Date.parse(base.captured_at) &&
      Date.parse(s.captured_at) >= Date.parse(base.captured_at) - hours * 3600000,
  )[0];
  // During the first day, compare two observed intervals around the midpoint.
  // No interpolation or invented observations: each rate uses its actual elapsed time.
  if (!prior && items.length >= 3) {
    const midpoint = (Date.parse(items[0].captured_at) + Date.parse(last.captured_at)) / 2;
    comparisonBase = items
      .slice(1, -1)
      .reduce((best, item) =>
        Math.abs(Date.parse(item.captured_at) - midpoint) <
        Math.abs(Date.parse(best.captured_at) - midpoint)
          ? item
          : best,
      );
    prior = items[0];
  }
  const previousRate = prior
    ? Math.max(0, comparisonBase.views - prior.views) /
      Math.max(
        1 / 60,
        (Date.parse(comparisonBase.captured_at) - Date.parse(prior.captured_at)) / 3600000,
      )
    : null;
  const comparisonRate =
    Math.max(0, last.views - comparisonBase.views) /
    Math.max(
      1 / 60,
      (Date.parse(last.captured_at) - Date.parse(comparisonBase.captured_at)) / 3600000,
    );
  const rate = gained / hours;
  return {
    views_gained: gained,
    per_hour: rate,
    acceleration:
      previousRate !== null && previousRate > 0 ? (comparisonRate / previousRate - 1) * 100 : null,
    growth: base.views > 0 ? (gained / base.views) * 100 : null,
    samples: items.length,
  };
}
export function breakout(views: number, subscribers: number | null, medianViews?: number | null) {
  const ratio =
    medianViews && medianViews > 0
      ? views / medianViews
      : subscribers && subscribers > 0
        ? views / subscribers
        : null;
  const method =
    medianViews && medianViews > 0
      ? 'channel median'
      : ratio !== null
        ? 'subscribers'
        : 'insufficient data';
  return {
    ratio,
    method,
    score: ratio === null ? 0 : clamp(Math.log2(1 + Math.max(0, ratio)) * 25),
    is_breakout: ratio !== null && ratio >= (method === 'channel median' ? 3 : 2),
  };
}
export function titleSimilarity(titles: string[]) {
  const sets = titles.map(
    (t) =>
      new Set(
        t
          .toLowerCase()
          .replace(/gta\s*(6|vi)|grand theft auto/gi, '')
          .match(/[a-z]{3,}/g) || [],
      ),
  );
  let total = 0,
    pairs = 0;
  for (let i = 0; i < sets.length; i++)
    for (let j = i + 1; j < sets.length; j++) {
      const union = new Set([...sets[i], ...sets[j]]).size;
      total += union ? [...sets[i]].filter((x) => sets[j].has(x)).length / union : 0;
      pairs++;
    }
  return pairs ? total / pairs : 0;
}
export function competition(input: {
  videos: number;
  established: number;
  per_day: number;
  similarity: number;
  tracked_coverage?: number;
}) {
  const saturation = clamp(
    input.videos * 1.5 +
      input.established * 4 +
      input.per_day * 2 +
      clamp(input.similarity, 0, 1) * 15 +
      clamp(input.tracked_coverage || 0, 0, 1) * 10,
  );
  return {
    saturation,
    low_competition: 100 - saturation,
    level:
      saturation < 35
        ? ('LOW' as const)
        : saturation < 65
          ? ('MEDIUM' as const)
          : ('HIGH' as const),
  };
}
export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const m = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2) : null;
}
export function ageMatchedBaseline(video: Video, allVideos: Video[]) {
  const age =
    Date.parse(video.snapshots.at(-1)?.captured_at || video.published_at) -
    Date.parse(video.published_at);
  const peers = allVideos
    .filter((v) => v.channel_id === video.channel_id && v.id !== video.id)
    .map(
      (v) =>
        v.snapshots
          .filter(
            (s) =>
              Math.abs(Date.parse(s.captured_at) - Date.parse(v.published_at) - age) <=
              Math.max(6 * 3600000, age * 0.25),
          )
          .at(-1)?.views,
    )
    .filter((v): v is number => v !== undefined);
  return peers.length >= 5 ? median(peers) : null;
}
