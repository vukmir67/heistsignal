import { loadEnvFile } from 'node:process';
import { pathToFileURL, fileURLToPath } from 'node:url';

export function refreshUrl(port = '3000') {
  if (!/^\d{1,5}$/.test(String(port)) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('Port must be a number from 1 to 65535.');
  }
  return `http://127.0.0.1:${Number(port)}/api/cron/ingest?kind=snapshots`;
}

export async function refreshData({ secret, port = '3000', fetchImpl = fetch }) {
  const url = refreshUrl(port);
  if (!secret || /[\r\n]/.test(secret))
    throw new Error('A valid CRON_SECRET is required in .env.local.');
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${secret}` },
      redirect: 'error',
      signal: AbortSignal.timeout(300_000),
    });
  } catch {
    throw new Error(
      'Local refresh could not complete. Check the server and job status before retrying; the job may still be running.',
    );
  }
  if (!response.ok) {
    const messages = {
      401: 'Refresh was not authorized. Check that the server uses the same CRON_SECRET.',
      409: 'Refresh is unavailable in demo mode or another ingestion job is running.',
      429: 'The provider quota is exhausted. Check job status before retrying.',
      503: 'A required service is unavailable. Check Development configuration.',
    };
    throw new Error(
      messages[response.status] ||
        `Refresh failed (HTTP ${response.status}). Check server logs and job status before retrying.`,
    );
  }
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('Refresh returned an invalid response. Check job status before retrying.');
  }
  const summary = {};
  for (const key of ['topics', 'videos', 'discovered', 'search_calls', 'read_calls']) {
    if (!Number.isSafeInteger(body?.[key]) || body[key] < 0) {
      throw new Error('Refresh returned an incomplete summary. Check job status before retrying.');
    }
    summary[key] = body[key];
  }
  return summary;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log(
      'Usage: npm run data:refresh -- [--port=3000] [--dry-run]\nRefreshes existing YouTube videos through the local Development server. No search calls or automatic retries. The existing ingestion pipeline also applies retention and recalculates topics.',
    );
    return;
  }
  if (
    args.some((arg) => arg !== '--dry-run' && !/^--port=\d+$/.test(arg)) ||
    args.filter((arg) => arg.startsWith('--port=')).length > 1
  ) {
    throw new Error('Unknown arguments. Use --help for supported options.');
  }
  const port = args.find((arg) => arg.startsWith('--port='))?.slice(7) ?? '3000';
  const url = refreshUrl(port);
  try {
    loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));
  } catch {
    throw new Error('Cannot load .env.local from the project directory.');
  }
  if (process.env.HEISTSIGNAL_MODE === 'demo')
    throw new Error('Live refresh is disabled in demo mode.');
  if (process.env.AI_CLUSTERING_ENABLED === 'true')
    throw new Error(
      'Local refresh requires AI_CLUSTERING_ENABLED=false to avoid paid AI clustering. Restart the server after changing configuration.',
    );
  const required = [
    'CRON_SECRET',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'YOUTUBE_API_KEY',
  ];
  if (required.some((key) => !process.env[key]))
    throw new Error(
      'Development ingestion configuration is incomplete. Check the required variables in README.md.',
    );
  if (args.includes('--dry-run')) {
    console.log(
      `Configuration present. Target: ${url}\nNo request sent. Start the server from this project with the same environment before refreshing.`,
    );
    return;
  }
  console.log(
    'Refreshing existing videos. This uses YouTube read quota and writes Development snapshots; allow up to five minutes.',
  );
  const summary = await refreshData({ secret: process.env.CRON_SECRET, port });
  console.log(
    `Refresh completed: ${summary.discovered} videos refreshed, ${summary.topics} topics recalculated, ${summary.search_calls} search calls, ${summary.read_calls} read calls.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
