import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ subscription: null as null | { plan: string; status: string } }));
vi.mock('server-only', () => ({}));
vi.mock('react', () => ({ cache: (fn: unknown) => fn }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  authClient: vi.fn(),
  adminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: mocks.subscription }) }) }),
    }),
  }),
  checked: (response: { data: unknown }) => response.data,
}));
import { getEntitlement, isAdminEmail } from '@/lib/auth';
const id = '11111111-1111-4111-8111-111111111111';
afterEach(() => {
  vi.unstubAllEnvs();
  mocks.subscription = null;
});
it('review access does not manufacture a paid subscription or administrator role', async () => {
  const start = Date.now() - 1000,
    end = start + 86400000;
  vi.stubEnv(
    'YOUTUBE_REVIEW_ACCESS',
    JSON.stringify({
      userId: id,
      startsAt: new Date(start).toISOString(),
      expiresAt: new Date(end).toISOString(),
    }),
  );
  vi.stubEnv('ADMIN_EMAILS', '');
  expect(await getEntitlement(id)).toEqual({
    plan: 'free',
    subscription: null,
    reviewUntil: new Date(end).toISOString(),
  });
  expect(isAdminEmail('reviewer@example.test')).toBe(false);
  expect(
    (await getEntitlement('22222222-2222-4222-8222-222222222222')).reviewUntil,
  ).toBeUndefined();
});
it('expired review access leaves billing entitlement unchanged', async () => {
  mocks.subscription = { plan: 'pro', status: 'active' };
  vi.stubEnv(
    'YOUTUBE_REVIEW_ACCESS',
    JSON.stringify({
      userId: id,
      startsAt: '2020-01-01T00:00:00Z',
      expiresAt: '2020-01-02T00:00:00Z',
    }),
  );
  expect(await getEntitlement(id)).toEqual({
    plan: 'pro',
    subscription: mocks.subscription,
    reviewUntil: undefined,
  });
});
