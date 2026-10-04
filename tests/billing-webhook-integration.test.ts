import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createHmac, randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { activePlan } from '@/config/plans';

const mocks = vi.hoisted(() => ({ adminClient: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  adminClient: mocks.adminClient,
  checked: <T>({ data, error }: { data: T; error: unknown }) => {
    if (error) throw error;
    return data;
  },
}));
import { POST } from '@/app/api/webhooks/paddle/route';

let db: PGlite;
let user: string;
let checkout: string;
const secret = 'isolated-test-webhook-secret';
const customer = 'ctm_test';
const subscription = 'sub_test';
const transaction = 'txn_test';
const time = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort())
    await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  mocks.adminClient.mockReturnValue({
    from: (table: string) => {
      if (table !== 'subscriptions') throw new Error('Unexpected integration query');
      return {
        select: () => ({
          eq: (_column: string, id: string) => ({
            maybeSingle: async () => ({
              data:
                (await db.query('select * from subscriptions where provider_customer_id=$1', [id]))
                  .rows[0] || null,
              error: null,
            }),
          }),
        }),
      };
    },
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name !== 'apply_subscription_event') throw new Error('Unexpected integration RPC');
      await db.exec('SAVEPOINT webhook_request');
      try {
        const result = await db.query<{ applied: boolean }>(
          'select apply_subscription_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as applied',
          [
            'p_event',
            'p_type',
            'p_occurred',
            'p_user',
            'p_customer',
            'p_subscription',
            'p_plan',
            'p_status',
            'p_period',
            'p_cancel',
            'p_transaction',
            'p_checkout',
          ].map((key) => args[key]),
        );
        await db.exec('RELEASE SAVEPOINT webhook_request');
        return { data: result.rows[0].applied, error: null };
      } catch (error) {
        await db.exec('ROLLBACK TO SAVEPOINT webhook_request');
        await db.exec('RELEASE SAVEPOINT webhook_request');
        return { data: null, error };
      }
    },
  });
});
afterAll(async () => db.close());
beforeEach(async () => {
  for (const [key, value] of Object.entries({
    HEISTSIGNAL_MODE: 'live',
    PADDLE_ENVIRONMENT: 'sandbox',
    NEXT_PUBLIC_PADDLE_ENVIRONMENT: 'sandbox',
    PADDLE_API_KEY: 'pdl_sdbx_apikey_test',
    NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: 'test_public',
    PADDLE_WEBHOOK_SECRET: secret,
    NEXT_PUBLIC_SUPABASE_URL: 'https://isolated.example.test',
    PADDLE_SANDBOX_SUPABASE_URL: 'https://isolated.example.test',
    PADDLE_PRICE_CREATOR: 'pri_creator',
    PADDLE_PRICE_PRO: 'pri_pro',
    PADDLE_PRICE_STUDIO: 'pri_studio',
  }))
    vi.stubEnv(key, value);
  await db.exec('BEGIN');
  user = randomUUID();
  await db.query('insert into auth.users(id,email) values($1,$2)', [user, 'isolated@example.test']);
  await db.query('update subscriptions set provider_customer_id=$1 where user_id=$2', [
    customer,
    user,
  ]);
  checkout = (
    await db.query<{ id: string }>(
      "insert into billing_checkouts(user_id,customer_id,transaction_id,plan,price_id) values($1,$2,$3,'creator','pri_creator') returning id",
      [user, customer, transaction],
    )
  ).rows[0].id;
});
afterEach(async () => {
  await db.exec('ROLLBACK');
  vi.unstubAllEnvs();
});

function event(type = 'subscription.created', data: Record<string, unknown> = {}, seconds = 0) {
  return {
    event_id: `evt_${randomUUID()}`,
    event_type: type,
    occurred_at: time(seconds),
    data: {
      id: subscription,
      customer_id: customer,
      transaction_id: type === 'subscription.created' ? transaction : undefined,
      status: 'active',
      items: [{ price: { id: 'pri_creator' } }],
      current_billing_period: { ends_at: '2030-01-01T00:00:00Z' },
      scheduled_change: null,
      custom_data: { checkout_id: checkout },
      ...data,
    },
  };
}
async function deliver(payload: object, valid = true) {
  const raw = JSON.stringify(payload);
  const ts = Math.floor(Date.now() / 1000);
  const hash = createHmac('sha256', secret).update(`${ts}:${raw}`).digest('hex');
  return POST(
    new Request('https://isolated.example.test/api/webhooks/paddle', {
      method: 'POST',
      body: raw,
      headers: { 'paddle-signature': `ts=${ts};h1=${valid ? hash : '0'.repeat(64)}` },
    }),
  );
}
async function entitlement() {
  const row = (
    await db.query<{ plan: string; status: string; current_period_end: string | null }>(
      'select plan,status,current_period_end from subscriptions where user_id=$1',
      [user],
    )
  ).rows[0];
  return activePlan(row.plan, row.status, row.current_period_end);
}

describe('signed application webhooks and real isolated PostgreSQL entitlements', () => {
  it('provisions a known checkout once, changes plan, renews, cancels at period end and revokes', async () => {
    const created = event();
    expect(await entitlement()).toBe('free');
    expect((await deliver(created)).status).toBe(200);
    expect(await entitlement()).toBe('creator');
    expect(
      (await db.query('select completed from billing_checkouts where id=$1', [checkout])).rows[0],
    ).toEqual({ completed: true });
    expect(await (await deliver(created)).json()).toMatchObject({ applied: false });
    expect(
      (
        await db.query(
          "select count(*)::int as n from usage_events where event_type='subscription_started'",
        )
      ).rows[0],
    ).toEqual({ n: 1 });
    expect(
      (await deliver(event('subscription.updated', { items: [{ price: { id: 'pri_pro' } }] }, 1)))
        .status,
    ).toBe(200);
    expect(await entitlement()).toBe('pro');
    expect(
      (
        await deliver(
          event(
            'subscription.updated',
            {
              items: [{ price: { id: 'pri_pro' } }],
              current_billing_period: { ends_at: '2031-01-01T00:00:00Z' },
            },
            2,
          ),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await deliver(
          event(
            'subscription.updated',
            { items: [{ price: { id: 'pri_pro' } }], scheduled_change: { action: 'cancel' } },
            3,
          ),
        )
      ).status,
    ).toBe(200);
    expect(await entitlement()).toBe('pro');
    expect(
      (
        await deliver(
          event('subscription.canceled', { status: 'canceled', current_billing_period: null }, 4),
        )
      ).status,
    ).toBe(200);
    expect(await entitlement()).toBe('free');
    expect(await (await deliver(created)).json()).toMatchObject({ applied: false });
    expect(await entitlement()).toBe('free');
  });
  it('keeps a declined/unpaid transaction free and handles past due, payment recovery and pause', async () => {
    // Transaction events alone cannot manufacture a subscription, even signed.
    expect((await deliver(event('transaction.payment_failed'))).status).toBe(200);
    expect(await entitlement()).toBe('free');
    await deliver(event());
    await deliver(event('subscription.past_due', { status: 'past_due' }, 1));
    expect(await entitlement()).toBe('free');
    await deliver(event('subscription.updated', {}, 2));
    expect(await entitlement()).toBe('creator');
    await deliver(
      event('subscription.paused', { status: 'paused', current_billing_period: null }, 3),
    );
    expect(await entitlement()).toBe('free');
  });
  it('ignores older events while still completing their exact paid transaction', async () => {
    const created = event();
    await deliver(event('subscription.updated', { items: [{ price: { id: 'pri_creator' } }] }, 2));
    await deliver(
      event('subscription.canceled', { status: 'canceled', current_billing_period: null }, 3),
    );
    expect(await (await deliver(created)).json()).toMatchObject({ applied: false });
    expect(await entitlement()).toBe('free');
    expect(
      (await db.query('select completed from billing_checkouts where id=$1', [checkout])).rows[0],
    ).toEqual({ completed: true });
  });
  it('does not associate forged signatures, unknown prices, unknown customers or unissued checkouts', async () => {
    expect((await deliver(event(), false)).status).toBe(401);
    expect(
      (await deliver(event('subscription.created', { items: [{ price: { id: 'pri_foreign' } }] })))
        .status,
    ).toBe(422);
    expect(
      (await deliver(event('subscription.created', { customer_id: 'ctm_foreign' }))).status,
    ).toBe(422);
    expect(
      (
        await deliver(
          event('subscription.created', { transaction_id: 'txn_foreign', custom_data: null }),
        )
      ).status,
    ).toBe(500);
    expect(await entitlement()).toBe('free');
    expect((await db.query('select count(*)::int as n from webhook_events')).rows[0]).toEqual({
      n: 0,
    });
  });
  it('rejects conflicting subscriptions atomically and ignores obsolete subscriptions after re-subscription', async () => {
    await deliver(event());
    expect((await deliver(event('subscription.updated', { id: 'sub_conflict' }, 1))).status).toBe(
      500,
    );
    expect(await entitlement()).toBe('creator');
    await deliver(
      event('subscription.canceled', { status: 'canceled', current_billing_period: null }, 2),
    );
    const next = (
      await db.query<{ id: string }>(
        "insert into billing_checkouts(user_id,customer_id,transaction_id,plan,price_id) values($1,$2,'txn_new','creator','pri_creator') returning id",
        [user, customer],
      )
    ).rows[0].id;
    await deliver(
      event(
        'subscription.created',
        { id: 'sub_new', transaction_id: 'txn_new', custom_data: { checkout_id: next } },
        3,
      ),
    );
    expect(await entitlement()).toBe('creator');
    await deliver(
      event(
        'subscription.canceled',
        { id: 'sub_new', status: 'canceled', current_billing_period: null },
        4,
      ),
    );
    expect(await (await deliver(event('subscription.updated', {}, 5))).json()).toMatchObject({
      applied: false,
    });
    expect(await entitlement()).toBe('free');
  });
  it('rolls back entitlement and event receipt if checkout completion fails, allowing a safe retry', async () => {
    await db.exec(`create function test_completion_failure() returns trigger language plpgsql as $$ begin raise exception 'isolated failure'; end $$;
      create trigger test_completion_failure before update on billing_checkouts for each row execute function test_completion_failure();`);
    const payload = event();
    expect((await deliver(payload)).status).toBe(500);
    expect(await entitlement()).toBe('free');
    expect((await db.query('select count(*)::int as n from webhook_events')).rows[0]).toEqual({
      n: 0,
    });
    await db.exec('drop trigger test_completion_failure on billing_checkouts');
    expect((await deliver(payload)).status).toBe(200);
    expect(await entitlement()).toBe('creator');
  });
  it('fails closed for demo and sandbox pointed at an unapproved database', async () => {
    vi.stubEnv('PADDLE_SANDBOX_SUPABASE_URL', '');
    expect((await deliver(event())).status).toBe(503);
    vi.stubEnv('HEISTSIGNAL_MODE', 'demo');
    expect((await deliver(event())).status).toBe(409);
    expect(await entitlement()).toBe('free');
  });
  it('never exposes the privileged billing transaction to browser roles', async () => {
    for (const role of ['anon', 'authenticated']) {
      const result = await db.query<{ allowed: boolean }>(
        "select has_function_privilege($1,'public.apply_subscription_event(text,text,timestamptz,uuid,text,text,text,text,timestamptz,boolean,text,uuid)','execute') as allowed",
        [role],
      );
      expect(result.rows[0].allowed).toBe(false);
    }
  });
});
