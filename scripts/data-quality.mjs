import { loadEnvFile } from 'node:process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

let db;
try {
  loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));
  if (process.env.HEISTSIGNAL_MODE !== 'live')
    throw new Error('Live Development configuration required.');
  const connection = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!connection) throw new Error('Database connection unavailable.');
  const url = new URL(connection);
  url.searchParams.set('sslmode', 'verify-full');
  url.searchParams.set(
    'sslrootcert',
    fileURLToPath(new URL('../supabase/prod-ca-2021.crt', import.meta.url)),
  );
  db = new pg.Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 15_000,
    statement_timeout: 30_000,
  });
  await db.connect();
  await db.query('BEGIN READ ONLY');
  const result = await db.query(
    await readFile(new URL('./data-quality.sql', import.meta.url), 'utf8'),
  );
  await db.query('COMMIT');
  console.log(JSON.stringify(result.rows[0].report, null, 2));
} catch {
  console.error(
    'Data-quality report unavailable. Check Development database connectivity; no data was changed.',
  );
  process.exitCode = 1;
} finally {
  await db?.end();
}
