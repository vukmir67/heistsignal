import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ exchange: vi.fn(), verify: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  authClient: async () => ({
    auth: {
      exchangeCodeForSession: mocks.exchange,
      verifyOtp: mocks.verify,
    },
  }),
}));
import { GET } from '@/app/auth/callback/route';
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://heistsignal.example');
  mocks.exchange.mockResolvedValue({ error: null });
  mocks.verify.mockResolvedValue({ error: null });
});
afterEach(() => vi.unstubAllEnvs());
it('exchanges the PKCE code and redirects only to the configured onboarding page', async () => {
  const response = await GET(
    new Request('https://untrusted.example/auth/callback?code=example&next=https://evil.example'),
  );
  expect(mocks.exchange).toHaveBeenCalledWith('example');
  expect(response.headers.get('location')).toBe('https://heistsignal.example/onboarding');
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('referrer-policy')).toBe('no-referrer');
});
it('verifies an email token without a PKCE cookie', async () => {
  const response = await GET(
    new Request('https://heistsignal.example/auth/callback?token_hash=test-only&type=email'),
  );
  expect(mocks.verify).toHaveBeenCalledWith({ token_hash: 'test-only', type: 'email' });
  expect(response.headers.get('location')).toBe('https://heistsignal.example/onboarding');
});
it.each(['', '?token_hash=test&type=recovery', '?error=access_denied&code=test'])(
  'rejects invalid confirmation inputs (%s)',
  async (query) => {
    const response = await GET(new Request(`https://heistsignal.example/auth/callback${query}`));
    expect(mocks.exchange).not.toHaveBeenCalled();
    expect(mocks.verify).not.toHaveBeenCalled();
    expect(response.headers.get('location')).toBe(
      'https://heistsignal.example/login?error=confirmation',
    );
  },
);
it('handles expired codes without redirecting to a protected page', async () => {
  mocks.exchange.mockResolvedValue({ error: new Error('expired') });
  const response = await GET(new Request('https://heistsignal.example/auth/callback?code=expired'));
  expect(response.headers.get('location')).toContain('/login?error=confirmation');
});
it('handles an unavailable auth provider without exposing its response', async () => {
  mocks.exchange.mockRejectedValue(new Error('sensitive provider response'));
  const response = await GET(new Request('https://heistsignal.example/auth/callback?code=test'));
  expect(response.headers.get('location')).toBe(
    'https://heistsignal.example/login?error=confirmation',
  );
});
