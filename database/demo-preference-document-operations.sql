-- Isolated transactional operations for synthetic preferences and document metadata.
-- No actual files, authentication changes or runtime grants.
begin;
create function civitas_private.set_demo_client_preferences(p_owner uuid,p_client uuid,p_language text,p_date_format text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_version integer;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_language is null or p_language not in ('en','fr') or p_date_format is null or p_date_format not in ('iso','local') or p_version is null or p_version<0 then raise exception 'Invalid preferences' using errcode='22023';end if;
 -- Parent lock serializes first-write and subsequent updates for this client.
 perform 1 from civitas_private.demo_clients where owner_id=p_owner and id=p_client for update;
 if not found then raise exception 'Not found' using errcode='P0002';end if;
 select version into v_version from civitas_private.demo_client_preferences where owner_id=p_owner and client_id=p_client for update;
 if not found then
  if p_version<>0 then raise exception 'Conflict' using errcode='40001';end if;
  insert into civitas_private.demo_client_preferences(owner_id,client_id) values(p_owner,p_client);
  v_version:=0;
 end if;
 if v_version<>p_version then raise exception 'Conflict' using errcode='40001';end if;
 update civitas_private.demo_client_preferences set language=p_language,date_format=p_date_format,version=version+1 where owner_id=p_owner and client_id=p_client;
 insert into civitas_private.demo_audit(owner_id,entity_id,action) values(p_owner,p_client,'preferences.set');
 return v_version+1;
end $$;
create function civitas_private.read_demo_client_preferences(p_owner uuid,p_client uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare v jsonb;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if not exists(select 1 from civitas_private.demo_clients where owner_id=p_owner and id=p_client) then raise exception 'Not found' using errcode='P0002';end if;
 select jsonb_build_object('language',language,'dateFormat',date_format,'version',version) into v from civitas_private.demo_client_preferences where owner_id=p_owner and client_id=p_client;
 return coalesce(v,jsonb_build_object('language','en','dateFormat','iso','version',0));
end $$;
create function civitas_private.request_demo_document(p_owner uuid,p_case uuid,p_type text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_type is null or p_type not in ('identity_document','civil_record','residence_evidence','travel_document','supporting_record') then raise exception 'Invalid document type' using errcode='22023';end if;
 if exists(select 1 from civitas_private.demo_document_requirements where owner_id=p_owner and case_id=p_case and type=p_type) then raise exception 'Duplicate requirement' using errcode='40001';end if;
 insert into civitas_private.demo_document_requirements(owner_id,case_id,type) values(p_owner,p_case,p_type) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,v_id,'document.request');
 return v_id;
end $$;
create function civitas_private.transition_demo_document(p_owner uuid,p_case uuid,p_id uuid,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_status text;v_version integer;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_status is null or p_status not in ('requested','sample_received','in_review','demo_checked','revision_required') or p_version is null or p_version<1 then raise exception 'Invalid transition input' using errcode='22023';end if;
 select status,version into v_status,v_version from civitas_private.demo_document_requirements where owner_id=p_owner and case_id=p_case and id=p_id for update;
 if not found then raise exception 'Not found' using errcode='P0002';end if;
 if p_version<>v_version or not ((v_status='requested' and p_status='sample_received') or (v_status='sample_received' and p_status='in_review') or (v_status='in_review' and p_status in ('demo_checked','revision_required')) or (v_status='demo_checked' and p_status='in_review') or (v_status='revision_required' and p_status='sample_received')) then raise exception 'Conflict' using errcode='40001';end if;
 update civitas_private.demo_document_requirements set status=p_status,version=version+1,updated_at=clock_timestamp() where owner_id=p_owner and case_id=p_case and id=p_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_id,'document.transition');
 return v_version+1;
end $$;
create function civitas_private.read_demo_documents(p_owner uuid,p_case uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if not exists(select 1 from civitas_private.demo_cases where owner_id=p_owner and id=p_case) then raise exception 'Not found' using errcode='P0002';end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'caseId',case_id,'type',type,'status',status,'version',version,'kind','synthetic','updatedAt',to_char(updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by type,id),'[]'::jsonb) from civitas_private.demo_document_requirements where owner_id=p_owner and case_id=p_case);
end $$;
revoke all on function civitas_private.set_demo_client_preferences(uuid,uuid,text,text,integer),civitas_private.read_demo_client_preferences(uuid,uuid),civitas_private.request_demo_document(uuid,uuid,text),civitas_private.transition_demo_document(uuid,uuid,uuid,text,integer),civitas_private.read_demo_documents(uuid,uuid) from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
commit;
