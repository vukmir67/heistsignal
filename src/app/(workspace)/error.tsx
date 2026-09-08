'use client';
import { Button } from '@/components/ui/button';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty-state">
      <h2>We couldn’t load this workspace.</h2>
      <p>Your saved research is safe. Try again in a moment.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
