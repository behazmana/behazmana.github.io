-- =====================================================================
-- 31. A maker's address (not required). It is shown on the maker's own page, so buyers can find them.
--     On the map a maker still stands on the centre of their city, never on the address.
--     Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
--     Works whether or not add-workshop-photos.sql was run before it.
-- =====================================================================
begin;

alter table public.makers add column if not exists address text not null default '';
alter table public.makers drop constraint if exists makers_address_ck;
alter table public.makers add constraint makers_address_ck check (char_length(address) <= 120);
grant insert (address) on public.makers to anon, authenticated;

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
             address
      from public.makers
      where status = 'approved' and public.can_see_maker(id, is_test)
  $v$, ws);
  execute format($v$
    create or replace view public.my_maker
      with (security_invoker = false)
    as
      select id, name, city, craft, craft_other, story, photos, portrait, phone_public, email_public, status, created_at, crafts, phone, reviews_url, theme, socials, gives_workshops, workshop_info%s, address
      from public.makers
      where email is not null
        and lower(btrim(email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  $v$, ws);
end $$;

commit;
