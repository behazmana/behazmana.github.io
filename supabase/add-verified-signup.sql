-- =====================================================================
-- A maker's signup is accepted only from someone signed in with the same email (the emailed code).
-- Run AFTER the site with the code step on the signup form is published: an older copy of the site sends signups without it.
-- Run again after any re-run of schema.sql, which brings the old open rule back.
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

drop policy if exists "anon adds a pending maker" on public.makers;
drop policy if exists "verified email adds a pending maker" on public.makers;
create policy "verified email adds a pending maker" on public.makers
  for insert to authenticated
  with check (
    status = 'pending'
    and (public.is_owner() or lower(btrim(email)) = lower(coalesce(auth.jwt() ->> 'email', '')))
  );

revoke insert on public.makers from anon;   -- takes the column grants with it

commit;
