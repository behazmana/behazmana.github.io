-- =====================================================================
-- Keeps Supabase from ever filling up, so its free plan never limits the site (Yoav, 22.12.2026).
--   a. Older photos move from Supabase to the extra storage (Cloudflare R2). photo_copy_ok(): the Worker asks before it copies a photo; only a photo
--      that is really in our Supabase storage is copied, and it is counted in the 9 GB. photo_old_list(): what is still in Supabase, for the owner's
--      screen, which copies the rest and deletes a photo from Supabase only a week after it was copied and checked.
--   b. A stop at 800 MB of the 1,000 for all uploads to Supabase (the owner's too). The beta stops at 130, because the 1,000 belong to both together.
--   c. The database (500 MB): a daily clean-up of rows nobody reads (counts per day become one total, old job logs go), and a phone warning at 60% and 80%.
-- Needs add-photo-store.sql, add-upload-guard.sql and add-posts.sql. Safe to run more than once. One transaction: if any line fails, nothing changes.
-- add-upload-guard.sql run again after this file takes the 800 MB stop away: run this one again.
-- =====================================================================
begin;

-- a. the size of the photo when the Worker may copy it, otherwise nothing
create or replace function public.photo_copy_ok(p_bucket text, p_path text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  b bigint;
begin
  if p_bucket is null or p_bucket not in ('maker-photos', 'request-refs', 'review-photos') then return null; end if;
  select (o.metadata ->> 'size')::bigint into b from storage.objects o where o.bucket_id = p_bucket and o.name = p_path;
  if b is null or b < 1 or b > 10485760 then return null; end if;
  perform pg_advisory_xact_lock(hashtext('behazmana.photo_files'));
  if exists (select 1 from public.photo_files where bucket = p_bucket and path = p_path) then return b; end if;
  if (select coalesce(sum(size), 0) + b from public.photo_files) > 9000000000 then return null; end if;
  insert into public.photo_files (bucket, path, size) values (p_bucket, p_path, b);
  return b;
end
$$;
revoke all on function public.photo_copy_ok(text, text) from public;
grant execute on function public.photo_copy_ok(text, text) to anon, authenticated;

-- due = copied more than a week ago, so the copy in Supabase may go
create or replace function public.photo_old_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_owner() is not true then raise exception 'not allowed' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('b', o.bucket_id, 'p', o.name, 'size', (o.metadata ->> 'size')::bigint,
      'copied', f.path is not null, 'due', coalesce(f.created_at < now() - interval '7 days', false)) order by o.created_at), '[]'::jsonb)
    from storage.objects o left join public.photo_files f on f.bucket = o.bucket_id and f.path = o.name
   where o.bucket_id in ('maker-photos', 'request-refs', 'review-photos'));
end
$$;
revoke all on function public.photo_old_list() from public, anon;
grant execute on function public.photo_old_list() to authenticated;

-- b. one more rule beside "uploads within limits"; all restrictive rules must agree
create or replace function public.storage_has_room()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.storage_used_bytes() + public.storage_elsewhere_bytes() < case when to_regnamespace('beta_sync') is null then 800000000 else 130000000 end
$$;
revoke all on function public.storage_has_room() from public;
grant execute on function public.storage_has_room() to anon, authenticated;
drop policy if exists "uploads stop before full" on storage.objects;
create policy "uploads stop before full" on storage.objects
  as restrictive for insert to anon, authenticated
  with check (public.storage_has_room());

-- c. once a day
create table if not exists public.db_alerts (level int primary key, at timestamptz not null default now());
alter table public.db_alerts enable row level security;
revoke all on public.db_alerts from public, anon, authenticated;

create or replace function public.keep_db_small()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old constant date := date '2020-01-01';   -- the day that holds the total of everything older than 90 days
  used bigint;
  lvl int;
  added int;
begin
  -- views of a photo: only the sum is ever read (my_photo_stats), so the old days become one row
  with gone as (delete from public.photo_stats where day < current_date - 90 and day <> old returning maker_id, photo, kind, n)
  insert into public.photo_stats as s (maker_id, photo, kind, day, n)
    select maker_id, photo, kind, old, least(sum(n), 2000000000)::int from gone group by 1, 2, 3
    on conflict (maker_id, photo, kind, day) do update set n = least(s.n::bigint + excluded.n, 2000000000)::int;
  delete from public.maker_contacts where day < current_date - 400;   -- the order of makers reads 180 days
  delete from public.photo_views where day < current_date - 60;
  delete from public.photo_store_alerts where what like 'views%' and at < now() - interval '60 days';
  begin
    delete from cron.job_run_details where end_time < now() - interval '14 days';
  exception when others then
    null;
  end;

  used := pg_database_size(current_database());
  if used < 275000000 then delete from public.db_alerts; elsif used < 375000000 then delete from public.db_alerts where level = 80; end if;
  lvl := case when used >= 400000000 then 80 when used >= 300000000 then 60 end;
  if lvl is not null then
    insert into public.db_alerts (level) values (lvl) on conflict do nothing;
    get diagnostics added = row_count;
    if added > 0 then
      perform public.notify_owner('מסד הנתונים מתמלא', 'בשימוש ' || round(used / 1000000.0) || ' מתוך 500 מגה. כתבו למי שבנה את האתר לפני שהוא מתמלא.', 'https://behazmana.github.io/#admin');
      if to_regprocedure('public.push_send(text)') is not null then perform public.push_send('storage'); end if;
    end if;
  end if;
end
$$;
revoke all on function public.keep_db_small() from public, anon, authenticated;

commit;

create extension if not exists pg_cron;
select cron.schedule('behazmana-keep-small', '20 1 * * *', 'select public.keep_db_small()');
select public.keep_db_small();

-- check: 4 functions, 1 rule, 1 job, and the database in MB
select (select count(*) from pg_proc where proname in ('photo_copy_ok', 'photo_old_list', 'storage_has_room', 'keep_db_small')) as functions,
       (select count(*) from pg_policies where policyname = 'uploads stop before full') as rules,
       (select count(*) from cron.job where jobname = 'behazmana-keep-small' and active) as jobs,
       round(pg_database_size(current_database()) / 1000000.0, 1) as db_mb;
