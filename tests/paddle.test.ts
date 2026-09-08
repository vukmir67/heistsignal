import { createHmac } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { verifyPaddleSignature } from '@/lib/billing/signature';
import { planFromPrice } from '@/lib/billing/plans';
import { shouldApplyEvent } from '@/lib/billing/webhook';
const secret = 'test-webhook-secret';
const ts = 1788609600;
const body = '{"event_id":"evt_1","data":{"status":"active"}}';
const hash = createHmac('sha256', secret).update(`${ts}:${body}`).digest('hex');
describe('Paddle security', () => {
  it('verifies the exact raw body', () => {
    expect(verifyPaddleSignature(body, `ts=${ts};h1=${hash}`, secret, ts)).toBe(true);
    expect(verifyPaddleSignature(body + ' ', `ts=${ts};h1=${hash}`, secret, ts)).toBe(false);
  });
  it('rejects stale, future and malformed signatures', () => {
    expect(verifyPaddleSignature(body, `ts=${ts};h1=${hash}`, secret, ts + 301)).toBe(false);
    expect(verifyPaddleSignature(body, `ts=${ts};h1=${hash}`, secret, ts - 301)).toBe(false);
    expect(verifyPaddleSignature(body, 'ts=invalid;h1=abc', secret, ts)).toBe(false);
    expect(verifyPaddleSignature(body, null, secret, ts)).toBe(false);
  });
  it('supports multiple signatures during secret rotation', () => {
    expect(
      verifyPaddleSignature(body, `ts=${ts};h1=${'0'.repeat(64)};h1=${hash}`, secret, ts),
    ).toBe(true);
  });
  it('derives entitlements only from server-known provider prices', () => {
    expect(planFromPrice('pri_pro', { PADDLE_PRICE_PRO: 'pri_pro' })).toBe('pro');
    expect(planFromPrice('studio', { PADDLE_PRICE_PRO: 'pri_pro' })).toBeNull();
  });
  it('ignores out-of-order subscription updates', () => {
    expect(shouldApplyEvent('2026-09-05T12:00:00Z', '2026-09-04T12:00:00Z')).toBe(false);
    expect(shouldApplyEvent(null, '2026-09-04T12:00:00Z')).toBe(true);
  });
});
