-- =====================================================================
-- Checks that warn the owner when something in the site is broken (Yoav, 23.12.2026).
--   a. code_failed(): the page reports that a sign-in code was not sent. Only a count per day and kind: no email, no address, nothing about the person.
--      It never sends a warning by itself (anyone could call it). The helper script reads the count, tries for itself, and then writes to the owner.
--   b. robot_health(): what the helper script reads every night (mails that got stuck, daily jobs that failed, a trial of a new account).
--      robot_try_request(): a trial request with the same rights as a visitor. Both trials are cancelled at once: nothing is saved, nobody gets a mail.
--   c. robot_tables() + robot_backup(): the weekly backup. Never included: secrets, the owner's phone registration, and the flood counters.
--   d. Once a day the database checks that the helper script itself is alive, and if not it warns the owner's phone.
-- Everything here except code_failed() needs the helper script's secret key (add-robot.sql).
-- Needs add-robot.sql, add-messages.sql, add-push.sql, add-buyer-routing.sql. Safe to run more than once. One transaction: if any line fails, nothing changes.
-- To undo: select cron.unschedule('behazmana-robot-watch'); and drop the functions below.
-- =====================================================================
begin;

create table if not exists public.code_failures (
  day     date not null,
  kind    text not null check (kind in ('mail', 'limit', 'bot', 'other')),
  n       int not null default 0,
  last_at timestamptz not null default now(),
  seen_at timestamptz,                    -- up to when the helper script has dealt with it
  primary key (day, kind)
);
create table if not exists public.robot_seen (id boolean primary key default true check (id), at timestamptz not null);
alter table public.code_failures enable row level security;
alter table public.robot_seen    enable row level security;
revoke all on public.code_failures, public.robot_seen from public, anon, authenticated;

-- a. at most 4 rows a day, whatever anyone sends
create or replace function public.code_failed(p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.code_failures as c (day, kind, n)
  values (current_date, case when p_kind in ('mail', 'limit', 'bot') then p_kind else 'other' end, 1)
  on conflict (day, kind) do update set n = c.n + 1, last_at = now() where c.n < 1000;
end $$;
revoke all on function public.code_failed(text) from public;
grant execute on function public.code_failed(text) to anon, authenticated;

-- every 5 minutes: "I am alive", and which failures wait. With p_done, the ones up to that moment are finished
create or replace function public.robot_watch(p_key text, p_done timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  insert into public.robot_seen (id, at) values (true, now()) on conflict (id) do update set at = excluded.at;
  if p_done is not null then
    update public.code_failures set seen_at = p_done where last_at <= p_done and (seen_at is null or seen_at < p_done);
  end if;
  return jsonb_build_object('now', now(), 'failures', (
    select coalesce(jsonb_object_agg(x.kind, x.n), '{}'::jsonb) from (
      select kind, sum(n) as n from public.code_failures
       where (seen_at is null or last_at > seen_at) and last_at > now() - interval '1 day' group by kind) x));
end $$;

-- b. every night
create or replace function public.robot_health(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_jobs jsonb := '[]'::jsonb;
  v_account text := 'ok';
begin
  perform public.robot_check(p_key);
  delete from public.code_failures where day < current_date - 60;

  -- a daily job whose last run failed, or that ran before and has not run for more than a day
  begin
    select coalesce(jsonb_agg(j.jobname), '[]'::jsonb) into v_jobs
      from cron.job j
      join lateral (select d.status, d.start_time from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1) l on true
     where j.active and (l.status = 'failed' or l.start_time < now() - interval '26 hours');
  exception when others then v_jobs := '["?"]'::jsonb;
  end;

  -- a new account, up to the point where it is saved, and then cancelled
  begin
    insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'health-check-' || gen_random_uuid() || '@example.invalid', '{}'::jsonb);
    raise exception 'cancel' using errcode = 'BZ001';
  exception
    when sqlstate 'BZ001' then null;
    when others then v_account := left(sqlerrm, 200);
  end;

  return jsonb_build_object(
    'makers', (select count(*) from public.makers where status = 'approved' and is_test = false),
    -- a request that waits for its mail for more than 3 hours (the script sends every 5 minutes, at most one mail an hour to each maker)
    'stuck_requests', (select count(*) from public.request_routes rr
        join public.requests r on r.id = rr.request_id join public.makers m on m.id = rr.maker_id
       where rr.status = 'sent' and r.status <> 'closed' and m.status = 'approved' and m.is_test = false and coalesce(m.email, '') <> ''
         and rr.created_at between now() - interval '3 days' and now() - interval '3 hours'
         and rr.created_at >= (select s.since from public.robot_settings s)
         and not exists (select 1 from public.route_mail x where x.route_id = rr.id and x.sent_at is not null)),
    'stuck_answers', (select count(*) from public.contact_threads t
       where t.mail_due between now() - interval '3 days' and now() - interval '3 hours' and t.email is not null),
    'jobs', v_jobs,
    'new_account', v_account,
    'phones', (select count(*) from public.push_subscriptions),
    'db_mb', round(pg_database_size(current_database()) / 1000000.0, 1),
    'week', jsonb_build_object(
      'requests', (select count(*) from public.requests where created_at > now() - interval '7 days'),
      'makers',   (select count(*) from public.makers where is_test = false and created_at > now() - interval '7 days'),
      'accounts', (select count(*) from auth.users where created_at > now() - interval '7 days'),
      'code_failures', (select coalesce(sum(n), 0) from public.code_failures where day > current_date - 7)));
end $$;

create or replace function public.robot_key_ok(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  return true;
end $$;

-- runs with the rights of whoever calls it (a visitor), so the access rules are tested too
create or replace function public.robot_try_request(p_key text) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  v_token uuid := gen_random_uuid();
  v_maker uuid;
begin
  perform public.robot_key_ok(p_key);
  select p.id into v_maker from public.public_makers p limit 1;
  if v_maker is null then return 'no makers'; end if;
  insert into public.requests (title, crafts, "text", due, contact, consent, status, token)
  values ('בדיקה אוטומטית', array['wood'], 'בדיקה אוטומטית שמתבטלת מיד', '', 'health-check@example.invalid', true, 'new', v_token);
  if public.send_request(v_token, array[v_maker]) <> 1 then return public.robot_try_failed(); end if;
  raise exception 'cancel' using errcode = 'BZ001';
exception
  when sqlstate 'BZ001' then return 'ok';
  when sqlstate 'BZ002' then return 'the request did not reach the maker';
  when sqlstate '28000' then raise;
  when others then return left(sqlerrm, 200);
end $$;
create or replace function public.robot_try_failed() returns text   -- an error, so that the trial request is cancelled in this case too
language plpgsql set search_path = '' as $$ begin raise exception 'not routed' using errcode = 'BZ002'; end $$;

-- the phone says "something in the site needs a look", without details
create or replace function public.robot_alert(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  perform public.push_send('problem');
end $$;

-- c. the backup. A new table is included by itself
create or replace function public.robot_tables(p_key text) returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  return query
    select c.relname::text from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and c.relname not in ('push_keys', 'push_config', 'push_subscriptions', 'robot_settings', 'robot_seen', 'taste_key', 'fill_salt', 'fill_ledger')
       and c.relname not like '%throttle%'
    union all select 'auth.users'
    order by 1;
end $$;
create or replace function public.robot_backup(p_key text, p_table text, p_from int default 0, p_rows int default 1000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  if p_table = 'auth.users' then
    perform public.robot_check(p_key);
    select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v from (
      select id, email, created_at, last_sign_in_at, raw_user_meta_data from auth.users order by id offset greatest(p_from, 0) limit least(p_rows, 2000)) x;
    return v;
  end if;
  if p_table is null or not exists (select 1 from public.robot_tables(p_key) t where t = p_table) then raise exception 'unknown table' using errcode = '42P01'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (select * from public.%I order by ctid offset $1 limit $2) x', p_table)
    into v using greatest(p_from, 0), least(p_rows, 2000);
  return v;
end $$;

revoke all on function public.robot_watch(text, timestamptz), public.robot_health(text), public.robot_key_ok(text), public.robot_try_request(text),
  public.robot_try_failed(), public.robot_alert(text), public.robot_tables(text), public.robot_backup(text, text, int, int) from public, anon, authenticated;
grant execute on function public.robot_watch(text, timestamptz), public.robot_health(text), public.robot_key_ok(text), public.robot_try_request(text),
  public.robot_try_failed(), public.robot_alert(text), public.robot_tables(text), public.robot_backup(text, text, int, int) to anon;

-- d. is the helper script alive? Until its new version has run once there is no row, and nothing is sent
create or replace function public.robot_alive() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.robot_seen where at < now() - interval '3 hours') then perform public.push_send('problem'); end if;
end $$;
revoke all on function public.robot_alive() from public, anon, authenticated;

commit;

create extension if not exists pg_cron;
select cron.schedule('behazmana-robot-watch', '0 6 * * *', 'select public.robot_alive()');

-- check: 10 functions, 2 tables, 1 job
select (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('code_failed', 'robot_watch', 'robot_health', 'robot_key_ok', 'robot_try_request',
          'robot_try_failed', 'robot_alert', 'robot_tables', 'robot_backup', 'robot_alive')) as functions,
       (select count(*) from pg_class where relname in ('code_failures', 'robot_seen') and relkind = 'r') as tables,
       (select count(*) from cron.job where jobname = 'behazmana-robot-watch' and active) as jobs;
