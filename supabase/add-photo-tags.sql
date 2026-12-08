-- =====================================================================
-- Search words per photo, written by the helper script (tools/robot.gs, through add-robot.sql). Run this before add-robot.sql.
-- Everyone reads the words of approved makers' photos. Only the owner writes.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- The site already reads the words (AUTO_TAGS in index.html) and works the same until this is run.
-- =====================================================================
begin;

create table if not exists public.photo_tags (
  photo      text primary key check (char_length(photo) between 3 and 200),
  tags       text not null default '' check (char_length(tags) <= 200),
  created_at timestamptz not null default now()
);
alter table public.photo_tags enable row level security;
revoke all on public.photo_tags from public, anon, authenticated;
grant select, insert, update, delete on public.photo_tags to authenticated;

drop policy if exists photo_tags_owner on public.photo_tags;
create policy photo_tags_owner on public.photo_tags for all to authenticated using (public.is_owner()) with check (public.is_owner());

create or replace view public.public_photo_tags with (security_invoker = false) as
  select t.photo, t.tags
  from public.photo_tags t
  where exists (select 1 from public.makers m where m.status = 'approved' and public.can_see_maker(m.id, m.is_test) and t.photo = any(m.photos));
revoke all on public.public_photo_tags from public, anon, authenticated;
grant select on public.public_photo_tags to anon, authenticated;

commit;
