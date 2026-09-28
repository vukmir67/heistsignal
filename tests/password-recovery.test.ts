import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/rate-limit', () => ({ limitAuthentication: async () => {} }));
const mocks = vi.hoisted(() => ({
  reset: vi.fn(),
  update: vi.fn(),
  user: vi.fn(),
  session: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: mocks.get, set: mocks.set }) }));
vi.mock('@/lib/supabase/server', () => ({
  authClient: async () => ({
    auth: {
      resetPasswordForEmail: mocks.reset,
      updateUser: mocks.update,
      getUser: mocks.user,
      getSession: mocks.session,
    },
  }),
}));
import { createRecoveryGrant, validRecoveryGrant } from '@/lib/password-recovery';
import { POST } from '@/app/api/auth/recovery/route';

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('HEISTSIGNAL_MODE', 'live');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://heistsignal.example');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only-secret');
  mocks.reset.mockResolvedValue({ error: null });
  mocks.update.mockResolvedValue({ error: null });
  mocks.user.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
  mocks.session.mockResolvedValue({ data: { session: { access_token: 'session' } }, error: null });
});
afterEach(() => vi.unstubAllEnvs());
function request(body: object, origin = 'https://heistsignal.example') {
  return new Request('https://heistsignal.example/api/auth/recovery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  });
}
it('rejects forged, expired, wrong-user and different-session recovery grants', () => {
  const now = Date.now();
  const grant = createRecoveryGrant('user', 'session', now);
  expect(validRecoveryGrant(grant, 'user', 'session', now)).toBe(true);
  expect(validRecoveryGrant(grant, 'other', 'session', now)).toBe(false);
  expect(validRecoveryGrant(grant, 'user', 'other', now)).toBe(false);
  expect(validRecoveryGrant(grant, 'user', 'session', now + 600000)).toBe(false);
  const forged = grant.slice(0, -1) + (grant.endsWith('a') ? 'b' : 'a');
  expect(validRecoveryGrant(forged, 'user', 'session', now)).toBe(false);
  expect(validRecoveryGrant('malformed', 'user', 'session', now)).toBe(false);
});
it('never changes a password with an ordinary signed-in session', async () => {
  mocks.get.mockReturnValue(undefined);
  expect((await POST(request({ action: 'update', password: 'test-only-password' }))).status).toBe(
    401,
  );
  expect(mocks.update).not.toHaveBeenCalled();
});
it('updates only after validated recovery and clears the grant', async () => {
  mocks.get.mockReturnValue({ value: createRecoveryGrant('user', 'session') });
  const response = await POST(request({ action: 'update', password: 'test-only-password' }));
  expect(response.status).toBe(200);
  expect(mocks.update).toHaveBeenCalledWith({ password: 'test-only-password' });
  expect(mocks.set).toHaveBeenCalledWith(
    'heist-password-recovery',
    '',
    expect.objectContaining({ maxAge: 0 }),
  );
});
it('does not reveal missing accounts and targets the existing callback', async () => {
  const first = await POST(request({ action: 'request', email: 'test@example.com' }));
  mocks.reset.mockResolvedValue({ error: { status: 400 } });
  const second = await POST(request({ action: 'request', email: 'missing@example.com' }));
  expect(await second.json()).toEqual(await first.json());
  expect(mocks.reset).toHaveBeenCalledWith('test@example.com', {
    redirectTo: 'https://heistsignal.example/auth/callback',
  });
});
it('preserves provider rate limits and reports email outages', async () => {
  mocks.reset.mockResolvedValue({ error: { status: 429 } });
  expect((await POST(request({ action: 'request', email: 'test@example.com' }))).status).toBe(429);
  mocks.reset.mockResolvedValue({ error: { status: 503 } });
  expect((await POST(request({ action: 'request', email: 'test@example.com' }))).status).toBe(503);
});
it('rejects cross-origin requests before contacting the provider', async () => {
  expect(
    (await POST(request({ action: 'request', email: 'test@example.com' }, 'https://evil.example')))
      .status,
  ).toBe(403);
  expect(mocks.reset).not.toHaveBeenCalled();
});
it('keeps demo recovery isolated from live authentication', async () => {
  vi.stubEnv('HEISTSIGNAL_MODE', 'demo');
  expect((await POST(request({ action: 'request', email: 'test@example.com' }))).status).toBe(503);
  expect(mocks.reset).not.toHaveBeenCalled();
});
