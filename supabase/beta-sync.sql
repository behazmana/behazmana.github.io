-- =====================================================================
-- BETA DATABASE ONLY (Supabase project behazmana-beta). NEVER run this on the live database: it stops itself there.
-- Every 15 minutes the beta database reads the live site's PUBLIC data, the same that any visitor sees, and copies it here:
--   approved makers, their photo names, search words, small photo copies, reviews, and the "most contacted" numbers.
-- One way only: live -> beta. The live database is only READ, with its public key, through plain GET requests (pg_net).
-- What is never copied: buyers' requests, collections, likes, statistics, anything private.
-- Makers copied from live: the phone the maker shows on live (contact_phone, so WhatsApp and calls work as on live; Yoav 22.12), email becomes behazmana1+m<id>@gmail.com, so any contact reaches the owner.
-- What live decides wins for copied makers and reviews. Makers, reviews and everything else made in the beta stay as they are.
-- Photos are not copied by this: the beta page shows a picture from the live storage when the beta has no copy.
-- Run supabase/add-taste-summary.sql on the beta BEFORE this file (and run this file again after any re-run of it).
-- Safe to run more than once. To stop: select cron.unschedule('beta-sync-from-live');
-- =====================================================================
do $$ begin
  if exists (select 1 from auth.users where id = '0f048760-7882-45d3-8c2b-2fa090e4d0a2') then
    raise exception 'this is the LIVE database: beta-sync.sql runs only on behazmana-beta';
  end if;
end $$;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create schema if not exists beta_sync;
revoke all on schema beta_sync from public, anon, authenticated;

create table if not exists beta_sync.copied_makers (id uuid primary key);
create table if not exists beta_sync.copied_reviews (id uuid primary key);
create table if not exists beta_sync.pending (what text primary key, req bigint not null, asked_at timestamptz not null default now());
create table if not exists beta_sync.log (at timestamptz primary key default clock_timestamp(), note text not null);
-- the key the beta uses to read the counts of "מה אנשים אוהבים" from live (live keeps only its fingerprint, see add-taste-summary.sql)
create table if not exists beta_sync.settings (id int primary key check (id = 1), taste_key text not null);
insert into beta_sync.settings (id, taste_key) values (1, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (id) do nothing;
create table if not exists beta_sync.live_taste (id int primary key check (id = 1), data jsonb not null, at timestamptz not null default now());
alter table beta_sync.copied_makers enable row level security; alter table beta_sync.copied_reviews enable row level security;
alter table beta_sync.pending enable row level security; alter table beta_sync.log enable row level security;
alter table beta_sync.settings enable row level security; alter table beta_sync.live_taste enable row level security;

-- the makers and reviews that came from live so far
insert into beta_sync.copied_makers select id from public.makers where email like 'behazmana1+m%@gmail.com' on conflict do nothing;
insert into beta_sync.copied_reviews select r.id from public.reviews r join beta_sync.copied_makers c on c.id = r.maker_id on conflict do nothing;

-- 1. ask live for its public views (answers arrive a moment later in net._http_response)
create or replace function beta_sync.ask() returns void language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  foreach v in array array['public_makers', 'public_photo_posts', 'public_photo_tags', 'public_photo_thumbs', 'public_reviews', 'public_maker_popularity'] loop
    insert into beta_sync.pending (what, req, asked_at)
    values (v, net.http_get(
      url := 'https://ierrrodoriperjrmfbun.supabase.co/rest/v1/' || v || '?select=*',
      headers := jsonb_build_object('apikey', 'sb_publishable_Vdh0fFHScU2-vwiyqXCpPw_tVX00CJG', 'accept', 'application/json'),
      timeout_milliseconds := 30000), now())
    on conflict (what) do update set req = excluded.req, asked_at = excluded.asked_at;
  end loop;
  -- the counts of hearts and collections (a read-only function on live, answered only with the key)
  insert into beta_sync.pending (what, req, asked_at)
  values ('taste', net.http_post(
    url := 'https://ierrrodoriperjrmfbun.supabase.co/rest/v1/rpc/taste_summary',
    body := jsonb_build_object('p_key', (select taste_key from beta_sync.settings where id = 1)),
    headers := jsonb_build_object('apikey', 'sb_publishable_Vdh0fFHScU2-vwiyqXCpPw_tVX00CJG', 'content-type', 'application/json'),
    timeout_milliseconds := 30000), now())
  on conflict (what) do update set req = excluded.req, asked_at = excluded.asked_at;
end $$;

-- 2. apply the answers to the last ask. Each part on its own: a problem in one never stops the others
create or replace function beta_sync.apply() returns text language plpgsql security definer set search_path = '' as $$
declare
  a jsonb; j jsonb; rec public.makers; done text := '';
begin
  -- makers: all of them first, the rest refers to them
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req
   where p.what = 'public_makers' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' and jsonb_array_length(a) > 0 then
    alter table public.makers disable trigger user;
    for j in select * from jsonb_array_elements(a) loop
      begin
        if exists (select 1 from public.makers m where m.id = (j->>'id')::uuid) then
          if exists (select 1 from beta_sync.copied_makers c where c.id = (j->>'id')::uuid) then
            select * into rec from jsonb_populate_record((select m from public.makers m where m.id = (j->>'id')::uuid), j);
            update public.makers set name = rec.name, city = rec.city, craft = rec.craft, story = rec.story, photos = rec.photos,
                   portrait = rec.portrait, craft_other = rec.craft_other, crafts = rec.crafts, reviews_url = rec.reviews_url,
                   theme = rec.theme, socials = rec.socials, gives_workshops = rec.gives_workshops, workshop_info = rec.workshop_info,
                   workshop_photos = rec.workshop_photos, address = rec.address, addr_lat = rec.addr_lat, addr_lon = rec.addr_lon,
                   phone = nullif(j->>'contact_phone', ''), phone_public = nullif(j->>'contact_phone', '') is not null,
                   status = 'approved'
             where id = rec.id;
          end if;
        else
          insert into public.makers
          select * from jsonb_populate_record(null::public.makers, j || jsonb_build_object(
            'created_at', now(), 'email', 'behazmana1+m' || left(j->>'id', 8) || '@gmail.com', 'email_public', true,
            'phone', nullif(j->>'contact_phone', ''), 'phone_public', nullif(j->>'contact_phone', '') is not null, 'status', 'approved', 'admin_note', null, 'is_test', false));
          insert into beta_sync.copied_makers values ((j->>'id')::uuid) on conflict do nothing;
        end if;
      exception when others then
        insert into beta_sync.log (note) values ('maker ' || coalesce(j->>'id', '?') || ': ' || sqlerrm);
      end;
    end loop;
    -- a maker that live no longer shows leaves the beta too (only makers that came from live)
    delete from public.makers m using beta_sync.copied_makers c
     where m.id = c.id and not exists (select 1 from jsonb_array_elements(a) x where (x->>'id')::uuid = m.id);
    delete from beta_sync.copied_makers c where not exists (select 1 from public.makers m where m.id = c.id);
    alter table public.makers enable trigger user;
    done := done || 'makers ' || jsonb_array_length(a) || '; ';
  end if;

  -- photo names and notes of copied makers
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'public_photo_posts' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' then
    begin
      alter table public.photo_posts disable trigger user;
      delete from public.photo_posts pp using beta_sync.copied_makers c where pp.maker_id = c.id;
      insert into public.photo_posts (maker_id, photo, caption, note)
      select t.maker_id, t.photo, t.caption, t.note from jsonb_to_recordset(a) as t(maker_id uuid, photo text, caption text, note text)
       where exists (select 1 from beta_sync.copied_makers c where c.id = t.maker_id) on conflict do nothing;
      alter table public.photo_posts enable trigger user;
      done := done || 'posts ' || jsonb_array_length(a) || '; ';
    exception when others then insert into beta_sync.log (note) values ('posts: ' || sqlerrm); end;
  end if;

  -- search words and small photo copies (keyed by the photo path)
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'public_photo_tags' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' then
    begin
      insert into public.photo_tags (photo, tags) select photo, tags from jsonb_to_recordset(a) as t(photo text, tags text)
      on conflict (photo) do update set tags = excluded.tags;
      done := done || 'tags ' || jsonb_array_length(a) || '; ';
    exception when others then insert into beta_sync.log (note) values ('tags: ' || sqlerrm); end;
  end if;
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'public_photo_thumbs' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' then
    begin
      insert into public.photo_thumbs (photo, thumb) select photo, thumb from jsonb_to_recordset(a) as t(photo text, thumb text)
      on conflict (photo) do update set thumb = excluded.thumb;
      done := done || 'thumbs ' || jsonb_array_length(a) || '; ';
    exception when others then insert into beta_sync.log (note) values ('thumbs: ' || sqlerrm); end;
  end if;

  -- reviews of copied makers: live's own (same id and time); reviews written in the beta stay
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'public_reviews' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' then
    begin
      alter table public.reviews disable trigger user;
      insert into public.reviews (id, maker_id, name, stars, body, status, created_at)
      select t.id, t.maker_id, t.name, t.stars, t.body, 'approved', t.created_at
        from jsonb_to_recordset(a) as t(id uuid, maker_id uuid, name text, stars smallint, body text, created_at timestamptz)
       where exists (select 1 from beta_sync.copied_makers c where c.id = t.maker_id)
      on conflict (id) do update set name = excluded.name, stars = excluded.stars, body = excluded.body, status = 'approved';
      insert into beta_sync.copied_reviews select t.id from jsonb_to_recordset(a) as t(id uuid, maker_id uuid)
       where exists (select 1 from beta_sync.copied_makers c where c.id = t.maker_id) on conflict do nothing;
      delete from public.reviews rv using beta_sync.copied_reviews c
       where rv.id = c.id and not exists (select 1 from jsonb_array_elements(a) x where (x->>'id')::uuid = rv.id);
      delete from beta_sync.copied_reviews c where not exists (select 1 from public.reviews rv where rv.id = c.id);
      alter table public.reviews enable trigger user;
      done := done || 'reviews ' || jsonb_array_length(a) || '; ';
    exception when others then insert into beta_sync.log (note) values ('reviews: ' || sqlerrm); end;
  end if;

  -- "most contacted": the same number as live, as taps on the last days (a day holds at most 5)
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'public_maker_popularity' and r.status_code = 200;
  if jsonb_typeof(a) = 'array' then
    begin
      delete from public.maker_contacts mc using beta_sync.copied_makers c where mc.maker_id = c.id;
      insert into public.maker_contacts (maker_id, day, n)
      select t.maker_id, current_date - g, least(5, t.n - (g - 1) * 5)
        from jsonb_to_recordset(a) as t(maker_id uuid, n int), generate_series(1, greatest(0, ceil(t.n / 5.0)::int)) g
       where t.n > 0 and exists (select 1 from beta_sync.copied_makers c where c.id = t.maker_id);
      done := done || 'popularity; ';
    exception when others then insert into beta_sync.log (note) values ('popularity: ' || sqlerrm); end;
  end if;

  -- the counts of "מה אנשים אוהבים" from live (only once live has add-taste-summary.sql and the key)
  select (r.content)::jsonb into a from beta_sync.pending p join net._http_response r on r.id = p.req where p.what = 'taste' and r.status_code = 200;
  if jsonb_typeof(a) = 'object' then
    insert into beta_sync.live_taste (id, data, at) values (1, a, now()) on conflict (id) do update set data = excluded.data, at = excluded.at;
    done := done || 'taste; ';
  end if;

  delete from beta_sync.log where at < now() - interval '14 days';
  insert into beta_sync.log (note) values ('applied: ' || coalesce(nullif(done, ''), 'nothing (no answers yet)'));
  return done;
end $$;

revoke all on function beta_sync.ask() from public, anon, authenticated;
revoke all on function beta_sync.apply() from public, anon, authenticated;

-- in the beta, the admin's "מה אנשים אוהבים" shows live's counts once they arrive (the beta's own until then)
do $$ begin
  if to_regprocedure('public.taste_summary(text)') is not null
     and (select prosrc from pg_proc where oid = to_regprocedure('public.taste_summary(text)')) not like '%live_taste%' then
    if to_regprocedure('public.taste_summary_beta_own(text)') is not null then drop function public.taste_summary_beta_own(text); end if;
    alter function public.taste_summary(text) rename to taste_summary_beta_own;
    revoke all on function public.taste_summary_beta_own(text) from public, anon, authenticated;
    execute $f$
      create function public.taste_summary(p_key text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $b$
      begin
        if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
        return coalesce((select t.data || jsonb_build_object('from_live', true, 'at', t.at) from beta_sync.live_taste t where t.id = 1),
                        public.taste_summary_beta_own(null));
      end $b$ $f$;
    revoke all on function public.taste_summary(text) from public, anon, authenticated;
    grant execute on function public.taste_summary(text) to authenticated;
  end if;
end $$;

-- every 15 minutes: apply what the last ask brought, then ask again
select cron.unschedule(jobid) from cron.job where jobname = 'beta-sync-from-live';
select cron.schedule('beta-sync-from-live', '*/15 * * * *', 'select beta_sync.apply(); select beta_sync.ask();');

-- run once now (the answers are applied on the next run, or by: select beta_sync.apply();)
select beta_sync.ask();
-- the line to run ONCE on the LIVE database (after add-taste-summary.sql there), so live answers the beta's key:
select 'select public.set_taste_key(''' || encode(sha256(convert_to(taste_key, 'UTF8')), 'hex') || ''');' as run_this_on_live from beta_sync.settings;
