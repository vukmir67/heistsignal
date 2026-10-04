-- Associate, synchronize and complete a paid checkout in one transaction.
-- The customer/subscription checks run under the same lock as entitlement writes.
create or replace function public.apply_subscription_event(
  p_event text, p_type text, p_occurred timestamptz, p_user uuid,
  p_customer text, p_subscription text, p_plan text, p_status text,
  p_period timestamptz, p_cancel boolean, p_transaction text default null,
  p_checkout uuid default null
) returns boolean language plpgsql security definer set search_path=public as $$
declare current_sub public.subscriptions; origin_checkout uuid; applied boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text,2));
  select * into current_sub from subscriptions where user_id=p_user;
  if current_sub.user_id is null or current_sub.provider_customer_id is distinct from p_customer then
    raise exception 'Customer not associated with account';
  end if;
  if exists(select 1 from webhook_events where event_id=p_event) then return false; end if;

  select id into origin_checkout from billing_checkouts
  where user_id=p_user and customer_id=p_customer and plan=p_plan
    and ((p_transaction is not null and transaction_id=p_transaction)
      or (p_checkout is not null and id=p_checkout))
  limit 1;

  -- A delayed creation event can still identify its paid transaction, even after
  -- a newer cancellation/update. It must never roll back the newer entitlement.
  if p_occurred < coalesce(current_sub.event_occurred_at,'-infinity'::timestamptz) then
    if p_type='subscription.created' and p_status='active' and p_transaction is not null then
      perform complete_paid_checkout(p_user,p_customer,p_transaction);
    end if;
    insert into webhook_events(event_id,event_type,occurred_at) values(p_event,p_type,p_occurred);
    return false;
  end if;

  if current_sub.provider_subscription_id is distinct from p_subscription then
    if current_sub.provider_subscription_id is not null
      and current_sub.status in ('active','trialing','past_due','paused') then
      raise exception 'Conflicting active subscription';
    end if;
    if origin_checkout is null then raise exception 'Subscription has no application checkout'; end if;
    -- Previously completed checkouts cannot reattach an obsolete subscription.
    if current_sub.provider_subscription_id is not null
      and exists(select 1 from billing_checkouts where id=origin_checkout and completed) then
      insert into webhook_events(event_id,event_type,occurred_at) values(p_event,p_type,p_occurred);
      return false;
    end if;
  end if;

  applied := sync_subscription(p_event,p_type,p_occurred,p_user,p_customer,p_subscription,
    p_plan,p_status,p_period,p_cancel);
  if p_type='subscription.created' and p_status='active' and p_transaction is not null then
    perform complete_paid_checkout(p_user,p_customer,p_transaction);
  end if;
  return applied;
end $$;
revoke all on function public.apply_subscription_event(text,text,timestamptz,uuid,text,text,text,text,timestamptz,boolean,text,uuid) from public,anon,authenticated;
grant execute on function public.apply_subscription_event(text,text,timestamptz,uuid,text,text,text,text,timestamptz,boolean,text,uuid) to service_role;

-- A retry must reuse an existing payable transaction. Uncertain provider
-- outcomes stay held until verified rather than allowing a second charge.
alter table public.billing_checkouts add column request_status text not null default 'new'
  check(request_status in ('new','creating','ready','unknown','canceled'));
update public.billing_checkouts set request_status='ready' where transaction_id is not null;
create or replace function public.reserve_billing_checkout(
  p_user uuid, p_customer text, p_plan text, p_price text
) returns jsonb language plpgsql security definer set search_path=public as $$
declare existing public.billing_checkouts; reserved uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text,2));
  if p_plan not in ('creator','pro','studio') then raise exception 'Unknown plan'; end if;
  if not exists(select 1 from subscriptions where user_id=p_user and provider_customer_id=p_customer
    and (provider_subscription_id is null or status not in ('active','trialing','past_due','paused'))) then
    raise exception 'Billing account is not eligible for checkout';
  end if;
  select * into existing from billing_checkouts where user_id=p_user and not completed
    and request_status in ('creating','ready','unknown') order by created_at desc limit 1;
  if existing.id is not null then
    return jsonb_build_object('id',existing.id,'transaction_id',existing.transaction_id,
      'plan',existing.plan,'claimed',false);
  end if;
  insert into billing_checkouts(user_id,customer_id,plan,price_id,request_status)
    values(p_user,p_customer,p_plan,p_price,'creating') returning id into reserved;
  return jsonb_build_object('id',reserved,'transaction_id',null,'plan',p_plan,'claimed',true);
end $$;
revoke all on function public.reserve_billing_checkout(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_billing_checkout(uuid,text,text,text) to service_role;

notify pgrst, 'reload schema';
