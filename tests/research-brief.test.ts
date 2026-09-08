import { describe, expect, it } from 'vitest';
import { demoDataset } from '@/lib/demo';
import { briefFilename, researchBrief } from '@/lib/research-brief';

describe('research brief', () => {
  it('labels synthetic data and never invents YouTube links for demo uploads', () => {
    const topic = demoDataset().topics[0];
    const brief = researchBrief(topic);
    expect(brief).toContain('DEMO DATA');
    expect(brief).not.toContain('youtube.com/watch');
    expect(brief).toContain(new Date(topic.updated_at).toUTCString());
    expect(brief).toContain('not a prediction or guarantee');
    expect(brief).toContain('CREATIVE HYPOTHESIS');
  });
  it('uses supplied live analytics and links only real sources while retaining uncertainty', () => {
    const topic = structuredClone(demoDataset().topics[0]);
    topic.is_demo = false;
    topic.momentum = null;
    topic.views_gained = 12345;
    topic.videos[0].is_demo = false;
    topic.videos[0].youtube_video_id = 'real-source';
    topic.videos[0].published_at = '2026-09-08T10:00:00Z';
    const brief = researchBrief(topic);
    expect(brief).toContain('12,345');
    expect(brief).toContain('Unavailable — more history needed');
    expect(brief).toContain('https://www.youtube.com/watch?v=real-source');
    expect(brief.match(/youtube.com\/watch/g)).toHaveLength(1);
    expect(brief).toContain(`Classification: ${topic.confidence}`);
  });
  it('limits sources to ten, orders newest first, and does not mutate the dataset', () => {
    const topic = structuredClone(demoDataset().topics[0]);
    topic.videos = Array.from({ length: 12 }, (_, i) => ({
      ...topic.videos[0],
      title: `Source ${i}`,
      published_at: new Date(Date.UTC(2026, 8, i + 1)).toISOString(),
    }));
    const before = structuredClone(topic);
    const brief = researchBrief(topic);
    expect(brief).toContain('1. Source 11');
    expect(brief).toContain('10. Source 2');
    expect(brief).not.toContain('11. Source');
    expect(topic).toEqual(before);
  });
  it('handles empty evidence without fabricating sources', () => {
    const topic = { ...demoDataset().topics[0], videos: [], observed_coverage: [] };
    expect(researchBrief(topic)).toContain('No source videos available.');
    expect(researchBrief(topic)).toContain('No coverage observations available.');
  });
  it('keeps download names bounded and free of paths or control characters', () => {
    expect(briefFilename('../../Topic\r\n')).toBe('heistsignal-topic-research.txt');
    expect(briefFilename('')).toBe('heistsignal-topic-research.txt');
    expect(briefFilename('x'.repeat(500)).length).toBeLessThan(110);
  });
});
