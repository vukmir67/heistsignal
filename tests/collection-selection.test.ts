import { expect, it } from 'vitest';
import { selectCollectionIds } from '@/lib/jobs/selection';

it('keeps overdue existing videos when a large discovery batch would crowd them out', () => {
  const existing = Array.from({ length: 750 }, (_, i) => `existing-${i}`);
  const discovered = Array.from({ length: 1000 }, (_, i) => `new-${i}`);
  const selected = selectCollectionIds(existing, discovered);
  expect(selected).toHaveLength(1000);
  expect(existing.every((id) => selected.includes(id))).toBe(true);
  expect(selected.slice(750)).toEqual(discovered.slice(0, 250));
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
