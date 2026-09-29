import { expect, it } from 'vitest';
import { reviewAccessUntil } from '@/config/review-access';
const id = '11111111-1111-4111-8111-111111111111';
const start = Date.parse('2026-09-29T12:00:00Z');
const grant = {
  userId: id,
  startsAt: new Date(start).toISOString(),
  expiresAt: new Date(start + 10 * 86400000).toISOString(),
};
it('grants only the named account within the explicit window', () => {
  expect(reviewAccessUntil(id, JSON.stringify(grant), start)).toBe(grant.expiresAt);
  expect(
    reviewAccessUntil('22222222-2222-4222-8222-222222222222', JSON.stringify(grant), start),
  ).toBeUndefined();
  expect(reviewAccessUntil(id, JSON.stringify(grant), start - 1)).toBeUndefined();
  expect(reviewAccessUntil(id, JSON.stringify(grant), start + 10 * 86400000)).toBeUndefined();
});
it('fails closed for malformed, missing or overlong grants', () => {
  for (const input of [
    undefined,
    '',
    '{',
    'null',
    '{}',
    JSON.stringify({ ...grant, userId: '*' }),
    JSON.stringify({ ...grant, startsAt: 'bad' }),
    JSON.stringify({ ...grant, expiresAt: new Date(start + 15 * 86400000).toISOString() }),
  ])
    expect(reviewAccessUntil(id, input, start)).toBeUndefined();
});
