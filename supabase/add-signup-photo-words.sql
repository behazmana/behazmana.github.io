-- =====================================================================
-- 33. Words about each work, written already at sign-up ("what is it", "of what material").
--     Until now a maker could write them only after being approved. The sign-up sends them with the row (makers.photo_words),
--     and a trigger puts them in photo_posts, where the maker edits them later. Nothing shows on the site before approval:
--     public_photo_posts gives only approved makers, as before.
--     Needs add-posts.sql and add-photo-notes.sql. Safe to run more than once. Nothing is deleted. If any line fails, nothing changes.
--     photo_words = [{"p": photo path, "c": what it is (60), "n": description (1000)}], up to 50
--     It also lets a description be up to 1000 characters instead of 200 (run it again after add-photo-notes.sql, which puts 200 back).
-- =====================================================================
begin;

alter table public.makers add column if not exists photo_words jsonb;
alter table public.makers drop constraint if exists makers_photo_words_ck;
alter table public.makers add constraint makers_photo_words_ck check (
  case when photo_words is null then true
       when jsonb_typeof(photo_words) <> 'array' then false
       else jsonb_array_length(photo_words) <= 50 and char_length(photo_words::text) <= 80000 end);
alter table public.photo_posts drop constraint if exists photo_posts_note_ck;
alter table public.photo_posts add constraint photo_posts_note_ck check (note is null or char_length(note) <= 1000);
grant insert (photo_words) on public.makers to authenticated;   -- not anon: sign-up is only for someone signed in

create or replace function public.makers_words_to_posts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.photo_words is null then return null; end if;
  begin
    insert into public.photo_posts (maker_id, photo, caption, note)
    select distinct on (w.p) new.id, w.p, left(btrim(w.c), 60), nullif(left(btrim(coalesce(w.n, '')), 1000), '')
    from (select x ->> 'p' as p, x ->> 'c' as c, x ->> 'n' as n from jsonb_array_elements(new.photo_words) x where jsonb_typeof(x) = 'object') w
    where w.p = any(new.photos) and char_length(w.p) between 3 and 200 and btrim(coalesce(w.c, '')) <> ''
    on conflict (maker_id, photo) do nothing;
  exception when others then null;   -- words are never worth losing a sign-up; they stay in makers.photo_words
  end;
  return null;
end $$;
revoke all on function public.makers_words_to_posts() from public, anon, authenticated;
drop trigger if exists makers_words_tr on public.makers;
create trigger makers_words_tr after insert on public.makers for each row execute function public.makers_words_to_posts();

commit;
notify pgrst, 'reload schema';

-- expected: 1 | 1 | 1
select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'makers' and column_name = 'photo_words') as column_ready,
       (select count(*) from pg_trigger where tgname = 'makers_words_tr' and not tgisinternal) as trigger_ready,
       (select count(*) from pg_constraint where conname = 'photo_posts_note_ck' and pg_get_constraintdef(oid) like '%1000%') as long_notes;
