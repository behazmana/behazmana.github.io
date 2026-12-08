-- =====================================================================
-- The buyer sends their own request to the makers they chose (no owner in the middle).
-- public.send_request(p_token, p_makers): keyed by the secret token of the request, like close_request.
--   * only approved makers that are not a test profile
--   * at most 5 makers per request, in total (calling again adds nothing beyond that)
--   * only an open request, up to 30 days old, and not one sent from a maker's personal page
--   * flood guard: a maker gets at most 10 requests an hour this way (requests themselves are already limited per hour)
-- Returns how many of the chosen makers have the request. With a null token it returns 0 and changes nothing
-- (the site uses that to know the function is here). An unknown token returns 0 and counts in the same miss limiter.
-- The insert triggers on request_routes treat a function owned by postgres as trusted, so every check is made here.
-- Safe to run more than once. Nothing is deleted.
-- =====================================================================
begin;

create or replace function public.send_request(p_token uuid, p_makers uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.requests%rowtype;
  v_room int;
  v_maker uuid;
begin
  if p_token is null then
    return 0;
  end if;

  select * into v from public.requests r where r.token = p_token for update;   -- one call at a time per request
  if not found then
    perform public.request_token_miss();   -- may raise 'busy, try again later'
    return 0;
  end if;

  if v.status = 'closed'
     or v.created_at < now() - interval '30 days'
     or coalesce(v."text", '') like 'בקשה ישירה מהדף האישי:%'
     or coalesce(cardinality(p_makers), 0) = 0
     or cardinality(p_makers) > 20 then
    return 0;
  end if;

  select 5 - count(*) into v_room from public.request_routes rr where rr.request_id = v.id;

  for v_maker in
    select m.id from public.makers m
     where m.id = any(p_makers) and m.status = 'approved' and m.is_test = false
       and not exists (select 1 from public.request_routes x where x.request_id = v.id and x.maker_id = m.id)
       and (select count(*) from public.request_routes x where x.maker_id = m.id and x.created_at > now() - interval '1 hour') < 10
     order by array_position(p_makers, m.id)
  loop
    exit when v_room <= 0;
    insert into public.request_routes (request_id, maker_id) values (v.id, v_maker) on conflict do nothing;
    v_room := v_room - 1;
  end loop;

  return (select count(*)::int from public.request_routes rr where rr.request_id = v.id and rr.maker_id = any(p_makers));
end
$$;

revoke all on function public.send_request(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.send_request(uuid, uuid[]) to anon, authenticated;

commit;
