import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { isDemo } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { billing } from '@/lib/billing/provider';
import { recordEvent } from '@/lib/analytics';
export const POST = route(async (req) => {
  if (isDemo())
    throw new AppError(
      'Payments are disabled in the demo. No checkout was created and you have not been charged.',
      409,
    );
  const input = z
    .object({
      action: z.enum(['checkout', 'cancel', 'portal']),
      plan: z.enum(['creator', 'pro', 'studio', 'founding']).optional(),
    })
    .parse(await jsonBody(req));
  const user = await requireUser();
  const { subscription } = await getEntitlement(user.id);
  const db = adminClient();
  if (input.action === 'cancel') {
    if (!subscription?.provider_subscription_id)
      throw new AppError('There is no active subscription to cancel.');
    await billing.request(`/subscriptions/${subscription.provider_subscription_id}/cancel`, {
      effective_from: 'next_billing_period',
    });
    return {
      message:
        'Cancellation requested for the end of your billing period. Status will update after Paddle confirms it.',
    };
  }
  if (input.action === 'portal') {
    if (!subscription?.provider_customer_id) throw new AppError('No billing account exists yet.');
    const portal = await billing.request<{ urls: { general: { overview: string } } }>(
      `/customers/${subscription.provider_customer_id}/portal-sessions`,
      {},
    );
    return { url: portal.urls.general.overview };
  }
  if (!input.plan) throw new AppError('Choose a plan.');
  const price = process.env[`PADDLE_PRICE_${input.plan.toUpperCase()}`];
  if (!price || !process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN)
    throw new AppError('This plan is not available for checkout yet.', 503);
  await recordEvent(user.id, 'upgrade_clicked', { plan: input.plan });
  if (
    subscription?.provider_subscription_id &&
    ['active', 'trialing', 'past_due', 'paused'].includes(subscription.status)
  ) {
    return {
      manage_existing: true,
      message:
        'Manage your current subscription in the billing portal to review plan changes and any prorated charge.',
    };
  }
  let customer = subscription?.provider_customer_id;
  if (!customer) {
    const created = await billing.request<{ id: string }>('/customers', {
      email: user.email,
      custom_data: { heistsignal_user_id: user.id },
    });
    customer = created.id;
    checked(
      await db.from('subscriptions').upsert({ user_id: user.id, provider_customer_id: customer }),
    );
  }
  let checkoutId: string;
  if (input.plan === 'founding') {
    if (!process.env.PADDLE_DISCOUNT_FOUNDING)
      throw new AppError('The first-year founding discount is not configured.', 503);
    const result = await db.rpc('reserve_founding', { p_user: user.id, p_price: price });
    if (result.error || !result.data)
      throw new AppError(result.error?.message || 'Founding offer is unavailable.', 409);
    checkoutId = result.data;
    const existing = checked(
      await db
        .from('billing_checkouts')
        .select('transaction_id,completed')
        .eq('id', checkoutId)
        .single(),
    );
    if (existing?.completed)
      throw new AppError('This account has already redeemed the founding offer.', 409);
    if (existing?.transaction_id) return { transaction_id: existing.transaction_id };
  } else {
    const result = checked(
      await db
        .from('billing_checkouts')
        .insert({ user_id: user.id, customer_id: customer, plan: input.plan, price_id: price })
        .select('id')
        .single(),
    );
    if (!result) throw new AppError('Could not initialize checkout.', 503);
    checkoutId = result.id;
  }
  try {
    const transaction = await billing.request<{ id: string }>('/transactions', {
      items: [{ price_id: price, quantity: 1 }],
      ...(input.plan === 'founding' ? { discount_id: process.env.PADDLE_DISCOUNT_FOUNDING } : {}),
      customer_id: customer,
      collection_mode: 'automatic',
      custom_data: { checkout_id: checkoutId },
      checkout: { url: `${process.env.NEXT_PUBLIC_APP_URL}/billing` },
    });
    checked(
      await db
        .from('billing_checkouts')
        .update({ transaction_id: transaction.id, customer_id: customer })
        .eq('id', checkoutId),
    );
    await recordEvent(user.id, 'checkout_started', {
      plan: input.plan,
      transaction_id: transaction.id,
    });
    return { transaction_id: transaction.id };
  } catch (error) {
    if (input.plan !== 'founding')
      await db
        .from('billing_checkouts')
        .update({ expires_at: new Date().toISOString() })
        .eq('id', checkoutId);
    throw error;
  }
});
