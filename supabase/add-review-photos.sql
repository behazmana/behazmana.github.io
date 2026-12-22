-- =====================================================================
-- Photos in reviews (thread "Redesign creator reviews", 22.12.2026).
--   A buyer who writes a review may add up to 3 photos of what they got (camera or gallery, made smaller on the phone first).
--   Words, stars and photos all show at once (Yoav's choice, 22.12). The owner can remove the photos of a review in #admin.
--   a. review-photos: a PUBLIC bucket. Anyone may upload (a review needs no account), only JPEG, up to 3 MB,
--      only under v/ with a random name. No one can LIST the bucket; the owner may delete.
--   b. reviews.photos (up to 3 paths in that bucket).
--   c. public_reviews shows them.
--   Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

-- a. the bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 3145728, array['image/jpeg'])
on conflict (id) do update
  set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "anyone uploads review photos" on storage.objects;
create policy "anyone uploads review photos" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'review-photos'
    and name ~ '^v/[A-Za-z0-9-]{20,40}[.]jpg$'
  );

drop policy if exists "owner deletes review photos" on storage.objects;
create policy "owner deletes review photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-photos' and public.is_owner());

-- b. the columns
alter table public.reviews add column if not exists photos text[] not null default '{}';
alter table public.reviews drop constraint if exists reviews_photos_ck;
alter table public.reviews add constraint reviews_photos_ck check (
  cardinality(photos) <= 3
  and array_to_string(photos, '|') ~ '^(v/[A-Za-z0-9-]{20,40}[.]jpg([|]v/[A-Za-z0-9-]{20,40}[.]jpg)*)?$'
);
-- a visitor may send photos with a new review (the owner already has update on the table, to remove them)
grant insert (maker_id, name, stars, body, photos) on public.reviews to anon, authenticated;

-- c. the public view: the same as before, plus the approved photos (a new last column, so old readers keep working)
create or replace view public.public_reviews with (security_invoker = false) as
  select r.id, r.maker_id, r.name, r.stars, r.body, r.created_at,
         r.photos
  from public.reviews r
  where r.status = 'approved'
    and exists (select 1 from public.makers m where m.id = r.maker_id and public.can_see_maker(m.id, m.is_test));
revoke all on public.public_reviews from public, anon, authenticated;
grant select on public.public_reviews to anon, authenticated;

commit;

-- check: photos should be listed
select column_name from information_schema.columns where table_schema = 'public' and table_name = 'reviews' and column_name = 'photos';
-- To undo (photos are then gone for good):
--   first re-create public_reviews without photos (as in schema.sql), then: alter table public.reviews drop column photos;
