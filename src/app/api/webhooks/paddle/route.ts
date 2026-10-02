import { NextResponse } from 'next/server';
import { verifyPaddleSignature } from '@/lib/billing/signature';
import { PaddleEvent } from '@/lib/billing/webhook';
import { planFromPrice } from '@/lib/billing/plans';
import { adminClient, checked } from '@/lib/supabase/server';
import { isDemo } from '@/lib/env';
import { boundedText } from '@/lib/http';
import { AppError } from '@/lib/auth';
export async function POST(req: Request) {
  if (isDemo()) return NextResponse.json({ error: 'Payments disabled in demo.' }, { status: 409 });
  let raw: string;
  try {
    raw = await boundedText(req, 262144);
  } catch (error) {
    return NextResponse.json(
      { error: 'Unable to read webhook payload' },
      {
        status: error instanceof AppError ? error.status : 400,
      },
    );
  }
  if (
    !verifyPaddleSignature(
      raw,
      req.headers.get('paddle-signature'),
      process.env.PADDLE_WEBHOOK_SECRET || '',
    )
  )
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  try {
    const parsed = JSON.parse(raw);
    if (!String(parsed.event_type).startsWith('subscription.'))
      return NextResponse.json({ received: true, ignored: true });
    const event = PaddleEvent.parse(parsed);
    const plans = event.data.items.map((i) => planFromPrice(i.price.id));
    if (plans.some((p) => !p) || new Set(plans).size !== 1)
      return NextResponse.json({ error: 'Unrecognized subscription price' }, { status: 422 });
    const db = adminClient();
    const subscription = checked(
      await db
        .from('subscriptions')
        .select('*')
        .eq('provider_customer_id', event.data.customer_id)
        .maybeSingle(),
    );
    if (!subscription)
      return NextResponse.json(
        { error: 'Customer not associated with an account' },
        { status: 422 },
      );
    if (
      subscription.provider_subscription_id &&
      subscription.provider_subscription_id !== event.data.id &&
      ['active', 'trialing', 'past_due', 'paused'].includes(subscription.status)
    )
      return NextResponse.json({ error: 'Conflicting active subscription' }, { status: 409 });
    const result = checked(
      await db.rpc('sync_subscription', {
        p_event: event.event_id,
        p_type: event.event_type,
        p_occurred: event.occurred_at,
        p_user: subscription.user_id,
        p_customer: event.data.customer_id,
        p_subscription: event.data.id,
        p_plan: plans[0]!,
        p_status: event.data.status,
        p_period: event.data.current_billing_period?.ends_at || null,
        p_cancel: event.data.scheduled_change?.action === 'cancel',
      }),
    );
    if (
      event.event_type === 'subscription.created' &&
      event.data.status === 'active' &&
      event.data.transaction_id
    )
      checked(
        await db.rpc('complete_paid_checkout', {
          p_user: subscription.user_id,
          p_customer: event.data.customer_id,
          p_transaction: event.data.transaction_id,
        }),
      );
    return NextResponse.json({ received: true, applied: result });
  } catch {
    return NextResponse.json(
      { error: 'Webhook processing failed; retry required.' },
      { status: 500 },
    );
  }
}
