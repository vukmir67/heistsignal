-- HeistSignal: Supabase PostgreSQL. Apply as database owner.
create extension if not exists pgcrypto;

create table public.users (id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now(), is_demo boolean not null default false);
create table public.profiles (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, name text not null default 'My channel', channel_url text, subscriber_range text, content_type text not null default 'Both' check (content_type in ('Long-form','Shorts','Both')), upload_frequency text, topics_of_interest text[] not null default '{}', onboarding_completed boolean not null default false, is_demo boolean not null default false, created_at timestamptz not null default now());
create index profiles_owner on public.profiles(user_id);
create table public.games (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, active boolean not null default true, is_demo boolean not null default false);
create table public.search_queries (id uuid primary key default gen_random_uuid(), game_id uuid not null references public.games on delete cascade, query text not null, enabled boolean not null default true, last_searched_at timestamptz, is_demo boolean not null default false, unique(game_id,query));
create table public.channels (id uuid primary key default gen_random_uuid(), youtube_channel_id text unique not null, title text not null, subscriber_count bigint check(subscriber_count>=0), video_count bigint not null default 0, is_authoritative boolean not null default false, is_demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.videos (id uuid primary key default gen_random_uuid(), youtube_video_id text unique not null, channel_id uuid not null references public.channels on delete cascade, title text not null, description text not null default '', published_at timestamptz not null, thumbnail_url text, duration text not null default '', discovered_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false);
create index videos_channel_published on public.videos(channel_id,published_at desc);
create index videos_recent on public.videos(published_at desc);
create index videos_refresh on public.videos(updated_at);
create table public.video_snapshots (id bigint generated always as identity primary key, video_id uuid not null references public.videos on delete cascade, views bigint not null check(views>=0), likes bigint check(likes>=0), comments bigint check(comments>=0), captured_at timestamptz not null default now(), is_demo boolean not null default false, unique(video_id,captured_at));
create index video_snapshots_history on public.video_snapshots(video_id,captured_at desc);
create index video_snapshots_retention on public.video_snapshots(captured_at);
create table public.topics (id uuid primary key default gen_random_uuid(), game_id uuid not null references public.games on delete cascade, slug text not null, name text not null, summary text not null default '', confidence text not null default 'UNVERIFIED' check(confidence in ('CONFIRMED','ANALYSIS','RUMOR','UNVERIFIED')), official_evidence_url text, is_demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(game_id,slug), check(confidence <> 'CONFIRMED' or official_evidence_url is not null));
create table public.topic_videos (topic_id uuid not null references public.topics on delete cascade, video_id uuid not null references public.videos on delete cascade, relevance_score double precision not null check(relevance_score between 0 and 1), is_demo boolean not null default false, primary key(topic_id,video_id));
create index topic_videos_video on public.topic_videos(video_id);
create table public.topic_snapshots (id bigint generated always as identity primary key, topic_id uuid not null references public.topics on delete cascade, video_count integer not null, views_gained bigint not null, velocity double precision not null, breakout_score double precision not null, competition_score double precision not null, captured_at timestamptz not null default now(), is_demo boolean not null default false);
create index topic_snapshots_history on public.topic_snapshots(topic_id,captured_at desc);
create table public.signals (id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.topics on delete cascade, opportunity_score integer not null check(opportunity_score between 0 and 100), velocity_score double precision not null, breakout_score double precision not null, competition_score double precision not null, freshness_score double precision not null, confidence_score double precision not null, explanation jsonb not null, analytics jsonb not null, is_demo boolean not null default false, created_at timestamptz not null default now());
create index signals_latest on public.signals(topic_id,created_at desc);
create index signals_rank on public.signals(created_at desc,opportunity_score desc);
create table public.tracked_channels (user_id uuid not null references public.users on delete cascade, channel_id uuid not null references public.channels on delete cascade, created_at timestamptz not null default now(), is_demo boolean not null default false, primary key(user_id,channel_id));
create table public.watchlists (user_id uuid not null references public.users on delete cascade, topic_id uuid not null references public.topics on delete cascade, created_at timestamptz not null default now(), is_demo boolean not null default false, primary key(user_id,topic_id));
create table public.alerts (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, topic_id uuid references public.topics on delete cascade, enabled boolean not null default false, threshold integer not null default 80, last_sent_at timestamptz, is_demo boolean not null default false);
create table public.content_generations (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, topic_id uuid references public.topics on delete set null, generation_type text not null default 'content_pack', input_context jsonb not null, output jsonb not null, model text not null, token_usage integer not null default 0, is_demo boolean not null default false, created_at timestamptz not null default now());
create index generations_owner_time on public.content_generations(user_id,created_at desc);
create table public.subscriptions (user_id uuid primary key references public.users on delete cascade, provider text not null default 'paddle', provider_customer_id text, provider_subscription_id text unique, plan text not null default 'free' check(plan in ('free','creator','pro','studio')), status text not null default 'inactive', current_period_end timestamptz, cancel_at_period_end boolean not null default false, event_occurred_at timestamptz, is_demo boolean not null default false, updated_at timestamptz not null default now());
create unique index subscription_customer on public.subscriptions(provider_customer_id) where provider_customer_id is not null;
create table public.usage_events (id uuid primary key default gen_random_uuid(), user_id uuid references public.users on delete cascade, event_type text not null, metadata jsonb not null default '{}', created_at timestamptz not null default now(), is_demo boolean not null default false);
create index usage_owner_event_time on public.usage_events(user_id,event_type,created_at desc);
create table public.generation_reservations (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, request_id uuid not null, period_start timestamptz not null, status text not null default 'pending' check(status in ('pending','complete','failed')), created_at timestamptz not null default now(), unique(user_id,request_id));
create index reservation_usage on public.generation_reservations(user_id,period_start,status);
create table public.billing_checkouts (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, transaction_id text unique, customer_id text, plan text not null, price_id text not null, is_founding boolean not null default false, completed boolean not null default false, expires_at timestamptz not null default now()+interval '30 minutes', created_at timestamptz not null default now());
create table public.webhook_events (event_id text primary key, event_type text not null, occurred_at timestamptz not null, processed_at timestamptz not null default now());
create table public.job_runs (id uuid primary key default gen_random_uuid(), job_type text not null, status text not null default 'running', started_at timestamptz not null default now(), finished_at timestamptz, search_calls integer not null default 0, read_calls integer not null default 0, error text, metadata jsonb not null default '{}');
create index job_runs_recent on public.job_runs(started_at desc);
create unique index one_running_ingestion on public.job_runs(job_type) where status='running';
create table public.clustering_cache (normalized_title text primary key, topic_slug text not null, topic_name text not null, relevance double precision not null, method text not null, version integer not null default 1, updated_at timestamptz not null default now());
create table public.app_config (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table public.daily_signal_access (user_id uuid not null references public.users on delete cascade, day date not null default current_date, topic_ids uuid[] not null, primary key(user_id,day));

-- Analytics are served through the server after entitlement checks, never direct browser reads.
do $$ declare t text; begin foreach t in array array['users','profiles','games','search_queries','channels','videos','video_snapshots','topics','topic_videos','topic_snapshots','signals','tracked_channels','watchlists','alerts','content_generations','subscriptions','usage_events','generation_reservations','billing_checkouts','webhook_events','job_runs','clustering_cache','app_config','daily_signal_access'] loop execute format('alter table public.%I enable row level security',t); end loop; end $$;
create policy own_user_read on public.users for select to authenticated using (id=auth.uid());
create policy own_profile_read on public.profiles for select to authenticated using (user_id=auth.uid());
create policy own_profile_update on public.profiles for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
do $$ declare t text; begin foreach t in array array['tracked_channels','watchlists','alerts','content_generations','subscriptions','usage_events'] loop execute format('create policy own_read on public.%I for select to authenticated using (user_id=auth.uid())',t); end loop; end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin
 insert into public.users(id) values(new.id);
 insert into public.profiles(user_id) values(new.id);
 insert into public.subscriptions(user_id) values(new.id);
 insert into public.usage_events(user_id,event_type) values(new.id,'signup');
 return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Atomic reservations enforce per-account allowance and a 3/minute limit across server instances.
create or replace function public.reserve_generation(p_user uuid,p_request uuid,p_period timestamptz,p_limit integer) returns uuid language plpgsql security definer set search_path=public as $$ declare n integer; r uuid; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if exists(select 1 from generation_reservations where user_id=p_user and request_id=p_request) then raise exception 'Request already submitted'; end if;
 select count(*) into n from generation_reservations where user_id=p_user and created_at>now()-interval '1 minute';
 if n>=3 then raise exception 'Please wait a minute before generating again'; end if;
 select count(*) into n from generation_reservations where user_id=p_user and created_at>=p_period and (status='complete' or (status='pending' and created_at>now()-interval '10 minutes'));
 if n>=p_limit then raise exception 'Generation allowance reached'; end if;
 insert into generation_reservations(user_id,request_id,period_start) values(p_user,p_request,p_period) returning id into r; return r; end $$;

create or replace function public.add_competitor(p_user uuid,p_channel uuid,p_limit integer) returns void language plpgsql security definer set search_path=public as $$ begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,1));
 if exists(select 1 from tracked_channels where user_id=p_user and channel_id=p_channel) then return; end if;
 if (select count(*) from tracked_channels where user_id=p_user)>=p_limit then raise exception 'Competitor limit reached'; end if;
 insert into tracked_channels(user_id,channel_id) values(p_user,p_channel);
 insert into usage_events(user_id,event_type,metadata) values(p_user,'competitor_added',jsonb_build_object('channel_id',p_channel)); end $$;

create or replace function public.reserve_founding(p_user uuid,p_price text) returns uuid language plpgsql security definer set search_path=public as $$ declare c jsonb; n integer; r uuid; begin
 perform pg_advisory_xact_lock(4928145);
 select value into c from app_config where key='founding_offer';
 if not coalesce((c->>'enabled')::boolean,false) then raise exception 'Founding offer is not active'; end if;
 select count(*) into n from billing_checkouts where is_founding and (completed or expires_at>now());
 if n>=coalesce((c->>'capacity')::integer,0) then raise exception 'Founding offer has sold out'; end if;
 insert into billing_checkouts(user_id,plan,price_id,is_founding) values(p_user,'creator',p_price,true) returning id into r; return r; end $$;

create or replace function public.sync_subscription(p_event text,p_type text,p_occurred timestamptz,p_user uuid,p_customer text,p_subscription text,p_plan text,p_status text,p_period timestamptz,p_cancel boolean) returns boolean language plpgsql security definer set search_path=public as $$ begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,2));
 if exists(select 1 from webhook_events where event_id=p_event) then return false; end if;
 if p_occurred >= coalesce((select event_occurred_at from subscriptions where user_id=p_user),'-infinity'::timestamptz) then
 insert into subscriptions(user_id,provider_customer_id,provider_subscription_id,plan,status,current_period_end,cancel_at_period_end,event_occurred_at)
 values(p_user,p_customer,p_subscription,p_plan,p_status,p_period,p_cancel,p_occurred)
 on conflict(user_id) do update set provider_customer_id=excluded.provider_customer_id,provider_subscription_id=excluded.provider_subscription_id,plan=excluded.plan,status=excluded.status,current_period_end=excluded.current_period_end,cancel_at_period_end=excluded.cancel_at_period_end,event_occurred_at=excluded.event_occurred_at,updated_at=now();
 if p_status='active' then update billing_checkouts set completed=true where user_id=p_user and customer_id=p_customer; end if;
 insert into usage_events(user_id,event_type,metadata) values(p_user,case when p_status='canceled' then 'subscription_cancelled' when p_type='subscription.created' then 'subscription_started' else 'subscription_updated' end,jsonb_build_object('event_id',p_event,'plan',p_plan)); end if;
 insert into webhook_events(event_id,event_type,occurred_at) values(p_event,p_type,p_occurred); return true; end $$;

create or replace function public.latest_signals() returns setof public.signals language sql stable security definer set search_path=public as $$ select distinct on(topic_id) * from signals where is_demo=false and created_at>now()-interval '7 days' order by topic_id,created_at desc $$;

create or replace function public.retain_youtube_data() returns void language plpgsql security definer set search_path=public as $$ begin
 delete from video_snapshots where captured_at<now()-interval '29 days';
 delete from topic_snapshots where captured_at<now()-interval '29 days';
 delete from signals where created_at<now()-interval '29 days';
 delete from videos where updated_at<now()-interval '29 days';
 delete from channels where updated_at<now()-interval '29 days' and not exists(select 1 from videos where channel_id=channels.id);
 delete from clustering_cache where updated_at<now()-interval '29 days';
 delete from content_generations where created_at<now()-interval '29 days';
 delete from daily_signal_access where day<current_date-29;
 delete from generation_reservations where created_at<now()-interval '65 days';
 end $$;

-- RPCs that change quotas or entitlements are service-role only.
revoke all on function public.handle_new_user() from public,anon,authenticated;
revoke all on function public.reserve_generation(uuid,uuid,timestamptz,integer) from public,anon,authenticated;
revoke all on function public.add_competitor(uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.reserve_founding(uuid,text) from public,anon,authenticated;
revoke all on function public.sync_subscription(text,text,timestamptz,uuid,text,text,text,text,timestamptz,boolean) from public,anon,authenticated;
revoke all on function public.latest_signals() from public,anon,authenticated;
revoke all on function public.retain_youtube_data() from public,anon,authenticated;
grant execute on function public.reserve_generation(uuid,uuid,timestamptz,integer), public.add_competitor(uuid,uuid,integer), public.reserve_founding(uuid,text), public.sync_subscription(text,text,timestamptz,uuid,text,text,text,text,timestamptz,boolean), public.latest_signals(), public.retain_youtube_data() to service_role;

insert into games(slug,name) values('gta-vi','Grand Theft Auto VI');
insert into search_queries(game_id,query) select g.id,q from games g cross join unnest(array['gta 6','gta vi','gta 6 gameplay','gta 6 police','gta 6 map','gta 6 cars','gta 6 lucia','gta 6 jason','gta 6 secrets','gta 6 details','gta 6 weapons','gta 6 customization','gta 6 story','gta 6 rockstar','gta 6 trailer']) q where g.slug='gta-vi';
insert into app_config(key,value) values('score_weights','{"velocity":0.35,"breakout":0.25,"competition":0.2,"freshness":0.1,"confidence":0.1}'),('founding_offer','{"enabled":false,"capacity":0,"price_first_year":49}');
