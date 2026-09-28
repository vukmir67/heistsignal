import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const jar = new Map();
let checks = 0;
async function request(
  path,
  {
    body,
    method = body ? 'POST' : 'GET',
    origin = process.env.SMOKE_ORIGIN || base,
    cookies = true,
  } = {},
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      Origin: origin,
      ...(cookies && jar.size ? { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    redirect: 'manual',
  });
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';')[0];
    const index = pair.indexOf('=');
    jar.set(pair.slice(0, index), pair.slice(index + 1));
  }
  return response;
}
for (const path of [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/dashboard',
  '/radar',
  '/topics/police-ai',
  '/generate',
  '/competitors',
  '/watchlist',
  '/settings',
  '/billing',
  '/privacy',
  '/terms',
  '/cookies',
  '/refunds',
  '/security',
  '/.well-known/security.txt',
  '/robots.txt',
  '/sitemap.xml',
]) {
  const res = await request(path);
  assert.equal(res.status, 200, `${path} should render`);
  const html = await res.text();
  assert.ok(html.length > 0);
  if (path === '/') {
    const csp = res.headers.get('content-security-policy');
    assert.match(csp, /nonce-/);
    assert.match(csp, /strict-dynamic/);
    assert.ok(!csp.includes('unsafe-eval'));
    assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
    assert.match(html, /nonce="[^"]+"/);
    assert.match(res.headers.get('cache-control'), /no-store/);
    assert.match(res.headers.get('cache-control'), /no-transform/);
  }
  if (['/dashboard', '/radar', '/topics/police-ai'].includes(path))
    assert.ok(html.includes('DEMO DATA'), `${path} demo labeling`);
  checks++;
}
assert.equal((await request('/api/admin', { body: { action: 'recalculate' } })).status, 401);
checks++;
assert.equal((await request('/api/cron/ingest')).status, 401);
checks++;
assert.equal(
  (await request('/api/auth/mfa', { body: { action: 'enroll', password: 'test-only-password' } }))
    .status,
  401,
);
checks++;
const withoutOrigin = await fetch(base + '/api/watchlist', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ topic_id: 'demo-topic-0', tracked: true }),
});
assert.equal(withoutOrigin.status, 403);
assert.match(withoutOrigin.headers.get('cache-control'), /no-store/);
checks++;
assert.equal(
  (await request('/api/billing', { body: { action: 'checkout', plan: 'pro' } })).status,
  409,
);
checks++;
assert.equal((await request('/api/webhooks/paddle', { body: {} })).status, 409);
checks++;
const missing = await request('/topics/not-a-real-topic');
assert.ok([200, 404].includes(missing.status));
assert.ok((await missing.text()).includes('This signal'));
checks++;
assert.equal(
  (
    await request('/api/watchlist', {
      body: { topic_id: 'demo-topic-0', tracked: true },
      origin: 'https://untrusted.example',
    })
  ).status,
  403,
);
checks++;
assert.equal(
  (await request('/api/watchlist', { body: { topic_id: 'demo-topic-0', tracked: 'yes' } })).status,
  400,
);
checks++;
assert.equal(
  (await request('/api/watchlist', { body: { topic_id: 'demo-topic-0', tracked: true } })).status,
  200,
);
assert.ok(decodeURIComponent(jar.get('heist-demo')).includes('demo-topic-0'));
checks++;
assert.equal(
  (await request('/api/watchlist', { body: { topic_id: 'demo-topic-0', tracked: false } })).status,
  200,
);
assert.ok(!JSON.parse(decodeURIComponent(jar.get('heist-demo'))).watched.includes('demo-topic-0'));
checks++;
assert.equal(
  (await request('/api/competitors', { body: { action: 'add', channel: 'demo-channel-6' } }))
    .status,
  200,
);
assert.ok(JSON.parse(decodeURIComponent(jar.get('heist-demo'))).tracked.includes('demo-channel-6'));
checks++;
assert.equal(
  (await request('/api/competitors', { body: { action: 'remove', channel: 'demo-channel-6' } }))
    .status,
  200,
);
checks++;
assert.equal(
  (
    await request('/api/profile', {
      body: {
        name: 'Research profile',
        channel_url: '',
        subscriber_range: 'Not specified',
        content_type: 'Both',
        upload_frequency: 'Weekly',
        topics_of_interest: ['Police AI'],
        onboarding_completed: true,
      },
    })
  ).status,
  200,
);
checks++;
for (let i = 0; i < 3; i++) {
  const res = await request('/api/generate', {
    body: {
      topic_id: 'demo-topic-0',
      angle: 'Evidence-first analysis',
      format: 'Both',
      request_id: randomUUID(),
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.is_demo, true);
  assert.equal(data.model, 'demo-template');
  assert.equal(data.pack.alternative_titles.length, 5);
  assert.equal(data.remaining, 2 - i);
  checks++;
}
assert.equal(
  (
    await request('/api/generate', {
      body: {
        topic_id: 'demo-topic-0',
        angle: 'Another angle',
        format: 'Both',
        request_id: randomUUID(),
      },
    })
  ).status,
  429,
);
checks++;
const external = await request('/watchlist', { cookies: false });
assert.equal(external.status, 200);
checks++;
console.log(
  `Passed ${checks} HTTP checks: pages, persistent demo preferences, sample generation allowance, validation, origin checks, and protected endpoints.`,
);
