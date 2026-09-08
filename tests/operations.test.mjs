import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refreshData, refreshUrl } from '../scripts/refresh-data.mjs';

test('refresh rejects non-local target injection and invalid ports', () => {
  for (const port of ['https://example.com', '3000@evil.test', '0', '65536', '-1', '3.5']) {
    assert.throws(() => refreshUrl(port));
  }
  assert.equal(refreshUrl('3002'), 'http://127.0.0.1:3002/api/cron/ingest?kind=snapshots');
});
test('refresh authenticates locally, refuses redirects and returns only numeric summary', async () => {
  let calls = 0;
  const result = await refreshData({
    secret: 'test-only-secret',
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(url, refreshUrl());
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Authorization, 'Bearer test-only-secret');
      return Response.json({
        topics: 10,
        videos: 20,
        discovered: 20,
        search_calls: 0,
        read_calls: 2,
        debug: 'do-not-display',
      });
    },
  });
  assert.equal(calls, 1);
  assert.deepEqual(result, {
    topics: 10,
    videos: 20,
    discovered: 20,
    search_calls: 0,
    read_calls: 2,
  });
});
test('an uncertain network outcome is not retried or printed verbatim', async () => {
  let calls = 0;
  await assert.rejects(
    refreshData({
      secret: 'test-only-secret',
      fetchImpl: async () => {
        calls++;
        throw new Error('sensitive provider payload');
      },
    }),
    (error) =>
      error.message.includes('may still be running') && !error.message.includes('sensitive'),
  );
  assert.equal(calls, 1);
});
test('HTTP errors do not expose response bodies', async () => {
  await assert.rejects(
    refreshData({
      secret: 'test-only-secret',
      fetchImpl: async () => new Response('sensitive payload', { status: 401 }),
    }),
    /not authorized/,
  );
});
test('missing authentication never sends a request', async () => {
  await assert.rejects(
    refreshData({
      secret: '',
      fetchImpl: async () => {
        assert.fail('No request expected');
      },
    }),
    /CRON_SECRET/,
  );
});
test('successful HTTP status still requires a valid job summary', async () => {
  for (const body of [{}, { topics: '10' }, null]) {
    await assert.rejects(
      refreshData({ secret: 'test-only-secret', fetchImpl: async () => Response.json(body) }),
      /incomplete summary/,
    );
  }
});
