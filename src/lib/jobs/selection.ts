// The database supplies up to 750 existing IDs, oldest updated_at first.
// Reserve their place before discovery so new uploads cannot starve historical measurements.
export function selectCollectionIds(existing: string[], discovered: Iterable<string>): string[] {
  return [...new Set([...existing, ...discovered])].slice(0, 1000);
}
