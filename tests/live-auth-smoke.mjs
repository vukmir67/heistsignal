// Explicit opt-in: creates and removes one temporary Development user. No email is sent.
import { loadEnvFile } from 'node:process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { startLocalServer } from '../scripts/local-server.mjs';

if (!process.argv.includes('--run'))
  throw new Error('Use npm run test:auth:live to opt into a temporary Development account test.');
loadEnvFile('.env.local');
assert.equal(process.env.HEISTSIGNAL_MODE, 'live');
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
const email = `heistsignal-test-${randomUUID()}@example.test`;
const password = randomUUID() + randomUUID();
const jar = new Map();
let createdId;
let server;
let stage = 'startup';
try {
  server = await startLocalServer({ RESEND_API_KEY: '', RESEND_FROM_EMAIL: '' });
  const request = async (path, body, origin = process.env.NEXT_PUBLIC_APP_URL || server.origin) => {
    const response = await fetch(server.origin + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'manual',
      headers: {
        origin,
        'content-type': 'application/json',
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    for (const header of response.headers.getSetCookie()) {
      const pair = header.split(';')[0];
      const index = pair.indexOf('=');
      if (!pair.slice(index + 1)) jar.delete(pair.slice(0, index));
      else jar.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  };
  stage = 'temporary unconfirmed account';
  const created = await admin.auth.admin.generateLink({ type: 'signup', email, password });
  assert.ifError(created.error);
  createdId = created.data.user.id;
  assert.ok(!created.data.user.email_confirmed_at);
  const profile = await admin.from('profiles').select('id').eq('user_id', createdId);
  assert.ifError(profile.error);
  assert.equal(profile.data.length, 1);
  console.log('PASS: unconfirmed signup creates profile; no email sent');
  stage = 'unconfirmed login rejected';
  assert.equal((await request('/api/auth', { action: 'login', email, password })).status, 400);
  assert.equal(jar.size, 0);
  console.log('PASS: unconfirmed account cannot log in');
  stage = 'confirmation creates session';
  const confirmation = await request(
    `/auth/callback?token_hash=${encodeURIComponent(created.data.properties.hashed_token)}&type=email`,
  );
  assert.equal(new URL(confirmation.headers.get('location')).pathname, '/onboarding');
  assert.ok(jar.size > 0);
  const confirmed = await admin.auth.admin.getUserById(createdId);
  assert.ifError(confirmed.error);
  assert.ok(confirmed.data.user.email_confirmed_at);
  assert.equal((await request('/onboarding')).status, 200);
  console.log('PASS: real confirmation verifies email, sets session and opens onboarding');
  stage = 'onboarding';
  assert.equal(
    (
      await request('/api/profile', {
        name: 'Temporary research test',
        channel_url: '',
        subscriber_range: 'Not specified',
        content_type: 'Both',
        upload_frequency: 'Weekly',
        topics_of_interest: ['Police AI'],
        onboarding_completed: true,
      })
    ).status,
    200,
  );
  const saved = await admin
    .from('profiles')
    .select('onboarding_completed')
    .eq('user_id', createdId)
    .single();
  assert.ifError(saved.error);
  assert.equal(saved.data.onboarding_completed, true);
  console.log('PASS: onboarding persists without sending welcome email');
  stage = 'dashboard and access protection';
  assert.equal((await request('/dashboard')).status, 200);
  assert.equal((await request('/api/admin', { action: 'recalculate' })).status, 403);
  assert.equal((await request('/api/profile', {}, 'https://untrusted.example')).status, 403);
  console.log('PASS: authenticated dashboard, admin and cross-origin protection');
  stage = 'logout';
  assert.equal((await request('/api/auth', { action: 'logout' })).status, 200);
  const anonymous = await request('/dashboard');
  assert.ok([303, 307, 308].includes(anonymous.status));
  assert.ok(anonymous.headers.get('location')?.includes('/login'));
  console.log('PASS: logout clears browser session and dashboard is protected');
  stage = 'password login after confirmation';
  assert.equal((await request('/api/auth', { action: 'login', email, password })).status, 200);
  assert.equal((await request('/dashboard')).status, 200);
  console.log('PASS: confirmed account can log back in');
  stage = 'reused confirmation token';
  const reused = await request(
    `/auth/callback?token_hash=${encodeURIComponent(created.data.properties.hashed_token)}&type=email`,
  );
  assert.ok(reused.headers.get('location')?.endsWith('/login?error=confirmation'));
  console.log('PASS: reused confirmation link has a recoverable failure');
} catch {
  console.error(`Live auth test failed at: ${stage}. No credentials or tokens logged.`);
  process.exitCode = 1;
} finally {
  if (createdId) {
    const removed = await admin.auth.admin.deleteUser(createdId);
    if (removed.error) {
      console.error('Temporary account cleanup failed; inspect Development users.');
      process.exitCode = 1;
    } else console.log('PASS: temporary test account removed');
  }
  await server?.stop();
}
