import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { isDemo } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { billing, requireBillingConnection } from '@/lib/billing/provider';
import type { Json } from '@/types/database';
type Preview = {
  currency_code: string;
  immediate_transaction: { details: { totals: { total: string; currency_code: string } } } | null;
  next_transaction: { details: { totals: { total: string; currency_code: string } } } | null;
  recurring_transaction_details: { totals: { total: string; currency_code: string } } | null;
};
export const POST = route(async (req) => {
  if (isDemo()) throw new AppError('Plan changes are disabled in demo mode.', 409);
  const user = await requireUser();
  requireBillingConnection();
  const { subscription } = await getEntitlement(user.id);
  if (!subscription?.provider_subscription_id || subscription.status !== 'active')
    throw new AppError('Plan changes require an active paid subscription.', 409);
  if (subscription.cancel_at_period_end)
    throw new AppError(
      'Your subscription is scheduled to end. Manage renewal in the billing portal before changing plans.',
      409,
    );
  const input = z
    .discriminatedUnion('action', [
      z.object({ action: z.literal('preview'), plan: z.enum(['creator', 'pro', 'studio']) }),
      z.object({ action: z.literal('confirm'), quote_id: z.uuid() }),
    ])
    .parse(await jsonBody(req));
  const db = adminClient();
  if (input.action === 'preview') {
    if (input.plan === subscription.plan) throw new AppError('You are already on this plan.', 409);
    const price = process.env[`PADDLE_PRICE_${input.plan.toUpperCase()}`];
    if (!price) throw new AppError('This plan is not configured for billing.', 503);
    const preview = await billing.request<Preview>(
      `/subscriptions/${subscription.provider_subscription_id}/preview`,
      {
        items: [{ price_id: price, quantity: 1 }],
        proration_billing_mode: 'prorated_immediately',
        on_payment_failure: 'prevent_change',
      },
      'PATCH',
    );
    const quote = checked(
      await db
        .from('plan_change_quotes')
        .insert({
          user_id: user.id,
          subscription_id: subscription.provider_subscription_id,
          price_id: price,
          plan: input.plan,
          preview: preview as unknown as Json,
        })
        .select('id')
        .single(),
    );
    if (!quote) throw new AppError('Could not save billing preview.', 503);
    return {
      quote_id: quote.id,
      plan: input.plan,
      immediate: preview.immediate_transaction?.details.totals.total || '0',
      recurring:
        preview.recurring_transaction_details?.totals.total ||
        preview.next_transaction?.details.totals.total ||
        null,
      currency: preview.currency_code,
    };
  }
  const quote = checked(
    await db
      .from('plan_change_quotes')
      .update({ status: 'processing' })
      .eq('id', input.quote_id)
      .eq('user_id', user.id)
      .eq('subscription_id', subscription.provider_subscription_id)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .select('*')
      .maybeSingle(),
  );
  if (!quote)
    throw new AppError(
      'This billing preview expired or has already been submitted. Preview the change again.',
      409,
    );
  try {
    await billing.request(
      `/subscriptions/${quote.subscription_id}`,
      {
        items: [{ price_id: quote.price_id, quantity: 1 }],
        proration_billing_mode: 'prorated_immediately',
        on_payment_failure: 'prevent_change',
      },
      'PATCH',
    );
    checked(await db.from('plan_change_quotes').update({ status: 'complete' }).eq('id', quote.id));
    return {
      message: 'Plan change submitted. Your access updates after Paddle confirms the change.',
    };
  } catch (error) {
    await db.from('plan_change_quotes').update({ status: 'unknown' }).eq('id', quote.id);
    throw error;
  }
});
