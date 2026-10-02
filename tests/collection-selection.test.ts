import { expect, it } from 'vitest';
import {
  channelsNeedingRefresh,
  collectionCapacity,
  collectionPages,
  selectCollectionIds,
} from '@/lib/jobs/selection';

it('reuses fresh channel metadata and refreshes missing, stale or invalid entries', () => {
  const now = Date.parse('2026-10-01T12:00:00Z');
  expect(
    channelsNeedingRefresh(
      ['fresh', 'stale', 'unknown', 'future', 'invalid'],
      [
        { youtube_channel_id: 'fresh', updated_at: '2026-09-30T12:00:01Z' },
        { youtube_channel_id: 'stale', updated_at: '2026-09-30T12:00:00Z' },
        { youtube_channel_id: 'future', updated_at: '2026-10-02T12:00:00Z' },
        { youtube_channel_id: 'invalid', updated_at: 'bad timestamp' },
      ],
      now,
    ),
  ).toEqual(['stale', 'unknown', 'future', 'invalid']);
});

it('refreshes the entire reported 2124-video backlog in a snapshot cycle', () => {
  const ids = Array.from({ length: 2124 }, (_, i) => `video-${i}`);
  expect(selectCollectionIds(ids, [])).toEqual(ids);
});

it('bounds worst-case reads and stops when fewer than two reads remain', () => {
  expect(collectionCapacity(900)).toBe(2500);
  expect(collectionCapacity(43)).toBe(1050);
  expect(collectionCapacity(1)).toBe(0);
  expect(collectionCapacity(-5)).toBe(0);
  expect(selectCollectionIds(['a', 'b'], ['c'], 2)).toEqual(['a', 'b']);
});

it('paginates past the Supabase 1000-row ceiling with an exact final range', async () => {
  const ids = Array.from({ length: 3000 }, (_, i) => String(i));
  const ranges: number[][] = [];
  const rows = await collectionPages(2250, async (from, to) => {
    ranges.push([from, to]);
    return ids.slice(from, to + 1);
  });
  expect(rows).toEqual(ids.slice(0, 2250));
  expect(ranges).toEqual([
    [0, 999],
    [1000, 1999],
    [2000, 2249],
  ]);
});

it('stops paging after the last partial page', async () => {
  let calls = 0;
  expect(
    await collectionPages(2500, async () => {
      calls++;
      return ['one'];
    }),
  ).toEqual(['one']);
  expect(calls).toBe(1);
});

it('keeps overdue existing videos when a large discovery batch would crowd them out', () => {
  const existing = Array.from({ length: 2250 }, (_, i) => `existing-${i}`);
  const discovered = Array.from({ length: 1000 }, (_, i) => `new-${i}`);
  const selected = selectCollectionIds(existing, discovered);
  expect(selected).toHaveLength(2500);
  expect(existing.every((id) => selected.includes(id))).toBe(true);
  expect(selected.slice(2250)).toEqual(discovered.slice(0, 250));
});

it('does not waste capacity on sources rediscovered by search', () => {
  const existing = ['oldest', 'next-oldest'];
  expect(selectCollectionIds(existing, ['new', 'oldest', 'new', 'another'])).toEqual([
    'oldest',
    'next-oldest',
    'new',
    'another',
  ]);
});

it('preserves snapshot-only rotation order and supports first discovery with no history', () => {
  expect(selectCollectionIds(['oldest', 'newer'], [])).toEqual(['oldest', 'newer']);
  expect(selectCollectionIds([], ['first', 'second'])).toEqual(['first', 'second']);
});
