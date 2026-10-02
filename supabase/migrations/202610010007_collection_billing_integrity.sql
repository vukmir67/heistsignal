-- A collected video has one current classification. Keep the strongest existing
-- assignment while removing links left behind by earlier title changes.
delete from public.topic_videos tv
where exists (
  select 1 from public.topic_videos other
  where other.video_id = tv.video_id
    and (
      other.relevance_score > tv.relevance_score
      or (other.relevance_score = tv.relevance_score and other.topic_id < tv.topic_id)
    )
);
create unique index topic_videos_one_topic_per_video on public.topic_videos(video_id);

-- Subscription events establish entitlements, but only the originating paid
-- transaction may complete a checkout. A customer may have multiple attempts.
create or replace function public.sync_subscription(
  p_event text, p_type text, p_occurred timestamptz, p_user uuid,
  p_customer text, p_subscription text, p_plan text, p_status text,
  p_period timestamptz, p_cancel boolean
) returns boolean language plpgsql security definer set search_path=public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text,2));
  if exists(select 1 from webhook_events where event_id=p_event) then return false; end if;
  if p_occurred >= coalesce((select event_occurred_at from subscriptions where user_id=p_user),'-infinity'::timestamptz) then
    insert into subscriptions(user_id,provider_customer_id,provider_subscription_id,plan,status,current_period_end,cancel_at_period_end,event_occurred_at)
    values(p_user,p_customer,p_subscription,p_plan,p_status,p_period,p_cancel,p_occurred)
    on conflict(user_id) do update set provider_customer_id=excluded.provider_customer_id,
      provider_subscription_id=excluded.provider_subscription_id,plan=excluded.plan,
      status=excluded.status,current_period_end=excluded.current_period_end,
      cancel_at_period_end=excluded.cancel_at_period_end,
      event_occurred_at=excluded.event_occurred_at,updated_at=now();
    insert into usage_events(user_id,event_type,metadata)
    values(p_user,case when p_status='canceled' then 'subscription_cancelled'
      when p_type='subscription.created' then 'subscription_started'
      else 'subscription_updated' end,jsonb_build_object('event_id',p_event,'plan',p_plan));
  end if;
  insert into webhook_events(event_id,event_type,occurred_at) values(p_event,p_type,p_occurred);
  return true;
end $$;

create or replace function public.complete_paid_checkout(
  p_user uuid, p_customer text, p_transaction text
) returns boolean language plpgsql security definer set search_path=public as $$
declare completed_id uuid;
begin
  update billing_checkouts set completed=true
  where user_id=p_user and customer_id=p_customer and transaction_id=p_transaction
  returning id into completed_id;
  return completed_id is not null;
end $$;
revoke all on function public.complete_paid_checkout(uuid,text,text) from public,anon,authenticated;
grant execute on function public.complete_paid_checkout(uuid,text,text) to service_role;

-- PostgREST needs the new video_id conflict target in its schema cache.
notify pgrst, 'reload schema';
