begin;
do $$ declare n integer; begin
 select count(*) into n from pg_tables where schemaname='civitas_private' and tablename like 'demo_%';
 if n<>9 then raise exception 'Expected nine demo tables'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='civitas_private' and c.relname like 'demo_%' and c.relkind='r' and (not c.relrowsecurity or not c.relforcerowsecurity)) then raise exception 'Missing forced RLS'; end if;
 if exists(select 1 from pg_tables where schemaname='civitas_private' and tablename like 'demo_%' and (has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))) then raise exception 'Browser grants present'; end if;
end $$;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into civitas_private.staff(user_id,role,active) values ('00000000-0000-4000-8000-000000000001','administrator',true),('00000000-0000-4000-8000-000000000002','administrator',true);
insert into civitas_private.demo_clients(id,owner_id) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
insert into civitas_private.demo_cases(id,owner_id,client_id,country_code) values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','BR');
do $$ begin
 begin
 insert into civitas_private.demo_cases(owner_id,client_id,country_code) values ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','BR');
 raise exception 'Cross-owner case accepted';
 exception when foreign_key_violation then null; end;
end $$;
insert into civitas_private.demo_audit(owner_id,entity_id,action) values ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','client.create');
do $$ begin
 begin
 delete from civitas_private.demo_audit;
 raise exception 'Unexpected successful delete';
 exception when raise_exception then
 if sqlerrm <> 'Audit history is append-only' then raise; end if;
 end;
end $$;
rollback;
