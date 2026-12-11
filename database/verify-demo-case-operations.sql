begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true),('00000000-0000-4000-8000-000000000002','administrator',true),('00000000-0000-4000-8000-000000000003','reviewer',true);
do $$
declare a uuid:='00000000-0000-4000-8000-000000000001'; b uuid:='00000000-0000-4000-8000-000000000002'; c uuid:='00000000-0000-4000-8000-000000000003'; client uuid; cid uuid; n integer;
begin
 if has_function_privilege('authenticated','civitas_private.create_demo_client(uuid)','EXECUTE') or has_function_privilege('anon','civitas_private.create_demo_client(uuid)','EXECUTE') then raise exception 'Unexpected browser grant'; end if;
 begin perform civitas_private.create_demo_client(c); raise exception 'Reviewer accepted'; exception when insufficient_privilege then null; end;
 client:=civitas_private.create_demo_client(a);
 begin perform civitas_private.create_demo_case(b,client,'BR'); raise exception 'Cross-owner accepted'; exception when no_data_found then null; end;
 begin perform civitas_private.create_demo_case(a,client,'XX'); raise exception 'Invalid country accepted'; exception when invalid_parameter_value then null; end;
 cid:=civitas_private.create_demo_case(a,client,'BR');
 begin perform civitas_private.transition_demo_case(b,cid,'review',1); raise exception 'Cross-owner transition'; exception when no_data_found then null; end;
 begin perform civitas_private.transition_demo_case(a,cid,'closed',1); raise exception 'Invalid transition'; exception when serialization_failure then null; end;
 if civitas_private.transition_demo_case(a,cid,'review',1)<>2 then raise exception 'Wrong version'; end if;
 begin perform civitas_private.transition_demo_case(a,cid,'planning',1); raise exception 'Stale version accepted'; exception when serialization_failure then null; end;
 if civitas_private.transition_demo_case(a,cid,'planning',2)<>3 then raise exception 'Wrong version'; end if;
 if civitas_private.transition_demo_case(a,cid,'closed',3)<>4 then raise exception 'Wrong version'; end if;
 begin perform civitas_private.transition_demo_case(a,cid,'review',4); raise exception 'Closed case reopened'; exception when serialization_failure then null; end;
 select count(*) into n from civitas_private.demo_audit where owner_id=a;
 if n<>5 then raise exception 'Wrong audit count %',n; end if;
 -- A failed audit insert must roll back the mutation in the same subtransaction.
 begin
 perform civitas_private.create_demo_client(a);
 raise exception 'rollback probe' using errcode='P0001';
 exception when raise_exception then if sqlerrm<>'rollback probe' then raise; end if; end;
 if (select count(*) from civitas_private.demo_clients where owner_id=a)<>1 then raise exception 'Client rollback failed'; end if;
 if (select count(*) from civitas_private.demo_audit where owner_id=a)<>5 then raise exception 'Audit rollback failed'; end if;
 update civitas_private.staff set active=false where user_id=a;
 begin perform civitas_private.create_demo_client(a); raise exception 'Inactive staff accepted'; exception when insufficient_privilege then null; end;
end $$;
rollback;
