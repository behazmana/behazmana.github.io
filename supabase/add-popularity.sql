-- =====================================================================
-- Which makers people turn to: for the "most contacted" order on the site.
--   * maker_contacts: one number per maker and day: taps on WhatsApp / phone / mail. No person, address or device is stored.
--     A day stops at 5, so repeated taps or a bot cannot push a maker up much.
--   * track_maker_contact(): adds one tap. The owner's taps, the maker's own taps and test or unapproved makers are not counted.
--   * public_maker_popularity: per approved maker, one number and "is new" (joined in the last 45 days). Nothing about buyers.
--     number = 3 x different buyers whose request reached the maker + counted contact taps, in the last 180 days.
--     "Different buyers" is by the contact written in the request, so ten test requests with one contact count once.
--     Requests made with the owner's address or with the maker's own email or phone are not counted.
-- Needs add-buyer-routing.sql (run on 8.12). Safe to run more than once. One transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.maker_contacts (
  maker_id uuid not null references public.makers(id) on delete cascade,
  day      date not null default current_date,
  n        integer not null default 1,
  primary key (maker_id, day)
);
alter table public.maker_contacts enable row level security;   -- no policies and no grants: only the function and the view below touch it
revoke all on public.maker_contacts from public, anon, authenticated;

create or replace function public.track_maker_contact(p_maker uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_owner() or p_maker = public.my_maker_id() then return; end if;
  if not exists (select 1 from public.makers m where m.id = p_maker and m.status = 'approved' and m.is_test = false) then return; end if;
  insert into public.maker_contacts as c (maker_id) values (p_maker)
  on conflict (maker_id, day) do update set n = least(c.n + 1, 5);
end
$$;
revoke all on function public.track_maker_contact(uuid) from public;
grant execute on function public.track_maker_contact(uuid) to anon, authenticated;

create or replace view public.public_maker_popularity with (security_invoker = false) as
  select m.id as maker_id,
         3 * (select count(distinct lower(btrim(q.contact)))
                from public.request_routes rr join public.requests q on q.id = rr.request_id
               where rr.maker_id = m.id
                 and rr.created_at > now() - interval '180 days'
                 and lower(btrim(q.contact)) <> 'behazmana1@gmail.com'
                 and lower(btrim(q.contact)) is distinct from lower(btrim(m.email))
                 and btrim(q.contact) is distinct from btrim(m.phone))
         + (select coalesce(sum(c.n), 0) from public.maker_contacts c where c.maker_id = m.id and c.day > current_date - 180) as n,
         m.created_at > now() - interval '45 days' as is_new
    from public.makers m
   where m.status = 'approved' and m.is_test = false;
revoke all on public.public_maker_popularity from public, anon, authenticated;
grant select on public.public_maker_popularity to anon, authenticated;

commit;

-- check: one row per approved maker
select count(*) as makers, coalesce(sum(n), 0) as total from public.public_maker_popularity;
