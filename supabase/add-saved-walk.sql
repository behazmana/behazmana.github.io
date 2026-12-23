-- =====================================================================
-- "עוד כמו זה" from what people keep together: like boards on Pinterest. Run add-collections.sql first.
--   a. saved_pairs: which two photos are kept together, by how many people and how strongly. Made again every hour.
--      Only pairs that at least two people keep are written, and never who.
--   b. photos_saved_walk(): the photos kept with this one (step 1), and the photos kept with those (step 2, weaker).
-- Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- The site works the same until this is run (it asks photos_saved_with() instead).
-- =====================================================================
begin;

create table if not exists public.saved_pairs (
  photo_a text not null,
  photo_b text not null,
  people  int  not null,
  weight  real not null,
  primary key (photo_a, photo_b)
);
alter table public.saved_pairs enable row level security;
revoke all on public.saved_pairs from public, anon, authenticated;

create or replace function public.refresh_saved_pairs() returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- one refresh at a time
  if not pg_try_advisory_xact_lock(hashtext('refresh_saved_pairs')) then return; end if;
  delete from public.saved_pairs where true;
  insert into public.saved_pairs (photo_a, photo_b, people, weight)
  with kept as (
    select sc.user_id, 'c' || c.ord as grp, split_part(it.value, E'\n', 2) as photo, it.ord as nth
      from public.saved_collections sc
      cross join lateral jsonb_array_elements(sc.data) with ordinality c(value, ord)
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(c.value -> 'items') = 'array' then c.value -> 'items' else '[]'::jsonb end) with ordinality it(value, ord)
    union all
    select pl.user_id, 'h', pl.photo, row_number() over (partition by pl.user_id order by pl.photo) from public.photo_likes pl
  ),
  -- the owner's own saves never count; a huge collection says little about any two photos in it, so at most 150 of it are read
  ok as (
    select distinct user_id, grp, photo from kept
     where user_id <> '0f048760-7882-45d3-8c2b-2fa090e4d0a2'::uuid and photo <> '' and nth <= 150
  ),
  sized as (select ok.*, count(*) over (partition by user_id, grp) as size from ok),
  -- one person counts once for a pair, by the closest place they keep both: a small collection says more than a big one, a collection more than hearts
  person as (
    select x.user_id, x.photo as a, y.photo as b, max((case when x.grp = 'h' then 0.5 else 1 end) / ln(1.72 + x.size)) as w
      from sized x join sized y on y.user_id = x.user_id and y.grp = x.grp and y.photo <> x.photo
     group by x.user_id, x.photo, y.photo
  )
  -- the 60 strongest of each photo are enough, and keep the table small
  select a, b, people, weight from (
    select a, b, count(*)::int as people, sum(w)::real as weight, row_number() over (partition by a order by sum(w) desc, b) as place
      from person group by a, b having count(*) >= 2
  ) t where place <= 60;
end $$;
revoke all on function public.refresh_saved_pairs() from public, anon, authenticated;

create or replace function public.photos_saved_walk(p_photo text)
returns table (photo text, people int, score real)
language sql stable security definer set search_path = '' as $$
  with one as (
    select s.photo_b as photo, s.people, s.weight / sum(s.weight) over () as part, s.weight / max(s.weight) over () as near
      from public.saved_pairs s where s.photo_a = p_photo order by s.weight desc limit 40
  ),
  next_ as (
    select o.photo as via, o.people as via_people, o.part, n.photo_b as photo, n.people, n.weight / sum(n.weight) over (partition by o.photo) as part2
      from one o join public.saved_pairs n on n.photo_a = o.photo
  ),
  two as (
    select n.photo, max(least(n.people, n.via_people)) as people, sum(n.part * n.part2) as chance
      from next_ n where n.photo <> p_photo and n.photo not in (select o.photo from one o) group by n.photo
  )
  select o.photo, o.people, o.near::real from one o
  union all
  select t.photo, t.people, (0.5 * t.chance / max(t.chance) over ())::real from two t
  order by 3 desc, 1 limit 60;
$$;
revoke all on function public.photos_saved_walk(text) from public, anon, authenticated;
grant execute on function public.photos_saved_walk(text) to anon, authenticated;

select public.refresh_saved_pairs();
do $$ begin
  if exists (select 1 from cron.job where jobname = 'behazmana-saved-pairs') then perform cron.unschedule('behazmana-saved-pairs'); end if;
end $$;
select cron.schedule('behazmana-saved-pairs', '10 * * * *', 'select public.refresh_saved_pairs()');

commit;
