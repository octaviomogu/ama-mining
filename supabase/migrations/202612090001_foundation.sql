-- AMA Foundation: initial development migration. Run once on a new database.
begin;
create schema if not exists ama_private;
revoke all on schema ama_private from public;
grant usage on schema ama_private to authenticated;
create table public.ama_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (char_length(display_name)<=160),
 created_at timestamptz not null default now()
);
create table public.ama_organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(btrim(name)) between 1 and 160),
 created_at timestamptz not null default now()
);
create table public.ama_memberships (
 organization_id uuid not null references public.ama_organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','admin','member')),
 primary key (organization_id,user_id)
);
create table public.ama_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 organization_id uuid references public.ama_organizations(id),
 name text not null check (char_length(btrim(name)) between 1 and 200),
 payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=5000000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index ama_memberships_user_idx on public.ama_memberships(user_id);
create index ama_projects_owner_idx on public.ama_projects(owner_id);
create index ama_projects_org_idx on public.ama_projects(organization_id);
create function ama_private.is_member(org uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.ama_memberships m where m.organization_id=org and m.user_id=auth.uid()) $$;
revoke all on function ama_private.is_member(uuid) from public;
grant execute on function ama_private.is_member(uuid) to authenticated;
create function public.ama_create_organization(org_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 insert into public.ama_organizations(name) values (btrim(org_name)) returning id into new_id;
 insert into public.ama_memberships(organization_id,user_id,role) values(new_id,auth.uid(),'owner');
 return new_id;
end $$;
revoke all on function public.ama_create_organization(text) from public, anon;
grant execute on function public.ama_create_organization(text) to authenticated;
create function ama_private.touch_project() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
create trigger ama_project_touch before update on public.ama_projects for each row execute function ama_private.touch_project();
alter table public.ama_profiles enable row level security;
alter table public.ama_organizations enable row level security;
alter table public.ama_memberships enable row level security;
alter table public.ama_projects enable row level security;
revoke all on public.ama_profiles,public.ama_organizations,public.ama_memberships,public.ama_projects from public,anon,authenticated;
grant select,insert,update(display_name) on public.ama_profiles to authenticated;
grant select on public.ama_organizations,public.ama_memberships to authenticated;
grant select,insert(name,payload,organization_id),update(name,payload),delete on public.ama_projects to authenticated;
create policy ama_profile_read on public.ama_profiles for select to authenticated using(id=(select auth.uid()));
create policy ama_profile_insert on public.ama_profiles for insert to authenticated with check(id=(select auth.uid()));
create policy ama_profile_update on public.ama_profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy ama_org_read on public.ama_organizations for select to authenticated using(ama_private.is_member(id));
create policy ama_membership_read on public.ama_memberships for select to authenticated using(user_id=(select auth.uid()));
create policy ama_project_read on public.ama_projects for select to authenticated using((organization_id is null and owner_id=(select auth.uid())) or (organization_id is not null and ama_private.is_member(organization_id)));
create policy ama_project_insert on public.ama_projects for insert to authenticated with check(owner_id=(select auth.uid()) and (organization_id is null or ama_private.is_member(organization_id)));
create policy ama_project_update on public.ama_projects for update to authenticated using(owner_id=(select auth.uid()) and (organization_id is null or ama_private.is_member(organization_id))) with check(owner_id=(select auth.uid()) and (organization_id is null or ama_private.is_member(organization_id)));
create policy ama_project_delete on public.ama_projects for delete to authenticated using(owner_id=(select auth.uid()) and (organization_id is null or ama_private.is_member(organization_id)));
commit;
