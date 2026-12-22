-- =====================================================================
-- The "how full is everything" panel on the owner's screen: one function that measures what the database can see, next to the free plan's limit.
-- Reads only. Only the owner gets an answer. Traffic of Supabase (5 GB a month) cannot be read from here, so the panel links to Supabase for it.
-- Works also before add-photo-store.sql or add-robot.sql were run: what is missing is simply not listed.
-- Safe to run more than once. To undo: drop function public.limits_usage();
-- =====================================================================
create or replace function public.limits_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  out jsonb;
  n bigint;
begin
  if public.is_owner() is not true then raise exception 'not allowed' using errcode = '42501'; end if;
  out := jsonb_build_object(
    'old_space', public.storage_usage(),
    'database', jsonb_build_object('used', pg_database_size(current_database()), 'limit', 500000000),
    -- close to how Supabase counts a monthly active user: signed in, or came back while signed in
    'people', jsonb_build_object('used', (select count(distinct u.id) from auth.users u left join auth.sessions s on s.user_id = u.id
       where greatest(u.last_sign_in_at, s.created_at, s.refreshed_at) > now() - interval '30 days'), 'limit', 50000));
  if to_regprocedure('public.photo_store_usage()') is not null then
    execute 'select $1 || jsonb_build_object(''new_space'', public.photo_store_usage())' into out using out;
  end if;
  if to_regclass('public.route_mail') is not null then
    execute 'select count(*) from (select distinct maker_id, sent_at from public.route_mail where sent_at > now() - interval ''24 hours'') d' into n;
    out := out || jsonb_build_object('mails', jsonb_build_object('used', n, 'limit', 60));
  end if;
  return out;
end
$$;
revoke all on function public.limits_usage() from public, anon;
grant execute on function public.limits_usage() to authenticated;

-- check: 1
select count(*) as functions from pg_proc where proname = 'limits_usage';
