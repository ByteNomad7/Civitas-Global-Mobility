-- Development-only runtime authorization. Do not apply to a live project.
-- Gateway is a trusted server principal, never a browser/PostgREST role.
begin;
create role civitas_demo_gateway nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create role civitas_demo_executor nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema civitas_private to civitas_demo_gateway,civitas_demo_executor;
grant usage on schema auth to civitas_demo_executor;
grant execute on function auth.uid(),auth.jwt() to civitas_demo_executor;
grant execute on function civitas_private.current_staff_role() to civitas_demo_executor;
-- Trust boundary: the gateway must set transaction-local verified JWT claims.
-- Claims alone are not verified here. Never grant gateway membership to a browser role.
create function civitas_private.demo_runtime_owner() returns uuid
language sql stable security invoker set search_path='' as $$
 select case when civitas_private.current_staff_role()='administrator' then auth.uid() else null end
$$;
revoke all on function civitas_private.demo_runtime_owner() from public,anon,authenticated;
grant execute on function civitas_private.demo_runtime_owner() to civitas_demo_executor;
-- No executor access to the staff table; use the pre-existing session-check helper.
create or replace function civitas_private.assert_demo_actor(p_owner uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if current_user='civitas_demo_executor' then
   if p_owner is null or p_owner is distinct from civitas_private.demo_runtime_owner() then
     raise exception 'Access denied' using errcode='42501';
   end if;
 else
   -- Preserve isolated administrator fixture checks; no gateway execute grant.
   if p_owner is null or not exists(select 1 from civitas_private.staff where user_id=p_owner and active and role='administrator') then
     raise exception 'Access denied' using errcode='42501';
   end if;
 end if;
end $$;
grant execute on function civitas_private.assert_demo_actor(uuid),civitas_private.lock_open_demo_case(uuid,uuid),civitas_private.validate_demo_task_fields(text,date,text),civitas_private.demo_alert_candidates(uuid) to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_clients for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_clients for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_clients to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_cases for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_cases for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_cases to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_checklists for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_checklists for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_checklists to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_tasks for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_tasks for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_tasks to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_partners for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_partners for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_partners to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_partner_checks for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_partner_checks for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_partner_checks to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_case_partners for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_delete on civitas_private.demo_case_partners for delete to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
grant delete on civitas_private.demo_case_partners to civitas_demo_executor;
create policy runtime_owner_insert on civitas_private.demo_case_partners for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_case_partners to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_notification_history for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_notification_history for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_notification_history to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_audit for select to civitas_demo_executor using (owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_audit for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_audit to civitas_demo_executor;
create policy runtime_owner_update on civitas_private.demo_cases for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_checklists for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_tasks for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_partners for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_partner_checks for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_notification_history for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant update(status,version) on civitas_private.demo_cases,civitas_private.demo_checklists to civitas_demo_executor;
grant update(status,priority,due_date,assignment,version) on civitas_private.demo_tasks to civitas_demo_executor;
grant update(status,version,updated_at) on civitas_private.demo_partners to civitas_demo_executor;
grant update(status) on civitas_private.demo_partner_checks to civitas_demo_executor;
grant update(resolved_at) on civitas_private.demo_notification_history to civitas_demo_executor;
-- SELECT FOR UPDATE also requires UPDATE on a column; case, task and partner grants above cover it.
-- The gateway receives only the reviewed operation entry points.
-- Temporarily allow function ownership transfer; do not retain CREATE on private schema.
grant create on schema civitas_private to civitas_demo_executor;
alter function civitas_private.create_demo_client(uuid) owner to civitas_demo_executor;
alter function civitas_private.create_demo_client(uuid) security definer;
revoke all on function civitas_private.create_demo_client(uuid) from public,anon,authenticated;
grant execute on function civitas_private.create_demo_client(uuid) to civitas_demo_gateway;
alter function civitas_private.create_demo_case(uuid,uuid,text) owner to civitas_demo_executor;
alter function civitas_private.create_demo_case(uuid,uuid,text) security definer;
revoke all on function civitas_private.create_demo_case(uuid,uuid,text) from public,anon,authenticated;
grant execute on function civitas_private.create_demo_case(uuid,uuid,text) to civitas_demo_gateway;
alter function civitas_private.transition_demo_case(uuid,uuid,text,integer) owner to civitas_demo_executor;
alter function civitas_private.transition_demo_case(uuid,uuid,text,integer) security definer;
revoke all on function civitas_private.transition_demo_case(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function civitas_private.transition_demo_case(uuid,uuid,text,integer) to civitas_demo_gateway;
alter function civitas_private.initialize_demo_checklist(uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.initialize_demo_checklist(uuid,uuid) security definer;
revoke all on function civitas_private.initialize_demo_checklist(uuid,uuid) from public,anon,authenticated;
grant execute on function civitas_private.initialize_demo_checklist(uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.transition_demo_checklist(uuid,uuid,text,text,integer) owner to civitas_demo_executor;
alter function civitas_private.transition_demo_checklist(uuid,uuid,text,text,integer) security definer;
revoke all on function civitas_private.transition_demo_checklist(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function civitas_private.transition_demo_checklist(uuid,uuid,text,text,integer) to civitas_demo_gateway;
alter function civitas_private.create_demo_task(uuid,uuid,text,text,date,text) owner to civitas_demo_executor;
alter function civitas_private.create_demo_task(uuid,uuid,text,text,date,text) security definer;
revoke all on function civitas_private.create_demo_task(uuid,uuid,text,text,date,text) from public,anon,authenticated;
grant execute on function civitas_private.create_demo_task(uuid,uuid,text,text,date,text) to civitas_demo_gateway;
alter function civitas_private.update_demo_task(uuid,uuid,uuid,text,text,date,text,integer) owner to civitas_demo_executor;
alter function civitas_private.update_demo_task(uuid,uuid,uuid,text,text,date,text,integer) security definer;
revoke all on function civitas_private.update_demo_task(uuid,uuid,uuid,text,text,date,text,integer) from public,anon,authenticated;
grant execute on function civitas_private.update_demo_task(uuid,uuid,uuid,text,text,date,text,integer) to civitas_demo_gateway;
alter function civitas_private.create_demo_partner(uuid,text,text) owner to civitas_demo_executor;
alter function civitas_private.create_demo_partner(uuid,text,text) security definer;
revoke all on function civitas_private.create_demo_partner(uuid,text,text) from public,anon,authenticated;
grant execute on function civitas_private.create_demo_partner(uuid,text,text) to civitas_demo_gateway;
alter function civitas_private.review_demo_partner(uuid,uuid,text,text,integer) owner to civitas_demo_executor;
alter function civitas_private.review_demo_partner(uuid,uuid,text,text,integer) security definer;
revoke all on function civitas_private.review_demo_partner(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function civitas_private.review_demo_partner(uuid,uuid,text,text,integer) to civitas_demo_gateway;
alter function civitas_private.transition_demo_partner(uuid,uuid,text,integer) owner to civitas_demo_executor;
alter function civitas_private.transition_demo_partner(uuid,uuid,text,integer) security definer;
revoke all on function civitas_private.transition_demo_partner(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function civitas_private.transition_demo_partner(uuid,uuid,text,integer) to civitas_demo_gateway;
alter function civitas_private.link_demo_partner(uuid,uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.link_demo_partner(uuid,uuid,uuid) security definer;
revoke all on function civitas_private.link_demo_partner(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function civitas_private.link_demo_partner(uuid,uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.unlink_demo_partner(uuid,uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.unlink_demo_partner(uuid,uuid,uuid) security definer;
revoke all on function civitas_private.unlink_demo_partner(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function civitas_private.unlink_demo_partner(uuid,uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.reconcile_demo_notifications(uuid) owner to civitas_demo_executor;
alter function civitas_private.reconcile_demo_notifications(uuid) security definer;
revoke all on function civitas_private.reconcile_demo_notifications(uuid) from public,anon,authenticated;
grant execute on function civitas_private.reconcile_demo_notifications(uuid) to civitas_demo_gateway;
alter function civitas_private.read_demo_report(uuid) owner to civitas_demo_executor;
alter function civitas_private.read_demo_report(uuid) security definer;
revoke all on function civitas_private.read_demo_report(uuid) from public,anon,authenticated;
grant execute on function civitas_private.read_demo_report(uuid) to civitas_demo_gateway;
revoke create on schema civitas_private from civitas_demo_executor;
commit;
