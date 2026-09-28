'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Button } from './ui/button';
export function AdminMfa({ factors }: { factors: string[] }) {
  const [factor, setFactor] = useState(factors[0] || '');
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          factor
            ? { action: 'verify', factor_id: factor, code: values.get('code') }
            : { action: 'enroll', password: values.get('password') },
        ),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Verification failed.');
      form.reset();
      if (result.redirect) window.location.assign(result.redirect);
      else {
        setFactor(result.factor_id);
        setSetup({ qr: result.qr, secret: result.secret });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Administrator verification</h1>
      <p>Administrator tools require a verified authenticator code in addition to your password.</p>
      {setup && (
        <div className="panel" style={{ padding: 24, margin: '24px 0' }}>
          <p>
            Scan this code with your authenticator app or enter the setup key. Keep the key private;
            it is shown only during setup.
          </p>
          {/* Provider SVG is an image, never inserted as executable HTML. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              setup.qr.startsWith('data:')
                ? setup.qr
                : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.qr)}`
            }
            width={220}
            height={220}
            alt="Authenticator setup QR code"
          />
          <p style={{ overflowWrap: 'anywhere' }}>
            <code>{setup.secret}</code>
          </p>
        </div>
      )}
      <form onSubmit={submit}>
        {factors.length > 1 && (
          <div className="field">
            <label htmlFor="factor">Authenticator</label>
            <select id="factor" value={factor} onChange={(e) => setFactor(e.target.value)}>
              {factors.map((id, i) => (
                <option key={id} value={id}>
                  Authenticator {i + 1}
                </option>
              ))}
            </select>
          </div>
        )}
        {factor ? (
          <div className="field">
            <label htmlFor="mfa-code">Six-digit code</label>
            <input
              id="mfa-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              required
            />
          </div>
        ) : (
          <div className="field">
            <label htmlFor="mfa-password">
              Confirm your current password to set up an authenticator
            </label>
            <input
              id="mfa-password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
            />
          </div>
        )}
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? 'Verifying…' : factor ? 'Verify authenticator' : 'Set up authenticator'}
        </Button>
      </form>
      <p>
        If you lose the authenticator, contact the operator for identity-verified recovery. Password
        reset alone does not remove MFA.
      </p>
      <Link href="/dashboard">Back to workspace</Link>
    </>
  );
}
