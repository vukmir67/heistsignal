import { loadEnvFile } from 'node:process';
import pg from 'pg';
loadEnvFile('.env.local');
const connection = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!connection) throw new Error('Database audit connection is not configured.');
const url = new URL(connection);
url.searchParams.set('sslmode', 'verify-full');
url.searchParams.set('sslrootcert', 'supabase/prod-ca-2021.crt');
const db = new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 15000 });
try {
  await db.connect();
  await db.query('BEGIN READ ONLY');
  await db.query("SET LOCAL statement_timeout='15s'");
  const tables = await db.query(
    "select count(*)::int as tables, count(*) filter(where not relrowsecurity)::int as without_rls from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'",
  );
  const functions = await db.query(
    "select count(*)::int as privileged_functions,count(*) filter(where has_function_privilege('anon',p.oid,'EXECUTE') or has_function_privilege('authenticated',p.oid,'EXECUTE'))::int as browser_executable from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=any($1)",
    [
      [
        'reserve_generation',
        'add_competitor',
        'reserve_founding',
        'sync_subscription',
        'complete_paid_checkout',
        'latest_signals',
        'retain_youtube_data',
        'complete_generation',
        'create_creator_profile',
        'daily_topics',
        'consume_request_limit',
        'record_signup_acceptance',
      ],
    ],
  );
  const policies = await db.query(
    "select count(*) filter(where tablename='profiles' and cmd in ('UPDATE','ALL'))::int as direct_profile_write_policies from pg_policies where schemaname='public'",
  );
  const migrations = await db.query(
    "select to_regclass('public.request_limit_buckets') is not null as limits_installed,to_regclass('public.policy_acceptances') is not null as acceptance_installed",
  );
  const expired = await db.query(
    "select (select count(*) from public.video_snapshots where captured_at < now()-interval '29 days')::int as source_snapshots,(select count(*) from public.signals where created_at < now()-interval '29 days' or public.expired_source_copy(analytics,now()-interval '29 days'))::int as signals,(select count(*) from public.content_generations where created_at < now()-interval '29 days' or public.expired_source_copy(input_context,now()-interval '29 days'))::int as generations",
  );
  console.log(
    JSON.stringify(
      {
        tables: tables.rows[0],
        functions: functions.rows[0],
        policies: policies.rows[0],
        migration: migrations.rows[0],
        expired: expired.rows[0],
      },
      null,
      2,
    ),
  );
  await db.query('ROLLBACK');
} catch (error) {
  console.error('Database security audit failed:', error.code || error.name);
  process.exitCode = 1;
} finally {
  await db.end();
}
