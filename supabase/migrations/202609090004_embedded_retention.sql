-- Copies of source data do not acquire a new retention window when wrapped in JSON.
-- Publication dates are intentionally not retention timestamps.
create or replace function public.expired_source_copy(payload jsonb, cutoff timestamptz)
returns boolean language plpgsql stable set search_path=public as $$
declare stamp jsonb; observed timestamptz;
begin
  for stamp in
    select value from jsonb_path_query(payload, 'strict $.**.captured_at', '{}'::jsonb, true) value
    union all
    select value from jsonb_path_query(payload, 'strict $.**.updated_at', '{}'::jsonb, true) value
  loop
    if jsonb_typeof(stamp) <> 'string' then return true; end if;
    begin
      observed := (stamp #>> '{}')::timestamptz;
    exception when invalid_datetime_format or datetime_field_overflow then
      return true;
    end;
    if not isfinite(observed) or observed < cutoff then return true; end if;
  end loop;
  return false;
end $$;
revoke all on function public.expired_source_copy(jsonb,timestamptz) from public,anon,authenticated;

create or replace function public.retain_youtube_data() returns void language plpgsql security definer set search_path=public as $$ begin
 delete from video_snapshots where captured_at<now()-interval '29 days';
 delete from topic_snapshots where captured_at<now()-interval '29 days';
 delete from signals where created_at<now()-interval '29 days'
   or public.expired_source_copy(analytics, now()-interval '29 days');
 delete from videos where updated_at<now()-interval '29 days';
 delete from channels where updated_at<now()-interval '29 days' and not exists(select 1 from videos where channel_id=channels.id);
 delete from clustering_cache where updated_at<now()-interval '29 days';
 delete from content_generations where created_at<now()-interval '29 days'
   or public.expired_source_copy(input_context, now()-interval '29 days');
 delete from daily_signal_access where day<current_date-29;
 delete from generation_reservations where created_at<now()-interval '65 days';
end $$;
