-- =====================================================================
-- Small copies for photos that were uploaded before the site made them itself.
-- The originals are not touched: this table only says "this photo has a small copy over there".
-- Only the owner writes it (with the button on the admin screen). Everyone reads the rows of approved makers' photos.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

create table if not exists public.photo_thumbs (
  photo      text primary key check (char_length(photo) between 3 and 200),
  thumb      text not null check (char_length(thumb) between 3 and 200),
  created_at timestamptz not null default now()
);
alter table public.photo_thumbs enable row level security;
revoke all on public.photo_thumbs from public, anon, authenticated;
grant select, insert, update, delete on public.photo_thumbs to authenticated;

drop policy if exists photo_thumbs_owner on public.photo_thumbs;
create policy photo_thumbs_owner on public.photo_thumbs for all to authenticated using (public.is_owner()) with check (public.is_owner());

create or replace view public.public_photo_thumbs with (security_invoker = false) as
  select t.photo, t.thumb
  from public.photo_thumbs t
  where exists (select 1 from public.makers m where m.status = 'approved' and public.can_see_maker(m.id, m.is_test) and (t.photo = any(m.photos) or t.photo = m.portrait));
revoke all on public.public_photo_thumbs from public, anon, authenticated;
grant select on public.public_photo_thumbs to anon, authenticated;

commit;
