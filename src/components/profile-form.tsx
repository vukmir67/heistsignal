'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import type { DbProfile } from '@/types/database';
export function ProfileForm({
  profile,
  onboarding = false,
  demo,
}: {
  profile?: Partial<DbProfile> | null;
  onboarding?: boolean;
  demo: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: profile?.id,
          name: form.get('name'),
          channel_url: form.get('channel_url'),
          subscriber_range: form.get('subscriber_range'),
          content_type: form.get('content_type'),
          upload_frequency: form.get('upload_frequency'),
          topics_of_interest: String(form.get('topics_of_interest') || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          onboarding_completed: true,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      const competitor = String(form.get('competitor') || '').trim();
      if (onboarding && competitor && !demo) {
        const added = await fetch('/api/competitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'add', channel: competitor }),
        });
        if (!added.ok) {
          const failed = await added.json();
          toast.info(`Profile saved. Competitor was not added: ${failed.error}`);
        }
      }
      toast.success(demo ? 'Demo preferences saved in this browser' : 'Creator profile saved');
      if (onboarding) router.push('/dashboard');
      else router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save preferences.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="profile-name">Creator profile name</label>
          <input
            id="profile-name"
            name="name"
            required
            maxLength={80}
            defaultValue={profile?.name || 'My channel'}
            placeholder="Your channel or creator name"
          />
        </div>
        <div className="field">
          <label htmlFor="channel-url">YouTube channel · optional</label>
          <input
            id="channel-url"
            name="channel_url"
            maxLength={250}
            defaultValue={profile?.channel_url || ''}
            placeholder="@yourchannel"
          />
          <small>Your own channel is never required.</small>
        </div>
        <div className="field">
          <label htmlFor="sub-range">Subscriber range</label>
          <select
            id="sub-range"
            name="subscriber_range"
            defaultValue={profile?.subscriber_range || 'Not specified'}
          >
            {['Not specified', 'Under 1K', '1K–10K', '10K–100K', '100K+'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="content-type">Primary content format</label>
          <select
            id="content-type"
            name="content_type"
            defaultValue={profile?.content_type || 'Both'}
          >
            <option>Long-form</option>
            <option>Shorts</option>
            <option>Both</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="frequency">Upload frequency</label>
          <select
            id="frequency"
            name="upload_frequency"
            defaultValue={profile?.upload_frequency || 'Weekly'}
          >
            {['Weekly', 'Twice a week', 'Daily', 'Monthly', 'When there is a good topic'].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </div>
        <div className="field">
          <label htmlFor="interests">Topics of interest</label>
          <input
            id="interests"
            name="topics_of_interest"
            defaultValue={profile?.topics_of_interest?.join(', ') || ''}
            placeholder="Police AI, map details, vehicles"
            maxLength={500}
          />
          <small>Separate topics with commas.</small>
        </div>
        {onboarding && (
          <div className="field full-width">
            <label htmlFor="competitor">First competitor · optional</label>
            <input
              id="competitor"
              name="competitor"
              placeholder={demo ? 'Add sample channels later in Competitors' : 'YouTube @handle'}
              disabled={demo}
              maxLength={250}
            />
            <small>Add more channels from Competitors after setup.</small>
          </div>
        )}
      </div>
      <div className="form-actions">
        <Button disabled={busy}>
          {onboarding ? 'Find my first signal' : 'Save preferences'}
          {onboarding ? <ArrowRight size={16} /> : <Save size={15} />}
        </Button>
        {onboarding && (
          <Button type="button" variant="ghost" onClick={() => router.push('/dashboard')}>
            Skip for now
          </Button>
        )}
        {demo && <p>Demo preferences stay in this browser.</p>}
      </div>
    </form>
  );
}
