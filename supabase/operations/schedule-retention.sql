-- Hosted Supabase setup; intentionally separate from portable application migrations.
-- Named scheduling is idempotent. No API keys or application server are involved.
create extension if not exists pg_cron;
select cron.schedule(
  'heistsignal-retention-hourly',
  '17 * * * *',
  $$set statement_timeout = '120s'; select public.retain_youtube_data();$$
);
-- Inspect: select jobname, schedule, active from cron.job
-- where jobname = 'heistsignal-retention-hourly';
-- Rollback scheduling only: select cron.unschedule('heistsignal-retention-hourly');
-- Unscheduling does not restore expired data already removed by the retention policy.
