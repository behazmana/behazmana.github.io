-- =====================================================================
-- What the helper script (tools/robot.gs) may do, and nothing more:
--   1. ask which makers should get a "you have a new request" mail, and report that it was sent
--   2. ask which work photos have no search words yet, and save the words
-- The script proves who it is with a long random key. Only the key's fingerprint (SHA-256) is stored here.
-- The key is set once, from the SQL editor, with the line the script prints. The site and visitors cannot set it.
-- Run add-photo-tags.sql first (and add-thumbs.sql, already applied). Safe to run more than once. Nothing is deleted.
-- =====================================================================
begin;

create table if not exists public.robot_settings (
  id       boolean primary key default true check (id),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  since    timestamptz not null default now()   -- requests that arrived before this are never mailed
);
create table if not exists public.route_mail (
  route_id   uuid primary key references public.request_routes(id) on delete cascade,
  maker_id   uuid not null,
  claimed_at timestamptz not null default now(),
  sent_at    timestamptz,
  tries      int not null default 1
);
create index if not exists route_mail_maker_idx on public.route_mail (maker_id, sent_at);
create table if not exists public.photo_tag_tries (
  photo text primary key,
  tries int not null default 0,
  last  timestamptz not null default now()
);
-- no policies and no grants: only the functions below touch these
alter table public.robot_settings  enable row level security;
alter table public.route_mail      enable row level security;
alter table public.photo_tag_tries enable row level security;
revoke all on public.robot_settings, public.route_mail, public.photo_tag_tries from public, anon, authenticated;

create or replace function public.set_robot_key(p_hash text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.robot_settings (id, key_hash) values (true, lower(p_hash))
  on conflict (id) do update set key_hash = excluded.key_hash;
  return 'ok';
end $$;
revoke all on function public.set_robot_key(text) from public, anon, authenticated;

create or replace function public.robot_check(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or not exists (select 1 from public.robot_settings s
       where s.key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) then
    raise exception 'bad robot key' using errcode = '28000';
  end if;
end $$;
revoke all on function public.robot_check(text) from public, anon, authenticated;

-- Who should get a mail now. One mail per maker covers all of their new requests.
-- Never: a closed request, a request the maker already opened, an older than 2 days one, a test or unapproved maker.
-- At most one mail per maker per hour, 60 mails in 24 hours, 3 tries per request.
create or replace function public.robot_take_mail(p_key text, p_limit int default 10)
returns table (mail_to text, route_ids uuid[])
language plpgsql security definer set search_path = '' as $$
declare v_room int;
begin
  perform public.robot_check(p_key);
  perform pg_advisory_xact_lock(hashtext('robot_take_mail'));
  select 60 - count(*) into v_room from (
    select distinct x.maker_id, x.sent_at from public.route_mail x where x.sent_at > now() - interval '24 hours') d;
  v_room := greatest(0, least(v_room, coalesce(p_limit, 10), 20));

  return query
  with pick as (
    select m.id as maker, m.email::text as email, array_agg(rr.id) as ids
    from public.request_routes rr
    join public.requests r on r.id = rr.request_id
    join public.makers m on m.id = rr.maker_id
    where rr.status = 'sent'
      and r.status <> 'closed'
      and m.status = 'approved' and m.is_test = false and coalesce(m.email, '') <> ''
      and rr.created_at > now() - interval '48 hours'
      and rr.created_at >= (select s.since from public.robot_settings s)
      and not exists (select 1 from public.route_mail x where x.route_id = rr.id
                        and (x.sent_at is not null or x.tries >= 3 or x.claimed_at > now() - interval '10 minutes'))
      and not exists (select 1 from public.route_mail x where x.maker_id = m.id
                        and (x.sent_at > now() - interval '1 hour'
                             or (x.sent_at is null and x.claimed_at > now() - interval '10 minutes')))
    group by m.id, m.email
    order by min(rr.created_at)
    limit v_room
  ), claim as (
    insert into public.route_mail as t (route_id, maker_id)
    select u.id, p.maker from pick p cross join lateral unnest(p.ids) as u(id)
    on conflict (route_id) do update set claimed_at = now(), tries = t.tries + 1
    returning 1
  )
  select p.email, p.ids from pick p;
end $$;

create or replace function public.robot_mail_done(p_key text, p_routes uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  update public.route_mail set sent_at = now() where route_id = any(p_routes) and sent_at is null;
end $$;

-- Work photos (not portraits, not workshop photos) of approved makers that have no search words yet. Newest makers first.
create or replace function public.robot_take_photos(p_key text, p_limit int default 5)
returns table (photo text, file text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.robot_check(p_key);
  return query
  with pick as (
    select u.p as ph,
           coalesce((select h.thumb from public.photo_thumbs h where h.photo = u.p),
                    case when u.p ~ '-2v\.jpg$' then regexp_replace(u.p, '-2v\.jpg$', '-sm.jpg') else u.p end) as f
    from public.makers m cross join lateral unnest(m.photos) as u(p)
    where m.status = 'approved' and m.is_test = false
      and u.p is distinct from m.portrait
      and char_length(u.p) between 3 and 200
      and not exists (select 1 from public.photo_tags g where g.photo = u.p)
      and not exists (select 1 from public.photo_tag_tries y where y.photo = u.p
                        and (y.tries >= 3 or y.last > now() - interval '1 hour'))
    order by m.created_at desc
    limit greatest(0, least(coalesce(p_limit, 5), 10))
  ), mark as (
    insert into public.photo_tag_tries as t (photo, tries)
    select distinct k.ph, 1 from pick k
    on conflict (photo) do update set tries = t.tries + 1, last = now()
    returning 1
  )
  select k.ph, k.f from pick k;
end $$;

create or replace function public.robot_save_tags(p_key text, p_photo text, p_tags text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  if not exists (select 1 from public.makers m where m.status = 'approved' and p_photo = any(m.photos)) then return; end if;
  insert into public.photo_tags (photo, tags) values (p_photo, left(coalesce(p_tags, ''), 200))
  on conflict (photo) do update set tags = excluded.tags;
end $$;

-- the daily free quota ran out: this was not the photo's fault, so the try is given back
create or replace function public.robot_release_photo(p_key text, p_photo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  update public.photo_tag_tries set tries = greatest(0, tries - 1) where photo = p_photo;
end $$;

revoke all on function public.robot_take_mail(text, int), public.robot_mail_done(text, uuid[]),
  public.robot_take_photos(text, int), public.robot_save_tags(text, text, text), public.robot_release_photo(text, text)
  from public, anon, authenticated;
grant execute on function public.robot_take_mail(text, int), public.robot_mail_done(text, uuid[]),
  public.robot_take_photos(text, int), public.robot_save_tags(text, text, text), public.robot_release_photo(text, text)
  to anon;

commit;
