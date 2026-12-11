-- Isolated transactional synthetic estimates. No runtime grants or payment processing.
begin;
create function civitas_private.set_demo_budget_item(p_owner uuid,p_case uuid,p_category text,p_cents integer,p_version integer) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_version integer;
begin
 perform civitas_private.lock_open_demo_case(p_owner,p_case);
 if p_category is null or p_category not in ('travel','housing','documentation','professional_services','healthcare','contingency') or p_cents is null or p_cents not between 0 and 100000000 or p_version is null or p_version<0 then raise exception 'Invalid budget input' using errcode='22023';end if;
 select version into v_version from civitas_private.demo_budgets where owner_id=p_owner and case_id=p_case for update;
 if not found then
  if p_version<>0 then raise exception 'Conflict' using errcode='40001';end if;
  insert into civitas_private.demo_budgets(owner_id,case_id) values(p_owner,p_case);
  v_version:=0;
 end if;
 if v_version<>p_version then raise exception 'Conflict' using errcode='40001';end if;
 if p_cents=0 then
  delete from civitas_private.demo_budget_items where owner_id=p_owner and case_id=p_case and category=p_category;
 else
  insert into civitas_private.demo_budget_items(owner_id,case_id,category,estimate_cents) values(p_owner,p_case,p_category,p_cents)
  on conflict(owner_id,case_id,category) do update set estimate_cents=excluded.estimate_cents;
 end if;
 update civitas_private.demo_budgets set version=version+1 where owner_id=p_owner and case_id=p_case;
 insert into civitas_private.demo_audit(owner_id,case_id,entity_id,action) values(p_owner,p_case,p_case,'budget.set');
 return v_version+1;
end $$;
create function civitas_private.read_demo_budget(p_owner uuid,p_case uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare v_version integer;v_items jsonb;v_total bigint;
begin
 perform civitas_private.assert_demo_actor(p_owner);
 if not exists(select 1 from civitas_private.demo_cases where owner_id=p_owner and id=p_case) then raise exception 'Not found' using errcode='P0002';end if;
 select version into v_version from civitas_private.demo_budgets where owner_id=p_owner and case_id=p_case;
 select coalesce(jsonb_agg(jsonb_build_object('category',category,'estimateCents',estimate_cents) order by array_position(array['travel','housing','documentation','professional_services','healthcare','contingency'],category)),'[]'::jsonb),coalesce(sum(estimate_cents),0) into v_items,v_total from civitas_private.demo_budget_items where owner_id=p_owner and case_id=p_case;
 return jsonb_build_object('caseId',p_case,'kind','synthetic','currency','USD','version',coalesce(v_version,0),'items',v_items,'totalCents',v_total);
end $$;
revoke all on function civitas_private.set_demo_budget_item(uuid,uuid,text,integer,integer),civitas_private.read_demo_budget(uuid,uuid) from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
commit;
