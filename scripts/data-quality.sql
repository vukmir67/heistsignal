-- Read-only aggregate report. No account, email, token or source-title data.
with observations as (
  select s.video_id, s.captured_at
  from public.video_snapshots s join public.videos v on v.id=s.video_id
  where not s.is_demo and not v.is_demo and s.captured_at <= now()
), waves as (
  select captured_at, count(*) as videos from observations group by captured_at
), gaps as (
  select captured_at, lag(captured_at) over(order by captured_at) as previous
  from waves
), recent_gaps as (
  -- Count only the part of a gap inside the reporting window, including current staleness.
  select extract(epoch from captured_at-greatest(previous,now()-interval '72 hours'))/3600 as hours
  from gaps where previous is not null and captured_at>=now()-interval '72 hours'
  union all
  select extract(epoch from now()-greatest(max(captured_at),now()-interval '72 hours'))/3600
  from waves having count(*)>0
), coverage as (
  select v.id, count(o.video_id) as samples, max(o.captured_at) as latest
  from public.videos v left join observations o on o.video_id=v.id
  where not v.is_demo and v.published_at between now()-interval '7 days' and now()
  group by v.id
), latest_signals as (
  select distinct on (topic_id) topic_id, opportunity_score, created_at
  from public.signals where not is_demo order by topic_id,created_at desc
)
select jsonb_build_object(
  'generated_at', now(),
  'history', jsonb_build_object(
    'waves', (select count(*) from waves),
    'first', (select min(captured_at) from waves),
    'latest', (select max(captured_at) from waves),
    'span_hours', (select extract(epoch from max(captured_at)-min(captured_at))/3600 from waves),
    'latest_age_hours', (select extract(epoch from now()-max(captured_at))/3600 from waves),
    'largest_gap_last_72h', (select max(hours) from recent_gaps)
  ),
  'recent_video_coverage', jsonb_build_object(
    'total', (select count(*) from coverage),
    'no_samples', (select count(*) from coverage where samples=0),
    'one_sample', (select count(*) from coverage where samples=1),
    'two_samples', (select count(*) from coverage where samples=2),
    'three_plus_samples', (select count(*) from coverage where samples>=3),
    'stale_over_6h', (select count(*) from coverage where latest is null or latest<now()-interval '6 hours')
  ),
  'signals', jsonb_build_object(
    'topics', (select count(*) from latest_signals),
    'min_score', (select min(opportunity_score) from latest_signals),
    'max_score', (select max(opportunity_score) from latest_signals),
    'stale_over_12h', (select count(*) from latest_signals where created_at<now()-interval '12 hours')
  ),
  'jobs_last_72h', (select coalesce(jsonb_object_agg(status, total), '{}'::jsonb) from (
    select status,count(*) as total from public.job_runs
    where job_type='ingestion' and started_at>=now()-interval '72 hours' group by status
  ) j),
  'interpretation', 'Coverage and collection health only. This report does not establish predictive accuracy.'
) as report;
