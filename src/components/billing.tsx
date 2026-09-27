'use client';
import { useState } from 'react';
import { initializePaddle } from '@paddle/paddle-js';
import { Check, ArrowUpRight, CreditCard, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { PLANS } from '@/config/plans';
import { PlanChange } from './plan-change';
import type { Dataset } from '@/types/domain';
export function BillingView({
  data,
  status,
  periodEnd,
  cancelPending,
  founding,
  canManage = false,
  hasSubscription = false,
  billingAvailable = false,
}: {
  data: Dataset;
  status: string;
  periodEnd?: string | null;
  cancelPending?: boolean;
  founding?: { remaining: number; enabled: boolean };
  canManage?: boolean;
  hasSubscription?: boolean;
  billingAvailable?: boolean;
}) {
  const [busy, setBusy] = useState('');
  const [cancelConfirm, setCancelConfirm] = useState(false);
  async function action(type: 'checkout' | 'cancel' | 'portal', plan?: string) {
    setBusy(plan || type);
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: type, plan }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      if (result.manage_existing) {
        toast.info('Preview your plan change below to review the prorated charge.');
        return;
      }
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      if (result.transaction_id) {
        const paddle = await initializePaddle({
          token: process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN!,
          environment:
            process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === 'production' ? 'production' : 'sandbox',
          eventCallback: (event) => {
            if (event.name === 'checkout.completed') {
              toast.success('Payment received. Your plan will update after confirmation.');
              window.setTimeout(() => window.location.reload(), 2500);
            }
          },
        });
        if (!paddle) throw new Error('Checkout could not open. Please try again.');
        paddle.Checkout.open({
          transactionId: result.transaction_id,
          settings: {
            theme: 'light',
            displayMode: 'overlay',
            successUrl: `${window.location.origin}/billing?checkout=complete`,
          },
        });
      }
      if (result.message) {
        toast.success(result.message);
        setCancelConfirm(false);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Payment request failed.');
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR SUBSCRIPTION</div>
          <h1>
            Billing & plans<span className="heading-dot">.</span>
          </h1>
          <p>A research plan that grows with your channel.</p>
        </div>
      </div>
      {data.mode === 'demo' && (
        <div className="notice">
          Demo workspace: all plans are previews. Payments are disabled and no card details are
          collected.
        </div>
      )}
      {data.mode === 'live' && !billingAvailable && (
        <div className="notice">
          Paid plans are not available yet. Your current workspace remains available, and no new
          payment can be made here.
        </div>
      )}
      <section className="panel billing-summary">
        <div>
          <span className="tag">
            {data.mode === 'demo' ? 'DEMO PREVIEW' : status.toUpperCase()}
          </span>
          <h2 style={{ marginTop: 12 }}>{PLANS[data.plan].name} workspace</h2>
          <p>
            {data.usage} of {data.generation_limit}{' '}
            {data.mode === 'demo' ? 'sample packs' : 'generations'} used this{' '}
            {data.mode === 'demo' ? 'week' : PLANS[data.plan].period}.
          </p>
          <div className="usage-bar">
            <span
              style={{ width: `${Math.min(100, (data.usage / data.generation_limit) * 100)}%` }}
            />
          </div>
          {periodEnd && (
            <p>
              {cancelPending ? 'Access ends' : 'Current period ends'}{' '}
              {new Date(periodEnd).toLocaleDateString('en', { timeZone: 'UTC' })}
            </p>
          )}
        </div>
        <div>
          <Button
            variant="outline"
            disabled={!!busy || data.mode === 'demo' || !canManage}
            onClick={() => action('portal')}
          >
            <CreditCard size={15} />
            Manage payment & plan
          </Button>
          {data.mode === 'live' && hasSubscription && status !== 'canceled' && !cancelPending && (
            <div style={{ marginTop: 10 }}>
              {cancelConfirm ? (
                <>
                  <p style={{ fontSize: 12, marginBottom: 10 }}>
                    Cancel renewal? Access continues until the current period ends.
                  </p>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={!!busy}
                    onClick={() => action('cancel')}
                  >
                    Confirm cancellation
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setCancelConfirm(false)}>
                    Keep subscription
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => setCancelConfirm(true)}>
                  Cancel renewal
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
      <div className="pricing-grid">
        {Object.entries(PLANS).map(([key, p]) => (
          <div className={`price-card ${key === 'creator' ? 'featured' : ''}`} key={key}>
            {key === 'creator' && <span className="tag">CREATOR PLAN</span>}
            <h3>{p.name}</h3>
            <div className="price">
              ${p.price}
              <span>{p.price ? '/ month' : ' / forever'}</span>
            </div>
            <ul>
              {p.features.map((f) => (
                <li key={f}>
                  <Check size={13} />
                  {f}
                </li>
              ))}
            </ul>
            <Button
              variant={key === 'creator' ? 'default' : 'outline'}
              disabled={
                !!busy ||
                key === 'free' ||
                data.mode === 'demo' ||
                key === data.plan ||
                !billingAvailable
              }
              onClick={() => action('checkout', key)}
            >
              {busy === key ? <Loader2 size={14} className="animate-spin" /> : null}
              {key === data.plan && data.mode === 'live'
                ? 'Current plan'
                : data.mode === 'demo'
                  ? 'Demo preview'
                  : key === 'free'
                    ? 'Included'
                    : !billingAvailable
                      ? 'Coming soon'
                      : `Choose ${p.name}`}
              <ArrowUpRight size={14} />
            </Button>
          </div>
        ))}
      </div>
      {data.mode === 'live' && status === 'active' && <PlanChange />}
      {founding?.enabled && (
        <section className="notice" style={{ marginTop: 25 }}>
          <h3>Founding Creator · $49 first year</h3>
          <p style={{ fontSize: 14, margin: '10px 0' }}>
            {founding.remaining} offers currently available. Availability is reserved during
            checkout and confirmed on payment. Renewal terms are displayed by Paddle.
          </p>
          <Button
            disabled={
              !!busy || data.mode === 'demo' || !billingAvailable || founding.remaining <= 0
            }
            onClick={() => action('checkout', 'founding')}
          >
            Choose Founding Creator
          </Button>
        </section>
      )}
      <p style={{ fontSize: 12, marginTop: 25 }}>
        Prices in USD. Applicable tax and renewal terms are displayed at checkout. Paddle manages
        payments. Plan access updates only after verified provider confirmation.
      </p>
    </>
  );
}
