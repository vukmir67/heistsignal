// Read-only source export; restoration is hard-coded to a new loopback-only cluster.
import { loadEnvFile } from 'node:process';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, readdir, rm, realpath } from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { randomBytes, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
import { encryptArchive, decryptArchive } from './backup-crypto.mjs';

const root = await realpath(process.cwd());
const backupRoot = path.join(root, '.ops', 'backups');
const drillRoot = path.join(root, '.ops', 'restore-drills');
const tools = path.join(root, '.ops', 'tools', 'postgresql', 'pgsql', 'bin');
const excluded = [
  'sessions',
  'refresh_tokens',
  'mfa_challenges',
  'mfa_amr_claims',
  'flow_state',
  'one_time_tokens',
];
const mode = process.argv[2];
if (
  !['create', 'verify', 'prune'].includes(mode) ||
  !process.argv.includes('--project=ksbszvrvgrajgufjuels')
) {
  throw new Error(
    'Use create|verify|prune --project=ksbszvrvgrajgufjuels from the canonical checkout.',
  );
}
if (process.platform !== 'win32') throw new Error('This backup uses Windows CurrentUser DPAPI.');
loadEnvFile(path.join(root, '.env.local'));
assert.equal(
  new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
  'ksbszvrvgrajgufjuels.supabase.co',
);
const sourceUrl = new URL(process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL);
sourceUrl.searchParams.set('sslmode', 'verify-full');
sourceUrl.searchParams.set('sslrootcert', path.join(root, 'supabase', 'prod-ca-2021.crt'));
const source = new pg.Client({
  connectionString: sourceUrl.toString(),
  connectionTimeoutMillis: 15000,
  query_timeout: 30000,
  application_name: 'heistsignal-backup-readonly',
  statement_timeout: 120000,
});
const sourceEnv = {
  ...process.env,
  PGHOST: sourceUrl.hostname,
  PGPORT: sourceUrl.port || '5432',
  PGDATABASE: decodeURIComponent(sourceUrl.pathname.slice(1)),
  PGUSER: decodeURIComponent(sourceUrl.username),
  PGPASSWORD: decodeURIComponent(sourceUrl.password),
  PGSSLMODE: 'verify-full',
  PGSSLROOTCERT: path.join(root, 'supabase', 'prod-ca-2021.crt'),
  PGCONNECT_TIMEOUT: '15',
  PGOPTIONS: '-c lock_timeout=5000 -c statement_timeout=120000',
};
let stage = 'startup',
  local,
  drill,
  started = false;
const quote = (value) => '"' + value.replaceAll('"', '""') + '"';
function run(executable, args = [], env = process.env, input, max = 64 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd: root,
      env,
      windowsHide: true,
      timeout: 180000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const chunks = [];
    let errorBytes = 0;
    let size = 0;
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > max) child.kill();
      else chunks.push(chunk);
    });
    child.stderr.on('data', (chunk) => {
      errorBytes += chunk.length;
    });
    child.on('error', () => reject(new Error('Could not start backup tool.')));
    // pg_ctl can leave inherited pipe handles open in its Windows server child.
    // Its -w exit status confirms startup; server logs already have a private file.
    child.on('exit', () => {
      if (path.basename(executable) === 'pg_ctl.exe') {
        child.stdout.destroy();
        child.stderr.destroy();
        child.stdin.destroy();
      }
    });
    child.on('close', (code) => {
      if (code !== 0 || size > max) {
        // PostgreSQL error bodies may contain personal records: persist aggregate metadata only.
        writeFile(
          path.join(backupRoot, 'tool-error.log'),
          JSON.stringify({
            tool: path.basename(executable),
            exitCode: code,
            stderrBytes: errorBytes,
            stage,
            at: new Date().toISOString(),
          }),
          { mode: 0o600 },
        )
          .catch(() => {})
          .finally(() => reject(new Error('Backup tool failed. See private tool-error.log.')));
      } else resolve(Buffer.concat(chunks));
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
async function protect(key, operation) {
  return Buffer.from(
    (
      await run(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          path.join(root, 'scripts', 'backup-key.ps1'),
          '-Operation',
          operation,
        ],
        process.env,
        key.toString('base64'),
        16384,
      )
    )
      .toString()
      .trim(),
    'base64',
  );
}
async function secureFolder(folder) {
  await mkdir(folder, { recursive: true });
  await run('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    path.join(root, 'scripts', 'backup-access.ps1'),
    '-Folder',
    folder,
  ]);
}
async function removeDrill() {
  if (!drill) return;
  const resolved = path.resolve(drill);
  assert.equal(path.dirname(resolved), drillRoot);
  assert.match(path.basename(resolved), /^drill-[0-9a-f-]{36}$/);
  await rm(resolved, { recursive: true, force: true, maxRetries: 15, retryDelay: 200 });
}
async function counts(client, tables) {
  const result = {};
  for (const table of tables)
    result[`${table.schema}.${table.name}`] = Number(
      (await client.query(`select count(*) as n from ${quote(table.schema)}.${quote(table.name)}`))
        .rows[0].n,
    );
  return result;
}
async function prune() {
  for (const name of await readdir(backupRoot)) {
    if (!/^backup-[0-9TZ-]+\.json$/.test(name)) continue;
    const file = path.join(backupRoot, name),
      envelope = JSON.parse(await readFile(file, 'utf8'));
    if (Date.parse(envelope.header.expiresAt) <= Date.now()) await rm(file);
  }
}
try {
  await secureFolder(backupRoot);
  await secureFolder(drillRoot);
  await prune();
  if (mode !== 'prune') {
    await source.connect();
    await source.query('set default_transaction_read_only=on');
  }
  if (mode === 'prune')
    console.log('PASS: expired backup pruning completed without database access.');
  else if (mode === 'create') {
    stage = 'consistent read-only source snapshot';
    await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const snapshot = (await source.query('select pg_export_snapshot() as id')).rows[0].id;
    const tables = (
      await source.query(
        "select n.nspname as schema,c.relname as name from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('auth','public') and c.relkind='r' order by 1,2",
      )
    ).rows.filter((t) => t.schema !== 'auth' || !excluded.includes(t.name));
    const roles = (
      await source.query(
        "select rolname from pg_roles where rolname not like 'pg_%' and rolname<>'postgres'",
      )
    ).rows.map((r) => r.rolname);
    const expiry = (
      await source.query(`select least(now()+interval '24 hours', min(stamp)+interval '29 days'-interval '1 hour') as expiry from (
      select captured_at stamp from public.video_snapshots union all select captured_at from public.topic_snapshots
      union all select updated_at from public.videos union all select updated_at from public.channels
      union all select updated_at from public.clustering_cache union all select created_at from public.signals
      union all select created_at from public.content_generations
      union all select (value #>> '{}')::timestamptz from public.signals s cross join lateral jsonb_path_query(s.analytics,'strict $.**.captured_at','{}',true) value
      union all select (value #>> '{}')::timestamptz from public.signals s cross join lateral jsonb_path_query(s.analytics,'strict $.**.updated_at','{}',true) value
      union all select (value #>> '{}')::timestamptz from public.content_generations s cross join lateral jsonb_path_query(s.input_context,'strict $.**.captured_at','{}',true) value
      union all select (value #>> '{}')::timestamptz from public.content_generations s cross join lateral jsonb_path_query(s.input_context,'strict $.**.updated_at','{}',true) value
    ) sources`)
    ).rows[0].expiry;
    assert.ok(
      expiry.getTime() > Date.now() + 60000,
      'Source retention leaves no usable backup window.',
    );
    const metadata = {
      format: 1,
      project: 'ksbszvrvgrajgufjuels',
      createdAt: new Date().toISOString(),
      expiresAt: expiry.toISOString(),
      tables,
      roles,
      counts: await counts(source, tables),
      excludedAuthData: excluded,
    };
    stage = 'native pg_dump to memory';
    const archive = await run(
      path.join(tools, 'pg_dump.exe'),
      [
        '--format=custom',
        '--compress=6',
        '--no-owner',
        '--schema=public',
        '--schema=auth',
        `--snapshot=${snapshot}`,
        ...excluded.map((name) => `--exclude-table-data=auth.${name}`),
      ],
      sourceEnv,
    );
    await source.query('COMMIT');
    stage = 'AES encryption and Windows user key protection';
    const key = randomBytes(32);
    try {
      const envelope = encryptArchive(archive, metadata, key);
      envelope.protectedKey = (await protect(key, 'protect')).toString('base64');
      await writeFile(
        path.join(
          backupRoot,
          `backup-${metadata.createdAt.replaceAll(':', '-').replace(/\.\d+Z$/, 'Z')}.json`,
        ),
        JSON.stringify(envelope),
        { flag: 'wx', mode: 0o600 },
      );
      console.log(
        `PASS: encrypted native backup (${archive.length} compressed bytes, ${tables.length} tables), expires ${metadata.expiresAt}`,
      );
    } finally {
      key.fill(0);
      archive.fill(0);
    }
  } else {
    stage = 'authenticated unexpired archive decryption';
    const candidates = (await readdir(backupRoot))
      .filter((n) => /^backup-[0-9TZ-]+\.json$/.test(n))
      .sort();
    assert.ok(candidates.length, 'No unexpired backup exists.');
    const envelope = JSON.parse(await readFile(path.join(backupRoot, candidates.at(-1)), 'utf8'));
    assert.equal(envelope.header.project, 'ksbszvrvgrajgufjuels');
    const key = await protect(Buffer.from(envelope.protectedKey, 'base64'), 'unprotect');
    let archive;
    try {
      archive = decryptArchive(envelope, key);
    } finally {
      key.fill(0);
    }
    stage = 'new loopback-only PostgreSQL cluster';
    drill = path.join(drillRoot, 'drill-' + randomUUID());
    await secureFolder(drill);
    const password = randomBytes(32).toString('hex'),
      passwordFile = path.join(drill, 'password');
    await writeFile(passwordFile, password, { mode: 0o600, flag: 'wx' });
    try {
      await run(path.join(tools, 'initdb.exe'), [
        '-D',
        path.join(drill, 'data'),
        '-U',
        'postgres',
        '--auth=scram-sha-256',
        '--encoding=UTF8',
        '--locale=C',
        `--pwfile=${passwordFile}`,
      ]);
    } finally {
      await rm(passwordFile, { force: true });
    }
    const listener = net.createServer();
    await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
    const port = listener.address().port;
    await new Promise((resolve) => listener.close(resolve));
    const localEnv = {
      ...process.env,
      PGHOST: '127.0.0.1',
      PGPORT: String(port),
      PGUSER: 'postgres',
      PGPASSWORD: password,
      PGDATABASE: 'restore_drill',
      PGSSLMODE: 'disable',
      PGCONNECT_TIMEOUT: '10',
    };
    await run(path.join(tools, 'pg_ctl.exe'), [
      '-D',
      path.join(drill, 'data'),
      '-l',
      path.join(drill, 'postgres.log'),
      '-w',
      'start',
      '-o',
      `-h 127.0.0.1 -p ${port}`,
    ]);
    started = true;
    local = new pg.Client({
      host: '127.0.0.1',
      port,
      user: 'postgres',
      password,
      database: 'postgres',
      connectionTimeoutMillis: 10000,
      query_timeout: 30000,
    });
    await local.connect();
    await local.query('create database restore_drill');
    await local.end();
    local = new pg.Client({
      host: '127.0.0.1',
      port,
      user: 'postgres',
      password,
      database: 'restore_drill',
      connectionTimeoutMillis: 10000,
      query_timeout: 30000,
    });
    await local.connect();
    for (const role of envelope.header.roles)
      await local.query(
        `create role ${quote(role)} nologin ${role === 'service_role' ? 'bypassrls' : ''}`,
      );
    await local.query(
      'drop schema public; create schema extensions; create extension pgcrypto with schema extensions; create extension "uuid-ossp" with schema extensions',
    );
    stage = 'native pg_restore and exact snapshot counts';
    try {
      await run(
        path.join(tools, 'pg_restore.exe'),
        ['--dbname=restore_drill', '--no-owner', '--exit-on-error'],
        localEnv,
        archive,
      );
    } finally {
      archive.fill(0);
    }
    assert.deepEqual(await counts(local, envelope.header.tables), envelope.header.counts);
    for (const name of excluded)
      assert.equal(
        Number((await local.query(`select count(*) as n from auth.${quote(name)}`)).rows[0].n),
        0,
      );
    console.log(
      `PASS: native isolated restore, ${envelope.header.tables.length} exact table counts, ephemeral sessions absent`,
    );
    stage = 'restored authorization boundaries';
    assert.equal(
      Number(
        (
          await local.query(
            "select count(*) as n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity",
          )
        ).rows[0].n,
      ),
      0,
    );
    const sensitive = [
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
      'expired_source_copy',
    ];
    for (const name of sensitive) {
      console.log(`Checking restored RPC protection: ${name}`);
      const rows = (
        await local.query(
          "select p.oid::regprocedure::text as signature,has_function_privilege('anon',p.oid,'execute') as anon,has_function_privilege('authenticated',p.oid,'execute') as authenticated from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=$1",
          [name],
        )
      ).rows;
      assert.ok(rows.length > 0, `Expected privileged function is missing: ${name}.`);
      for (const row of rows)
        assert.ok(!row.anon && !row.authenticated, `Unexpected browser execute grant: ${name}.`);
    }
    stage = 'restored deletion reconciliation';
    const active = (await source.query('select id from auth.users')).rows.map((r) => r.id);
    const ownedProfile = (
      await local.query(
        'select user_id,count(*) as n from public.profiles where user_id=any($1::uuid[]) group by user_id limit 1',
        [active],
      )
    ).rows[0];
    if (ownedProfile) {
      await local.query('begin');
      try {
        await local.query('set local role authenticated');
        await local.query("select set_config('request.jwt.claim.sub',$1,true)", [
          ownedProfile.user_id,
        ]);
        const visible = (await local.query('select user_id from public.profiles')).rows;
        assert.equal(visible.length, Number(ownedProfile.n));
        assert.ok(visible.every((row) => row.user_id === ownedProfile.user_id));
      } finally {
        await local.query('rollback');
      }
    }
    const synthetic = randomUUID();
    await local.query("insert into auth.users(id,email,raw_user_meta_data) values($1,$2,'{}')", [
      synthetic,
      `restore-drill-${synthetic}@example.test`,
    ]);
    await local.query('delete from auth.users where not(id=any($1::uuid[]))', [active]);
    assert.equal(
      Number(
        (await local.query('select count(*) n from auth.users where id=$1', [synthetic])).rows[0].n,
      ),
      0,
    );
    console.log(
      'PASS: restored RLS/privileged RPCs and post-backup account deletion reconciliation',
    );
    stage = 'expired nested source cleanup before restored access';
    await local.query(
      "update public.video_snapshots set captured_at=now()-interval '31 days' where id=(select min(id) from public.video_snapshots)",
    );
    await local.query(
      "update public.signals set analytics=jsonb_set(analytics,'{restore_drill}',jsonb_build_object('captured_at',now()-interval '31 days')) where id=(select id from public.signals limit 1)",
    );
    await local.query('select public.retain_youtube_data()');
    const expired = (
      await local.query(`select (select count(*) from public.video_snapshots where captured_at<now()-interval '29 days')+
      (select count(*) from public.topic_snapshots where captured_at<now()-interval '29 days')+
      (select count(*) from public.signals where created_at<now()-interval '29 days' or public.expired_source_copy(analytics,now()-interval '29 days'))+
      (select count(*) from public.content_generations where created_at<now()-interval '29 days' or public.expired_source_copy(input_context,now()-interval '29 days')) as n`)
    ).rows[0].n;
    assert.equal(Number(expired), 0);
    console.log('PASS: restored retention removes expired snapshots and nested source copies');
    await writeFile(
      path.join(backupRoot, 'last-restore-report.json'),
      JSON.stringify(
        {
          verifiedAt: new Date().toISOString(),
          backupCreatedAt: envelope.header.createdAt,
          backupExpiresAt: envelope.header.expiresAt,
          tables: envelope.header.tables.length,
          checks: [
            'authenticated decryption',
            'native PostgreSQL restore',
            'snapshot counts',
            'empty sessions',
            'RLS and privileged RPCs',
            'deletion reconciliation',
            'nested source expiry',
          ],
          isolated: true,
          productionWrites: 0,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
  }
} catch {
  console.error(
    `Backup operation failed at: ${stage}. No database records or credentials are logged.`,
  );
  process.exitCode = 1;
} finally {
  await local?.end().catch(() => {});
  await source.end().catch(() => {});
  if (started) {
    try {
      await run(path.join(tools, 'pg_ctl.exe'), [
        '-D',
        path.join(drill, 'data'),
        '-w',
        'stop',
        '-m',
        'fast',
      ]);
      started = false;
    } catch {
      console.error('Restore cluster could not stop; private files retained.');
      process.exitCode = 1;
    }
  }
  let drillRemoved = !drill;
  if (drill && !started)
    try {
      await removeDrill();
      drillRemoved = true;
    } catch {
      console.error('Restore files could not be removed; inspect the private drill folder.');
      process.exitCode = 1;
    }
  if (drillRemoved)
    console.log(
      'Cleanup: isolated restore is stopped/removed when successfully created; encrypted backup retained until expiry.',
    );
}
