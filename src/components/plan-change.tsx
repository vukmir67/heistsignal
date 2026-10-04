'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from './ui/button';
type Quote = {
  quote_id: string;
  plan: string;
  immediate: string;
  recurring: string | null;
  currency: string;
};
export function PlanChange({ currentPlan }: { currentPlan: string }) {
  const [plan, setPlan] = useState(currentPlan === 'creator' ? 'pro' : 'creator');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function request(action: 'preview' | 'confirm') {
    setBusy(true);
    try {
      const response = await fetch('/api/billing/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          action === 'preview' ? { action, plan } : { action, quote_id: quote?.quote_id },
        ),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (action === 'preview') setQuote(data);
      else {
        setQuote(null);
        toast.success(data.message);
        router.refresh();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Billing request failed');
    } finally {
      setBusy(false);
    }
  }
  const amount = (value: string, currency: string) =>
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(Number(value) / 100);
  return (
    <section className="panel" style={{ padding: 24, marginTop: 24 }}>
      <h2>Change your plan</h2>
      <p style={{ fontSize: 13, margin: '10px 0 20px' }}>
        Preview the provider’s prorated charge before applying a change. Changes take effect
        immediately after confirmation.
      </p>
      {quote ? (
        <div className="notice">
          <h3>Switch to {quote.plan}</h3>
          <p style={{ fontSize: 14, margin: '12px 0' }}>
            Estimated charge now: {amount(quote.immediate, quote.currency)}.{' '}
            {quote.recurring
              ? `Recurring amount: ${amount(quote.recurring, quote.currency)} per month.`
              : ''}{' '}
            Proration may change slightly with time. Preview expires after five minutes.
          </p>
          <Button disabled={busy} onClick={() => request('confirm')}>
            Confirm plan change
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setQuote(null)}>
            Keep current plan
          </Button>
        </div>
      ) : (
        <div className="inline-form">
          <select
            aria-label="New subscription plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          >
            <option value="creator">Creator · $15 / month</option>
            <option value="pro">Pro · $29 / month</option>
            <option value="studio">Studio · $59 / month</option>
          </select>
          <Button
            variant="outline"
            disabled={busy || plan === currentPlan}
            onClick={() => request('preview')}
          >
            Preview plan change
          </Button>
        </div>
      )}
    </section>
  );
}
