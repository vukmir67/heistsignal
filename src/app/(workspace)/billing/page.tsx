import { getDataset } from '@/lib/data';
import { getEntitlement, currentUser } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { BillingView } from '@/components/billing';
import { hasBillingProvider } from '@/lib/env';
import { billingConfiguration } from '@/lib/billing/config';
import { operatorDetails } from '@/lib/legal';
export const metadata = { title: 'Billing & plans' };
export default async function Billing({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; plan?: string }>;
}) {
  const query = await searchParams;
  const data = await getDataset();
  const user = await currentUser();
  let subscription = null;
  let founding: { enabled: boolean; remaining: number } | undefined;
  let pendingCheckout = false;
  if (user) {
    subscription = (await getEntitlement(user.id)).subscription;
    try {
      const db = adminClient();
      const pending = checked(
        await db
          .from('billing_checkouts')
          .select('id')
          .eq('user_id', user.id)
          .eq('completed', false)
          .in('request_status', ['creating', 'ready', 'unknown'])
          .limit(1),
      );
      pendingCheckout = !!pending?.length;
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
      canManage={!!subscription?.provider_customer_id && billingConfiguration().connected}
      hasSubscription={!!subscription?.provider_subscription_id}
      billingAvailable={hasBillingProvider()}
      sandboxBilling={
        billingConfiguration().environment === 'sandbox' && billingConfiguration().connected
      }
      confirmationPlan={
        query.checkout === 'complete' && ['creator', 'pro', 'studio'].includes(query.plan || '')
          ? query.plan
          : undefined
      }
      pendingCheckout={pendingCheckout}
      supportEmail={operatorDetails().email}
    />
  );
}
