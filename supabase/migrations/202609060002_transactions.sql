create table public.plan_change_quotes (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users on delete cascade, subscription_id text not null, price_id text not null, plan text not null, preview jsonb not null, status text not null default 'pending', expires_at timestamptz not null default now()+interval '5 minutes', created_at timestamptz not null default now());
alter table public.plan_change_quotes enable row level security;
create index plan_quotes_owner on public.plan_change_quotes(user_id,created_at desc);

create or replace function public.complete_generation(p_reservation uuid,p_user uuid,p_topic uuid,p_context jsonb,p_output jsonb,p_model text,p_tokens integer) returns uuid language plpgsql security definer set search_path=public as $$ declare r generation_reservations; g uuid; begin
 select * into r from generation_reservations where id=p_reservation and user_id=p_user for update;
 if r.id is null or r.status<>'pending' then raise exception 'Generation reservation is not pending'; end if;
 insert into content_generations(user_id,topic_id,input_context,output,model,token_usage) values(p_user,p_topic,p_context,p_output,p_model,p_tokens) returning id into g;
 update generation_reservations set status='complete' where id=r.id;
 insert into usage_events(user_id,event_type,metadata) values(p_user,'content_generated',jsonb_build_object('generation_id',g,'topic_id',p_topic));
 return g; end $$;
revoke all on function public.complete_generation(uuid,uuid,uuid,jsonb,jsonb,text,integer) from public,anon,authenticated;
grant execute on function public.complete_generation(uuid,uuid,uuid,jsonb,jsonb,text,integer) to service_role;

create or replace function public.create_creator_profile(p_user uuid,p_name text,p_limit integer) returns uuid language plpgsql security definer set search_path=public as $$ declare r uuid; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,3));
 if (select count(*) from profiles where user_id=p_user)>=p_limit then raise exception 'Creator profile limit reached'; end if;
 insert into profiles(user_id,name) values(p_user,p_name) returning id into r; return r; end $$;
revoke all on function public.create_creator_profile(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.create_creator_profile(uuid,text,integer) to service_role;
