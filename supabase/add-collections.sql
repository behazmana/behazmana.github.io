-- =====================================================================
-- 32. Collections and reference pictures (thread "Add saved collections and reference photos", 20.12.2026).
--   a. saved_collections: a buyer's named collections of saved photos, one row per person, only they can read or change it.
--   b. request-refs: a PUBLIC bucket for pictures a buyer adds to a request from their phone (up to 10, made smaller on the phone first).
--      Anyone may upload (a request needs no account), only JPEG, up to 3 MB, only under r/ with a random name.
--      No one can LIST the bucket; a picture opens only with its exact link, which goes into the request text.
--   c. A request's text may be up to 4000 characters (was 2000), because each picture adds one line with its link.
--   d. photos_saved_with(): "saved together" photos for "עוד כמו זה", from everyone's collections and hearts, as counts only.
--   Safe to run more than once. Everything is inside one transaction: if any line fails, nothing changes.
-- =====================================================================
begin;

-- a. collections
create table if not exists public.saved_collections (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint saved_collections_data_ck check (jsonb_typeof(data) = 'array' and pg_column_size(data) <= 200000)
);
alter table public.saved_collections enable row level security;
revoke all on public.saved_collections from public, anon, authenticated;
grant select, insert, update, delete on public.saved_collections to authenticated;
drop policy if exists saved_collections_own on public.saved_collections;
create policy saved_collections_own on public.saved_collections
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- b. reference pictures
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-refs', 'request-refs', true, 3145728, array['image/jpeg'])
on conflict (id) do update
  set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "anyone uploads request refs" on storage.objects;
create policy "anyone uploads request refs" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'request-refs'
    and name ~ '^r/[A-Za-z0-9-]{20,40}[.]jpg$'
  );

drop policy if exists "owner deletes request refs" on storage.objects;
create policy "owner deletes request refs" on storage.objects
  for delete to authenticated
  using (bucket_id = 'request-refs' and public.is_owner());

-- c. longer request text
alter table public.requests drop constraint if exists requests_text_ck;
alter table public.requests add constraint requests_text_ck check (char_length("text") <= 4000);

-- the buyer's edit of a request: the same as before, with the new length
create or replace function public.update_request(
  p_token   uuid,
  p_title   text,
  p_crafts  text[],
  p_text    text,
  p_due     text,
  p_contact text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.requests%rowtype;
  c text;
  n_crafts int;
begin
  if p_token is null then
    return false;
  end if;
  select * into v from public.requests r where r.token = p_token;
  if not found then
    perform public.request_token_miss();
    return false;
  end if;
  if v.status = 'closed' then
    raise exception 'request closed' using errcode = '22023';
  end if;

  n_crafts := coalesce(array_length(p_crafts, 1), 0);
  if n_crafts > 10 then
    raise exception 'too many crafts' using errcode = '22023';
  end if;
  foreach c in array coalesce(p_crafts, '{}'::text[]) loop
    if c is null or c not in ('wood', 'leather', 'ceramic', 'jewelry', 'metal', 'glass', 'textile', 'paper', 'art', 'other') then
      raise exception 'bad craft' using errcode = '22023';
    end if;
  end loop;
  if p_title is null or char_length(btrim(p_title)) not between 1 and 120 then
    raise exception 'bad title' using errcode = '22023';
  end if;
  if char_length(coalesce(p_text, '')) > 4000 then
    raise exception 'text too long' using errcode = '22023';
  end if;
  if char_length(coalesce(p_due, '')) > 80 then
    raise exception 'due too long' using errcode = '22023';
  end if;
  if p_contact is null or char_length(btrim(p_contact)) not between 5 and 120 then
    raise exception 'bad contact' using errcode = '22023';
  end if;

  update public.requests
     set title     = btrim(p_title),
         crafts    = coalesce(p_crafts, '{}'::text[]),
         "text"    = coalesce(p_text, ''),
         due       = coalesce(p_due, ''),
         contact   = btrim(p_contact),
         edited_at = now()
   where id = v.id;
  return true;
end
$$;
revoke all on function public.update_request(uuid, text, text[], text, text, text) from public, anon, authenticated;
grant execute on function public.update_request(uuid, text, text[], text, text, text) to anon, authenticated;

-- d. "Saved together": for one photo, the photos that the same people keep with it (in the same collection, or among their hearts).
--    Answers only counts of people, never who. A photo comes back only when at least 2 different people put the two together,
--    so no single person's collection can be read from it. The owner's own collections and hearts are never counted.
create or replace function public.photos_saved_with(p_maker uuid, p_photo text)
returns table (maker_id text, photo text, n int)
language sql
stable
security definer
set search_path = ''
as $$
  with g as (
    select sc.user_id, 'c:' || coalesce(c.value ->> 'id', '') as grp,
           split_part(it.value, E'\n', 1) as maker_id, split_part(it.value, E'\n', 2) as photo
      from public.saved_collections sc
      cross join lateral jsonb_array_elements(sc.data) c
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(c.value -> 'items') = 'array' then c.value -> 'items' else '[]'::jsonb end) it
    union all
    select pl.user_id, 'h', pl.maker_id::text, pl.photo from public.photo_likes pl
  ),
  ok as (select * from g where user_id <> '0f048760-7882-45d3-8c2b-2fa090e4d0a2'::uuid),
  hit as (select distinct user_id, grp from ok where ok.maker_id = p_maker::text and ok.photo = p_photo)
  select ok.maker_id, ok.photo, count(distinct ok.user_id)::int as n
    from ok join hit on hit.user_id = ok.user_id and hit.grp = ok.grp
   where not (ok.maker_id = p_maker::text and ok.photo = p_photo)
   group by ok.maker_id, ok.photo
  having count(distinct ok.user_id) >= 2
   order by n desc, ok.photo
   limit 12
$$;
revoke all on function public.photos_saved_with(uuid, text) from public, anon, authenticated;
grant execute on function public.photos_saved_with(uuid, text) to anon, authenticated;

commit;
