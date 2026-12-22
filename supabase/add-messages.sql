-- =====================================================================
-- Messages to the owner, inside the site. Anyone can write (signed in or not); the owner answers in the admin screen.
--   * One conversation per person: by account when signed in, otherwise by a secret random code kept on their device.
--   * Nobody touches the two tables directly. Only the functions below do, and each one checks who is asking.
--   * A person who wrote before signing in keeps the conversation: with the code in hand, signing in moves it to the account.
--   * When the owner answers, the helper script (tools/robot.gs) mails "there is an answer", without the answer itself.
--   * Flood guard: 8 messages in 10 minutes per conversation, 40 new conversations and 200 messages per hour overall.
-- Needs schema.sql (is_owner), add-robot.sql (robot_check) and add-push.sql (push_send).
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.contact_threads (
  id          uuid primary key default gen_random_uuid(),
  token       uuid not null unique,
  user_id     uuid unique references auth.users (id) on delete cascade,
  email       text check (email is null or char_length(email) between 5 and 120),
  created_at  timestamptz not null default now(),
  last_at     timestamptz not null default now(),
  closed      boolean not null default false,
  person_seen timestamptz not null default now(),   -- when the person last opened the conversation
  owner_seen  timestamptz,                          -- when the owner last opened it
  mail_due    timestamptz,                          -- an answer waits to be announced by mail
  mail_claim  timestamptz,
  mail_sent   timestamptz,
  mail_tries  int not null default 0
);
create table if not exists public.contact_messages (
  id         bigint generated always as identity primary key,
  thread_id  uuid not null references public.contact_threads (id) on delete cascade,
  from_owner boolean not null default false,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists contact_messages_thread_idx on public.contact_messages (thread_id, id);
create index if not exists contact_messages_time_idx on public.contact_messages (created_at);
create index if not exists contact_threads_last_idx on public.contact_threads (last_at desc);
-- no policies and no grants: only the functions below reach these
alter table public.contact_threads  enable row level security;
alter table public.contact_messages enable row level security;
revoke all on public.contact_threads, public.contact_messages from public, anon, authenticated;

-- (inside only) the conversation of whoever is asking
create or replace function public.contact_find(p_token uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_mine uuid; v_guest uuid;
begin
  if p_token is not null then
    select t.id into v_guest from public.contact_threads t where t.token = p_token and t.user_id is null;
  end if;
  if v_uid is null then return v_guest; end if;
  select t.id into v_mine from public.contact_threads t where t.user_id = v_uid;
  if v_guest is null then return v_mine; end if;
  if v_mine is null then
    update public.contact_threads set user_id = v_uid, email = coalesce(nullif(auth.jwt() ->> 'email', ''), email) where id = v_guest;
    return v_guest;
  end if;
  update public.contact_messages set thread_id = v_mine where thread_id = v_guest;
  update public.contact_threads m set last_at = greatest(m.last_at, g.last_at), closed = m.closed and g.closed,
         person_seen = least(m.person_seen, g.person_seen), owner_seen = case when m.owner_seen is null or g.owner_seen is null then null else least(m.owner_seen, g.owner_seen) end,
         mail_due = coalesce(m.mail_due, g.mail_due)
    from public.contact_threads g where m.id = v_mine and g.id = v_guest;
  delete from public.contact_threads where id = v_guest;
  return v_mine;
end $$;
revoke all on function public.contact_find(uuid) from public, anon, authenticated;

-- (inside only) the messages of one conversation, the newest 200, oldest first
create or replace function public.contact_list(p_thread uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'us', x.from_owner, 'body', x.body, 'at', x.created_at) order by x.created_at, x.id), '[]'::jsonb)
  from (select * from public.contact_messages m where m.thread_id = p_thread order by m.created_at desc, m.id desc limit 200) x
$$;
revoke all on function public.contact_list(uuid) from public, anon, authenticated;

-- the person reads. p_seen = false only counts what is new (for the small mark), true means they are looking at it now
create or replace function public.contact_read(p_token uuid default null, p_seen boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := public.contact_find(p_token); t public.contact_threads%rowtype; n int;
begin
  if v is null then return null; end if;
  select * into t from public.contact_threads where id = v;
  select count(*) into n from public.contact_messages m where m.thread_id = v and m.from_owner and m.created_at > t.person_seen;
  if p_seen then
    update public.contact_threads set person_seen = clock_timestamp(), mail_due = null where id = v and (n > 0 or mail_due is not null);
  end if;
  return jsonb_build_object('unread', n, 'email', t.email, 'mine', t.user_id is not null, 'messages', public.contact_list(v));
end $$;

-- the person writes. p_token is made on their device; p_email is asked only from someone who is not signed in
create or replace function public.contact_send(p_token uuid, p_body text, p_email text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid; v_uid uuid := auth.uid(); v_body text := btrim(coalesce(p_body, '')); v_mail text; n int; v_first boolean;
begin
  if p_token is null or char_length(v_body) not between 1 and 2000 then raise exception 'bad message' using errcode = '22023'; end if;
  if public.is_owner() then raise exception 'the owner answers from the admin screen' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('behazmana.contact_send'));   -- one at a time, so a burst cannot slip through
  select count(*) into n from public.contact_messages where not from_owner and created_at > now() - interval '1 hour';
  if n >= 200 then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  v := public.contact_find(p_token);
  if v is null then
    select count(*) into n from public.contact_threads where created_at > now() - interval '1 hour';
    if n >= 40 then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
    v_mail := lower(btrim(coalesce(case when v_uid is null then p_email else auth.jwt() ->> 'email' end, '')));
    if v_uid is null and (char_length(v_mail) > 120 or v_mail !~ '^[^[:space:]@,;<>"]+@[^[:space:]@,;<>"]+\.[^[:space:]@,;<>"]{2,}$') then
      raise exception 'bad email' using errcode = '22023';
    end if;
    -- a code that already belongs to an account (someone signed out on this device) starts a new conversation with a new code
    if exists (select 1 from public.contact_threads where token = p_token) then raise exception 'token used' using errcode = '23505'; end if;
    insert into public.contact_threads (token, user_id, email) values (p_token, v_uid, nullif(v_mail, '')) returning id into v;
  else
    select count(*) into n from public.contact_messages where thread_id = v and not from_owner and created_at > now() - interval '10 minutes';
    if n >= 8 then raise exception 'busy, try again later' using errcode = 'P0001'; end if;
  end if;
  -- the phone rings once, not for every line, until the owner has looked
  select not exists (select 1 from public.contact_messages m where m.thread_id = v and not m.from_owner
                       and m.created_at > coalesce(t.owner_seen, '-infinity'::timestamptz)) into v_first
    from public.contact_threads t where t.id = v;
  insert into public.contact_messages (thread_id, body) values (v, v_body);
  update public.contact_threads set last_at = clock_timestamp(), closed = false where id = v;
  if v_first then perform public.push_send('message'); end if;
  return public.contact_read(p_token, true);
end $$;

-- ---- the owner ----
-- every conversation, the ones that wait for an answer first. "maker" only when the account itself is a maker's (a typed email proves nothing)
create or replace function public.contact_admin_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(q) order by q.closed, q.unread = 0, q.last_at desc), '[]'::jsonb) from (
    select t.id, t.email, t.user_id is not null as member, t.closed, t.last_at,
           (select count(*) from public.contact_messages m where m.thread_id = t.id and not m.from_owner
               and m.created_at > coalesce(t.owner_seen, '-infinity'::timestamptz)) as unread,
           l.body as last_body, l.from_owner as last_us, k.id as maker_id, k.name as maker_name, k.status as maker_status
      from public.contact_threads t
      cross join lateral (select m.body, m.from_owner from public.contact_messages m where m.thread_id = t.id order by m.created_at desc, m.id desc limit 1) l
      left join lateral (select mk.id, mk.name, mk.status from public.makers mk
                          where t.user_id is not null and lower(mk.email) = lower(t.email)
                          order by mk.status = 'approved' desc, mk.created_at desc limit 1) k on true
     order by t.closed, t.last_at desc limit 200) q);
end $$;

create or replace function public.contact_admin_read(p_thread uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.contact_threads set owner_seen = clock_timestamp() where id = p_thread;
  return (select jsonb_build_object('seen', t.person_seen, 'closed', t.closed, 'messages', public.contact_list(t.id))
            from public.contact_threads t where t.id = p_thread);
end $$;

create or replace function public.contact_admin_send(p_thread uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  if not exists (select 1 from public.contact_threads where id = p_thread) then raise exception 'no such conversation' using errcode = 'P0002'; end if;
  insert into public.contact_messages (thread_id, from_owner, body) values (p_thread, true, btrim(p_body));
  update public.contact_threads set last_at = clock_timestamp(), closed = false, mail_tries = 0,
         mail_due = case when email is null then null else coalesce(mail_due, now()) end where id = p_thread;
  return public.contact_admin_read(p_thread);
end $$;

create or replace function public.contact_admin_close(p_thread uuid, p_closed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.contact_threads set closed = coalesce(p_closed, true) where id = p_thread;
end $$;

-- for "please delete what I wrote"
create or replace function public.contact_admin_delete(p_thread uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.contact_threads where id = p_thread;
end $$;

-- ---- the helper script ---- who should get "we answered you" now. Not someone who already read it, at most one mail an hour
-- per person and 40 in 24 hours, 3 tries. The link of someone without an account carries their code, so it opens on any device
create or replace function public.robot_take_contact_mail(p_key text, p_limit int default 5)
returns table (thread_id uuid, mail_to text, link_token uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_room int;
begin
  perform public.robot_check(p_key);
  perform pg_advisory_xact_lock(hashtext('robot_take_contact_mail'));
  select 40 - count(*) into v_room from public.contact_threads t where t.mail_sent > now() - interval '24 hours';
  return query
  update public.contact_threads t set mail_claim = now(), mail_tries = t.mail_tries + 1
   where t.id in (select x.id from public.contact_threads x
                   where x.mail_due < now() - interval '1 minute' and x.email is not null and x.mail_tries < 3
                     and (x.mail_claim is null or x.mail_claim < now() - interval '10 minutes')
                     and (x.mail_sent is null or x.mail_sent < now() - interval '1 hour')
                   order by x.mail_due limit greatest(0, least(v_room, coalesce(p_limit, 5), 20)))
  returning t.id, t.email, case when t.user_id is null then t.token end;
end $$;

create or replace function public.robot_contact_mail_done(p_key text, p_thread uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  -- an answer written while the mail was on its way still counts as announced: the mail only says "there is an answer"
  update public.contact_threads set mail_sent = now(), mail_due = null, mail_claim = null, mail_tries = 0 where id = p_thread;
end $$;

revoke all on function public.contact_read(uuid, boolean), public.contact_send(uuid, text, text),
  public.contact_admin_list(), public.contact_admin_read(uuid), public.contact_admin_send(uuid, text),
  public.contact_admin_close(uuid, boolean), public.contact_admin_delete(uuid),
  public.robot_take_contact_mail(text, int), public.robot_contact_mail_done(text, uuid) from public, anon, authenticated;
grant execute on function public.contact_read(uuid, boolean), public.contact_send(uuid, text, text) to anon, authenticated;
grant execute on function public.contact_admin_list(), public.contact_admin_read(uuid), public.contact_admin_send(uuid, text),
  public.contact_admin_close(uuid, boolean), public.contact_admin_delete(uuid) to authenticated;
grant execute on function public.robot_take_contact_mail(text, int), public.robot_contact_mail_done(text, uuid) to anon;

commit;
