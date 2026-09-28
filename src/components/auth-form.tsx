'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
export function AuthForm({
  signup = false,
  demo,
  initialMessage = '',
}: {
  signup?: boolean;
  demo: boolean;
  initialMessage?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: signup ? 'signup' : 'login',
          email: form.get('email'),
          password: form.get('password'),
          ...(signup ? { accepted_policies: form.get('accepted_policies') === 'on' } : {}),
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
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
      <div className="eyebrow">YOUR RESEARCH SPACE</div>
      <h2 style={{ marginTop: 15 }}>{signup ? 'Create your workspace.' : 'Welcome back.'}</h2>
      <p>
        {signup
          ? 'Find your first signal. Start with a free account.'
          : 'Sign in to pick up your research.'}
      </p>
      {demo && (
        <div className="notice">
          Account services are not connected in this demo. Explore the sample workspace below.
        </div>
      )}
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@yourchannel.com"
            required
            maxLength={254}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            minLength={10}
            maxLength={128}
            placeholder="At least 10 characters"
            required
          />
        </div>
        {signup && (
          <label className="policy-acceptance">
            <input name="accepted_policies" type="checkbox" required />
            <span>
              I am 18 or older and agree to the <Link href="/terms">Terms</Link> and{' '}
              <Link href="/privacy">Privacy Notice</Link>, including the use of YouTube API
              Services. This does not subscribe me to marketing.
            </span>
          </label>
        )}
        {message && (
          <div role="status" className="notice">
            {message}
          </div>
        )}
        <Button type="submit" disabled={busy || demo}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {signup ? 'Create account' : 'Log in'}
          <ArrowUpRight size={16} />
        </Button>
      </form>
      {!signup && (
        <p className="auth-switch">
          <Link href="/forgot-password">Forgot your password?</Link>
        </p>
      )}
      {demo && (
        <>
          <div className="auth-divider">or explore first</div>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              Open {demo ? 'demo' : 'your'} workspace <ArrowUpRight size={16} />
            </Link>
          </Button>
        </>
      )}
      <p className="auth-switch">
        {signup ? 'Already have an account?' : 'New to HeistSignal?'}{' '}
        <Link href={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
      </p>
      <p style={{ fontSize: 11, textAlign: 'center', marginTop: 20 }}>
        Read our <Link href="/terms">Terms</Link>, <Link href="/privacy">Privacy Notice</Link> and{' '}
        <Link href="/cookies">Cookie Notice</Link>.
      </p>
    </div>
  );
}
