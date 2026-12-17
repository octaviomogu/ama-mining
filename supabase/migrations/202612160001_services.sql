-- AMA Servicios Profesionales v0.9.7
-- Apply once, after AMA Foundation. New tables/functions only.
begin;

create table ama_private.service_staff (
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_at timestamptz not null default now()
);
alter table ama_private.service_staff enable row level security;
revoke all on ama_private.service_staff from public, anon, authenticated;

create function ama_private.is_service_staff() returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from ama_private.service_staff s
    where s.user_id=(select auth.uid())
  )
$$;
revoke all on function ama_private.is_service_staff() from public, anon, authenticated;
grant execute on function ama_private.is_service_staff() to authenticated;

-- Public invoker wrapper returns only the current user's own authorization.
create function public.ama_is_service_staff() returns boolean
language sql stable security invoker set search_path='' as $$
  select ama_private.is_service_staff()
$$;
revoke all on function public.ama_is_service_staff() from public, anon, authenticated;
grant execute on function public.ama_is_service_staff() to authenticated;

create table public.ama_service_requests (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 contact_email text not null default (auth.jwt()->>'email')
   check(char_length(btrim(contact_email)) between 3 and 320),
 project_id uuid references public.ama_projects(id) on delete set null,
 service_code text not null check(service_code in
   ('plans','constitution','survey','territorial','legal')),
 description text not null check(char_length(btrim(description)) between 10 and 1500),
 consent boolean not null check(consent=true),
 status text not null default 'received' check(status in
   ('received','in_review','responded','closed','cancelled')),
 response_note text not null default '' check(char_length(response_note)<=2000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(status<>'responded' or char_length(btrim(response_note))>0)
);
create index ama_service_requester_idx on public.ama_service_requests(requester_id,created_at desc);
create index ama_service_status_idx on public.ama_service_requests(status,updated_at desc);

alter table public.ama_service_requests enable row level security;
revoke all on public.ama_service_requests from public, anon, authenticated;
grant select,
 insert(service_code,description,project_id,consent),
 update(status,response_note)
 on public.ama_service_requests to authenticated;

create policy ama_service_request_read on public.ama_service_requests
 for select to authenticated using(
 requester_id=(select auth.uid()) or (select ama_private.is_service_staff())
 );
create policy ama_service_request_create on public.ama_service_requests
 for insert to authenticated with check(
 requester_id=(select auth.uid())
 and consent and status='received' and response_note=''
 and contact_email=(select auth.jwt()->>'email')
 and (
   project_id is null or exists (
     select 1 from public.ama_projects p
     where p.id=ama_service_requests.project_id and p.owner_id=(select auth.uid())
     and (p.organization_id is null or ama_private.is_member(p.organization_id))
   )
 )
 );
create policy ama_service_staff_update on public.ama_service_requests
 for update to authenticated using((select ama_private.is_service_staff()))
 with check((select ama_private.is_service_staff()));
-- Customers may cancel only their own requests before a response.
create policy ama_service_requester_cancel on public.ama_service_requests
 for update to authenticated using(
 requester_id=(select auth.uid()) and status in ('received','in_review')
 ) with check(
 requester_id=(select auth.uid()) and status='cancelled'
 );

-- Serialized per account: a first, conservative abuse limit.
create function ama_private.limit_service_requests() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or new.requester_id<>auth.uid() then
   raise exception 'Authentication required' using errcode='42501';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.requester_id::text,0));
 if (select count(*) from public.ama_service_requests r
     where r.requester_id=new.requester_id and r.created_at>=now()-interval '24 hours')>=8 then
   raise exception 'Daily service request limit' using errcode='P0001';
 end if;
 new.description:=btrim(new.description);
 return new;
end $$;
revoke all on function ama_private.limit_service_requests() from public, anon, authenticated;
create trigger ama_service_request_limit before insert on public.ama_service_requests
 for each row execute function ama_private.limit_service_requests();

-- Policy alone cannot constrain which values changed. Enforce transitions here.
create function ama_private.check_service_transition() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if not ama_private.is_service_staff() then
   if old.requester_id<>auth.uid() or old.status not in ('received','in_review')
     or new.status<>'cancelled' or new.response_note is distinct from old.response_note then
     raise exception 'Unauthorized service change' using errcode='42501';
   end if;
 else
   if old.status in ('closed','cancelled') then
     raise exception 'Request is closed' using errcode='23514';
   end if;
   if new.status<>old.status and not (
     (old.status='received' and new.status in ('in_review','responded','cancelled'))
     or (old.status='in_review' and new.status in ('responded','closed','cancelled'))
     or (old.status='responded' and new.status in ('in_review','closed','cancelled'))
   ) then
     raise exception 'Invalid service transition' using errcode='23514';
   end if;
   new.response_note:=btrim(new.response_note);
 end if;
 new.updated_at:=clock_timestamp();
 return new;
end $$;
revoke all on function ama_private.check_service_transition() from public, anon, authenticated;
create trigger ama_service_request_transition before update of status,response_note
 on public.ama_service_requests for each row execute function ama_private.check_service_transition();

commit;
