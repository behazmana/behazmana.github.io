-- =====================================================================
-- Photos of a maker's workshop (up to 8), shown only inside the "workshops" part of the profile.
-- Needs add-socials.sql (already applied). Safe to run more than once. Nothing is deleted.
-- Everything is inside one transaction: if any line fails, nothing changes.
--
-- Who may write it: the same as the rest of the profile (the policy "maker edits own profile" and the owner).
-- The column is not granted for insert, so a signup cannot set it.
-- public_photo_thumbs is not changed: these photos are new uploads, and their small copy is made on upload.
-- =====================================================================
begin;

alter table public.makers add column if not exists workshop_photos text[] not null default '{}';
alter table public.makers drop constraint if exists makers_workshop_photos_ck;
alter table public.makers add constraint makers_workshop_photos_ck check (
  cardinality(workshop_photos) <= 8
  and array_position(workshop_photos, null) is null
  and char_length(array_to_string(workshop_photos, ' ')) <= 1600
  and (cardinality(workshop_photos) = 0
       or array_to_string(workshop_photos, ' ') ~ '^[A-Za-z0-9_-]+/[A-Za-z0-9._-]+( [A-Za-z0-9_-]+/[A-Za-z0-9._-]+)*$')
);

-- the same two views as before, with the new column added at the end
create or replace view public.public_makers
  with (security_invoker = false)
as
  select id, name, city, craft, story, photos, portrait,
         case when phone_public then phone end as contact_phone,
         craft_other,
         case when email_public then email end as contact_email,
         crafts,
         reviews_url,
         theme,
         socials,
         gives_workshops,
         workshop_info,
         workshop_photos
  from public.makers
  where status = 'approved' and public.can_see_maker(id, is_test);

create or replace view public.my_maker
  with (security_invoker = false)
as
  select id, name, city, craft, craft_other, story, photos, portrait, phone_public, email_public, status, created_at, crafts, phone, reviews_url, theme, socials, gives_workshops, workshop_info, workshop_photos
  from public.makers
  where email is not null
    and lower(btrim(email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')));

commit;
