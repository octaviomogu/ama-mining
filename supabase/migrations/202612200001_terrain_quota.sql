-- AMA Terrain Cloud: additive migration. No project geometry is stored.
begin;
create table ama_private.terrain_quota (
  kind text not null check (kind in ('dem','satellite')),
  subject text not null,
  period text not null check (period in ('minute','hour','day')),
  bucket timestamptz not null,
  used integer not null check (used > 0),
  primary key(kind,subject,period,bucket)
);
alter table ama_private.terrain_quota enable row level security;
revoke all on ama_private.terrain_quota from public, anon, authenticated;
create index terrain_quota_expiry_idx on ama_private.terrain_quota(kind,bucket);

-- All reservations for one kind are serialized in a short transaction.
-- No direct table access, no service-role key, no client-defined limits.
create function ama_private.consume_terrain_quota(p_kind text)
returns boolean
language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := auth.uid();
  v_time timestamptz := statement_timestamp();
  v_minute timestamptz;
  v_hour timestamptz;
  v_day timestamptz;
  v_subject text;
  v_count integer;
  v_row record;
  c_minute integer;
  c_hour integer;
  c_day integer;
  c_global integer;
begin
  if v_user is null or p_kind is null or p_kind not in ('dem','satellite') then
    raise exception 'Unauthorized terrain quota request' using errcode='42501';
  end if;
  v_subject := v_user::text;
  v_minute := date_trunc('minute',v_time at time zone 'UTC') at time zone 'UTC';
  v_hour := date_trunc('hour',v_time at time zone 'UTC') at time zone 'UTC';
  v_day := date_trunc('day',v_time at time zone 'UTC') at time zone 'UTC';
  if p_kind='dem' then
    c_minute:=3; c_hour:=10; c_day:=30; c_global:=250;
  else
    c_minute:=1; c_hour:=6; c_day:=12; c_global:=100;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ama-terrain-quota:'||p_kind,0));
  for v_row in
    select * from (values
      (v_subject,'minute',v_minute,c_minute),
      (v_subject,'hour',v_hour,c_hour),
      (v_subject,'day',v_day,c_day),
      ('global','day',v_day,c_global)
    ) as cap(subject,period,bucket,max_used)
  loop
    select q.used into v_count from ama_private.terrain_quota q
      where q.kind=p_kind and q.subject=v_row.subject and q.period=v_row.period and q.bucket=v_row.bucket;
    if coalesce(v_count,0)>=v_row.max_used then return false; end if;
  end loop;
  insert into ama_private.terrain_quota as q(kind,subject,period,bucket,used)
  values
    (p_kind,v_subject,'minute',v_minute,1),
    (p_kind,v_subject,'hour',v_hour,1),
    (p_kind,v_subject,'day',v_day,1),
    (p_kind,'global','day',v_day,1)
  on conflict(kind,subject,period,bucket) do update set used=q.used+1;
  delete from ama_private.terrain_quota where kind=p_kind and bucket<v_time-interval '3 days';
  return true;
end;
$$;
revoke all on function ama_private.consume_terrain_quota(text) from public, anon, authenticated;
grant execute on function ama_private.consume_terrain_quota(text) to authenticated;
create function public.ama_consume_terrain_quota(p_kind text)
returns boolean
language sql security invoker set search_path=''
as $$ select ama_private.consume_terrain_quota(p_kind) $$;
revoke all on function public.ama_consume_terrain_quota(text) from public, anon, authenticated;
grant execute on function public.ama_consume_terrain_quota(text) to authenticated;
commit;
