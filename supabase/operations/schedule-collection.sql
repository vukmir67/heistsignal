-- Hosted Supabase only. Store the existing CRON_SECRET in Vault under
-- heistsignal_collector_secret before running. Never put its value in this file.
-- Runs the existing Render collector every two hours, independently of the PC.
-- Apply inside a transaction and deactivate before commit when preparing only.
create extension if not exists pg_net with schema extensions;
select cron.schedule('heistsignal-collection-two-hourly', '37 */2 * * *', $job$
do $run$
declare
  collector_secret text;
  collection_kind text;
begin
  -- Match the local scheduler's spacing and do not duplicate active work.
  if exists (
    select 1 from public.job_runs where job_type = 'ingestion'
      and (started_at > now() - interval '110 minutes'
        or (status = 'running' and started_at > now() - interval '15 minutes'))
  ) then return; end if;

  select decrypted_secret into strict collector_secret
    from vault.decrypted_secrets where name = 'heistsignal_collector_secret';
  if nullif(trim(collector_secret), '') is null then
    raise exception 'Collector credential is missing';
  end if;
  collection_kind := case when exists (
    select 1 from public.job_runs where job_type = 'ingestion'
      and status = 'success' and metadata->>'kind' = 'discovery'
      and finished_at > now() - interval '6 hours'
  ) then 'snapshots' else 'discovery' end;

  perform net.http_get(
    url := 'https://heistsignal.onrender.com/api/cron/ingest',
    params := jsonb_build_object('kind', collection_kind),
    headers := jsonb_build_object('Authorization', 'Bearer ' || collector_secret),
    timeout_milliseconds := 360000
  );
end;
$run$;
$job$);

-- cron success means dispatched, not collection completed. Check job_runs and
-- net._http_response status_code/timed_out without printing headers or secrets.
-- Pause: select cron.alter_job(jobid, active := false) from cron.job
--   where jobname = 'heistsignal-collection-two-hourly';
