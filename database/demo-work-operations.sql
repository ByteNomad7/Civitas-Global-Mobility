-- Development-only transactional checklist and task operations.
begin;
create function civitas_private.lock_open_demo_case(p_owner uuid,p_case uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare v_status text;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 select status into v_status from civitas_private.demo_cases where owner_id=p_owner and id=p_case for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_status='closed' then raise exception 'Closed case' using errcode='40001'; end if;
end $$;
create function civitas_private.initialize_demo_checklist(p_owner uuid,p_case uuid) returns integer
language plpgsql security invoker set search_path='' as $$
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if exists(select 1 from civitas_private.demo_checklists where owner_id=p_owner and case_id=p_case) then raise exception 'Already initialized' using errcode='40001'; end if;
 insert into civitas_private.demo_checklists(owner_id,case_id,code)
 select p_owner,p_case,c from unnest(array['identity_requirements','entry_requirements','civil_record_requirements','professional_review','travel_preparation']) c;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_case,'checklist.initialize');
 return 5;
end $$;
create function civitas_private.transition_demo_checklist(p_owner uuid,p_case uuid,p_code text,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_item civitas_private.demo_checklists%rowtype;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_code is null or p_code not in ('identity_requirements','entry_requirements','civil_record_requirements','professional_review','travel_preparation') or p_status is null or p_status not in ('pending','in_review','demo_checked') or p_version is null or p_version<1 then raise exception 'Invalid checklist input' using errcode='22023'; end if;
 select * into v_item from civitas_private.demo_checklists where owner_id=p_owner and case_id=p_case and code=p_code for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_item.version<>p_version or not ((v_item.status='pending' and p_status='in_review') or (v_item.status='in_review' and p_status in ('pending','demo_checked')) or (v_item.status='demo_checked' and p_status='in_review')) then raise exception 'Conflict' using errcode='40001'; end if;
 update civitas_private.demo_checklists set status=p_status,version=version+1 where owner_id=p_owner and case_id=p_case and code=p_code;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_case,'checklist.transition');
 return v_item.version+1;
end $$;
create function civitas_private.validate_demo_task_fields(p_priority text,p_due date,p_assignment text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if p_priority is null or p_priority not in ('low','normal','high') or p_assignment is null or p_assignment not in ('unassigned','case_owner','demo_reviewer') or (p_due is not null and p_due not between date '2000-01-01' and date '2099-12-31') then raise exception 'Invalid task input' using errcode='22023'; end if;
end $$;
create function civitas_private.create_demo_task(p_owner uuid,p_case uuid,p_code text,p_priority text,p_due date,p_assignment text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 perform civitas_private.validate_demo_task_fields(p_priority,p_due,p_assignment);
 if p_code is null or p_code not in ('requirements_review','planning_review','checklist_review','professional_consultation','case_milestone') then raise exception 'Invalid task code' using errcode='22023'; end if;
 insert into civitas_private.demo_tasks(owner_id,case_id,code,priority,due_date,assignment) values(p_owner,p_case,p_code,p_priority,p_due,p_assignment) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,v_id,'task.create');
 return v_id;
end $$;
create function civitas_private.update_demo_task(p_owner uuid,p_case uuid,p_id uuid,p_status text,p_priority text,p_due date,p_assignment text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_task civitas_private.demo_tasks%rowtype;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 perform civitas_private.validate_demo_task_fields(p_priority,p_due,p_assignment);
 if p_status is null or p_status not in ('pending','in_progress','completed','cancelled') or p_version is null or p_version<1 then raise exception 'Invalid task input' using errcode='22023'; end if;
 select * into v_task from civitas_private.demo_tasks where owner_id=p_owner and case_id=p_case and id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_task.version<>p_version or not ((v_task.status='pending' and p_status in ('pending','in_progress','cancelled')) or (v_task.status='in_progress' and p_status in ('in_progress','pending','completed','cancelled'))) then raise exception 'Conflict' using errcode='40001'; end if;
 update civitas_private.demo_tasks set status=p_status,priority=p_priority,due_date=p_due,assignment=p_assignment,version=version+1 where owner_id=p_owner and case_id=p_case and id=p_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_id,'task.update');
 return v_task.version+1;
end $$;
revoke all on function civitas_private.lock_open_demo_case(uuid,uuid),civitas_private.initialize_demo_checklist(uuid,uuid),civitas_private.transition_demo_checklist(uuid,uuid,text,text,integer),civitas_private.validate_demo_task_fields(text,date,text),civitas_private.create_demo_task(uuid,uuid,text,text,date,text),civitas_private.update_demo_task(uuid,uuid,uuid,text,text,date,text,integer) from public,anon,authenticated;
commit;
