import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { startLocalServer } from './local-server.mjs';
import { collectionDecision } from './collection-policy.mjs';

let server;
try {
  if (process.argv.slice(2).some((arg) => arg !== '--status'))
    throw new Error('Use data:collect with no arguments, or --status.');
  loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));
  if (process.env.HEISTSIGNAL_MODE !== 'live')
    throw new Error('Scheduled collection requires explicit live mode.');
  for (const key of [
    'CRON_SECRET',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'YOUTUBE_API_KEY',
  ])
    if (!process.env[key]?.trim()) throw new Error(`Missing ${key}.`);
  server = await startLocalServer({ AI_CLUSTERING_ENABLED: 'false' });
  const request = (kind) =>
    fetch(`${server.origin}/api/cron/ingest?kind=${kind}`, {
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
      redirect: 'error',
      signal: AbortSignal.timeout(300_000),
    });
  const statusResponse = await request('status');
  if (!statusResponse.ok)
    throw new Error(`Cannot read collection status (HTTP ${statusResponse.status}).`);
  const status = await statusResponse.json();
  const decision = collectionDecision(status);
  if (process.argv.includes('--status') || !decision.kind) {
    console.log(
      JSON.stringify({
        action: 'none',
        reason: decision.reason,
        due: decision.kind,
        latest: status.latest,
      }),
    );
  } else {
    const response = await request(decision.kind);
    if (!response.ok)
      throw new Error(
        `Collection failed (HTTP ${response.status}); inspect job status before retrying.`,
      );
    const body = await response.json();
    const summary = { kind: decision.kind };
    for (const key of ['topics', 'videos', 'discovered', 'search_calls', 'read_calls']) {
      if (!Number.isSafeInteger(body?.[key]) || body[key] < 0)
        throw new Error('Collection returned an incomplete summary.');
      summary[key] = body[key];
    }
    console.log(JSON.stringify(summary));
  }
} catch (error) {
  // A request that lost its response may have performed writes. Never retry here.
  const safe =
    error instanceof Error && !['TypeError', 'TimeoutError', 'AbortError'].includes(error.name)
      ? error.message
      : 'Collection outcome is uncertain; inspect job status before retrying.';
  console.error(safe);
  process.exitCode = 1;
} finally {
  await server?.stop();
}
