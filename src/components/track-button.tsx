'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
export function TrackButton({ id, tracked }: { id: string; tracked: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function toggle() {
    setBusy(true);
    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_id: id, tracked: !tracked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(tracked ? 'Topic removed from watchlist' : 'Topic added to watchlist');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save topic');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button variant="outline" disabled={busy} onClick={toggle}>
      {tracked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{' '}
      {tracked ? 'Tracking' : 'Track topic'}
    </Button>
  );
}
