// Explicit, bounded provider test: one disposable account, loopback-only admin allowlist, no email.
import { loadEnvFile } from 'node:process';
import { randomUUID, createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { startLocalServer } from '../scripts/local-server.mjs';

if (!process.argv.includes('--run'))
  throw new Error('Explicit --run and --project=<ref> are required.');
loadEnvFile('.env.local');
const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
assert.ok(
  process.argv.includes(`--project=${ref}`),
  'Explicit target project must match the configured provider.',
);
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const email = `heistsignal-mfa-test-${randomUUID()}@example.test`;
const password = randomUUID() + randomUUID();
const jar = new Map();
let id,
  server,
  stage = 'startup';
function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '').toUpperCase()]
    .map((c) => {
      const value = alphabet.indexOf(c);
      assert.ok(value >= 0);
      return value.toString(2).padStart(5, '0');
    })
    .join('');
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac('sha1', key).update(counter).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}
async function assertMfaRedirect(response) {
  // Next can stream a 200 response before emitting its client/meta redirect.
  if (response.status === 307) assert.match(response.headers.get('location'), /\/mfa$/);
  else {
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<meta[^>]+http-equiv="refresh"[^>]+url=\/mfa/);
    assert.ok(!html.includes('Scoring weights'));
  }
}
try {
  stage = 'create disposable confirmed account';
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      purpose: 'heistsignal-security-smoke',
      accepted_policies: true,
      terms_version: '2026-09-28.1',
      privacy_version: '2026-09-28.1',
    },
  });
  if (created.error)
    console.error(
      `Provider creation error code: ${created.error.code}; status: ${created.error.status}`,
    );
  assert.ifError(created.error);
  id = created.data.user.id;
  server = await startLocalServer(
    { HEISTSIGNAL_MODE: 'live', ADMIN_EMAILS: email, RESEND_API_KEY: '', RESEND_FROM_EMAIL: '' },
    { localOrigin: true },
  );
  const request = async (path, body) => {
    const response = await fetch(server.origin + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'manual',
      headers: {
        origin: server.origin,
        'content-type': 'application/json',
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    console.log(`CHECK: ${path} returned ${response.status}`);
    for (const header of response.headers.getSetCookie()) {
      const pair = header.split(';')[0],
        index = pair.indexOf('='),
        name = pair.slice(0, index),
        value = pair.slice(index + 1);
      if (value) jar.set(name, value);
      else jar.delete(name);
      if (value && name.startsWith('sb-')) {
        assert.match(header, /HttpOnly/i);
        assert.match(header, /Secure/i);
        assert.match(header, /SameSite=Lax/i);
      }
    }
    return response;
  };
  stage = 'login and AAL1 admin denial';
  assert.equal((await request('/api/auth', { action: 'login', email, password })).status, 200);
  assert.ok(jar.size);
  stage = 'AAL1 admin redirect';
  await assertMfaRedirect(await request('/admin'));
  stage = 'MFA page and admin action denial';
  assert.equal((await request('/mfa')).status, 200);
  assert.equal((await request('/api/admin', {})).status, 403);
  stage = 'immutable signup acceptance evidence';
  const acceptance = await admin
    .from('policy_acceptances')
    .select('terms_version,privacy_version')
    .eq('user_id', id)
    .single();
  assert.ifError(acceptance.error);
  assert.equal(acceptance.data.terms_version, '2026-09-28.1');
  console.log(
    'PASS: confirmed login, secure HttpOnly cookies, consent evidence and AAL1 admin denial',
  );
  stage = 'enrollment requires current password';
  assert.equal(
    (await request('/api/auth/mfa', { action: 'enroll', password: 'incorrect-' + randomUUID() }))
      .status,
    401,
  );
  const enrolled = await request('/api/auth/mfa', { action: 'enroll', password });
  assert.equal(enrolled.status, 200);
  const setup = await enrolled.json();
  assert.ok(setup.secret);
  assert.ok(setup.factor_id);
  console.log('PASS: password-gated provider TOTP enrollment');
  stage = 'reject wrong authenticator code';
  const incorrect = String((Number(totp(setup.secret)) + 1) % 1000000).padStart(6, '0');
  assert.equal(
    (
      await request('/api/auth/mfa', {
        action: 'verify',
        factor_id: setup.factor_id,
        code: incorrect,
      })
    ).status,
    400,
  );
  stage = 'verify real TOTP and access AAL2 admin';
  assert.equal(
    (
      await request('/api/auth/mfa', {
        action: 'verify',
        factor_id: setup.factor_id,
        code: totp(setup.secret),
      })
    ).status,
    200,
  );
  assert.equal((await request('/admin')).status, 200);
  assert.equal((await request('/api/admin', {})).status, 400); // Authorization succeeds; invalid input cannot mutate admin state.
  assert.equal((await request('/api/auth/mfa', { action: 'enroll', password })).status, 409);
  console.log(
    'PASS: invalid code denial, provider AAL2 session and existing-factor replacement denial',
  );
  stage = 'password re-login must not bypass verified factor';
  assert.equal((await request('/api/auth', { action: 'logout' })).status, 200);
  assert.equal((await request('/api/auth', { action: 'login', email, password })).status, 200);
  await assertMfaRedirect(await request('/admin'));
  const verifyPage = await request('/mfa');
  assert.equal(verifyPage.status, 200);
  assert.match(await verifyPage.text(), /Six-digit code/);
  console.log('PASS: re-login resets assurance and requires the existing authenticator');
} catch {
  console.error(
    `Provider MFA test failed at: ${stage}. Credentials, factors and tokens are not logged.`,
  );
  process.exitCode = 1;
} finally {
  await server?.stop();
  if (id) {
    const existing = await admin.auth.admin.getUserById(id);
    if (
      existing.error ||
      existing.data.user.email !== email ||
      existing.data.user.user_metadata.purpose !== 'heistsignal-security-smoke'
    ) {
      console.error('Disposable-account identity verification failed; cleanup was not attempted.');
      process.exitCode = 1;
    } else {
      const removed = await admin.auth.admin.deleteUser(id);
      if (removed.error) {
        console.error('Disposable-account cleanup failed.');
        process.exitCode = 1;
      } else {
        const rows = await admin.from('policy_acceptances').select('user_id').eq('user_id', id);
        assert.ifError(rows.error);
        assert.equal(rows.data.length, 0);
        console.log('PASS: exact disposable account/factor removed and policy evidence cascaded');
      }
    }
  }
}
