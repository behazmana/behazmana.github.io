-- =====================================================================
-- Notifications to the owner's phone from the admin app (Web Push). Free.
-- Needs: schema.sql up to section 29 (is_owner, storage_alerts), and the Edge Function "push"
-- (supabase/functions/push/index.ts, "Verify JWT" off).
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- A notification says only WHAT KIND of thing waits. No names and no contact details leave the database.
-- A problem in here never stops a signup, a review or a photo from being saved.
-- =====================================================================
begin;

create extension if not exists pg_net with schema extensions;

-- 1. The owner's devices. Only the owner can see, add or remove them.
create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth       text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;
drop policy if exists "owner manages own devices" on public.push_subscriptions;
create policy "owner manages own devices" on public.push_subscriptions
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- 2. The notification key pair. The function creates it on first use. No policy and no grant for the site:
--    visitors and signed-in users (the owner too) cannot read it.
create table if not exists public.push_keys (
  id          int primary key check (id = 1),
  public_key  text not null,
  private_jwk jsonb not null,
  created_at  timestamptz not null default now()
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from public, anon, authenticated;
grant select, insert on public.push_keys to service_role;

-- 3. A random password between the database and the function. Created here, never typed by anyone.
create table if not exists public.push_config (
  id          int primary key check (id = 1),
  hook_secret text not null
);
alter table public.push_config enable row level security;
revoke all on public.push_config from public, anon, authenticated;
grant select on public.push_config to service_role;
insert into public.push_config (id, hook_secret)
values (1, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

-- 4. Ask the function to send. pg_net sends after the save is finished, so nothing waits for it.
create or replace function public.push_send(p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.push_subscriptions) then return; end if;
  perform net.http_post(
    url     := 'https://ierrrodoriperjrmfbun.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-push-secret', (select hook_secret from public.push_config where id = 1)),
    body    := jsonb_build_object('kind', p_kind)
  );
exception when others then
  null;
end
$$;
revoke all on function public.push_send(text) from public, anon, authenticated;

-- 5. The "send a test" button in the admin screen.
create or replace function public.push_test()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then raise exception 'not allowed'; end if;
  perform public.push_send('test');
end
$$;
revoke all on function public.push_test() from public, anon;
grant execute on function public.push_test() to authenticated;

-- 6. What needs the owner: a new request from a buyer, a maker waiting for approval, storage filling up (a new review: switched off, see below).
create or replace function public.push_new_maker() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'pending' then perform public.push_send('maker'); end if;
  return new;
end
$$;
revoke all on function public.push_new_maker() from public, anon, authenticated;
create or replace trigger makers_push after insert on public.makers
  for each row execute function public.push_new_maker();

-- a buyer's request. The owner's own requests stay silent.
create or replace function public.push_new_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_owner(), false) then perform public.push_send('request'); end if;
  return new;
end
$$;
revoke all on function public.push_new_request() from public, anon, authenticated;
create or replace trigger requests_push after insert on public.requests
  for each row execute function public.push_new_request();

create or replace function public.push_new_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  return new;   -- Yoav, 23.12.2026: no notification about a new review. To bring it back: perform public.push_send('review');
end
$$;
revoke all on function public.push_new_review() from public, anon, authenticated;
create or replace trigger reviews_push after insert on public.reviews
  for each row execute function public.push_new_review();

-- storage_alerts gets one row per warning (70 or 90). After the 90 row a 70 row is added silently: skip it.
create or replace function public.push_storage() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.level = 90 then
    perform public.push_send('storage_full');
  elsif not exists (select 1 from public.storage_alerts where level = 90) then
    perform public.push_send('storage');
  end if;
  return new;
end
$$;
revoke all on function public.push_storage() from public, anon, authenticated;
create or replace trigger storage_alerts_push after insert on public.storage_alerts
  for each row execute function public.push_storage();

commit;

-- A summary to read: all four should be 4, 1, 0 or more, and true.
select (select count(*) from pg_trigger where tgname in ('makers_push', 'requests_push', 'reviews_push', 'storage_alerts_push')) as triggers,
       (select count(*) from public.push_config) as secret_ready,
       (select count(*) from public.push_subscriptions) as devices,
       (select relrowsecurity from pg_class where oid = 'public.push_keys'::regclass) as keys_locked;

-- ---------------------------------------------------------------------
-- LATER, only after a test notification arrived: stop the old ntfy messages. Not run by this file.
-- (Remove the "--" and run these lines only. requests_notify is the ntfy message about buyer requests.)
-- drop trigger if exists requests_notify on public.requests;
-- drop trigger if exists listings_notify on public.listings;
-- drop trigger if exists makers_notify on public.makers;
-- drop trigger if exists reviews_notify on public.reviews;
-- The storage warning also goes through ntfy (public.notify_owner); it stops when the ntfy app is removed from the phone.
