export const TOPIC_RULES = [
  {
    slug: 'police-ai',
    name: 'Police / Wanted System AI',
    terms: ['police', 'wanted system', 'cops', 'law enforcement'],
  },
  {
    slug: 'jason-properties',
    name: 'Jason’s Properties',
    terms: ['properties', 'safehouse', 'apartment', 'real estate'],
  },
  {
    slug: 'leonida-keys',
    name: 'Leonida Keys Secrets',
    terms: ['leonida keys', 'islands', 'underwater', 'ocean', 'secrets'],
  },
  {
    slug: 'vehicle-customization',
    name: 'Vehicle Customization',
    terms: ['customization', 'customisation', 'tuning', 'car mods'],
  },
  {
    slug: 'weapon-carrying',
    name: 'Weapon Carrying System',
    terms: ['weapon', 'carrying', 'inventory', 'guns'],
  },
  {
    slug: 'map-details',
    name: 'Map & World Details',
    terms: ['map', 'leonida', 'world', 'locations'],
  },
  {
    slug: 'lucia-story',
    name: 'Lucia & Jason’s Story',
    terms: ['lucia', 'jason', 'story', 'protagonist'],
  },
  {
    slug: 'gameplay-details',
    name: 'Gameplay Details',
    terms: ['gameplay', 'details', 'mechanics'],
  },
  {
    slug: 'trailer-analysis',
    name: 'Trailer Analysis',
    terms: ['trailer', 'rockstar', 'announcement'],
  },
];
export function normalizeTitle(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/grand theft auto\s*(vi|6)|gta\s*vi/g, 'gta 6')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export function cluster(title: string, description = '') {
  const text = normalizeTitle(title);
  const fallback = normalizeTitle(description.slice(0, 600));
  const results = TOPIC_RULES.map((rule) => ({
    ...rule,
    hits: rule.terms.reduce((s, t) => s + (text.includes(t) ? 3 : fallback.includes(t) ? 1 : 0), 0),
  })).sort((a, b) => b.hits - a.hits);
  const best = results[0];
  return best.hits
    ? {
        slug: best.slug,
        name: best.name,
        relevance: Math.min(1, 0.55 + best.hits * 0.1),
        method: 'rules',
      }
    : { slug: 'other-gta-vi', name: 'Other GTA VI Signals', relevance: 0.3, method: 'unmatched' };
}
