import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  entitlement: vi.fn(),
  request: vi.fn(),
  admin: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  update: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => {
  class AppError extends Error {
    constructor(
      message: string,
      public status = 400,
    ) {
      super(message);
    }
  }
  return {
    currentUser: mocks.user,
    requireUser: async () => {
      const user = await mocks.user();
      if (!user) throw new AppError('Sign in', 401);
      return user;
    },
    getEntitlement: mocks.entitlement,
    AppError,
  };
});
vi.mock('@/lib/rate-limit', () => ({ limitRequest: async () => {} }));
vi.mock('@/lib/analytics', () => ({ recordEvent: async () => {} }));
vi.mock('@/lib/supabase/server', () => ({
  adminClient: mocks.admin,
  checked: <T>({ data, error }: { data: T; error: unknown }) => {
    if (error) throw error;
    return data;
  },
}));
vi.mock('@/lib/billing/provider', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  billing: { request: mocks.request },
}));
import { POST, GET } from '@/app/api/billing/route';
import { POST as change } from '@/app/api/billing/change/route';
import { BillingRequestRejected } from '@/lib/billing/provider';
const id = '00000000-0000-4000-8000-000000000001';
let queryData: unknown;
function chain() {
  const query = {
    select: () => query,
    update: (value: unknown) => {
      mocks.update(value);
      return query;
    },
    eq: () => query,
    is: () => query,
    in: () => query,
    order: () => query,
    limit: () => query,
    single: async () => ({ data: queryData, error: null }),
    maybeSingle: async () => ({ data: queryData, error: null }),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: queryData, error: null }).then(resolve),
  };
  return query;
}
beforeEach(() => {
  vi.clearAllMocks();
  queryData = null;
  for (const [key, value] of Object.entries({
    HEISTSIGNAL_MODE: 'live',
    APP_ORIGIN: 'https://test.example',
    PADDLE_ENVIRONMENT: 'sandbox',
    NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'sandbox',
    PADDLE_API_KEY: 'pdl_sdbx_apikey_test',
    PADDLE_WEBHOOK_SECRET: 'test-secret',
    NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'test_public',
    NEXT_PUBLIC_SUPABASE_URL: 'https://isolated.example.test',
    PADDLE_SANDBOX_SUPABASE_URL: 'https://isolated.example.test',
    PADDLE_PRICE_CREATOR: 'pri_creator',
    PADDLE_PRICE_PRO: 'pri_pro',
    PADDLE_PRICE_STUDIO: 'pri_studio',
  }))
    vi.stubEnv(key, value);
  mocks.user.mockResolvedValue({ id, email: 'isolated@example.test' });
  mocks.entitlement.mockResolvedValue({
    plan: 'free',
    subscription: { provider_customer_id: 'ctm_test', status: 'inactive' },
  });
  mocks.admin.mockReturnValue({ from: mocks.from, rpc: mocks.rpc });
  mocks.from.mockImplementation(chain);
  mocks.rpc.mockResolvedValue({
    data: { id, transaction_id: null, plan: 'creator', claimed: true },
    error: null,
  });
  mocks.request.mockResolvedValue({ id: 'txn_test' });
});
afterEach(() => vi.unstubAllEnvs());
function req(body: object, origin = 'https://test.example') {
  return new Request('https://test.example/api/billing', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
describe('server-enforced checkout and billing controls', () => {
  it('returns 401 for an anonymous checkout without contacting Paddle', async () => {
    mocks.user.mockResolvedValue(null);
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(401);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('releases a definitively rejected payment request but holds uncertain outcomes', async () => {
    mocks.request.mockRejectedValueOnce(new BillingRequestRejected('Rejected', 502));
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(502);
    expect(mocks.update).toHaveBeenLastCalledWith({ request_status: 'canceled' });
    mocks.request.mockRejectedValueOnce(new Error('Unknown provider outcome'));
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(503);
    expect(mocks.update).toHaveBeenLastCalledWith({ request_status: 'unknown' });
  });
  it.each(['checkout', 'cancel', 'portal', 'discard'])(
    'blocks %s with incomplete configuration before provider/database writes',
    async (action) => {
      vi.stubEnv('PADDLE_WEBHOOK_SECRET', '');
      expect((await POST(req({ action, plan: 'creator' }))).status).toBe(503);
      expect(mocks.request).not.toHaveBeenCalled();
      expect(mocks.admin).not.toHaveBeenCalled();
    },
  );
  it('blocks checkout with missing/duplicate plan prices while preserving existing cancellation', async () => {
    vi.stubEnv('PADDLE_PRICE_PRO', '');
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(503);
    mocks.entitlement.mockResolvedValue({
      plan: 'creator',
      subscription: {
        provider_customer_id: 'ctm_test',
        provider_subscription_id: 'sub_test',
        status: 'active',
      },
    });
    expect((await POST(req({ action: 'cancel' }))).status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith('/subscriptions/sub_test/cancel', {
      effective_from: 'next_billing_period',
    });
  });
  it('checks authentication and origin before creating a payment', async () => {
    expect(
      (await POST(req({ action: 'checkout', plan: 'creator' }, 'https://foreign.example'))).status,
    ).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
    // The real requireUser/AppError is tested by auth tests; this mock returns a
    // generic failure, which the route safely masks rather than running billing.
    mocks.user.mockRejectedValue(new Error('private-auth-error'));
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(503);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('reserves checkout before contacting Paddle and reuses the exact payable transaction on retry', async () => {
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith('reserve_billing_checkout', {
      p_user: id,
      p_customer: 'ctm_test',
      p_plan: 'creator',
      p_price: 'pri_creator',
    });
    expect(mocks.request).toHaveBeenCalledTimes(1);
    mocks.rpc.mockResolvedValue({
      data: { id, transaction_id: 'txn_test', plan: 'creator', claimed: false },
      error: null,
    });
    mocks.request.mockResolvedValue({ status: 'ready' });
    expect(await (await POST(req({ action: 'checkout', plan: 'creator' }))).json()).toEqual({
      transaction_id: 'txn_test',
    });
    expect(mocks.request.mock.calls.filter(([path]) => path === '/transactions')).toHaveLength(1);
  });
  it('holds uncertain or in-flight checkout requests and blocks a second plan payment', async () => {
    mocks.rpc.mockResolvedValue({
      data: { id, transaction_id: null, plan: 'creator', claimed: false },
      error: null,
    });
    expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(409);
    mocks.rpc.mockResolvedValue({
      data: { id, transaction_id: 'txn_test', plan: 'creator', claimed: false },
      error: null,
    });
    expect((await POST(req({ action: 'checkout', plan: 'studio' }))).status).toBe(409);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('never creates another transaction after payment has already started or completed', async () => {
    mocks.rpc.mockResolvedValue({
      data: { id, transaction_id: 'txn_test', plan: 'creator', claimed: false },
      error: null,
    });
    for (const status of ['paid', 'completed', 'past_due']) {
      mocks.request.mockResolvedValue({ status });
      expect((await POST(req({ action: 'checkout', plan: 'creator' }))).status).toBe(409);
    }
    expect(
      mocks.request.mock.calls.every(([, body, method]) => body === undefined && method === 'GET'),
    ).toBe(true);
  });
  it('does not close or refund a payment which has already been processed', async () => {
    queryData = { id, transaction_id: 'txn_test', is_founding: false };
    mocks.request.mockResolvedValue({ status: 'completed', customer_id: 'ctm_test' });
    expect((await POST(req({ action: 'discard' }))).status).toBe(409);
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it('closes only a provider-verified unpaid transaction', async () => {
    queryData = { id, transaction_id: 'txn_test', is_founding: false };
    mocks.request
      .mockResolvedValueOnce({ status: 'ready', customer_id: 'ctm_test' })
      .mockResolvedValueOnce({ status: 'canceled' });
    expect((await POST(req({ action: 'discard' }))).status).toBe(200);
    expect(mocks.request).toHaveBeenLastCalledWith(
      '/transactions/txn_test',
      { status: 'canceled' },
      'PATCH',
    );
  });
  it('reads only the signed-in account entitlement and never uses a checkout return parameter as proof', async () => {
    const response = await GET(
      new Request('https://test.example/api/billing?plan=studio&checkout=complete'),
    );
    expect(await response.json()).toEqual({
      plan: 'free',
      status: 'inactive',
      cancel_pending: false,
    });
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('rejects plan changes while cancellation is scheduled', async () => {
    mocks.entitlement.mockResolvedValue({
      plan: 'creator',
      subscription: {
        provider_subscription_id: 'sub_test',
        status: 'active',
        cancel_at_period_end: true,
      },
    });
    expect((await change(req({ action: 'preview', plan: 'pro' }))).status).toBe(409);
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
