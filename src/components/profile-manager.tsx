'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ProfileForm } from './profile-form';
import { Button } from './ui/button';
import type { DbProfile } from '@/types/database';
export function ProfileManager({
  profiles,
  demo,
  limit,
}: {
  profiles: Partial<DbProfile>[];
  demo: boolean;
  limit: number;
}) {
  const [selected, setSelected] = useState(profiles[0]?.id || '');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const response = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSelected(data.id);
      setAdding(false);
      setName('');
      router.refresh();
      toast.success('Creator profile added');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create profile');
    } finally {
      setBusy(false);
    }
  }
  const profile = profiles.find((p) => p.id === selected) || profiles[0];
  return (
    <>
      {profiles.length > 1 && (
        <div className="field" style={{ marginBottom: 22 }}>
          <label htmlFor="choose-profile">Creator profile</label>
          <select
            id="choose-profile"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <ProfileForm key={profile?.id || 'demo'} profile={profile} demo={demo} />
      {limit > 1 && !demo && (
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 25, paddingTop: 20 }}>
          {adding ? (
            <form className="inline-form" onSubmit={add}>
              <input
                aria-label="New creator profile name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
                placeholder="New creator profile"
              />
              <Button disabled={busy}>Add</Button>
              <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </form>
          ) : (
            <Button
              variant="outline"
              disabled={profiles.length >= limit}
              onClick={() => setAdding(true)}
            >
              Add creator profile · {profiles.length}/{limit}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
