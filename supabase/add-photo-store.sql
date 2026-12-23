-- =====================================================================
-- The extra photo storage (Cloudflare R2, photo-store/worker.js): the database decides who may add and delete a photo there, and keeps a list
-- of what is in it. The photos themselves are in Cloudflare. Older photos stay in Supabase and nothing about them changes.
--   * who may upload: the same rules as in Supabase. Photos of makers and of reviews: only someone signed in. Pictures in a request: everyone.
--     Limits: 400 files an hour and 150 MB a day per person; pictures in requests: 150 files an hour and 60 MB a day for everybody together.
--   * at 9 GB it says "full" and the site puts new photos in Supabase, so the free 10 GB are never passed. The same at 20,000 files a day
--     (the free million uploads a month is never passed either).
--   * the owner is told ahead: when the 9 GB are 70% and 90% full, and on a day when the views pass 50% and 80% of the 100,000 that Cloudflare gives a day.
--     The Worker reports the views in groups of 50 (photo_views_add), so the number is close and not exact.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.photo_files (
  bucket     text not null,
  path       text not null,
  size       bigint not null check (size > 0),
  uid        uuid,
  created_at timestamptz not null default now(),
  tries      int not null default 1,
  primary key (bucket, path)
);
create index if not exists photo_files_uid_time on public.photo_files (uid, created_at);
create index if not exists photo_files_time on public.photo_files (created_at);
alter table public.photo_files enable row level security;
revoke all on public.photo_files from public, anon, authenticated;
alter table public.photo_files add column if not exists tries int not null default 1;

-- views a day (UTC days, as Cloudflare counts), and which warnings were already sent
create table if not exists public.photo_views (day date primary key, n bigint not null default 0);
create table if not exists public.photo_store_alerts (what text not null, level int not null, at timestamptz not null default now(), primary key (what, level));
alter table public.photo_views enable row level security;
alter table public.photo_store_alerts enable row level security;
revoke all on public.photo_views, public.photo_store_alerts from public, anon, authenticated;

-- one warning per level, to the phone. p_what: 'space', or 'views' and the day
create or replace function public.photo_store_alert(p_what text, p_level int, p_title text, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare added int;
begin
  insert into public.photo_store_alerts (what, level) values (p_what, p_level) on conflict do nothing;
  get diagnostics added = row_count;
  if added > 0 then
    perform public.notify_owner(p_title, p_text, 'https://behazmana.github.io/#admin');
    if to_regprocedure('public.push_send(text)') is not null then perform public.push_send(case when p_what = 'space' then 'storage' else 'views' end); end if;
  end if;
exception when others then
  null;   -- a problem with a notification never stops a photo
end
$$;
revoke all on function public.photo_store_alert(text, int, text, text) from public, anon, authenticated;

create or replace function public.photo_views_add()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'utc')::date;
  v bigint;
begin
  insert into public.photo_views as t (day, n) values (d, 50) on conflict (day) do update set n = t.n + 50 returning t.n into v;
  if v >= 80000 then
    perform public.photo_store_alert('views ' || d, 80, 'צפיות בתמונות: 80% מהמכסה היומית', 'אם יעברו 100,000 היום, התמונות החדשות יגיעו מכתובת גיבוי איטית יותר עד 02:00 (בקיץ 03:00).');
  elsif v >= 50000 then
    perform public.photo_store_alert('views ' || d, 50, 'צפיות בתמונות: חצי מהמכסה היומית', 'היום כבר היו 50,000 צפיות מתוך 100,000. אם זה חוזר, כדאי לדבר עם מי שבנה את האתר.');
  end if;
end
$$;
revoke all on function public.photo_views_add() from public;
grant execute on function public.photo_views_add() to anon, authenticated;

create or replace function public.photo_put_ok(p_bucket text, p_path text, p_size bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  hour_n bigint;
  day_b bigint;
  total bigint;
  cap constant bigint := 9000000000;
begin
  if p_size is null or p_size < 1 or p_size > 10485760 then return 'no'; end if;
  if p_bucket = 'maker-photos' then
    if me is null or p_path !~ '^[A-Za-z0-9_-]{1,60}/r2-[A-Za-z0-9._-]{1,110}[.](jpg|jpeg|png|webp)$' then return 'no'; end if;
  elsif p_bucket = 'review-photos' then
    if me is null or p_path !~ '^v/r2-[A-Za-z0-9-]{17,37}[.]jpg$' or p_size > 3145728 then return 'no'; end if;
  elsif p_bucket = 'request-refs' then
    if p_path !~ '^r/r2-[A-Za-z0-9-]{17,37}[.]jpg$' or p_size > 3145728 then return 'no'; end if;
  else
    return 'no';
  end if;

  perform pg_advisory_xact_lock(hashtext('behazmana.photo_files'));   -- one at a time, so the limits hold when many files come together

  -- the same name again: a few more tries for the one who sent it (the connection may have dropped), and then no
  update public.photo_files set tries = tries + 1
   where bucket = p_bucket and path = p_path and uid is not distinct from me and size = p_size and tries < 5 and created_at > now() - interval '1 hour';
  if found then return 'ok'; end if;
  if exists (select 1 from public.photo_files where bucket = p_bucket and path = p_path) then return 'taken'; end if;

  select coalesce(sum(size), 0) + p_size into total from public.photo_files;
  if total > cap or (select count(*) from public.photo_files where created_at > now() - interval '1 day') >= 20000 then return 'full'; end if;
  if public.is_owner() is not true then
    if p_bucket = 'request-refs' then
      select count(*) filter (where created_at > now() - interval '1 hour'), coalesce(sum(size), 0) into hour_n, day_b
        from public.photo_files where bucket = p_bucket and created_at > now() - interval '1 day';
      if hour_n >= 150 or day_b + p_size > 60000000 then return 'no'; end if;
    else
      select count(*) filter (where created_at > now() - interval '1 hour'), coalesce(sum(size), 0) into hour_n, day_b
        from public.photo_files where uid = me and bucket <> 'request-refs' and created_at > now() - interval '1 day';
      if hour_n >= 400 or day_b + p_size > 150000000 then return 'no'; end if;
    end if;
  end if;
  insert into public.photo_files (bucket, path, size, uid) values (p_bucket, p_path, p_size, me);
  if total >= cap * 0.9 then
    perform public.photo_store_alert('space', 90, 'המקום לתמונות כמעט מלא', 'בשימוש ' || round(total / 1000000.0) || ' מתוך 9000 מגה. ב־9000 תמונות חדשות יחזרו לעלות לאחסון הישן. אין על זה חיוב.');
  elsif total >= cap * 0.7 then
    perform public.photo_store_alert('space', 70, 'המקום לתמונות מתמלא', 'בשימוש ' || round(total / 1000000.0) || ' מתוך 9000 מגה. עדיין יש זמן להתארגן.');
  end if;
  return 'ok';
end
$$;

-- as in Supabase: only the owner deletes
create or replace function public.photo_del_ok(p_bucket text, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_owner() is not true then return 'no'; end if;
  delete from public.photo_files where bucket = p_bucket and path = p_path;
  return 'ok';
end
$$;

-- the line on the admin screen; only the owner gets an answer
create or replace function public.photo_store_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_owner() is not true then raise exception 'not allowed' using errcode = '42501'; end if;
  return (select jsonb_build_object('used_bytes', coalesce(sum(size), 0), 'limit_bytes', 9000000000, 'files', count(*),
    'views_today', coalesce((select n from public.photo_views where day = (now() at time zone 'utc')::date), 0), 'views_limit', 100000) from public.photo_files);
end
$$;

revoke all on function public.photo_put_ok(text, text, bigint), public.photo_del_ok(text, text), public.photo_store_usage() from public, anon;
grant execute on function public.photo_put_ok(text, text, bigint) to anon, authenticated;
grant execute on function public.photo_del_ok(text, text), public.photo_store_usage() to authenticated;

commit;

-- check: 5 functions, and how many photos are listed
select count(*) as functions, (select count(*) from public.photo_files) as photos from pg_proc where proname in ('photo_put_ok', 'photo_del_ok', 'photo_store_usage', 'photo_views_add', 'photo_store_alert');
