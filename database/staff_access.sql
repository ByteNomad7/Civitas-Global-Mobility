-- Development-only extension of database/bootstrap.sql.
-- Expose only civitas_api after isolated acceptance. No role writes or legal publication.
begin;
create schema civitas_api;
revoke all on schema civitas_api from public, anon, authenticated;
grant usage on schema civitas_api to authenticated;

-- The private function checks current staff membership and session existence on every call.
-- No user-controlled metadata is used. Keep this function outside exposed schemas.
create function civitas_private.current_staff_role() returns text
language sql stable security definer set search_path = ''
as $$
 select s.role
 from civitas_private.staff s
 join auth.sessions a on a.user_id = s.user_id
 where s.user_id = (select auth.uid())
 and s.active
 and (select auth.jwt()->>'aal') = 'aal2'
 and a.id::text = (select auth.jwt()->>'session_id')
 and (a.not_after is null or a.not_after > now())
 limit 1
$$;
revoke all on function civitas_private.current_staff_role() from public, anon, authenticated;
grant execute on function civitas_private.current_staff_role() to authenticated;
-- The API wrapper is invoker-only and returns only the caller's authorized role.
create function civitas_api.staff_access() returns text
language sql stable security invoker set search_path = ''
as $$ select civitas_private.current_staff_role() $$;
revoke all on function civitas_api.staff_access() from public, anon, authenticated;
grant execute on function civitas_api.staff_access() to authenticated;
-- Schema USAGE permits resolving the helper but all private tables retain revoked grants and RLS.
grant usage on schema civitas_private to authenticated;
-- Only the helper is executable by authenticated users; do not expose civitas_private in PostgREST.
commit;
