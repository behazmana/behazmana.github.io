-- =====================================================================
-- A short description (up to 200 characters) next to a photo's name. Needs add-posts.sql (already applied).
-- Safe to run more than once. Nothing is deleted. If any line fails, nothing changes.
-- =====================================================================
begin;

alter table public.photo_posts add column if not exists note text;
alter table public.photo_posts drop constraint if exists photo_posts_note_ck;
alter table public.photo_posts add constraint photo_posts_note_ck check (note is null or char_length(note) <= 200);

-- the same public view as before, with the description added at the end
create or replace view public.public_photo_posts with (security_invoker = false) as
  select p.maker_id, p.photo, p.caption, p.note
  from public.photo_posts p join public.makers m on m.id = p.maker_id
  where m.status = 'approved' and public.can_see_maker(m.id, m.is_test) and p.photo = any(m.photos);
revoke all on public.public_photo_posts from public, anon, authenticated;
grant select on public.public_photo_posts to anon, authenticated;

commit;
