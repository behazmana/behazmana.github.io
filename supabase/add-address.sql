-- =====================================================================
-- 31. A maker's address. It is shown on the maker's own page, so buyers can find them.
--     On the makers map the maker stands on the address (addr_lat, addr_lon). The maker's own browser finds
--     the point (OpenStreetMap Nominatim) when the address is saved. Without a point, the map uses the settlement.
--     Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
--     Works whether or not add-workshop-photos.sql was run before it.
-- =====================================================================
begin;

alter table public.makers add column if not exists address text not null default '';
alter table public.makers drop constraint if exists makers_address_ck;
alter table public.makers add constraint makers_address_ck check (char_length(address) <= 120);
grant insert (address) on public.makers to authenticated;   -- not anon: sign-up is only for someone signed in (add-verified-signup.sql)
alter table public.makers add column if not exists addr_lat double precision;
alter table public.makers add column if not exists addr_lon double precision;
alter table public.makers drop constraint if exists makers_addr_geo_ck;
alter table public.makers add constraint makers_addr_geo_ck check (
  (addr_lat is null and addr_lon is null) or (addr_lat between 29 and 33.6 and addr_lon between 34 and 36));
grant insert (addr_lat, addr_lon) on public.makers to authenticated;
revoke insert (address, addr_lat, addr_lon) on public.makers from anon;

do $$
declare
  ws text := case when exists (select 1 from information_schema.columns
                               where table_schema = 'public' and table_name = 'makers' and column_name = 'workshop_photos')
                  then ', workshop_photos' else '' end;
begin
  execute format($v$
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
             workshop_info%s,
             address, addr_lat, addr_lon
      from public.makers
      where status = 'approved' and public.can_see_maker(id, is_test)
  $v$, ws);
  execute format($v$
    create or replace view public.my_maker
      with (security_invoker = false)
    as
      select id, name, city, craft, craft_other, story, photos, portrait, phone_public, email_public, status, created_at, crafts, phone, reviews_url, theme, socials, gives_workshops, workshop_info%s, address, addr_lat, addr_lon
      from public.makers
      where email is not null
        and lower(btrim(email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  $v$, ws);
end $$;

commit;
