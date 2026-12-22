-- =====================================================================
-- The extra photo storage (Cloudflare R2, photo-store/worker.js): the database decides who may add and delete a photo there, and keeps a list
-- of what is in it. The photos themselves are in Cloudflare. Older photos stay in Supabase and nothing about them changes.
--   * who may upload: the same rules as in Supabase. Photos of makers and of reviews: only someone signed in. Pictures in a request: everyone.
--     Limits: 400 files an hour and 150 MB a day per person; pictures in requests: 150 files an hour and 60 MB a day for everybody together.
--   * at 9 GB it says "full" and the site puts new photos in Supabase, so the free 10 GB are never passed.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.photo_files (
  bucket     text not null,
  path       text not null,
  size       bigint not null check (size > 0),
  uid        uuid,
  created_at timestamptz not null default now(),
  primary key (bucket, path)
);
create index if not exists photo_files_uid_time on public.photo_files (uid, created_at);
create index if not exists photo_files_time on public.photo_files (created_at);
alter table public.photo_files enable row level security;
revoke all on public.photo_files from public, anon, authenticated;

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
  if (select coalesce(sum(size), 0) from public.photo_files) + p_size > 9000000000 then return 'full'; end if;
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
  insert into public.photo_files (bucket, path, size, uid) values (p_bucket, p_path, p_size, me) on conflict do nothing;
  return 'ok';   -- a name that is taken is refused by the storage itself, which never replaces a photo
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
  return (select jsonb_build_object('used_bytes', coalesce(sum(size), 0), 'limit_bytes', 10000000000, 'files', count(*)) from public.photo_files);
end
$$;

revoke all on function public.photo_put_ok(text, text, bigint), public.photo_del_ok(text, text), public.photo_store_usage() from public, anon;
grant execute on function public.photo_put_ok(text, text, bigint) to anon, authenticated;
grant execute on function public.photo_del_ok(text, text), public.photo_store_usage() to authenticated;

commit;

-- check: 3 functions, and an empty list
select count(*) as functions, (select count(*) from public.photo_files) as photos from pg_proc where proname in ('photo_put_ok', 'photo_del_ok', 'photo_store_usage');
