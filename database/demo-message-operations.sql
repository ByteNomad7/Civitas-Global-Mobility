-- Isolated transactional staff template messaging; no live delivery or runtime grants.
begin;
create function civitas_private.send_demo_staff_message(p_owner uuid,p_case uuid,p_template text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_template is null or p_template not in ('workspace_ready','review_underway','checklist_updated','appointment_updated') then raise exception 'Invalid staff template' using errcode='22023';end if;
 if (select count(*) from civitas_private.demo_messages where owner_id=p_owner and case_id=p_case)>=100 then raise exception 'Message limit reached' using errcode='40001';end if;
 insert into civitas_private.demo_messages(owner_id,case_id,sender,template) values(p_owner,p_case,'staff',p_template) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,v_id,'message.send');
 return v_id;
end $$;
create function civitas_private.read_demo_messages(p_owner uuid,p_case uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if not exists(select 1 from civitas_private.demo_cases where owner_id=p_owner and id=p_case) then raise exception 'Not found' using errcode='P0002';end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'caseId',case_id,'sender',sender,'template',template,'at',to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'kind','synthetic') order by created_at,id),'[]'::jsonb) from civitas_private.demo_messages where owner_id=p_owner and case_id=p_case);
end $$;
revoke all on function civitas_private.send_demo_staff_message(uuid,uuid,text),civitas_private.read_demo_messages(uuid,uuid) from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
commit;
