'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from './ui/button';
import type { Weights } from '@/types/domain';
export function AdminControls({
  queries,
  initialWeights,
}: {
  queries: { id: string; query: string; enabled: boolean }[];
  initialWeights: Weights;
}) {
  const [busy, setBusy] = useState(false);
  const [weights, setWeights] = useState(initialWeights);
  const router = useRouter();
  async function update(input: unknown) {
    setBusy(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success('Configuration updated');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Admin request failed');
    } finally {
      setBusy(false);
    }
  }
  const total = Object.values(weights).reduce((s, n) => s + n, 0);
  return (
    <div className="settings-grid">
      <section className="panel">
        <h2>Discovery queries</h2>
        <p style={{ fontSize: 12, marginBottom: 20 }}>
          Changes apply to the next scheduled central scan.
        </p>
        <div className="admin-list">
          {queries.map((q) => (
            <label className="admin-query" key={q.id}>
              <span>{q.query}</span>
              <input
                type="checkbox"
                checked={q.enabled}
                disabled={busy}
                onChange={(e) => update({ action: 'query', id: q.id, enabled: e.target.checked })}
              />
            </label>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Opportunity Score weights</h2>
        {(Object.keys(weights) as (keyof Weights)[]).map((key) => (
          <label className="weight-input" key={key}>
            <span>{key.charAt(0).toUpperCase() + key.slice(1)} %</span>
            <input
              aria-label={`${key} weight percent`}
              type="number"
              min={0}
              max={100}
              value={Math.round(weights[key] * 100)}
              onChange={(e) => setWeights((w) => ({ ...w, [key]: Number(e.target.value) / 100 }))}
            />
          </label>
        ))}
        <p style={{ fontSize: 12, margin: '16px 0' }}>
          Total: {Math.round(total * 100)}%. Must equal 100%.
        </p>
        <Button
          disabled={busy || Math.abs(total - 1) > 0.0001}
          onClick={() => update({ action: 'weights', weights })}
        >
          Save weights
        </Button>
        <div style={{ marginTop: 20 }}>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => update({ action: 'recalculate' })}
          >
            Recalculate stored topics
          </Button>
        </div>
      </section>
    </div>
  );
}
