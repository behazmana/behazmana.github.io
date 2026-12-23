-- =====================================================================
-- Nobody can fill the site on purpose (thread "Stop anyone from filling the site", 22.12.2026).
--   a. Every row a visitor can write has a size limit for the WHOLE row, whatever the field (lists inside lists, endless spaces, long words).
--   b. A daily budget of new data in the database: per person, for all newcomers together, and separately for approved makers, so that a flood by
--      strangers never blocks the makers. A person = the account, or for someone not signed in a one-day fingerprint of the network address
--      (the address itself is not kept). Also a brake that counts attempts that failed. Above it: 'busy, try again later' (P0001), as in the other guards.
--   c. Photos: people who are not approved makers have a small part of the space, together, for good. The rest is kept for makers.
--      In Supabase the final check runs again when the file is saved, one at a time, so many files at the same moment cannot slip through.
--   d. A photo is at most 6 MB (the site makes about 1 MB), and an account's free "details" field at most 6,000 bytes.
-- Needs schema.sql, add-upload-guard.sql, add-photo-store.sql, add-never-full.sql. Works with or without add-collections.sql and add-review-photos.sql:
-- run this file again after them, and after any re-run of the files above (they bring back the older upload_ok and photo_put_ok).
-- Safe to run more than once. One transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

-- ---------- who is asking ----------
create table if not exists public.fill_salt (id boolean primary key default true check (id), salt text not null default gen_random_uuid()::text);
insert into public.fill_salt default values on conflict do nothing;
create table if not exists public.fill_ledger (
  day   date not null,
  who   text not null,
  bytes bigint not null default 0,
  n     bigint not null default 0,
  primary key (day, who)
);
alter table public.fill_salt   enable row level security;
alter table public.fill_ledger enable row level security;
revoke all on public.fill_salt, public.fill_ledger from public, anon, authenticated;

create or replace function public.fill_who() returns text
language plpgsql stable security definer set search_path = '' as $$
declare h json; ip text;
begin
  if auth.uid() is not null then return 'u:' || auth.uid()::text; end if;
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
    ip := coalesce(nullif(btrim(h ->> 'cf-connecting-ip'), ''), nullif(substring(coalesce(h ->> 'x-forwarded-for', '') from '([^,[:space:]]+)[[:space:]]*$'), ''));
    if ip like '%:%' then ip := host(network(set_masklen(ip::inet, 64))); end if;   -- one home has a whole /64 of addresses
  exception when others then ip := null;
  end;
  return 'v:' || left(md5(coalesce(ip, '?') || current_date::text || (select salt from public.fill_salt)), 20);
end $$;
revoke all on function public.fill_who() from public, anon, authenticated;

-- a call from outside (the site, or anyone with the public key). The SQL editor and the daily jobs have no web request behind them
create or replace function public.fill_outside() returns boolean
language sql stable set search_path = '' as $$ select coalesce(current_setting('request.headers', true), '') <> '' $$;
revoke all on function public.fill_outside() from public, anon, authenticated;

-- ---------- a. one row, and the brake ----------
-- the brake keeps its number in a sequence, because a sequence does not go back when a save fails: attempts that fail take room for a while too
create sequence if not exists public.fill_brake_new minvalue 0 start 0;
create sequence if not exists public.fill_brake_makers minvalue 0 start 0;
revoke all on sequence public.fill_brake_new, public.fill_brake_makers from public, anon, authenticated;

create or replace function public.fill_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  sz bigint := octet_length(to_jsonb(new)::text);
  win bigint := (extract(epoch from now()) / 600)::bigint;   -- ten minutes
  v bigint; maker boolean;
begin
  if sz > tg_argv[0]::bigint then raise exception 'too big' using errcode = '22001'; end if;
  if not public.fill_outside() or public.is_owner() then return new; end if;
  maker := public.my_maker_id() is not null;
  if maker then select last_value into v from public.fill_brake_makers; else select last_value into v from public.fill_brake_new; end if;
  if v / 1000000000 <> win then v := win * 1000000000; end if;
  if v % 1000000000 + sz > 50000000 then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  perform setval(case when maker then 'public.fill_brake_makers' else 'public.fill_brake_new' end::regclass, v + sz);
  return new;
end $$;
revoke all on function public.fill_row() from public, anon, authenticated;

-- ---------- b. the budget of a day ----------
create or replace function public.fill_spend(p_table text, p_bytes bigint, p_rows bigint, p_max_rows bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  d constant date := current_date;
  me text; maker boolean; b bigint; cnt bigint; used bigint;
  one bigint; everyone bigint; pot text;
begin
  if p_rows = 0 or not public.fill_outside() or public.is_owner() then return; end if;
  me := public.fill_who();
  maker := public.my_maker_id() is not null;
  one := case when maker then 3000000 else 1000000 end;
  everyone := 15000000;
  pot := case when maker then 'all makers' else 'all newcomers' end;

  if p_max_rows > 0 then
    insert into public.fill_ledger as l (day, who, bytes, n) values (d, me || ' ' || p_table, 0, p_rows)
      on conflict (day, who) do update set n = l.n + excluded.n returning n into cnt;
    if cnt > p_max_rows and not maker then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  end if;
  insert into public.fill_ledger as l (day, who, bytes, n) values (d, me, p_bytes, 1)
    on conflict (day, who) do update set bytes = l.bytes + excluded.bytes, n = l.n + 1 returning bytes into b;
  if b > one then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  insert into public.fill_ledger as l (day, who, bytes, n) values (d, pot, p_bytes, 1)
    on conflict (day, who) do update set bytes = l.bytes + excluded.bytes, n = l.n + 1 returning bytes, n into b, cnt;
  if b > everyone then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  if cnt = 1 then delete from public.fill_ledger where day < d - 1; end if;

  -- the last stop, far before the 500 MB at which Supabase locks the database
  used := pg_database_size(current_database());
  if used > (case when maker then 460000000 else 420000000 end) then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  if b >= everyone * 0.7 then
    perform public.photo_store_alert('fill ' || d, 70, 'מישהו כותב לאתר הרבה מהרגיל', 'היום נכתב לאתר הרבה יותר מהרגיל. יש עצירה אוטומטית ואין סכנה לאתר, אבל כדאי להציץ במסך הניהול.');
  end if;
end $$;
revoke all on function public.fill_spend(text, bigint, bigint, bigint) from public, anon, authenticated;

create or replace function public.fill_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b bigint; c bigint;
begin
  select coalesce(sum(octet_length(to_jsonb(x)::text)), 0), count(*) into b, c from fill_new x;
  perform public.fill_spend(tg_table_name, b + c * 100, c, tg_argv[0]::bigint);
  return null;
end $$;
-- a change uses the same place again after the database tidies up, so it costs an eighth
create or replace function public.fill_after_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b bigint; c bigint;
begin
  select coalesce(sum(octet_length(to_jsonb(x)::text)), 0), count(*) into b, c from fill_new x;
  perform public.fill_spend(tg_table_name, b / 8 + c * 20, c, 0);
  return null;
end $$;
revoke all on function public.fill_after_insert(), public.fill_after_update() from public, anon, authenticated;

do $$
declare r record;
begin
  -- table, the most bytes in one row, the most new rows a day for one person who is not an approved maker (0 = only the bytes count)
  for r in select * from (values
      ('requests', 24000, 40), ('makers', 110000, 6), ('reviews', 6000, 30), ('listings', 14000, 0), ('photo_posts', 3000, 0),
      ('photo_likes', 700, 0), ('favorites', 500, 0), ('saved_collections', 260000, 0), ('request_routes', 4000, 0),
      ('contact_threads', 2000, 20), ('contact_messages', 9000, 150)) as t(name, max_row, max_day)
  loop
    if to_regclass('public.' || r.name) is null then continue; end if;
    execute format('drop trigger if exists aa_fill_row on public.%I', r.name);
    execute format('create trigger aa_fill_row before insert or update on public.%I for each row execute function public.fill_row(%L)', r.name, r.max_row);
    execute format('drop trigger if exists zz_fill_insert on public.%I', r.name);
    execute format('create trigger zz_fill_insert after insert on public.%I referencing new table as fill_new for each statement execute function public.fill_after_insert(%L)', r.name, r.max_day);
    execute format('drop trigger if exists zz_fill_update on public.%I', r.name);
    execute format('create trigger zz_fill_update after update on public.%I referencing new table as fill_new for each statement execute function public.fill_after_update()', r.name);
  end loop;
end $$;

-- the lists hold only what the site itself writes in them (array_length counts only the outer list)
alter table public.requests drop constraint if exists requests_lists_ck;
alter table public.requests add constraint requests_lists_ck check (
  cardinality(crafts) <= 10 and cardinality(delivery) <= 3
  and crafts <@ array['wood','leather','ceramic','jewelry','metal','glass','textile','paper','art','other']::text[]);
alter table public.makers drop constraint if exists makers_lists_ck;
alter table public.makers add constraint makers_lists_ck check (
  cardinality(crafts) <= 10 and cardinality(photos) <= 50 and char_length(array_to_string(photos, ' ')) <= 10000 and char_length(coalesce(portrait, '')) <= 200);
alter table public.photo_likes drop constraint if exists photo_likes_photo_ck;
alter table public.photo_likes add constraint photo_likes_photo_ck check (char_length(photo) between 1 and 200);

-- counters that reached their top are not written again and again
create or replace function public.track_photo(p_maker uuid, p_photo text, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind not in ('open', 'profile', 'contact') or not public.is_maker_photo(p_maker, p_photo) then return; end if;
  insert into public.photo_stats as s (maker_id, photo, kind) values (p_maker, p_photo, p_kind)
  on conflict (maker_id, photo, kind, day) do update set n = s.n + 1 where s.n < 2000;
end $$;
create or replace function public.track_maker_contact(p_maker uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_owner() or p_maker = public.my_maker_id() then return; end if;
  if not exists (select 1 from public.makers m where m.id = p_maker and m.status = 'approved' and m.is_test = false) then return; end if;
  insert into public.maker_contacts as c (maker_id) values (p_maker)
  on conflict (maker_id, day) do update set n = c.n + 1 where c.n < 5;
end $$;

-- ---------- c. photos ----------
-- the accounts of approved makers
create or replace function public.fill_trusted() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u join public.makers m on lower(btrim(m.email)) = lower(u.email)
   where m.status = 'approved' and u.email_confirmed_at is not null
$$;
revoke all on function public.fill_trusted() from public, anon, authenticated;

-- the owner's account (the live site and the beta have different ids)
create or replace function public.fill_owner() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u where lower(u.email) = 'behazmana1@gmail.com' and u.email_confirmed_at is not null limit 1
$$;
revoke all on function public.fill_owner() from public, anon, authenticated;

-- may p_uid add p_size bytes to this bucket in Supabase? p_size = 0 when it is not known yet
create or replace function public.fill_object_ok(p_bucket text, p_uid text, p_size bigint) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  beta constant boolean := to_regnamespace('beta_sync') is not null;
  hour_n bigint; day_b bigint; maker boolean;
begin
  if p_bucket in ('maker-photos', 'listing-photos') and p_uid is null then return false; end if;
  maker := p_uid is not null and exists (select 1 from public.fill_trusted() t where t::text = p_uid);
  if p_uid is not null then
    select count(*) filter (where o.created_at > now() - interval '1 hour'), coalesce(sum((o.metadata ->> 'size')::bigint), 0) into hour_n, day_b
      from storage.objects o where o.owner_id = p_uid and o.created_at > now() - interval '1 day';
    if hour_n >= (case when maker then 400 else 300 end) or day_b + p_size > (case when maker then 150000000 else 80000000 end) then return false; end if;
  end if;
  if p_bucket not in ('maker-photos', 'listing-photos') then   -- as before: each open bucket, everybody together
    select count(*) filter (where o.created_at > now() - interval '1 hour'), coalesce(sum((o.metadata ->> 'size')::bigint), 0) into hour_n, day_b
      from storage.objects o where o.bucket_id = p_bucket and o.created_at > now() - interval '1 day';
    if hour_n >= 150 or day_b + p_size > 60000000 then return false; end if;
  end if;
  if maker then return true; end if;
  -- everyone who is not an approved maker, together: a day, and for good. When a maker is approved their photos leave this count.
  -- (photos of makers with no owner are from before 22.12, when the sign-up form sent them without an account)
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0), coalesce(sum((o.metadata ->> 'size')::bigint) filter (where o.created_at > now() - interval '1 day'), 0)
    into hour_n, day_b
    from storage.objects o
   where case when o.owner_id is null then o.bucket_id not in ('maker-photos', 'listing-photos')
              else o.owner_id not in (select t::text from public.fill_trusted() t) and o.owner_id is distinct from public.fill_owner()::text end;
  return hour_n + p_size <= case when beta then 40000000 else 200000000 end and day_b + p_size <= case when beta then 20000000 else 100000000 end;
end $$;
revoke all on function public.fill_object_ok(text, text, bigint) from public, anon, authenticated;

create or replace function public.upload_ok(p_bucket text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return coalesce(public.is_owner(), false) or public.fill_object_ok(p_bucket, auth.uid()::text, 0);
end $$;
revoke all on function public.upload_ok(text) from public;
grant execute on function public.upload_ok(text) to anon, authenticated;

-- the rules above run before the file arrives. This runs when it is saved, with the real size, one file at a time
create or replace function public.fill_object_saved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.metadata is null then return new; end if;   -- the trial save before the upload; the rules check it
  perform pg_advisory_xact_lock(hashtext('behazmana.fill_objects'));
  if not public.storage_has_room() then raise exception 'storage is full' using errcode = 'P0001'; end if;
  if new.owner_id = public.fill_owner()::text then return new; end if;
  if not public.fill_object_ok(new.bucket_id, new.owner_id, coalesce((new.metadata ->> 'size')::bigint, 0)) then
    raise exception 'busy, try again later' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.fill_object_saved() from public, anon, authenticated;
drop trigger if exists fill_object_saved on storage.objects;
create trigger fill_object_saved before insert on storage.objects for each row execute function public.fill_object_saved();

update storage.buckets set file_size_limit = 6291456 where id in ('maker-photos', 'listing-photos') and file_size_limit > 6291456;

-- the same warning function as in add-photo-store.sql; every warning that is not about views says "storage" on the phone
create or replace function public.photo_store_alert(p_what text, p_level int, p_title text, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare added int;
begin
  insert into public.photo_store_alerts (what, level) values (p_what, p_level) on conflict do nothing;
  get diagnostics added = row_count;
  if added > 0 then
    perform public.notify_owner(p_title, p_text, 'https://behazmana.github.io/#admin');
    if to_regprocedure('public.push_send(text)') is not null then perform public.push_send(case when p_what like 'views%' then 'views' else 'storage' end); end if;
  end if;
exception when others then
  null;   -- a problem with a notification never stops a save
end $$;
revoke all on function public.photo_store_alert(text, int, text, text) from public, anon, authenticated;

-- Cloudflare R2: as in add-photo-store.sql, plus the part of the newcomers, fewer files a day, and 6 MB a photo
create or replace function public.photo_put_ok(p_bucket text, p_path text, p_size bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  owner boolean := coalesce(public.is_owner(), false);
  maker boolean;
  hour_n bigint; day_n bigint; day_b bigint; total bigint; pool bigint;
  cap constant bigint := 9000000000;
  pool_cap constant bigint := 2500000000;   -- everyone who is not an approved maker, for good
begin
  if p_size is null or p_size < 1 or p_size > 6291456 then return 'no'; end if;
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

  update public.photo_files set tries = tries + 1
   where bucket = p_bucket and path = p_path and uid is not distinct from me and size = p_size and tries < 3 and created_at > now() - interval '1 hour';
  if found then return 'ok'; end if;
  if exists (select 1 from public.photo_files where bucket = p_bucket and path = p_path) then return 'taken'; end if;

  -- 5,000 new files a day x 3 tries stays under Cloudflare's free million writes a month. Copies of older photos (no r2-) are not counted here
  select coalesce(sum(size), 0) + p_size, count(*) filter (where path like '%/r2-%' and created_at > now() - interval '1 day') into total, day_n from public.photo_files;
  if total > cap or day_n >= 5000 then return 'full'; end if;
  if not owner then
    maker := me is not null and exists (select 1 from public.fill_trusted() t where t = me);
    if p_bucket = 'request-refs' then
      select count(*) filter (where created_at > now() - interval '1 hour'), coalesce(sum(size), 0) into hour_n, day_b
        from public.photo_files where bucket = p_bucket and path like '%/r2-%' and created_at > now() - interval '1 day';
      if hour_n >= 150 or day_b + p_size > 60000000 then return 'no'; end if;
    else
      select count(*) filter (where created_at > now() - interval '1 hour'), coalesce(sum(size), 0) into hour_n, day_b
        from public.photo_files where uid = me and bucket <> 'request-refs' and created_at > now() - interval '1 day';
      if hour_n >= (case when maker then 400 else 300 end) or day_b + p_size > (case when maker then 150000000 else 80000000 end) then return 'no'; end if;
    end if;
    if not maker or p_bucket = 'request-refs' then
      select coalesce(sum(f.size), 0) + p_size, coalesce(sum(f.size) filter (where f.bucket <> 'request-refs' and f.created_at > now() - interval '1 day'), 0) + p_size,
             count(*) filter (where f.bucket <> 'request-refs' and f.created_at > now() - interval '1 day')
        into pool, day_b, day_n
        from public.photo_files f
       where f.path like '%/r2-%' and f.uid is distinct from public.fill_owner()
         and (f.uid is null or f.uid not in (select t from public.fill_trusted() t));
      -- pictures in requests have a day limit of their own (above), so a flood of accounts does not block buyers
      if pool > pool_cap or (p_bucket <> 'request-refs' and (day_b > 300000000 or day_n >= 1800)) then return 'no'; end if;
    end if;
  end if;
  insert into public.photo_files (bucket, path, size, uid) values (p_bucket, p_path, p_size, me);
  if pool >= pool_cap * 0.7 then
    perform public.photo_store_alert('space newcomers', 70, 'הרבה תמונות ממי שעוד לא אושר', 'תמונות של מי שאינם יוצרים מאושרים תופסות ' || round(pool / 1000000.0) || ' מתוך 2500 מגה ששמורים להם. המקום של היוצרים לא נפגע. כדאי לנקות.');
  end if;
  if total >= cap * 0.9 then
    perform public.photo_store_alert('space', 90, 'המקום לתמונות כמעט מלא', 'בשימוש ' || round(total / 1000000.0) || ' מתוך 9000 מגה. ב־9000 תמונות חדשות יחזרו לעלות לאחסון הישן. אין על זה חיוב.');
  elsif total >= cap * 0.7 then
    perform public.photo_store_alert('space', 70, 'המקום לתמונות מתמלא', 'בשימוש ' || round(total / 1000000.0) || ' מתוך 9000 מגה. עדיין יש זמן להתארגן.');
  end if;
  return 'ok';
end $$;
revoke all on function public.photo_put_ok(text, text, bigint) from public, anon;
grant execute on function public.photo_put_ok(text, text, bigint) to anon, authenticated;

-- ---------- d. the free details of an account ----------
create or replace function public.fill_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if octet_length(coalesce(new.raw_user_meta_data, '{}'::jsonb)::text) > 6000 then raise exception 'too big' using errcode = '22001'; end if;
  return new;
end $$;
revoke all on function public.fill_account() from public, anon, authenticated;
drop trigger if exists fill_account on auth.users;
create trigger fill_account before insert or update of raw_user_meta_data on auth.users for each row execute function public.fill_account();

commit;

-- check: guarded tables x 3 triggers, 2 more triggers, and the database in MB
select (select count(*) from pg_trigger where tgname in ('aa_fill_row', 'zz_fill_insert', 'zz_fill_update')) as table_triggers,
       (select count(*) from pg_trigger where tgname in ('fill_object_saved', 'fill_account')) as other_triggers,
       round(pg_database_size(current_database()) / 1000000.0, 1) as db_mb;
