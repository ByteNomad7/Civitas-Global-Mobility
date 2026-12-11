begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true),('00000000-0000-4000-8000-000000000002','administrator',true),('00000000-0000-4000-8000-000000000003','reviewer',true);
insert into auth.sessions(id,user_id,not_after) values ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',now()+interval '1 hour'),('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002',now()+interval '1 hour'),('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003',now()+interval '1 hour');
do $$ begin
 if exists(select 1 from pg_roles where rolname in ('civitas_demo_gateway','civitas_demo_executor') and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb)) then raise exception 'Unsafe runtime role'; end if;
 if pg_has_role('authenticated','civitas_demo_gateway','MEMBER') or pg_has_role('anon','civitas_demo_gateway','MEMBER') or pg_has_role('civitas_demo_gateway','civitas_demo_executor','MEMBER') then raise exception 'Unsafe role membership'; end if;
 if has_schema_privilege('civitas_demo_executor','civitas_private','CREATE') then raise exception 'Executor CREATE grant'; end if;
 if has_table_privilege('civitas_demo_gateway','civitas_private.demo_cases','SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('civitas_demo_executor','civitas_private.staff','SELECT,INSERT,UPDATE,DELETE') then raise exception 'Excessive table permissions'; end if;
 if has_table_privilege('civitas_demo_executor','civitas_private.demo_audit','UPDATE,DELETE,TRUNCATE') then raise exception 'Mutable audit'; end if;
 if has_function_privilege('authenticated','civitas_private.create_demo_client(uuid)','EXECUTE') or has_function_privilege('anon','civitas_private.read_demo_report(uuid)','EXECUTE') then raise exception 'Browser execution grant'; end if;
end $$;
set local role civitas_demo_gateway;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000001"}',true);
do $$
declare a uuid:='00000000-0000-4000-8000-000000000001'; b uuid:='00000000-0000-4000-8000-000000000002'; client uuid; cid uuid; task uuid; partner uuid; v jsonb; rev integer; req text;
begin
 client:=civitas_private.create_demo_client(a);
 cid:=civitas_private.create_demo_case(a,client,'BR');
 perform civitas_private.transition_demo_case(a,cid,'review',1);
 perform civitas_private.initialize_demo_checklist(a,cid);
 perform civitas_private.transition_demo_checklist(a,cid,'identity_requirements','in_review',1);
 task:=civitas_private.create_demo_task(a,cid,'planning_review','high',null,'case_owner');
 perform civitas_private.update_demo_task(a,cid,task,'in_progress','high',null,'case_owner',1);
 partner:=civitas_private.create_demo_partner(a,'BR','translator');
 rev:=civitas_private.transition_demo_partner(a,partner,'demo_review',1);
 foreach req in array array['identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review'] loop
 rev:=civitas_private.review_demo_partner(a,partner,req,'demo_checked',rev);
 end loop;
 perform civitas_private.transition_demo_partner(a,partner,'demo_reviewed',rev);
 perform civitas_private.link_demo_partner(a,cid,partner);
 perform civitas_private.unlink_demo_partner(a,cid,partner);
 perform civitas_private.reconcile_demo_notifications(a);
 v:=civitas_private.read_demo_report(a);
 if v#>>'{cases,total}'<>'1' or v#>>'{tasks,total}'<>'1' or v#>>'{partners,total}'<>'1' then raise exception 'Runtime report failed %',v; end if;
 begin perform civitas_private.read_demo_report(b); raise exception 'Forged owner accepted'; exception when insufficient_privilege then null; end;
 begin perform count(*) from civitas_private.demo_cases; raise exception 'Gateway direct table read'; exception when insufficient_privilege then null; end;
 begin perform civitas_private.assert_demo_actor(a); raise exception 'Gateway helper execution'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000002"}',true);
 v:=civitas_private.read_demo_report(b);
 if v#>>'{cases,total}'<>'0' or v#>>'{partners,total}'<>'0' then raise exception 'Cross-owner report leak'; end if;
 begin perform civitas_private.create_demo_case(b,client,'BR'); raise exception 'Foreign client accepted'; exception when no_data_found then null; end;
 begin perform civitas_private.transition_demo_case(b,cid,'planning',2); raise exception 'Foreign case accepted'; exception when no_data_found then null; end;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","aal":"aal1","session_id":"10000000-0000-4000-8000-000000000001"}',true);
 begin perform civitas_private.read_demo_report(a); raise exception 'AAL1 accepted'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000003"}',true);
 begin perform civitas_private.read_demo_report('00000000-0000-4000-8000-000000000003'); raise exception 'Reviewer accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
delete from auth.sessions where user_id='00000000-0000-4000-8000-000000000001';
set local role civitas_demo_gateway;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000001"}',true);
do $$ begin
 begin perform civitas_private.read_demo_report('00000000-0000-4000-8000-000000000001'); raise exception 'Revoked session accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
