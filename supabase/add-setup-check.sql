-- =====================================================================
-- A read-only check for the owner's admin screen: which of the add-*.sql files are active in this database.
-- public.setup_check() only READS the database's own catalog (names of tables, columns, functions, triggers, rules).
-- It changes nothing, stores nothing, and answers only the owner (anyone else gets "not allowed").
-- The admin screen compares the answer with what each add-*.sql file creates, and shows active / missing.
-- Safe to run more than once. Nothing is deleted. If any line fails, nothing changes.
-- To undo: drop function public.setup_check();
-- =====================================================================
begin;

create or replace function public.setup_check()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_robot boolean;
begin
  if not public.is_owner() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if to_regclass('public.robot_settings') is not null then
    execute 'select exists (select 1 from public.robot_settings)' into v_robot;
  end if;

  return jsonb_build_object(
    'v', 1,
    -- tables and views
    'rel', (select coalesce(jsonb_agg(c.relname), '[]'::jsonb)
              from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p')),
    -- their columns, as "table.column"
    'col', (select coalesce(jsonb_agg(c.relname || '.' || a.attname), '[]'::jsonb)
              from pg_catalog.pg_attribute a
              join pg_catalog.pg_class c on c.oid = a.attrelid
              join pg_catalog.pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p') and a.attnum > 0 and not a.attisdropped),
    -- functions
    'fn',  (select coalesce(jsonb_agg(distinct p.proname), '[]'::jsonb)
              from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public'),
    -- triggers, as "table.trigger"
    'trg', (select coalesce(jsonb_agg(c.relname || '.' || t.tgname), '[]'::jsonb)
              from pg_catalog.pg_trigger t
              join pg_catalog.pg_class c on c.oid = t.tgrelid
              join pg_catalog.pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and not t.tgisinternal),
    -- access rules (policies), as "table.rule name"
    'pol', (select coalesce(jsonb_agg(p.tablename || '.' || p.policyname), '[]'::jsonb)
              from pg_catalog.pg_policies p where p.schemaname = 'public'),
    -- extensions
    'ext', (select coalesce(jsonb_agg(e.extname), '[]'::jsonb) from pg_catalog.pg_extension e),
    -- can a visitor who is not signed in still add a maker? (add-verified-signup.sql takes this away)
    'anon_insert_makers', pg_catalog.has_any_column_privilege('anon', 'public.makers', 'INSERT'),
    -- was the helper script's key set? (null when add-robot.sql was not run)
    'robot_key', v_robot
  );
end
$$;

revoke all on function public.setup_check() from public, anon, authenticated;
grant execute on function public.setup_check() to authenticated;

commit;
