import type { Plan } from '@/types/domain';
export const PLANS = {
  free: {
    name: 'Free',
    price: 0,
    signals: 3,
    generations: 3,
    period: 'week',
    competitors: 1,
    watchlists: false,
    beat: false,
    profiles: 1,
    features: ['3 signals per day', '3 content packs per week', '1 competitor'],
  },
  creator: {
    name: 'Creator',
    price: 15,
    signals: 1000,
    generations: 30,
    period: 'month',
    competitors: 5,
    watchlists: true,
    beat: false,
    profiles: 1,
    features: [
      'Full Trend Radar',
      '30 content packs per month',
      '5 competitors',
      'Topic watchlists',
    ],
  },
  pro: {
    name: 'Pro',
    price: 29,
    signals: 1000,
    generations: 150,
    period: 'month',
    competitors: 20,
    watchlists: true,
    beat: true,
    profiles: 1,
    features: [
      'Everything in Creator',
      '150 content packs per month',
      '20 competitors',
      'Beat Them To It',
      'Advanced analytics',
      'Email alerts when available',
    ],
  },
  studio: {
    name: 'Studio',
    price: 59,
    signals: 1000,
    generations: 500,
    period: 'month',
    competitors: 50,
    watchlists: true,
    beat: true,
    profiles: 5,
    features: [
      'Everything in Pro',
      '500 content packs per month',
      '50 competitors',
      '5 creator profiles',
      'Priority AI generation',
    ],
  },
} as const;
export function usagePeriod(plan: Plan, date = new Date()) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  if (PLANS[plan].period === 'week')
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  else start.setUTCDate(1);
  return start.toISOString();
}
export function hasAllowance(plan: Plan, used: number, amount = 1) {
  return (
    Number.isInteger(used) &&
    used >= 0 &&
    Number.isInteger(amount) &&
    amount > 0 &&
    used + amount <= PLANS[plan].generations
  );
}
export function activePlan(
  plan: string | null,
  status: string | null,
  periodEnd?: string | null,
  now = Date.now(),
): Plan {
  if (
    !plan ||
    !(plan in PLANS) ||
    !['active', 'trialing'].includes(status || '') ||
    (periodEnd && Date.parse(periodEnd) <= now)
  )
    return 'free';
  return plan as Plan;
}
