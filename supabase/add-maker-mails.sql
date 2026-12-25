-- =====================================================================
-- 34. Mails to a maker about the sign-up: "you are approved" (by itself), and a rejection (only in the owner's own words).
--     * approving a waiting maker puts one mail in the queue. Makers approved before this file ran get nothing.
--     * reject_maker(): the owner's rejection. A mail is queued only when the owner wrote one; an empty text means no mail.
--     * the helper script (tools/robot.gs) sends what is in the queue, every 5 minutes.
--     Needs add-robot.sql. Safe to run more than once. Nothing is deleted. If any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.maker_mail (
  maker_id   uuid not null references public.makers(id) on delete cascade,
  kind       text not null check (kind in ('approved', 'rejected')),
  body       text check (char_length(body) <= 2000),   -- the owner's words, only in a rejection
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at    timestamptz,
  tries      int not null default 0,
  primary key (maker_id, kind),
  constraint maker_mail_body_ck check (kind = 'approved' or btrim(coalesce(body, '')) <> '')
);
-- no policies and no grants: only the functions below touch it
alter table public.maker_mail enable row level security;
revoke all on public.maker_mail from public, anon, authenticated;

create or replace function public.maker_approved_mail() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' and new.is_test = false and btrim(coalesce(new.email, '')) <> '' then
    begin
      insert into public.maker_mail (maker_id, kind) values (new.id, 'approved') on conflict do nothing;
    exception when others then null;   -- a mail is never worth losing an approval
    end;
  end if;
  return null;
end $$;
revoke all on function public.maker_approved_mail() from public, anon, authenticated;
drop trigger if exists makers_approved_mail_tr on public.makers;
create trigger makers_approved_mail_tr after update of status on public.makers for each row execute function public.maker_approved_mail();

-- the rejection and its mail are saved together, or not at all. Returns 'sent' (queued), 'quiet' (no mail) or 'gone' (not waiting any more)
create or replace function public.reject_maker(p_id uuid, p_mail text default '', p_note text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare v_mail text := btrim(coalesce(p_mail, ''), E' \n\r\t'); v_to text; v_test boolean;
begin
  if not coalesce(public.is_owner(), false) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.makers set status = 'rejected', admin_note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id and status = 'pending' returning btrim(coalesce(email, '')), is_test into v_to, v_test;
  if not found then return 'gone'; end if;
  if v_mail = '' then return 'quiet'; end if;
  if v_to = '' or v_test then raise exception 'no address for the mail' using errcode = '22023'; end if;
  insert into public.maker_mail (maker_id, kind, body) values (p_id, 'rejected', v_mail)
  on conflict (maker_id, kind) do update set body = excluded.body, created_at = now(), claimed_at = null, sent_at = null, tries = 0;
  return 'sent';
end $$;
revoke all on function public.reject_maker(uuid, text, text) from public, anon;
grant execute on function public.reject_maker(uuid, text, text) to authenticated;

-- What to send now. Only while the decision still stands, at most 3 tries, 3 days, and 60 mails in 24 hours.
create or replace function public.robot_take_maker_mail(p_key text, p_limit int default 5)
returns table (maker uuid, what text, mail_to text, maker_name text, words text)
language plpgsql security definer set search_path = '' as $$
declare v_room int;
begin
  perform public.robot_check(p_key);
  perform pg_advisory_xact_lock(hashtext('robot_take_maker_mail'));
  select 60 - count(*) into v_room from public.maker_mail q where q.sent_at > now() - interval '24 hours';
  return query
  with pick as (
    select q.maker_id, q.kind, btrim(m.email::text) as email, m.name::text as name, q.body
    from public.maker_mail q join public.makers m on m.id = q.maker_id
    where q.sent_at is null and q.tries < 3 and m.status = q.kind and m.is_test = false and btrim(coalesce(m.email, '')) <> ''
      and q.created_at > now() - interval '3 days'
      and (q.claimed_at is null or q.claimed_at < now() - interval '10 minutes')
    order by q.created_at
    limit greatest(0, least(v_room, coalesce(p_limit, 5), 20))
  ), claim as (
    update public.maker_mail t set claimed_at = now(), tries = t.tries + 1
    from pick p where t.maker_id = p.maker_id and t.kind = p.kind returning 1
  )
  select p.maker_id, p.kind, p.email, p.name, p.body from pick p;
end $$;

create or replace function public.robot_maker_mail_done(p_key text, p_maker uuid, p_what text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  update public.maker_mail set sent_at = now() where maker_id = p_maker and kind = p_what and sent_at is null;
end $$;

-- for the nightly check: how many wait for more than 2 hours
create or replace function public.robot_maker_mail_stuck(p_key text) returns int
language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_check(p_key);
  return (select count(*) from public.maker_mail q join public.makers m on m.id = q.maker_id
           where q.sent_at is null and m.status = q.kind and m.is_test = false
             and q.created_at between now() - interval '7 days' and now() - interval '2 hours');
end $$;

revoke all on function public.robot_take_maker_mail(text, int), public.robot_maker_mail_done(text, uuid, text), public.robot_maker_mail_stuck(text) from public, anon, authenticated;
grant execute on function public.robot_take_maker_mail(text, int), public.robot_maker_mail_done(text, uuid, text), public.robot_maker_mail_stuck(text) to anon;

commit;
notify pgrst, 'reload schema';

-- expected: 1 | 5
select (select count(*) from pg_trigger where tgname = 'makers_approved_mail_tr' and not tgisinternal) as trigger_ready,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
          and p.proname in ('maker_approved_mail', 'reject_maker', 'robot_take_maker_mail', 'robot_maker_mail_done', 'robot_maker_mail_stuck')) as functions_ready;
