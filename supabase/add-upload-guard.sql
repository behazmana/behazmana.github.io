-- =====================================================================
-- Guard for photo uploads, and a storage warning that counts everything (thread "Make the backend fast and smooth", 22.12.2026).
--   a. "uploads within limits": one more rule on top of the existing upload rules (restrictive: both must agree, so re-running any
--      other file does not undo it).
--        * photos of makers and pieces: only someone signed in (the sign-up form uploads after the emailed code), and at most
--          400 files an hour and 150 MB a day per person. A full sign-up is about 100 files with the small copies.
--        * buckets open to everyone (pictures in a request, photos in a review): at most 150 files an hour and 60 MB a day in each.
--        * the owner has no limit.
--      Above that the upload is refused, and the site says the photo did not go up.
--   b. The free 1 GB belongs to the whole Supabase organization, not to one project. storage_elsewhere_bytes() is what the OTHER project
--      (the beta) takes. It is written here by hand: this database cannot see the other one. If the beta grows,
--      run the function again with the new number.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- To undo: drop policy "uploads within limits" on storage.objects;
-- =====================================================================
begin;

create or replace function public.upload_ok(p_bucket text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me text := auth.uid()::text;
  hour_n bigint;
  day_b bigint;
begin
  if public.is_owner() then return true; end if;
  if p_bucket in ('maker-photos', 'listing-photos') then
    if me is null then return false; end if;
    select count(*) filter (where o.created_at > now() - interval '1 hour'), coalesce(sum((o.metadata ->> 'size')::bigint), 0)
      into hour_n, day_b
      from storage.objects o
     where o.bucket_id in ('maker-photos', 'listing-photos') and o.owner_id = me and o.created_at > now() - interval '1 day';
    return hour_n < 400 and day_b < 150000000;
  end if;
  select count(*) filter (where o.created_at > now() - interval '1 hour'), coalesce(sum((o.metadata ->> 'size')::bigint), 0)
    into hour_n, day_b
    from storage.objects o
   where o.bucket_id = p_bucket and o.created_at > now() - interval '1 day';
  return hour_n < 150 and day_b < 60000000;
end
$$;
revoke all on function public.upload_ok(text) from public;
grant execute on function public.upload_ok(text) to anon, authenticated;

drop policy if exists "uploads within limits" on storage.objects;
create policy "uploads within limits" on storage.objects
  as restrictive for insert to anon, authenticated
  with check (public.upload_ok(bucket_id));

-- b. what the other project takes, in bytes (the beta's copies were deleted 22.12; 30 MB is kept aside for what people upload there)
create or replace function public.storage_elsewhere_bytes() returns bigint
language sql immutable set search_path = '' as $$ select 30000000::bigint $$;
revoke all on function public.storage_elsewhere_bytes() from public, anon, authenticated;

create or replace function public.storage_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_owner() is not true then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'used_bytes', public.storage_used_bytes() + public.storage_elsewhere_bytes(),
    'limit_bytes', 1000000000,
    'files', (select count(*) from storage.objects));
end
$$;
revoke all on function public.storage_usage() from public, anon;
grant execute on function public.storage_usage() to authenticated;

-- the same check as in schema.sql (29.5); only "used" now includes the other project
create or replace function public.check_storage_alert()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  lim constant numeric := 1000000000;
  used bigint;
  pct numeric;
  mb text;
  added int;
begin
  perform pg_advisory_xact_lock(hashtext('behazmana.storage_alert'));
  used := public.storage_used_bytes() + public.storage_elsewhere_bytes();
  pct := used * 100 / lim;
  mb := round(used / 1000000.0)::text;
  if pct < 85 then delete from public.storage_alerts where level = 90; end if;
  if pct < 65 then delete from public.storage_alerts where level = 70; end if;

  if pct >= 90 then
    insert into public.storage_alerts (level, used_bytes) values (90, used) on conflict (level) do nothing;
    get diagnostics added = row_count;
    insert into public.storage_alerts (level, used_bytes) values (70, used) on conflict (level) do nothing;   -- no late 70% message after the 90% one
    if added > 0 then
      perform public.notify_owner('המקום לתמונות כמעט מלא',
        'בשימוש ' || mb || ' מתוך 1000 מגה. כדאי לטפל בזה עכשיו, לפני שהשירות יגביל את האתר. כתבו למי שבנה את האתר.',
        'https://behazmana.github.io/#admin');
    end if;
  elsif pct >= 70 then
    insert into public.storage_alerts (level, used_bytes) values (70, used) on conflict (level) do nothing;
    get diagnostics added = row_count;
    if added > 0 then
      perform public.notify_owner('המקום לתמונות מתמלא',
        'בשימוש ' || mb || ' מתוך 1000 מגה. עדיין יש זמן להתארגן. כתבו למי שבנה את האתר.',
        'https://behazmana.github.io/#admin');
    end if;
  end if;
end
$$;
revoke all on function public.check_storage_alert() from public, anon, authenticated;

commit;

-- check: the rule should be listed, and the total in MB
select policyname, permissive from pg_policies where schemaname = 'storage' and policyname = 'uploads within limits';
select round((public.storage_used_bytes() + public.storage_elsewhere_bytes()) / 1000000.0) as total_mb;
