-- RUN ONLY in the development Supabase project after the migration.
-- Replace both all-zero placeholder IDs with TWO DISTINCT NON-STAFF TEST users
-- from Authentication > Users. No permanent records or grants are created.
begin;
select set_config('ama.qa_a','00000000-0000-0000-0000-000000000001',true);
select set_config('ama.qa_b','00000000-0000-0000-0000-000000000002',true);
do $$
declare a uuid:=current_setting('ama.qa_a')::uuid; b uuid:=current_setting('ama.qa_b')::uuid;
begin
 if a=b or not exists(select 1 from auth.users where id=a) or not exists(select 1 from auth.users where id=b)
   or exists(select 1 from ama_private.service_staff where user_id in (a,b)) then
   raise exception 'Select two existing distinct NON-STAFF development test user IDs.';
 end if;
end $$;

set local role authenticated;
do $$
declare pid uuid; rid uuid; a text:=current_setting('ama.qa_a');
begin
 perform set_config('request.jwt.claim.sub',a,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','email','qa-a@example.invalid')::text,true);
 if auth.uid()::text is distinct from a or public.ama_is_service_staff() then raise exception 'Incorrect QA identity A'; end if;
 insert into public.ama_projects(name,payload) values('AMA QA synthetic private project','{}') returning id into pid;
 perform set_config('ama.qa_project',pid::text,true);
 insert into public.ama_service_requests(service_code,description,project_id,consent)
 values('plans','Synthetic QA service request',pid,true) returning id into rid;
 perform set_config('ama.qa_request',rid::text,true);
 if not exists(select 1 from public.ama_service_requests where id=rid and status='received' and contact_email='qa-a@example.invalid') then raise exception 'Owner cannot read own request'; end if;
 begin
   update public.ama_service_requests set status='cancelled',response_note='Forged response' where id=rid;
   raise exception 'Customer modified professional response';
 exception when insufficient_privilege then null; end;
 begin
   insert into public.ama_service_requests(service_code,description,consent)
      values('plans','Synthetic QA consent failure',false);
   raise exception 'Consent guard failed';
 exception when check_violation or insufficient_privilege then null; end;
end $$;
reset role;

set local role authenticated;
do $$
declare b text:=current_setting('ama.qa_b'); r uuid:=current_setting('ama.qa_request')::uuid; p uuid:=current_setting('ama.qa_project')::uuid; affected integer;
begin
 perform set_config('request.jwt.claim.sub',b,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','email','qa-b@example.invalid')::text,true);
 if auth.uid()::text is distinct from b or public.ama_is_service_staff() then raise exception 'Incorrect QA identity B'; end if;
 if exists(select 1 from public.ama_service_requests where id=r) then raise exception 'Cross-user request leak'; end if;
 update public.ama_service_requests set status='cancelled' where id=r;
 get diagnostics affected=row_count;
 if affected<>0 then raise exception 'Cross-user modification'; end if;
 begin
   insert into public.ama_service_requests(service_code,description,project_id,consent) values('plans','Unauthorized project QA test',p,true);
   raise exception 'Unauthorized project was associated';
 exception when insufficient_privilege then null; end;
 begin
   insert into ama_private.service_staff(user_id) values(b::uuid);
   raise exception 'Staff self-promotion succeeded';
 exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Temporary grant that will be rolled back with all synthetic data.
insert into ama_private.service_staff(user_id) values(current_setting('ama.qa_b')::uuid);
set local role authenticated;
do $$
declare b text:=current_setting('ama.qa_b'); r uuid:=current_setting('ama.qa_request')::uuid; p uuid:=current_setting('ama.qa_project')::uuid; affected integer;
begin
 perform set_config('request.jwt.claim.sub',b,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','email','qa-b@example.invalid')::text,true);
 if not public.ama_is_service_staff() then raise exception 'Staff grant not recognized'; end if;
 if not exists(select 1 from public.ama_service_requests where id=r) then raise exception 'Staff cannot view request'; end if;
 if exists(select 1 from public.ama_projects where id=p) then raise exception 'Staff access leaked into private project'; end if;
 update public.ama_service_requests set status='responded',response_note='Synthetic AMA QA response' where id=r;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Staff could not respond'; end if;
 begin
   update public.ama_service_requests set status='received' where id=r;
   raise exception 'Invalid transition allowed';
 exception when check_violation then null; end;
end $$;
reset role;

set local role authenticated;
do $$
declare a text:=current_setting('ama.qa_a'); r uuid:=current_setting('ama.qa_request')::uuid; c uuid; affected integer;
begin
 perform set_config('request.jwt.claim.sub',a,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','email','qa-a@example.invalid')::text,true);
 if not exists(select 1 from public.ama_service_requests where id=r and status='responded' and response_note='Synthetic AMA QA response') then raise exception 'Customer cannot see staff reply'; end if;
 update public.ama_service_requests set status='cancelled' where id=r;
 get diagnostics affected=row_count;
 if affected<>0 then raise exception 'Late cancellation allowed'; end if;
 insert into public.ama_service_requests(service_code,description,consent)
 values('survey','Synthetic QA cancel request',true) returning id into c;
 update public.ama_service_requests set status='cancelled' where id=c;
 if not exists(select 1 from public.ama_service_requests where id=c and status='cancelled') then raise exception 'Valid cancellation failed'; end if;
end $$;
reset role;

set local role anon;
do $$
begin
 begin
   perform 1 from public.ama_service_requests limit 1;
   raise exception 'Anonymous access permitted';
 exception when insufficient_privilege then null; end;
 begin
   perform public.ama_is_service_staff();
   raise exception 'Anonymous role check permitted';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'AMA SERVICES RLS QA PASSED / all synthetic data rolled back' as result;
