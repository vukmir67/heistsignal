import { describe, it, expect } from 'vitest';
import {
  opportunityScore,
  DEFAULT_WEIGHTS,
  velocity,
  breakout,
  competition,
  titleSimilarity,
  ageMatchedBaseline,
} from '@/lib/scoring';
import { demoDataset } from '@/lib/demo';
import { analyzeTopic } from '@/lib/analyze';
import type { Snapshot } from '@/types/domain';
const time = Date.parse('2026-09-05T12:00:00Z');
const snap = (hours: number, views: number): Snapshot => ({
  captured_at: new Date(time + hours * 3600000).toISOString(),
  views,
  likes: null,
  comments: null,
});
describe('explainable opportunity scores', () => {
  it('provides a clearly synthetic uncovered content window', () => {
    const data = demoDataset();
    const window = data.topics.find(
      (t) =>
        t.score.total >= 75 &&
        !t.videos.some((v) => data.tracked_channel_ids.includes(v.channel_id)),
    );
    expect(window?.is_demo).toBe(true);
  });
  it('reduces confidence when observations become stale', () => {
    const fresh = demoDataset().topics[0];
    const stale = analyzeTopic({ ...fresh, videos: fresh.videos }, time + 36 * 3600000);
    expect(stale.statistical_confidence).toBeLessThan(fresh.statistical_confidence);
  });
  it('uses the requested weighting and rounds once', () => {
    expect(
      opportunityScore({
        velocity: 96,
        breakout: 91,
        competition: 88,
        freshness: 94,
        confidence: 86,
      }).total,
    ).toBe(92);
  });
  it('rejects invalid admin weights', () => {
    expect(() => opportunityScore(DEFAULT_WEIGHTS, { ...DEFAULT_WEIGHTS, velocity: 0.8 })).toThrow(
      '100%',
    );
    expect(() =>
      opportunityScore(DEFAULT_WEIGHTS, { ...DEFAULT_WEIGHTS, breakout: -0.1 }),
    ).toThrow();
  });
  it('clamps invalid component values to a finite bounded score', () => {
    expect(
      opportunityScore({
        velocity: Infinity,
        breakout: -20,
        competition: 200,
        freshness: NaN,
        confidence: 0,
      }).total,
    ).toBe(20);
  });
  it('does not score lifetime views as new demand', () => {
    expect(
      velocity([snap(-48, 4000000), snap(-24, 4000000), snap(0, 4000000)], time).per_hour,
    ).toBe(0);
  });
  it('calculates equal-window acceleration from snapshots', () => {
    const result = velocity([snap(-48, 1000), snap(-24, 3400), snap(0, 13000)], time);
    expect(result.views_gained).toBe(9600);
    expect(result.per_hour).toBe(400);
    expect(result.acceleration).toBe(300);
  });
  it('handles missing history, duplicate times and corrected view counts', () => {
    expect(velocity([snap(0, 100)], time).growth).toBeNull();
    expect(velocity([snap(-24, 200), snap(0, 100)], time).per_hour).toBe(0);
    expect(Number.isFinite(velocity([snap(0, 0), snap(0, 10)], time).per_hour)).toBe(true);
  });
  it('ignores future snapshots', () => {
    expect(velocity([snap(-24, 100), snap(0, 200), snap(24, 999999)], time).views_gained).toBe(100);
  });
  it('uses actual elapsed time for irregular startup observations', () => {
    const result = velocity([snap(-10, 100), snap(-8, 300), snap(0, 1900)], time);
    expect(result.per_hour).toBe(180);
    expect(result.acceleration).toBe(100);
  });
  it('does not invent momentum from missing history or a zero baseline', () => {
    expect(velocity([snap(-2, 10), snap(0, 30)], time).acceleration).toBeNull();
    expect(velocity([snap(-4, 10), snap(-2, 10), snap(0, 30)], time).acceleration).toBeNull();
  });
  it('deduplicates observations and discards non-finite counts', () => {
    const result = velocity([snap(0, 300), snap(-2, 100), snap(-2, 200), snap(-1, Infinity)], time);
    expect(result.samples).toBe(2);
    expect(result.per_hour).toBe(50);
    expect(result.acceleration).toBeNull();
  });
  it('reports a measured slowdown to zero', () => {
    expect(velocity([snap(-4, 100), snap(-2, 300), snap(0, 300)], time).acceleration).toBe(-100);
  });
  it('does not give an empty topic a competition opportunity or data confidence', () => {
    const topic = analyzeTopic({ ...demoDataset().topics[0], videos: [] }, time);
    expect(topic.score.total).toBe(0);
    expect(topic.statistical_confidence).toBe(0);
    expect(topic.momentum).toBeNull();
  });
  it('prefers small creator breakouts to weak large-channel uploads', () => {
    const small = breakout(140000, 8000);
    const large = breakout(200000, 4000000);
    expect(small.ratio).toBe(17.5);
    expect(small.score).toBeGreaterThan(large.score);
    expect(small.is_breakout).toBe(true);
  });
  it('uses channel history before subscriber count', () => {
    const result = breakout(140000, 8000, 100000);
    expect(result.method).toBe('channel median');
    expect(result.ratio).toBe(1.4);
    expect(result.is_breakout).toBe(false);
  });
  it('does not divide by hidden or zero subscribers', () => {
    expect(breakout(1000, null).ratio).toBeNull();
    expect(breakout(1000, 0).score).toBe(0);
  });
  it('requires five age-matched peer videos for baseline', () => {
    const video = demoDataset().topics[0].videos[0];
    expect(ageMatchedBaseline(video, [video])).toBeNull();
  });
  it('penalizes saturated creator coverage', () => {
    const low = competition({ videos: 2, established: 0, per_day: 1, similarity: 0 });
    const high = competition({ videos: 40, established: 6, per_day: 12, similarity: 0.8 });
    expect(low.level).toBe('LOW');
    expect(high.level).toBe('HIGH');
    expect(low.low_competition).toBeGreaterThan(high.low_competition);
  });
  it('measures title overlap without GTA naming noise', () => {
    expect(titleSimilarity(['GTA 6 police system', 'GTA VI police system'])).toBe(1);
  });
  it('excludes old videos even when they have many views', () => {
    const source = demoDataset().topics[0];
    const topic = analyzeTopic(
      {
        ...source,
        videos: source.videos.map((v) => ({
          ...v,
          published_at: new Date(time - 30 * 86400000).toISOString(),
        })),
      },
      time,
    );
    expect(topic.video_count).toBe(0);
    expect(topic.views_gained).toBe(0);
  });
  it('labels every sample source and result as demo', () => {
    const data = demoDataset();
    expect(
      data.topics.every((t) => t.is_demo && t.videos.every((v) => v.is_demo && v.channel.is_demo)),
    ).toBe(true);
    expect(data.topics.every((t) => t.confidence !== 'CONFIRMED')).toBe(true);
  });
});
