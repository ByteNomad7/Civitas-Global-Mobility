-- Isolated transactional operations; no runtime grants until authorization review.
begin;
create function civitas_private.create_demo_appointment(p_owner uuid,p_case uuid,p_type text,p_starts timestamptz) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_now timestamptz:=clock_timestamp();
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_type is null or p_type not in ('planning_review','checklist_review','relocation_orientation') or p_starts is null or not isfinite(p_starts) or p_starts<=v_now or p_starts>v_now+interval '8760 hours' then raise exception 'Invalid appointment' using errcode='22023';end if;
 if exists(select 1 from civitas_private.demo_appointments where owner_id=p_owner and case_id=p_case and starts_at=p_starts and status in ('requested','scheduled')) then raise exception 'Duplicate appointment' using errcode='40001';end if;
 insert into civitas_private.demo_appointments(owner_id,case_id,type,starts_at) values(p_owner,p_case,p_type,p_starts) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,v_id,'appointment.create');
 return v_id;
end $$;
create function civitas_private.transition_demo_appointment(p_owner uuid,p_case uuid,p_id uuid,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_row civitas_private.demo_appointments%rowtype;v_now timestamptz;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_status is null or p_status not in ('requested','scheduled','completed','cancelled') or p_version is null or p_version<1 then raise exception 'Invalid appointment status' using errcode='22023';end if;
 select * into v_row from civitas_private.demo_appointments where owner_id=p_owner and case_id=p_case and id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002';end if;
 v_now:=clock_timestamp();
 if v_row.version<>p_version or not ((v_row.status='requested' and p_status in ('scheduled','cancelled')) or (v_row.status='scheduled' and p_status in ('completed','cancelled'))) or (p_status='scheduled' and v_row.starts_at<=v_now) or (p_status='completed' and v_row.starts_at>v_now) then raise exception 'Conflict' using errcode='40001';end if;
 update civitas_private.demo_appointments set status=p_status,version=version+1 where owner_id=p_owner and case_id=p_case and id=p_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_id,'appointment.transition');
 return v_row.version+1;
end $$;
create function civitas_private.read_demo_appointments(p_owner uuid,p_case uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if not exists(select 1 from civitas_private.demo_cases where owner_id=p_owner and id=p_case) then raise exception 'Not found' using errcode='P0002';end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'caseId',case_id,'type',type,'startsAt',to_char(starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'status',status,'version',version,'kind','synthetic') order by starts_at,id),'[]'::jsonb) from civitas_private.demo_appointments where owner_id=p_owner and case_id=p_case);
end $$;
revoke all on function civitas_private.create_demo_appointment(uuid,uuid,text,timestamptz),civitas_private.transition_demo_appointment(uuid,uuid,uuid,text,integer),civitas_private.read_demo_appointments(uuid,uuid) from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
commit;
