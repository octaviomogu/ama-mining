-- Run immediately after migration in development/controlled database.
-- Synthetic UUIDs, no persistent changes. All reservations rolled back.
begin;
do $$
begin
  if has_function_privilege('anon','public.ama_consume_terrain_quota(text)','EXECUTE')
     or has_function_privilege('anon','ama_private.consume_terrain_quota(text)','EXECUTE') then
    raise exception 'FAIL: anonymous quota execution';
  end if;
  if has_table_privilege('authenticated','ama_private.terrain_quota','SELECT')
     or has_table_privilege('authenticated','ama_private.terrain_quota','INSERT')
     or has_table_privilege('authenticated','ama_private.terrain_quota','UPDATE')
     or has_table_privilege('authenticated','ama_private.terrain_quota','DELETE') then
    raise exception 'FAIL: direct table access';
  end if;
  if not (select relrowsecurity from pg_catalog.pg_class where oid='ama_private.terrain_quota'::regclass) then
    raise exception 'FAIL: no RLS';
  end if;
end $$;
set local role authenticated;
do $$
declare
  u uuid := gen_random_uuid();
  u2 uuid := gen_random_uuid();
  i integer;
begin
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
  for i in 1..3 loop
    if not public.ama_consume_terrain_quota('dem') then raise exception 'FAIL: DEM allowance %',i; end if;
  end loop;
  if public.ama_consume_terrain_quota('dem') then raise exception 'FAIL: DEM minute cap'; end if;
  if not public.ama_consume_terrain_quota('satellite') then raise exception 'FAIL: satellite allowance'; end if;
  if public.ama_consume_terrain_quota('satellite') then raise exception 'FAIL: satellite minute cap'; end if;
  perform set_config('request.jwt.claim.sub',u2::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
  if not public.ama_consume_terrain_quota('dem') then raise exception 'FAIL: independent user'; end if;
  begin
    perform public.ama_consume_terrain_quota('invalid');
    raise exception 'FAIL: invalid kind';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
select 'AMA TERRAIN QUOTA PASS: RLS, permissions, per-user limits, independence, invalid action; rolled back' as result;
