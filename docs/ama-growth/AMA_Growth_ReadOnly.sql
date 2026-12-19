-- AMA Corporate & Growth v0.9.8
-- Run ONLY in the Supabase SQL Editor as the authorized project operator.
-- This is NOT a migration. No new tables, permissions, data writes or personal data output.
begin transaction read only;
with bounds as (
  select date_trunc('week', now() at time zone 'America/Santiago')::date as current_week
), weeks as (
  select generate_series(current_week - 7*11,current_week,interval '7 days')::date as week_start from bounds
), registrations as (
  select date_trunc('week',created_at at time zone 'America/Santiago')::date as week_start,
         count(*) as registrations
  from auth.users where created_at >= ((select current_week-7*11 from bounds)::timestamp at time zone 'America/Santiago')
  group by 1
), requests as (
  select date_trunc('week',created_at at time zone 'America/Santiago')::date as week_start,
         count(*) as requests
  from public.ama_service_requests where created_at >= ((select current_week-7*11 from bounds)::timestamp at time zone 'America/Santiago')
  group by 1
)
select w.week_start,coalesce(r.registrations,0) as registrations,
       coalesce(s.requests,0) as requests
from weeks w left join registrations r using(week_start)
left join requests s using(week_start) order by 1;

select status,count(*) as request_count
from public.ama_service_requests
group by status order by status;
rollback;
-- Includes test accounts/requests and all acquisition channels. Not a sales attribution report.
-- Do not publish or disclose internal business metrics without authorization.
