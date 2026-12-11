-- Run after bootstrap as a privileged database administrator in a disposable Civitas database.
do $$
declare n integer;
begin
 select count(*) into n from pg_tables where schemaname='civitas_private' and rowsecurity;
 if n<>8 then raise exception 'Expected eight RLS-enabled tables, got %',n; end if;
 if has_schema_privilege('anon','civitas_private','USAGE') or has_schema_privilege('authenticated','civitas_private','USAGE') then raise exception 'Browser schema access must be denied'; end if;
 if exists(select 1 from pg_tables where schemaname='civitas_private' and (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE'))) then raise exception 'Unexpected browser table grants'; end if;
 if (select count(*) from civitas_private.countries)<>4 then raise exception 'Country seed mismatch'; end if;
 if (select count(*) from civitas_private.launch_gates where status='pending')<>7 then raise exception 'Launch must remain blocked'; end if;
 if exists(select 1 from civitas_private.staff) then raise exception 'No staff should be provisioned by bootstrap'; end if;
end $$;
