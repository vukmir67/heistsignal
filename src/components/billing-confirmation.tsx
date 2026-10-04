'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from './ui/button';

export function BillingConfirmation({
  expectedPlan,
  supportEmail,
}: {
  expectedPlan: string;
  supportEmail: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<'waiting' | 'confirmed' | 'delayed'>('waiting');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    let checks = 0;
    async function check() {
      try {
        const response = await fetch('/api/billing', {
          cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        });
        if (response.ok) {
          const result = await response.json();
          if (stopped) return;
          if (result.plan === expectedPlan && ['active', 'trialing'].includes(result.status)) {
            setState('confirmed');
            router.refresh();
            return;
          }
        }
      } catch {
        /* A temporary failure does not imply payment failure. */
      }
      if (stopped) return;
      if (++checks >= 12) {
        setState('delayed');
        return;
      }
      timer = setTimeout(check, 2500);
    }
    void check();
    return () => {
      stopped = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [expectedPlan, router, attempt]);
  return (
    <div className="notice" role="status" aria-live="polite">
      {state === 'confirmed' ? (
        <p>Your subscription is confirmed. Your workspace now has the selected plan.</p>
      ) : state === 'waiting' ? (
        <p>
          Confirming your subscription with Paddle. This usually takes a few seconds. Keep this page
          open and do not pay again.
        </p>
      ) : (
        <>
          <p>
            Payment confirmation is taking longer than expected. Do not pay again. Check your Paddle
            receipt and contact support if your plan has not updated.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setState('waiting');
              setAttempt(attempt + 1);
            }}
          >
            Check confirmation again
          </Button>{' '}
          <a href={`mailto:${supportEmail}?subject=HeistSignal%20payment%20confirmation`}>
            Contact support
          </a>
        </>
      )}
    </div>
  );
}
