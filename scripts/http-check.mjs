import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { startLocalServer } from './local-server.mjs';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
if (existsSync('.env.local')) loadEnvFile('.env.local');
const server = await startLocalServer({ HEISTSIGNAL_MODE: 'demo', AI_CLUSTERING_ENABLED: 'false' });
try {
  const child = spawn(process.execPath, ['tests/http-smoke.mjs'], {
    env: {
      ...process.env,
      SMOKE_URL: server.origin,
      SMOKE_ORIGIN: process.env.NEXT_PUBLIC_APP_URL || server.origin,
    },
    stdio: 'inherit',
    windowsHide: true,
  });
  const [code] = await once(child, 'exit');
  process.exitCode = code ?? 1;
} finally {
  await server.stop();
}
