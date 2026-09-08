-- A founding slot must not be released while a provider transaction may still complete.
-- Operators may release abandoned holds only after verifying the transaction cannot be paid.
create unique index one_founding_offer_per_user on billing_checkouts(user_id) where is_founding;
create or replace function public.reserve_founding(p_user uuid,p_price text) returns uuid language plpgsql security definer set search_path=public as $$ declare c jsonb; n integer; r uuid; begin
 perform pg_advisory_xact_lock(4928145);
 select id into r from billing_checkouts where user_id=p_user and is_founding;
 if r is not null then return r; end if;
 select value into c from app_config where key='founding_offer';
 if not coalesce((c->>'enabled')::boolean,false) then raise exception 'Founding offer is not active'; end if;
 select count(*) into n from billing_checkouts where is_founding;
 if n>=coalesce((c->>'capacity')::integer,0) then raise exception 'Founding offer has sold out'; end if;
 insert into billing_checkouts(user_id,plan,price_id,is_founding,expires_at) values(p_user,'creator',p_price,true,'infinity') returning id into r; return r; end $$;

-- Daily signal selection is stable for each free user and cannot be advanced by refreshing.
create or replace function public.daily_topics(p_user uuid,p_day date,p_candidates uuid[],p_limit integer) returns uuid[] language plpgsql security definer set search_path=public as $$ declare result uuid[]; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,4));
 select topic_ids into result from daily_signal_access where user_id=p_user and day=p_day;
 if result is not null then return result; end if;
 result:=p_candidates[1:p_limit];
 if cardinality(result)>0 then insert into daily_signal_access(user_id,day,topic_ids) values(p_user,p_day,result); end if;
 return coalesce(result,'{}'::uuid[]); end $$;
revoke all on function public.daily_topics(uuid,date,uuid[],integer) from public,anon,authenticated;
grant execute on function public.daily_topics(uuid,date,uuid[],integer) to service_role;

-- Profile edits must go through the server, where the current plan limit is enforced.
drop policy own_profile_update on public.profiles;

-- Do not serve old cached analytics for a removed source video or inactive topic.
create or replace function public.retire_video_signals() returns trigger language plpgsql security definer set search_path=public as $$ begin
 delete from signals where topic_id in(select topic_id from topic_videos where video_id=old.id);
 return old; end $$;
create trigger retire_video_before_delete before delete on public.videos for each row execute function public.retire_video_signals();
revoke all on function public.retire_video_signals() from public,anon,authenticated;
create or replace function public.latest_signals() returns setof public.signals language sql stable security definer set search_path=public as $$
 select distinct on(s.topic_id) s.* from signals s
 where s.is_demo=false and s.created_at>now()-interval '7 days'
 and exists(select 1 from topic_videos tv join videos v on v.id=tv.video_id where tv.topic_id=s.topic_id and v.published_at>now()-interval '7 days')
 order by s.topic_id,s.created_at desc $$;
