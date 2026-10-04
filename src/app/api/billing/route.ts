import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { isDemo, hasBillingProvider } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { billing, requireBillingConnection, BillingRequestRejected } from '@/lib/billing/provider';
import { recordEvent } from '@/lib/analytics';
export const GET = route(async () => {
  const user = await requireUser();
  const { plan, subscription } = await getEntitlement(user.id);
  return {
    plan,
    status: subscription?.status || 'free',
    cancel_pending: !!subscription?.cancel_at_period_end,
  };
});
export const POST = route(async (req) => {
  if (isDemo())
    throw new AppError(
      'Payments are disabled in the demo. No checkout was created and you have not been charged.',
      409,
    );
  const input = z
    .object({
      action: z.enum(['checkout', 'cancel', 'portal', 'discard']),
      plan: z.enum(['creator', 'pro', 'studio', 'founding']).optional(),
    })
    .parse(await jsonBody(req));
  const user = await requireUser();
  requireBillingConnection();
  if (input.action === 'checkout' && !hasBillingProvider())
    throw new AppError('Paid checkout is not available yet. No payment request was created.', 503);
  const { subscription } = await getEntitlement(user.id);
  const db = adminClient();
  if (input.action === 'discard') {
    const pending = checked(
      await db
        .from('billing_checkouts')
        .select('id,transaction_id,is_founding')
        .eq('user_id', user.id)
        .eq('completed', false)
        .in('request_status', ['ready', 'unknown'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
    if (!pending?.transaction_id)
      throw new AppError(
        'No unpaid checkout can be closed. If a previous request timed out, contact support before paying again.',
        409,
      );
    const transaction = await billing.request<{ status: string; customer_id: string }>(
      `/transactions/${pending.transaction_id}`,
      undefined,
      'GET',
    );
    if (transaction.customer_id !== subscription?.provider_customer_id)
      throw new AppError('This checkout could not be verified. Contact support.', 409);
    if (!['draft', 'ready', 'canceled'].includes(transaction.status))
      throw new AppError(
        'This payment is already being processed. Wait for confirmation or contact support before paying again.',
        409,
      );
    if (transaction.status !== 'canceled') {
      const canceled = await billing.request<{ status: string }>(
        `/transactions/${pending.transaction_id}`,
        { status: 'canceled' },
        'PATCH',
      );
      if (canceled.status !== 'canceled')
        throw new AppError(
          'Checkout cancellation is not confirmed. Check billing before retrying.',
          502,
        );
    }
    checked(
      await db
        .from('billing_checkouts')
        .update({ request_status: 'canceled' })
        .eq('id', pending.id),
    );
    return { message: 'Unpaid checkout closed. You can now choose a plan.' };
  }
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
    // Only the first concurrent request may associate its newly created customer.
    // Never replace the customer identity after a checkout has already started.
    const claimed = checked(
      await db
        .from('subscriptions')
        .update({ provider_customer_id: created.id })
        .eq('user_id', user.id)
        .is('provider_customer_id', null)
        .select('provider_customer_id')
        .maybeSingle(),
    );
    customer =
      claimed?.provider_customer_id ||
      checked(
        await db
          .from('subscriptions')
          .select('provider_customer_id')
          .eq('user_id', user.id)
          .single(),
      )?.provider_customer_id;
    if (!customer)
      throw new AppError('Your billing account is not ready. Please contact support.', 409);
  }
  let checkoutId: string;
  if (input.plan === 'founding') {
    if (!process.env.PADDLE_DISCOUNT_FOUNDING)
      throw new AppError('The first-year founding discount is not configured.', 503);
    const result = await db.rpc('reserve_founding', { p_user: user.id, p_price: price });
    if (result.error || !result.data) throw new AppError('Founding offer is unavailable.', 409);
    checkoutId = result.data;
    const existing = checked(
      await db
        .from('billing_checkouts')
        .select('transaction_id,completed,request_status')
        .eq('id', checkoutId)
        .single(),
    );
    if (existing?.completed)
      throw new AppError('This account has already redeemed the founding offer.', 409);
    if (existing?.transaction_id) return { transaction_id: existing.transaction_id };
    const claim = checked(
      await db
        .from('billing_checkouts')
        .update({ request_status: 'creating' })
        .eq('id', checkoutId)
        .eq('request_status', 'new')
        .select('id')
        .maybeSingle(),
    );
    if (!claim)
      throw new AppError('This checkout is already being prepared. Wait before retrying.', 409);
  } else {
    const reservation = await db.rpc('reserve_billing_checkout', {
      p_user: user.id,
      p_customer: customer,
      p_plan: input.plan,
      p_price: price,
    });
    if (reservation.error)
      throw new AppError(
        'A subscription or checkout is already being processed. Refresh billing before retrying.',
        409,
      );
    const result = z
      .object({
        id: z.uuid(),
        transaction_id: z.string().nullable(),
        plan: z.string(),
        claimed: z.boolean(),
      })
      .parse(reservation.data);
    if (!result.claimed) {
      if (!result.transaction_id)
        throw new AppError(
          'Your previous checkout request is still being verified. Contact support if it does not finish; do not start another payment.',
          409,
        );
      if (result.plan !== input.plan)
        throw new AppError(
          'You already have an unpaid checkout for another plan. Resume it or close the unpaid checkout below before choosing a different plan.',
          409,
        );
      const transaction = await billing.request<{ status: string }>(
        `/transactions/${result.transaction_id}`,
        undefined,
        'GET',
      );
      if (!['draft', 'ready'].includes(transaction.status))
        throw new AppError(
          'Your previous payment needs confirmation. Refresh billing or close the unpaid checkout below before trying again.',
          409,
        );
      return { transaction_id: result.transaction_id };
    }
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
        .update({ transaction_id: transaction.id, customer_id: customer, request_status: 'ready' })
        .eq('id', checkoutId),
    );
    await recordEvent(user.id, 'checkout_started', {
      plan: input.plan,
      transaction_id: transaction.id,
    });
    return { transaction_id: transaction.id };
  } catch (error) {
    await db
      .from('billing_checkouts')
      .update({ request_status: error instanceof BillingRequestRejected ? 'canceled' : 'unknown' })
      .eq('id', checkoutId);
    throw error;
  }
});
