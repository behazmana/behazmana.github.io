-- =====================================================================
-- Two guards. Safe to run more than once. One transaction: if any line fails, nothing changes.
-- 1. No passwords. The site signs people in only with an emailed code (or Google), but the sign-in service also accepts passwords
--    from anyone who calls it directly. Someone could register another person's email with a password of their own, wait until that
--    person confirms the mail, and then come in with the password. From now on a password is never kept, whoever sends it.
--    Undo: drop trigger no_passwords on auth.users;
-- 2. Reviews: a maker cannot review themselves, and a person writes at most one review per maker in 30 days.
--    Only where reviews.user_id exists (add-review-photos.sql). Run this file again after that one.
--    Undo: drop trigger reviews_fair on public.reviews;
-- =====================================================================
begin;

create or replace function public.no_passwords() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.encrypted_password := null;
  return new;
end $$;
revoke all on function public.no_passwords() from public, anon, authenticated;
drop trigger if exists no_passwords on auth.users;
create trigger no_passwords before insert or update of encrypted_password on auth.users
  for each row execute function public.no_passwords();
update auth.users set encrypted_password = null where encrypted_password is not null;

create or replace function public.reviews_fair() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_owner() then return new; end if;
  if new.maker_id = public.my_maker_id() then
    raise exception 'own review' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('behazmana.reviews_throttle'));   -- the same lock as the flood guard: two at once cannot both pass
  if exists (select 1 from public.reviews r where r.maker_id = new.maker_id and r.user_id = auth.uid() and r.created_at > now() - interval '30 days') then
    raise exception 'already reviewed' using errcode = '23505';
  end if;
  return new;
end $$;
revoke all on function public.reviews_fair() from public, anon, authenticated;
drop trigger if exists reviews_fair on public.reviews;
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reviews' and column_name = 'user_id') then
    create trigger reviews_fair before insert on public.reviews for each row execute function public.reviews_fair();
  end if;
end $$;

commit;
