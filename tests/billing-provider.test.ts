import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { PaddleProvider, BillingRequestRejected } from '@/lib/billing/provider';
beforeEach(() => {
  for (const [key, value] of Object.entries({
    PADDLE_ENVIRONMENT: 'production',
    NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'production',
    PADDLE_API_KEY: 'pdl_live_apikey_test',
    NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'live_test',
    PADDLE_WEBHOOK_SECRET: 'test-secret',
  }))
    vi.stubEnv(key, value);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('separates a definite Paddle rejection from server/network uncertainty', async () => {
  const provider = new PaddleProvider();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json(
        { error: { code: 'transaction_checkout_url_domain_is_not_approved' } },
        { status: 400 },
      ),
    ),
  );
  await expect(provider.request('/transactions', {})).rejects.toBeInstanceOf(
    BillingRequestRejected,
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ error: { code: 'internal_error' } }, { status: 500 })),
  );
  await expect(provider.request('/transactions', {})).rejects.not.toBeInstanceOf(
    BillingRequestRejected,
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('private network error');
    }),
  );
  await expect(provider.request('/transactions', {})).rejects.toMatchObject({
    status: 502,
    message: 'The payment service did not respond. Check your billing status before retrying.',
  });
});
it('handles invalid responses without exposing provider data', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('private upstream response', { status: 200 })),
  );
  await expect(new PaddleProvider().request('/transactions', {})).rejects.toMatchObject({
    status: 502,
    message: 'The payment service returned an incomplete response. Check billing before retrying.',
  });
});
