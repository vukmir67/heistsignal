import type { Plan } from '@/types/domain';
export function priceMap(
  env: Record<string, string | undefined> = process.env,
): Record<string, Plan> {
  return Object.fromEntries(
    (['creator', 'pro', 'studio'] as const)
      .flatMap((plan) => {
        const price = env[`PADDLE_PRICE_${plan.toUpperCase()}`];
        return price ? [[price, plan]] : [];
      })
      .concat(env.PADDLE_PRICE_FOUNDING ? [[env.PADDLE_PRICE_FOUNDING, 'creator']] : []),
  ) as Record<string, Plan>;
}
export function planFromPrice(
  price: string,
  env: Record<string, string | undefined> = process.env,
): Plan | null {
  return priceMap(env)[price] || null;
}
