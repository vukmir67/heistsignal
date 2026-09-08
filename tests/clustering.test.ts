import { describe, it, expect } from 'vitest';
import { normalizeTitle, cluster } from '@/lib/clustering';
import { ContentPackSchema } from '@/lib/ai/schema';
import { demoPack } from '@/lib/ai/demo-pack';
import { demoDataset } from '@/lib/demo';
describe('topic normalization', () => {
  it('normalizes roman numerals, punctuation and case', () => {
    expect(normalizeTitle('GTA VI: POLICE?!')).toBe('gta 6 police');
    expect(normalizeTitle('Grand Theft Auto VI  police')).toBe('gta 6 police');
  });
  it('groups different police titles', () => {
    for (const title of [
      'GTA 6 Police AI Is Insane',
      'The New Wanted System Explained',
      'Rockstar Changed How Police React',
    ])
      expect(cluster(title).slug).toBe('police-ai');
  });
  it('prefers title evidence over description keyword stuffing', () => {
    expect(cluster('GTA 6 weapon carrying explained', 'map trailer jason police').slug).toBe(
      'weapon-carrying',
    );
  });
  it('keeps unmatched topics low-confidence instead of inventing facts', () => {
    expect(cluster('A completely unrelated claim')).toMatchObject({
      method: 'unmatched',
      relevance: 0.3,
    });
  });
  it('returns complete labeled demo content packs', () => {
    const pack = ContentPackSchema.parse(demoPack(demoDataset().topics[0]));
    expect(pack.alternative_titles).toHaveLength(5);
    expect(pack.thumbnail_text).toHaveLength(3);
    expect(pack.uncertainties.join(' ')).toContain('synthetic');
    expect(pack.outline.length).toBeGreaterThanOrEqual(5);
    expect(pack.short_script.split(/\s+/).length).toBeGreaterThanOrEqual(75);
  });
});
