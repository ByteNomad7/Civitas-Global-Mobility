begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true);
insert into auth.sessions(id,user_id,not_after) select ('10000000-0000-4000-8000-00000000000'||n)::uuid,('00000000-0000-4000-8000-00000000000'||n)::uuid,now()+interval '1 hour' from generate_series(1,3) n;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000001"}',true);
do $$ declare a uuid:='00000000-0000-4000-8000-000000000001';u uuid;w uuid;c uuid;d uuid;
begin
 u:=civitas_private.create_demo_client(a);w:=civitas_private.create_demo_client(a);
 c:=civitas_private.create_demo_case(a,u,'BR');d:=civitas_private.create_demo_case(a,w,'MX');
 insert into civitas_private.demo_customer_identities(user_id,owner_id,client_id,active) values('00000000-0000-4000-8000-000000000002',a,u,true),('00000000-0000-4000-8000-000000000003',a,w,true);
 perform set_config('test.case_a',c::text,true);
 perform set_config('test.case_b',d::text,true);
end $$;
set local role civitas_demo_gateway;
do $$ declare a uuid:='00000000-0000-4000-8000-000000000001';c uuid:=current_setting('test.case_a')::uuid;d uuid:=current_setting('test.case_b')::uuid;i uuid;
begin
 i:=civitas_private.create_demo_appointment(a,c,'planning_review',now()+interval '1 day');
 perform civitas_private.transition_demo_appointment(a,c,i,'scheduled',1);
 perform civitas_private.send_demo_staff_message(a,c,'workspace_ready');
 perform civitas_private.send_demo_staff_message(a,d,'review_underway');
 perform civitas_private.set_demo_budget_item(a,c,'travel',150050,0);
 perform civitas_private.set_demo_budget_item(a,d,'housing',999999,0);
 perform civitas_private.request_demo_document(a,c,'identity_document');
 if jsonb_array_length(civitas_private.read_demo_appointments(a,c))<>1 then raise exception 'Staff read failed';end if;
 if has_function_privilege(current_user,'civitas_private.customer_demo_workspace()','EXECUTE') then raise exception 'Staff customer function grant';end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000002"}',true);
set local role civitas_customer_gateway;
do $$ declare v jsonb;
begin
 v:=civitas_private.customer_demo_workspace();
 if jsonb_array_length(v->'cases')<>1 or v#>>'{cases,0,id}'<>current_setting('test.case_a') or v#>>'{cases,0,budget,totalCents}'<>'150050' or v#>>'{cases,0,messages,0,template}'<>'workspace_ready' or v#>>'{cases,0,appointments,0,status}'<>'scheduled' then raise exception 'Customer projection failed %',v;end if;
 if v::text like '%999999%' or v::text like '%review_underway%' or v::text like '%owner_id%' then raise exception 'Cross customer leak';end if;
 if civitas_private.customer_set_demo_preferences('fr','local',0)<>1 then raise exception 'Preferences failed';end if;
 if civitas_private.customer_demo_preferences()->>'language'<>'fr' then raise exception 'Preference read failed';end if;
 begin perform civitas_private.customer_set_demo_preferences('en','iso',0);raise exception 'Stale write accepted';exception when serialization_failure then null;end;
 begin perform count(*) from civitas_private.demo_cases;raise exception 'Direct table read';exception when insufficient_privilege then null;end;
 if has_function_privilege(current_user,'civitas_private.send_demo_staff_message(uuid,uuid,text)','EXECUTE') then raise exception 'Customer staff mutation grant';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","aal":"aal2","session_id":"10000000-0000-4000-8000-000000000003"}',true);
do $$ begin
 if civitas_private.customer_demo_workspace()#>>'{cases,0,id}'<>current_setting('test.case_b') or civitas_private.customer_demo_preferences()->>'language'<>'en' then raise exception 'Second customer isolation failed';end if;
end $$;
reset role;
delete from auth.sessions where user_id='00000000-0000-4000-8000-000000000003';
set local role civitas_customer_gateway;
do $$ begin
 begin perform civitas_private.customer_demo_workspace();raise exception 'Revoked session accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if has_function_privilege('authenticated','civitas_private.customer_demo_workspace()','EXECUTE') or has_function_privilege('anon','civitas_private.customer_demo_workspace()','EXECUTE') or pg_has_role('authenticated','civitas_customer_gateway','MEMBER') or pg_has_role('civitas_customer_gateway','civitas_customer_executor','MEMBER') then raise exception 'Unsafe grants';end if;
end $$;
rollback;
