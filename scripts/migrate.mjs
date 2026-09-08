import { loadEnvFile } from 'node:process';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import pg from 'pg';

loadEnvFile('.env.local');
const connectionString = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!connectionString) throw new Error('Database connection is not configured.');
const databaseUrl = new URL(connectionString);
databaseUrl.searchParams.set('sslmode', 'verify-full');
databaseUrl.searchParams.set('sslrootcert', 'supabase/prod-ca-2021.crt');
const db = new pg.Client({
  connectionString: databaseUrl.toString(),
  connectionTimeoutMillis: 15000,
});
try {
  await db.connect();
  await db.query('BEGIN');
  await db.query("SELECT pg_advisory_xact_lock(hashtext('heistsignal_migrations'))");
  await db.query('CREATE SCHEMA IF NOT EXISTS heistsignal_ops');
  await db.query(
    'CREATE TABLE IF NOT EXISTS heistsignal_ops.migrations (name text primary key, checksum text not null, applied_at timestamptz not null default now())',
  );
  for (const name of (await readdir('supabase/migrations'))
    .filter((n) => n.endsWith('.sql'))
    .sort()) {
    const sql = await readFile(`supabase/migrations/${name}`, 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const prior = await db.query('SELECT checksum FROM heistsignal_ops.migrations WHERE name=$1', [
      name,
    ]);
    if (prior.rows.length) {
      if (prior.rows[0].checksum !== checksum) throw new Error(`Changed migration: ${name}`);
      console.log(`Already applied: ${name}`);
      continue;
    }
    await db.query(sql);
    await db.query('INSERT INTO heistsignal_ops.migrations(name, checksum) VALUES($1,$2)', [
      name,
      checksum,
    ]);
    console.log(`Applied: ${name}`);
  }
  await db.query('COMMIT');
  const check = await db.query(
    "SELECT count(*)::int AS tables, count(*) FILTER (WHERE relrowsecurity)::int AS protected FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r'",
  );
  console.log('Public table access protection:', check.rows[0]);
} catch (error) {
  await db.query('ROLLBACK').catch(() => {});
  console.error('Migration failed:', error.code || error.name);
  process.exitCode = 1;
} finally {
  await db.end();
}
