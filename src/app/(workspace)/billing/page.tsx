import { getDataset } from '@/lib/data';
import { getEntitlement, currentUser } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { BillingView } from '@/components/billing';
import { hasBillingProvider } from '@/lib/env';
export const metadata = { title: 'Billing & plans' };
export default async function Billing() {
  const data = await getDataset();
  const user = await currentUser();
  let subscription = null;
  let founding: { enabled: boolean; remaining: number } | undefined;
  if (user) {
    subscription = (await getEntitlement(user.id)).subscription;
    try {
      const db = adminClient();
      const config = checked(
        await db.from('app_config').select('*').eq('key', 'founding_offer').maybeSingle(),
      );
      const offer = config?.value as { enabled?: boolean; capacity?: number } | null;
      if (offer?.enabled) {
        const result = await db
          .from('billing_checkouts')
          .select('id', { count: 'exact', head: true })
          .eq('is_founding', true)
          .or(`completed.eq.true,expires_at.gt.${new Date().toISOString()}`);
        checked(result);
        founding = {
          enabled: true,
          remaining: Math.max(0, (offer.capacity || 0) - (result.count || 0)),
        };
      }
    } catch {
      /* Omit unavailable promotions, never invent scarcity. */
    }
  }
  return (
    <BillingView
      data={data}
      status={subscription?.status || 'free'}
      periodEnd={subscription?.current_period_end}
      cancelPending={subscription?.cancel_at_period_end}
      founding={founding}
      canManage={!!subscription?.provider_customer_id}
      hasSubscription={!!subscription?.provider_subscription_id}
      billingAvailable={hasBillingProvider()}
    />
  );
}
