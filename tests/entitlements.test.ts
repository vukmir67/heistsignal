import { describe, it, expect } from 'vitest';
import { hasAllowance, usagePeriod, activePlan, PLANS } from '@/config/plans';
describe('entitlements', () => {
  it('enforces all configured generation limits', () => {
    for (const plan of Object.keys(PLANS) as (keyof typeof PLANS)[]) {
      expect(hasAllowance(plan, PLANS[plan].generations - 1)).toBe(true);
      expect(hasAllowance(plan, PLANS[plan].generations)).toBe(false);
    }
  });
  it('rejects negative and fractional counters', () => {
    expect(hasAllowance('free', -1)).toBe(false);
    expect(hasAllowance('pro', 1.1)).toBe(false);
    expect(hasAllowance('creator', 0, 0)).toBe(false);
  });
  it('uses Monday UTC for free weekly allowance', () => {
    expect(usagePeriod('free', new Date('2026-09-06T23:59:59Z'))).toBe('2026-08-31T00:00:00.000Z');
  });
  it('uses calendar month UTC for paid plans', () => {
    expect(usagePeriod('pro', new Date('2026-09-06T23:59:59Z'))).toBe('2026-09-01T00:00:00.000Z');
  });
  it('does not grant paid access to past-due or canceled plans', () => {
    expect(activePlan('pro', 'past_due')).toBe('free');
    expect(activePlan('studio', 'canceled')).toBe('free');
    expect(activePlan('pro', 'active', '2020-01-01')).toBe('free');
    expect(activePlan('made-up', 'active')).toBe('free');
  });
  it('keeps an active subscription entitled through its paid period', () => {
    expect(activePlan('creator', 'active', '2030-01-01')).toBe('creator');
  });
});
