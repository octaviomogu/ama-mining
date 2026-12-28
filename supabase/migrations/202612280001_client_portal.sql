-- Additive, generic infrastructure. No client data or credentials here.
begin;
create table public.ama_client_portals (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null check (slug ~ '^[a-z0-9-]{1,40}$'),
 name text not null, enabled boolean not null default true
);
create table public.ama_client_members (
 client_id uuid not null references public.ama_client_portals on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 role text not null check(role in ('viewer','editor','admin')),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 primary key(client_id,user_id)
);
create table public.ama_client_assets (
 id uuid primary key default gen_random_uuid(),
 client_id uuid not null references public.ama_client_portals on delete cascade,
 asset_key text not null, name text not null, region text not null,
 judicial_role text not null, generation smallint not null check(generation between 1900 and 2100),
 extension_year smallint not null check(extension_year between 1900 and 2200),
 study_year smallint not null, sample_year smallint not null, pit_year smallint not null, consolidation_year smallint not null,
 study text not null default 'pendiente', sampling text not null default 'pendiente', pits text not null default 'pendiente',
 consolidation text not null default 'pendiente', extension text not null default 'pendiente',
 province text, commune text, court text, national_role text, hectares numeric check(hectares>0),
 coordinates text, datum text, zone text, judgement_date date, expiry_date date,
 notes text,
 updated_at timestamptz not null default now(),
 unique(client_id,asset_key), unique(client_id,id),
 check(study in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado')),
 check(sampling in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado')),
 check(pits in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado')),
 check(consolidation in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado')),
 check(extension in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado'))
);
create table public.ama_client_documents (
 id uuid primary key default gen_random_uuid(), client_id uuid not null references public.ama_client_portals on delete cascade,
 asset_id uuid, title text not null, category text not null, object_path text not null unique,
 created_at timestamptz not null default now(),
 foreign key(client_id,asset_id) references public.ama_client_assets(client_id,id),
 check(split_part(object_path,'/',1)=client_id::text)
);
alter table public.ama_client_portals enable row level security;
alter table public.ama_client_members enable row level security;
alter table public.ama_client_assets enable row level security;
alter table public.ama_client_documents enable row level security;
revoke all on public.ama_client_portals,public.ama_client_members,public.ama_client_assets,public.ama_client_documents from public,anon,authenticated;
create function public.ama_client_role(p_client uuid) returns text
 language sql stable security definer set search_path='' as $$
 select m.role from public.ama_client_members m join public.ama_client_portals p on p.id=m.client_id
 where m.client_id=p_client and m.user_id=(select auth.uid()) and p.enabled
 and m.revoked_at is null and m.expires_at>statement_timestamp()
 $$;
revoke all on function public.ama_client_role(uuid) from public,anon,authenticated;
grant execute on function public.ama_client_role(uuid) to authenticated;
grant select on public.ama_client_portals,public.ama_client_assets,public.ama_client_documents to authenticated;
create policy client_portal_read on public.ama_client_portals for select to authenticated using (public.ama_client_role(id) is not null);
create policy client_asset_read on public.ama_client_assets for select to authenticated using (public.ama_client_role(client_id) is not null);
create policy client_document_read on public.ama_client_documents for select to authenticated using (public.ama_client_role(client_id) is not null);
-- Only authorized editors/admins can update technical status and notes. No arbitrary row mutation.
create function public.ama_client_update_stage(p_asset uuid,p_stage text,p_state text,p_notes text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_client uuid;
begin
 select a.client_id into v_client from public.ama_client_assets a where a.id=p_asset;
 if v_client is null or coalesce(public.ama_client_role(v_client),'') not in ('editor','admin') then
  raise exception 'Unauthorized' using errcode='42501';
 end if;
 if p_stage is null or p_stage not in ('study','sampling','pits','consolidation','extension') or
 p_state is null or p_state not in ('pendiente','programado','en_ejecucion','elaborado','presentado','en_revision','observado') or length(coalesce(p_notes,''))>2000 then
  raise exception 'Invalid input' using errcode='22023';
 end if;
 update public.ama_client_assets set study=case when p_stage='study' then p_state else study end,
 sampling=case when p_stage='sampling' then p_state else sampling end,
 pits=case when p_stage='pits' then p_state else pits end,
 consolidation=case when p_stage='consolidation' then p_state else consolidation end,
 extension=case when p_stage='extension' then p_state else extension end,
 notes=p_notes,updated_at=statement_timestamp() where id=p_asset and client_id=v_client;
 return found;
end $$;
revoke all on function public.ama_client_update_stage(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.ama_client_update_stage(uuid,text,text,text) to authenticated;
create index ama_client_assets_client_idx on public.ama_client_assets(client_id);
create index ama_client_docs_client_idx on public.ama_client_documents(client_id);
insert into storage.buckets(id,name,public,file_size_limit) values('ama-client-documents','ama-client-documents',false,26214400);
-- No unauthenticated access; exact document row must be registered and accessible.
create policy ama_client_document_download on storage.objects for select to authenticated using (
 bucket_id='ama-client-documents' and exists (
  select 1 from public.ama_client_documents d where d.object_path=storage.objects.name and public.ama_client_role(d.client_id) is not null
 )
);
commit;
