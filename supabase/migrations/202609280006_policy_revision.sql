-- Preserve original signup evidence and distinguish the same-day policy revision.
-- Accept only published, matching policy pairs during the rolling deployment.
create or replace function public.record_signup_acceptance() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_user_meta_data->>'accepted_policies' = 'true'
     and new.raw_user_meta_data->>'terms_version' in ('2026-09-28','2026-09-28.1')
     and new.raw_user_meta_data->>'privacy_version' = new.raw_user_meta_data->>'terms_version' then
    insert into public.policy_acceptances(user_id,terms_version,privacy_version)
    values(new.id,new.raw_user_meta_data->>'terms_version',new.raw_user_meta_data->>'privacy_version');
  end if;
  return new;
end $$;
revoke all on function public.record_signup_acceptance() from public,anon,authenticated;
