'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from './ui/button';

export function PasswordRecoveryForm({ reset = false, demo }: { reset?: boolean; demo: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (reset && form.get('password') !== form.get('confirm')) {
      setMessage('The passwords do not match.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          reset
            ? { action: 'update', password: form.get('password') }
            : { action: 'request', email: form.get('email') },
        ),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Please try again.');
      if (result.redirect) window.location.assign(result.redirect);
      else setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-form">
      <div className="eyebrow">ACCOUNT RECOVERY</div>
      <h2 style={{ marginTop: 15 }}>
        {reset ? 'Choose a new password.' : 'Forgot your password?'}
      </h2>
      <p>
        {reset
          ? 'Your reset link grants ten minutes to update your password. Use at least 10 characters.'
          : 'Enter your account email. We will send a one-time reset link. Open it in this browser.'}
      </p>
      {demo && <div className="notice">Password recovery is not connected in this demo.</div>}
      <form onSubmit={submit}>
        {reset ? (
          <>
            <div className="field">
              <label htmlFor="password">New password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="confirm">Confirm new password</label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                required
              />
            </div>
          </>
        ) : (
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
            />
          </div>
        )}
        {message && (
          <div role="status" className="notice">
            {message}
          </div>
        )}
        <Button type="submit" disabled={busy || demo}>
          {busy && <Loader2 size={16} className="animate-spin" />}
          {reset ? 'Save new password' : 'Send reset link'}
        </Button>
      </form>
      <p className="auth-switch">
        <Link href="/login">Back to login</Link>
      </p>
      {reset && (
        <p className="auth-switch">
          <Link href="/forgot-password">Request a new reset link</Link>
        </p>
      )}
    </div>
  );
}
