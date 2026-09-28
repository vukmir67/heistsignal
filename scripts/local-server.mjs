import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const require = createRequire(import.meta.url);
export async function startLocalServer(env = {}, { localOrigin = false } = {}) {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((resolve, reject) =>
    probe.close((error) => (error ? reject(error) : resolve())),
  );
  const child = spawn(
    process.execPath,
    [
      require.resolve('next/dist/bin/next'),
      'start',
      '--hostname',
      '127.0.0.1',
      '--port',
      String(port),
    ],
    {
      cwd: fileURLToPath(new URL('../', import.meta.url)),
      env: {
        ...process.env,
        NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || `http://127.0.0.1:${port}`,
        ...(process.platform === 'win32'
          ? { NODE_USE_SYSTEM_CA: process.env.NODE_USE_SYSTEM_CA ?? '1' }
          : {}),
        ...env,
        ...(localOrigin
          ? {
              APP_ORIGIN: `http://127.0.0.1:${port}`,
              NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
            }
          : {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  );
  // Consume output without forwarding auth URLs or provider payloads to logs.
  child.stderr.resume();
  const stop = async () => {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    child.kill();
    await exited;
  };
  const onSignal = () => {
    void stop();
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => finish(new Error('Local server did not become ready. Run npm run build first.')),
        30_000,
      );
      let output = '';
      function finish(error) {
        clearTimeout(timer);
        child.stdout.off('data', onData);
        child.off('exit', onExit);
        child.off('error', onError);
        if (error) reject(error);
        else resolve();
      }
      function onData(chunk) {
        output = (output + chunk.toString()).slice(-4000);
        if (output.includes('Ready in')) finish();
      }
      function onExit() {
        finish(new Error('Local server exited. Run npm run build first.'));
      }
      function onError() {
        finish(new Error('Could not start the local server.'));
      }
      child.stdout.on('data', onData);
      child.once('exit', onExit);
      child.once('error', onError);
    });
    child.stdout.resume();
    return {
      origin: `http://127.0.0.1:${port}`,
      stop: async () => {
        process.off('SIGINT', onSignal);
        process.off('SIGTERM', onSignal);
        await stop();
      },
    };
  } catch (error) {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    await stop();
    throw error;
  }
}
