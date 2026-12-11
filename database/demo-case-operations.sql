-- Isolated development only. No browser grants or exposed RPC.
begin;
-- Invoker functions require a future dedicated trusted server role. No grants here.
create function civitas_private.assert_demo_actor(p_owner uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if p_owner is null or not exists(select 1 from civitas_private.staff where user_id=p_owner and active and role='administrator') then
 raise exception 'Access denied' using errcode='42501';
 end if;
end $$;
create function civitas_private.create_demo_client(p_owner uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 insert into civitas_private.demo_clients(owner_id) values(p_owner) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,entity_id,action) values(p_owner,v_id,'client.create');
 return v_id;
end $$;
create function civitas_private.create_demo_case(p_owner uuid,p_client uuid,p_country text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_country is null or p_country not in ('BR','MX','UY','CR') then raise exception 'Invalid destination' using errcode='22023'; end if;
 if not exists(select 1 from civitas_private.demo_clients where owner_id=p_owner and id=p_client) then raise exception 'Not found' using errcode='P0002'; end if;
 insert into civitas_private.demo_cases(owner_id,client_id,country_code) values(p_owner,p_client,p_country) returning id into v_id;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,v_id,v_id,'case.create');
 return v_id;
end $$;
create function civitas_private.transition_demo_case(p_owner uuid,p_case uuid,p_status text,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_case civitas_private.demo_cases%rowtype;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if p_version is null or p_version<1 or p_status is null or p_status not in ('draft','review','planning','closed') then raise exception 'Invalid transition input' using errcode='22023'; end if;
 select * into v_case from civitas_private.demo_cases where owner_id=p_owner and id=p_case for update;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 if v_case.version<>p_version or not ((v_case.status='draft' and p_status='review') or (v_case.status='review' and p_status in ('draft','planning')) or (v_case.status='planning' and p_status in ('review','closed'))) then raise exception 'Conflict' using errcode='40001'; end if;
 update civitas_private.demo_cases set status=p_status,version=version+1 where owner_id=p_owner and id=p_case;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_case,'case.transition');
 return v_case.version+1;
end $$;
revoke all on function civitas_private.assert_demo_actor(uuid),civitas_private.create_demo_client(uuid),civitas_private.create_demo_case(uuid,uuid,text),civitas_private.transition_demo_case(uuid,uuid,text,integer) from public,anon,authenticated;
commit;
