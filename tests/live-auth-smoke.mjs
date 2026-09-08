import { loadEnvFile } from 'node:process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

loadEnvFile('.env.local');
assert.equal(process.env.HEISTSIGNAL_MODE, 'live');
const origin = 'http://127.0.0.1:3000';
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
const email = `heistsignal-test-${randomUUID()}@example.test`;
const password = randomUUID() + randomUUID();
let createdId;
try {
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(created.error);
  createdId = created.data.user.id;
  const profile = await admin.from('profiles').select('id').eq('user_id', createdId);
  assert.ifError(profile.error);
  assert.equal(profile.data.length, 1);
  console.log('PASS: signup database trigger creates profile');
  const login = await fetch(`${origin}/api/auth`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'login', email, password }),
  });
  assert.equal(login.status, 200);
  const cookies = login.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  assert.ok(cookies);
  console.log('PASS: real password login issues session cookies');
  const dashboard = await fetch(`${origin}/dashboard`, {
    headers: { cookie: cookies },
    redirect: 'manual',
  });
  assert.equal(dashboard.status, 200);
  console.log('PASS: authenticated dashboard renders');
  const anonymous = await fetch(`${origin}/dashboard`, { redirect: 'manual' });
  assert.ok([303, 307, 308].includes(anonymous.status));
  assert.ok(anonymous.headers.get('location')?.includes('/login'));
  console.log('PASS: anonymous dashboard redirects to login');
  const logout = await fetch(`${origin}/api/auth`, {
    method: 'POST',
    headers: { origin, cookie: cookies, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'logout' }),
  });
  assert.equal(logout.status, 200);
  console.log('PASS: logout');
} catch (error) {
  console.error('Live auth test failed:', error.code || error.name);
  process.exitCode = 1;
} finally {
  if (createdId) {
    const removed = await admin.auth.admin.deleteUser(createdId);
    if (removed.error) {
      console.error('Test account cleanup failed');
      process.exitCode = 1;
    } else console.log('PASS: temporary test account removed');
  }
}
