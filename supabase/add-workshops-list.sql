-- =====================================================================
-- 32. Several workshops for one maker, each with its own photos and dates (makers.workshops, a list).
--     Run add-workshop-photos.sql and add-address.sql first (this file checks, and stops without changing anything if one is missing).
--     Safe to run more than once. Nothing is deleted. Everything is inside one transaction: if any line fails, nothing changes.
--
--     null = the maker has not saved the new list yet: the page then shows the one workshop from workshop_info and workshop_photos.
--     The site keeps writing the first workshop there too, so an older copy of the page still shows something right.
--     The column must stay nullable: the beta's sync adds makers from a database that may not have it yet.
--     Who may write it: the same as the rest of the profile (the policy "maker edits own profile" and the owner). Not granted for insert.
-- =====================================================================
begin;

do $$
begin
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_makers'
       and column_name in ('workshop_photos', 'address', 'addr_lat', 'addr_lon')) <> 4 then
    raise exception 'run add-workshop-photos.sql and add-address.sql before this file';
  end if;
end $$;

alter table public.makers add column if not exists workshops jsonb;
alter table public.makers drop constraint if exists makers_workshops_ck;
alter table public.makers add constraint makers_workshops_ck check (
  case when workshops is null then true
       when jsonb_typeof(workshops) <> 'array' then false
       else jsonb_array_length(workshops) <= 8 and char_length(workshops::text) <= 24000 end);

-- the same two views as in add-address.sql, with the new column added at the end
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
         workshop_photos,
         address, addr_lat, addr_lon,
         case when gives_workshops then workshops end as workshops
  from public.makers
  where status = 'approved' and public.can_see_maker(id, is_test);

create or replace view public.my_maker
  with (security_invoker = false)
as
  select id, name, city, craft, craft_other, story, photos, portrait, phone_public, email_public, status, created_at, crafts, phone, reviews_url, theme, socials, gives_workshops, workshop_info, workshop_photos, address, addr_lat, addr_lon, workshops
  from public.makers
  where email is not null
    and lower(btrim(email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')));

commit;
