import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  aal: vi.fn(),
  factors: vi.fn(),
  password: vi.fn(),
  enroll: vi.fn(),
  verify: vi.fn(),
}));
vi.mock('react', () => ({ cache: (fn: unknown) => fn }));
vi.mock('@/lib/rate-limit', () => ({ limitRequest: async () => {} }));
vi.mock('@/lib/supabase/server', () => ({
  authClient: async () => ({
    auth: {
      getUser: mocks.user,
      signInWithPassword: mocks.password,
      mfa: {
        getAuthenticatorAssuranceLevel: mocks.aal,
        listFactors: mocks.factors,
        enroll: mocks.enroll,
        challengeAndVerify: mocks.verify,
      },
    },
  }),
}));
import { requireAdmin } from '@/lib/auth';
import { POST } from '@/app/api/auth/mfa/route';
const factor = '00000000-0000-4000-8000-000000000001';
const request = (body: object) =>
  new Request('https://heistsignal.example/api/auth/mfa', {
    method: 'POST',
    headers: { Origin: 'https://heistsignal.example', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('HEISTSIGNAL_MODE', 'live');
  vi.stubEnv('APP_ORIGIN', 'https://heistsignal.example');
  vi.stubEnv('ADMIN_EMAILS', 'admin@example.test');
  mocks.user.mockResolvedValue({
    data: { user: { id: 'admin', email: 'admin@example.test', email_confirmed_at: '2026-09-01' } },
    error: null,
  });
  mocks.aal.mockResolvedValue({ data: { currentLevel: 'aal1' }, error: null });
  mocks.factors.mockResolvedValue({ data: { totp: [], all: [] }, error: null });
  mocks.password.mockResolvedValue({ data: { user: { id: 'admin' } }, error: null });
  mocks.enroll.mockResolvedValue({
    data: { id: factor, totp: { qr_code: '<svg/>', secret: 'test-secret' } },
    error: null,
  });
  mocks.verify.mockResolvedValue({ error: null });
});
afterEach(() => vi.unstubAllEnvs());
it('requires verified email, admin allowlist and AAL2 for production administration', async () => {
  await expect(requireAdmin()).rejects.toMatchObject({ status: 403 });
  mocks.aal.mockResolvedValue({ data: { currentLevel: 'aal2' }, error: null });
  await expect(requireAdmin()).resolves.toMatchObject({ id: 'admin' });
  mocks.user.mockResolvedValue({
    data: { user: { id: 'other', email: 'other@example.test', email_confirmed_at: '2026-09-01' } },
    error: null,
  });
  await expect(requireAdmin()).rejects.toMatchObject({ status: 403 });
  expect((await POST(request({ action: 'enroll', password: 'test-password' }))).status).toBe(403);
  mocks.user.mockResolvedValue({
    data: { user: { id: 'admin', email: 'admin@example.test' } },
    error: null,
  });
  await expect(requireAdmin()).rejects.toMatchObject({ status: 401 });
});
it('requires the current password before enrolling and never replaces a verified factor', async () => {
  mocks.password.mockResolvedValue({ data: { user: null }, error: { message: 'wrong' } });
  expect((await POST(request({ action: 'enroll', password: 'wrong' }))).status).toBe(401);
  expect(mocks.enroll).not.toHaveBeenCalled();
  mocks.factors.mockResolvedValue({
    data: {
      totp: [{ id: factor, status: 'verified' }],
      all: [{ id: factor, status: 'verified', factor_type: 'totp' }],
    },
    error: null,
  });
  expect((await POST(request({ action: 'enroll', password: 'test-password' }))).status).toBe(409);
  expect(mocks.enroll).not.toHaveBeenCalled();
});
it('verifies only a factor returned by the provider for this account', async () => {
  expect(
    (await POST(request({ action: 'verify', factor_id: factor, code: '123456' }))).status,
  ).toBe(403);
  expect(mocks.verify).not.toHaveBeenCalled();
  mocks.factors.mockResolvedValue({
    data: { totp: [], all: [{ id: factor, status: 'unverified', factor_type: 'totp' }] },
    error: null,
  });
  const response = await POST(request({ action: 'verify', factor_id: factor, code: '123456' }));
  expect(response.status).toBe(200);
  expect(mocks.verify).toHaveBeenCalledWith({ factorId: factor, code: '123456' });
});
it('rejects a non-TOTP factor even if it belongs to this account', async () => {
  mocks.factors.mockResolvedValue({
    data: { totp: [], all: [{ id: factor, factor_type: 'phone', status: 'verified' }] },
    error: null,
  });
  expect(
    (await POST(request({ action: 'verify', factor_id: factor, code: '123456' }))).status,
  ).toBe(403);
  expect(mocks.verify).not.toHaveBeenCalled();
});
