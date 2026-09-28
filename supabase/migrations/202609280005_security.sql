-- Shared request protection. No direct API/browser access to counters or privileged RPCs.
revoke create on schema public from public,anon,authenticated;
create table public.request_limit_buckets (
  key text primary key check (key ~ '^[a-f0-9]{64}$'),
  hits integer not null check (hits > 0),
  expires_at timestamptz not null
);
create index request_limit_expiry on public.request_limit_buckets(expires_at);
alter table public.request_limit_buckets enable row level security;
revoke all on public.request_limit_buckets from public, anon, authenticated;
grant select, insert, update, delete on public.request_limit_buckets to service_role;

create function public.consume_request_limit(p_key text, p_limit integer, p_seconds integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare n integer; t timestamptz := clock_timestamp();
begin
  if p_key !~ '^[a-f0-9]{64}$' or p_limit not between 1 and 10000 or p_seconds not between 1 and 3600 then
    raise exception 'Invalid request protection parameters';
  end if;
  -- Bound cleanup work; old counters contain only keyed pseudonymous digests.
  delete from public.request_limit_buckets where key in (
    select key from public.request_limit_buckets where expires_at < t - interval '1 day' limit 100
  );
  insert into public.request_limit_buckets as b(key,hits,expires_at)
  values(p_key,1,t + make_interval(secs => p_seconds))
  on conflict(key) do update set
    hits = case when b.expires_at <= t then 1 else least(b.hits + 1,p_limit + 1) end,
    expires_at = case when b.expires_at <= t then excluded.expires_at else b.expires_at end
  returning hits into n;
  return n <= p_limit;
end $$;
revoke all on function public.consume_request_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.consume_request_limit(text,integer,integer) to service_role;

-- Profile mutations must pass the server's validation and plan checks.
drop policy if exists own_profile_update on public.profiles;
revoke insert,update,delete on public.profiles from anon,authenticated;

-- Append-only signup acceptance evidence, separate from user-editable auth metadata.
create table public.policy_acceptances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null default now()
);
alter table public.policy_acceptances enable row level security;
revoke all on public.policy_acceptances from public,anon,authenticated;
grant select on public.policy_acceptances to authenticated;
grant select,insert,update,delete on public.policy_acceptances to service_role;
create policy own_acceptance_read on public.policy_acceptances for select to authenticated using (user_id=auth.uid());
create function public.record_signup_acceptance() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_user_meta_data->>'accepted_policies' = 'true'
     and new.raw_user_meta_data->>'terms_version' = '2026-09-28'
     and new.raw_user_meta_data->>'privacy_version' = '2026-09-28' then
    insert into public.policy_acceptances(user_id,terms_version,privacy_version)
    values(new.id,'2026-09-28','2026-09-28');
  end if;
  return new;
end $$;
revoke all on function public.record_signup_acceptance() from public,anon,authenticated;
create trigger record_heistsignal_signup_acceptance after insert on auth.users
for each row execute function public.record_signup_acceptance();
