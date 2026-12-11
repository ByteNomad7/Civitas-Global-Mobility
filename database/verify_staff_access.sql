-- Run in a disposable Civitas database after bootstrap and staff_access.sql.
-- No real user credentials are required for these structural checks.
begin;
do $$
begin
 if has_schema_privilege('anon','civitas_api','USAGE') then raise exception 'Anonymous API schema access'; end if;
 if has_function_privilege('anon','civitas_api.staff_access()','EXECUTE') then raise exception 'Anonymous RPC access'; end if;
 if not has_function_privilege('authenticated','civitas_api.staff_access()','EXECUTE') then raise exception 'Staff RPC grant missing'; end if;
 if exists(select 1 from pg_tables where schemaname='civitas_private' and has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE')) then raise exception 'Direct table access'; end if;
 if (select prosecdef from pg_proc where oid='civitas_api.staff_access()'::regprocedure) then raise exception 'API wrapper must be invoker'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{}',true);
do $$ begin
 if civitas_api.staff_access() is not null then raise exception 'Unauthenticated claims accepted'; end if;
end $$;
reset role;
rollback;
