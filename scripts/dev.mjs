import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const child = spawn(
  process.execPath,
  [
    require.resolve('next/dist/bin/next'),
    'dev',
    '--hostname',
    '127.0.0.1',
    ...process.argv.slice(2),
  ],
  {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(process.platform === 'win32'
        ? { NODE_USE_SYSTEM_CA: process.env.NODE_USE_SYSTEM_CA ?? '1' }
        : {}),
    },
  },
);
child.on('error', () => {
  console.error('Could not start Next.js. Check Node.js and installed dependencies.');
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    child.kill(signal);
  });
}
