begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true),('00000000-0000-4000-8000-000000000002','administrator',true);
do $$ declare a uuid:='00000000-0000-4000-8000-000000000001'; b uuid:='00000000-0000-4000-8000-000000000002'; cl uuid; cid uuid; t text; slot timestamptz:=now()+interval '1 day'; role_name text;
begin
 insert into civitas_private.demo_clients(owner_id) values(a) returning id into cl;
 insert into civitas_private.demo_cases(owner_id,client_id,country_code) values(a,cl,'BR') returning id into cid;
 foreach t in array array['demo_appointments','demo_messages','demo_budgets','demo_budget_items','demo_client_preferences','demo_document_requirements'] loop
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='civitas_private' and c.relname=t and c.relrowsecurity and c.relforcerowsecurity) then raise exception 'Missing forced RLS: %',t;end if;
  foreach role_name in array array['anon','authenticated','civitas_demo_gateway','civitas_demo_executor'] loop
   if has_table_privilege(role_name,'civitas_private.'||t,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then raise exception 'Unexpected grant: % %',role_name,t;end if;
  end loop;
 end loop;
 insert into civitas_private.demo_appointments(owner_id,case_id,type,starts_at) values(a,cid,'planning_review',slot);
 begin insert into civitas_private.demo_appointments(owner_id,case_id,type,starts_at) values(a,cid,'checklist_review',slot);raise exception 'Duplicate slot accepted';exception when unique_violation then null;end;
 begin insert into civitas_private.demo_appointments(owner_id,case_id,type,starts_at) values(b,cid,'planning_review',slot);raise exception 'Foreign case accepted';exception when foreign_key_violation then null;end;
 insert into civitas_private.demo_messages(owner_id,case_id,sender,template) values(a,cid,'staff','workspace_ready');
 begin insert into civitas_private.demo_messages(owner_id,case_id,sender,template) values(a,cid,'client','workspace_ready');raise exception 'Wrong sender template accepted';exception when check_violation then null;end;
 insert into civitas_private.demo_budgets(owner_id,case_id) values(a,cid);
 insert into civitas_private.demo_budget_items(owner_id,case_id,category,estimate_cents) values(a,cid,'travel',150050);
 begin insert into civitas_private.demo_budget_items(owner_id,case_id,category,estimate_cents) values(a,cid,'housing',-1);raise exception 'Negative estimate accepted';exception when check_violation then null;end;
 insert into civitas_private.demo_client_preferences(owner_id,client_id,language) values(a,cl,'fr');
 begin insert into civitas_private.demo_client_preferences(owner_id,client_id,language) values(b,cl,'en');raise exception 'Foreign preferences accepted';exception when foreign_key_violation then null;end;
 insert into civitas_private.demo_document_requirements(owner_id,case_id,type) values(a,cid,'identity_document');
 begin insert into civitas_private.demo_document_requirements(owner_id,case_id,type) values(a,cid,'identity_document');raise exception 'Duplicate requirement accepted';exception when unique_violation then null;end;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(a,cid,cid,'document.request');
 begin update civitas_private.demo_audit set action='document.transition';raise exception 'Mutable audit accepted';exception when raise_exception then if sqlerrm<>'Audit history is append-only' then raise;end if;end;
end $$;
rollback;
