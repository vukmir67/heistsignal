import type { Dataset } from '@/types/domain';
// Keep the screener's client payload small; deep source histories remain in the database.
export function radarData(data: Dataset): Dataset {
  return {
    ...data,
    channels: [],
    topics: data.topics.map((t) => ({ ...t, videos: [], observed_coverage: [] })),
  };
}
