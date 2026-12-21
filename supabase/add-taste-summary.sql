-- =====================================================================
-- 33. "מה אנשים אוהבים" in the admin screen (Yoav, 21.12.2026): which work photos people heart and save into collections most,
--     and how many hearts and collections there are. COUNTS ONLY: no name, email or account of whoever hearted or saved.
--   * taste_summary(): answers the owner only (anyone else gets "not allowed"). The owner's own hearts and collections never count.
--     Works whether or not add-collections.sql was run (then collections count as 0).
--   * The beta database may read the same counts with a long random key (see supabase/beta-sync.sql). Only the key's
--     fingerprint (SHA-256) is stored here, set once from the SQL editor: select public.set_taste_key('<fingerprint>');
-- Reads only. Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- To undo: drop function public.taste_summary(text); drop function public.set_taste_key(text); drop table public.taste_key;
-- =====================================================================
begin;

create table if not exists public.taste_key (
  id       int primary key check (id = 1),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$')
);
alter table public.taste_key enable row level security;
revoke all on public.taste_key from public, anon, authenticated;

create or replace function public.set_taste_key(p_hash text)
returns void language sql security definer set search_path = '' as $$
  insert into public.taste_key (id, key_hash) values (1, lower(p_hash))
  on conflict (id) do update set key_hash = excluded.key_hash;
$$;
revoke all on function public.set_taste_key(text) from public, anon, authenticated;   -- only the SQL editor

create or replace function public.taste_summary(p_key text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ok boolean := public.is_owner();
  v_owner uuid[];
  v_saved jsonb := '[]'::jsonb;
  v_cols int := 0; v_collectors int := 0; v_items int := 0;
begin
  if not v_ok and p_key is not null and length(p_key) >= 32 then
    select encode(pg_catalog.sha256(convert_to(p_key, 'UTF8')), 'hex') = k.key_hash into v_ok from public.taste_key k where k.id = 1;
  end if;
  if not coalesce(v_ok, false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select coalesce(array_agg(u.id), '{}') into v_owner from auth.users u where lower(u.email) = 'behazmana1@gmail.com';

  if to_regclass('public.saved_collections') is not null then
    execute $q$
      with items as (
        select sc.user_id, c.value ->> 'id' as col, split_part(it.value, E'\n', 1) as maker_id, split_part(it.value, E'\n', 2) as photo
          from public.saved_collections sc
          cross join lateral jsonb_array_elements(sc.data) c
          cross join lateral jsonb_array_elements_text(case when jsonb_typeof(c.value -> 'items') = 'array' then c.value -> 'items' else '[]'::jsonb end) it
         where not (sc.user_id = any($1))
      ), seen as (
        select maker_id, photo, count(distinct user_id)::int as n from items
         where exists (select 1 from public.makers m where m.id::text = items.maker_id and m.status = 'approved' and not m.is_test and items.photo = any(m.photos))
         group by 1, 2 order by n desc, photo limit 24
      )
      select (select count(*) from public.saved_collections sc, jsonb_array_elements(sc.data) where not (sc.user_id = any($1)))::int,
             (select count(distinct user_id) from items)::int,
             (select count(*) from items)::int,
             coalesce((select jsonb_agg(jsonb_build_object('m', maker_id, 'p', photo, 'n', n)) from seen), '[]'::jsonb)
    $q$ into v_cols, v_collectors, v_items, v_saved using v_owner;
  end if;

  return jsonb_build_object(
    'v', 1,
    'at', now(),
    'likes', (select count(*) from public.photo_likes l where not (l.user_id = any(v_owner))),
    'likers', (select count(distinct l.user_id) from public.photo_likes l where not (l.user_id = any(v_owner))),
    'collections', v_cols,
    'collectors', v_collectors,
    'saved', v_items,
    'top_liked', coalesce((
      select jsonb_agg(jsonb_build_object('m', x.maker_id, 'p', x.photo, 'n', x.n))
        from (select l.maker_id, l.photo, count(*)::int as n
                from public.photo_likes l join public.makers m on m.id = l.maker_id
               where not (l.user_id = any(v_owner)) and m.status = 'approved' and not m.is_test and l.photo = any(m.photos)
               group by 1, 2 order by n desc, l.photo limit 24) x), '[]'::jsonb),
    'top_saved', v_saved
  );
end
$$;
revoke all on function public.taste_summary(text) from public, anon, authenticated;
grant execute on function public.taste_summary(text) to anon, authenticated;   -- the function itself checks owner or key

commit;
