import { describe, expect, it } from 'vitest';
import { billingConfiguration } from '@/lib/billing/config';

const sandbox = {
  PADDLE_ENVIRONMENT: 'sandbox',
  NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'sandbox',
  PADDLE_API_KEY: 'pdl_sdbx_apikey_test',
  NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'test_public',
  PADDLE_WEBHOOK_SECRET: 'test-only-signing-secret',
  NEXT_PUBLIC_SUPABASE_URL: 'https://isolated.example.test',
  PADDLE_SANDBOX_SUPABASE_URL: 'https://isolated.example.test',
  PADDLE_PRICE_CREATOR: 'pri_creator',
  PADDLE_PRICE_PRO: 'pri_pro',
  PADDLE_PRICE_STUDIO: 'pri_studio',
};
describe('billing environment separation', () => {
  it('requires explicit, matching environments and correctly scoped credentials', () => {
    expect(billingConfiguration(sandbox).checkoutReady).toBe(true);
    for (const override of [
      { PADDLE_ENVIRONMENT: '' },
      { PADDLE_ENVIRONMENT: 'live' },
      { NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'production' },
      { PADDLE_API_KEY: 'pdl_live_apikey_wrong_environment' },
      { NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'live_wrong_environment' },
      { PADDLE_WEBHOOK_SECRET: '  ' },
    ])
      expect(billingConfiguration({ ...sandbox, ...override }).connected).toBe(false);
  });
  it('never activates sandbox webhooks/checkout just by adding test keys to production config', () => {
    expect(billingConfiguration({ ...sandbox, PADDLE_SANDBOX_SUPABASE_URL: '' }).connected).toBe(
      false,
    );
    expect(
      billingConfiguration({
        ...sandbox,
        NEXT_PUBLIC_SUPABASE_URL: 'https://production.example.test',
      }).connected,
    ).toBe(false);
  });
  it('keeps existing customer management available when a new plan price is missing', () => {
    const config = billingConfiguration({ ...sandbox, PADDLE_PRICE_PRO: '' });
    expect(config.connected).toBe(true);
    expect(config.checkoutReady).toBe(false);
    expect(
      billingConfiguration({ ...sandbox, PADDLE_PRICE_PRO: sandbox.PADDLE_PRICE_CREATOR })
        .checkoutReady,
    ).toBe(false);
  });
  it('permits live billing only with live credentials', () => {
    const production = {
      ...sandbox,
      PADDLE_ENVIRONMENT: 'production',
      NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'production',
      PADDLE_API_KEY: 'pdl_live_apikey_test',
      NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'live_public',
      PADDLE_SANDBOX_SUPABASE_URL: '',
    };
    expect(billingConfiguration(production).checkoutReady).toBe(true);
    expect(
      billingConfiguration({ ...production, PADDLE_API_KEY: sandbox.PADDLE_API_KEY }).connected,
    ).toBe(false);
  });
});
