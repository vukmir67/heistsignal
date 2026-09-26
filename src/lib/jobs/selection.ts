// Reserve two reads per 50 videos: video details plus worst-case distinct channels.
export function collectionCapacity(remainingReads: number) {
  return Math.min(2500, Math.floor(Math.max(0, remainingReads) / 2) * 50);
}

export async function collectionPages<T>(
  limit: number,
  fetchPage: (from: number, to: number) => Promise<T[]>,
) {
  const rows: T[] = [];
  for (let offset = 0; offset < limit; offset += 1000) {
    const size = Math.min(1000, limit - offset);
    const page = await fetchPage(offset, offset + size - 1);
    rows.push(...page);
    if (page.length < size) break;
  }
  return rows;
}

// Existing sources come first; discovery fills only the remaining capacity.
export function selectCollectionIds(
  existing: string[],
  discovered: Iterable<string>,
  capacity = 2500,
): string[] {
  return [...new Set([...existing, ...discovered])].slice(0, capacity);
}
