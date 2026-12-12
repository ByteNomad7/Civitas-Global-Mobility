-- Isolated development only; no live grants or login principals.
begin;
create policy runtime_owner_select on civitas_private.demo_appointments for select to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_appointments for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_appointments to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_messages for select to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_messages for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_messages to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_budgets for select to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_budgets for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_budgets to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_budget_items for select to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_budget_items for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_budget_items to civitas_demo_executor;
create policy runtime_owner_select on civitas_private.demo_document_requirements for select to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_insert on civitas_private.demo_document_requirements for insert to civitas_demo_executor with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant select,insert on civitas_private.demo_document_requirements to civitas_demo_executor;
create policy runtime_owner_update on civitas_private.demo_appointments for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_budgets for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_budget_items for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
create policy runtime_owner_update on civitas_private.demo_document_requirements for update to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner())) with check(owner_id=(select civitas_private.demo_runtime_owner()));
grant update(status,version) on civitas_private.demo_appointments to civitas_demo_executor;
grant update(version) on civitas_private.demo_budgets to civitas_demo_executor;
grant update(estimate_cents) on civitas_private.demo_budget_items to civitas_demo_executor;
grant update(status,version,updated_at) on civitas_private.demo_document_requirements to civitas_demo_executor;
create policy runtime_owner_delete on civitas_private.demo_budget_items for delete to civitas_demo_executor using(owner_id=(select civitas_private.demo_runtime_owner()));
grant delete on civitas_private.demo_budget_items to civitas_demo_executor;
grant create on schema civitas_private to civitas_demo_executor;
alter function civitas_private.create_demo_appointment(uuid,uuid,text,timestamptz) owner to civitas_demo_executor;
alter function civitas_private.create_demo_appointment(uuid,uuid,text,timestamptz) security definer;
grant execute on function civitas_private.create_demo_appointment(uuid,uuid,text,timestamptz) to civitas_demo_gateway;
alter function civitas_private.transition_demo_appointment(uuid,uuid,uuid,text,integer) owner to civitas_demo_executor;
alter function civitas_private.transition_demo_appointment(uuid,uuid,uuid,text,integer) security definer;
grant execute on function civitas_private.transition_demo_appointment(uuid,uuid,uuid,text,integer) to civitas_demo_gateway;
alter function civitas_private.read_demo_appointments(uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.read_demo_appointments(uuid,uuid) security definer;
grant execute on function civitas_private.read_demo_appointments(uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.send_demo_staff_message(uuid,uuid,text) owner to civitas_demo_executor;
alter function civitas_private.send_demo_staff_message(uuid,uuid,text) security definer;
grant execute on function civitas_private.send_demo_staff_message(uuid,uuid,text) to civitas_demo_gateway;
alter function civitas_private.read_demo_messages(uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.read_demo_messages(uuid,uuid) security definer;
grant execute on function civitas_private.read_demo_messages(uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.set_demo_budget_item(uuid,uuid,text,integer,integer) owner to civitas_demo_executor;
alter function civitas_private.set_demo_budget_item(uuid,uuid,text,integer,integer) security definer;
grant execute on function civitas_private.set_demo_budget_item(uuid,uuid,text,integer,integer) to civitas_demo_gateway;
alter function civitas_private.read_demo_budget(uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.read_demo_budget(uuid,uuid) security definer;
grant execute on function civitas_private.read_demo_budget(uuid,uuid) to civitas_demo_gateway;
alter function civitas_private.request_demo_document(uuid,uuid,text) owner to civitas_demo_executor;
alter function civitas_private.request_demo_document(uuid,uuid,text) security definer;
grant execute on function civitas_private.request_demo_document(uuid,uuid,text) to civitas_demo_gateway;
alter function civitas_private.transition_demo_document(uuid,uuid,uuid,text,integer) owner to civitas_demo_executor;
alter function civitas_private.transition_demo_document(uuid,uuid,uuid,text,integer) security definer;
grant execute on function civitas_private.transition_demo_document(uuid,uuid,uuid,text,integer) to civitas_demo_gateway;
alter function civitas_private.read_demo_documents(uuid,uuid) owner to civitas_demo_executor;
alter function civitas_private.read_demo_documents(uuid,uuid) security definer;
grant execute on function civitas_private.read_demo_documents(uuid,uuid) to civitas_demo_gateway;
revoke create on schema civitas_private from civitas_demo_executor;
-- Customer principal mapping: owner-managed fixtures only, no enrollment endpoint.
create table civitas_private.demo_customer_identities(
 user_id uuid primary key references auth.users(id) on delete cascade,
 owner_id uuid not null,client_id uuid not null,active boolean not null default false,
 unique(owner_id,client_id),foreign key(owner_id,client_id) references civitas_private.demo_clients(owner_id,id)
);
alter table civitas_private.demo_customer_identities enable row level security;
alter table civitas_private.demo_customer_identities force row level security;
revoke all on civitas_private.demo_customer_identities from public,anon,authenticated;
create role civitas_customer_gateway nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create role civitas_customer_executor nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema civitas_private to civitas_customer_gateway,civitas_customer_executor;
grant usage on schema auth to civitas_customer_executor;
grant execute on function auth.uid(),auth.jwt() to civitas_customer_executor;
-- Private trusted helper, checks identity, active session and staff separation.
create function civitas_private.demo_customer_scope() returns table(owner_id uuid,client_id uuid)
language sql stable security definer set search_path='' as $$
 select i.owner_id,i.client_id from civitas_private.demo_customer_identities i
 join auth.sessions s on s.user_id=i.user_id
 join civitas_private.staff o on o.user_id=i.owner_id and o.active and o.role='administrator'
 where i.user_id=auth.uid() and i.active and auth.jwt()->>'aal'='aal2'
 and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())
 and not exists(select 1 from civitas_private.staff x where x.user_id=i.user_id)
$$;
revoke all on function civitas_private.demo_customer_scope() from public,anon,authenticated;
grant execute on function civitas_private.demo_customer_scope() to civitas_customer_executor;
create policy customer_case_select on civitas_private.demo_cases for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_customer_scope() s where s.owner_id=demo_cases.owner_id and s.client_id=demo_cases.client_id));
grant select(id,owner_id,client_id,country_code,status) on civitas_private.demo_cases to civitas_customer_executor;
create policy customer_case_select on civitas_private.demo_checklists for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_checklists.case_id and c.owner_id=demo_checklists.owner_id));
create policy customer_case_select on civitas_private.demo_appointments for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_appointments.case_id and c.owner_id=demo_appointments.owner_id));
create policy customer_case_select on civitas_private.demo_messages for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_messages.case_id and c.owner_id=demo_messages.owner_id));
create policy customer_case_select on civitas_private.demo_budgets for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_budgets.case_id and c.owner_id=demo_budgets.owner_id));
create policy customer_case_select on civitas_private.demo_budget_items for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_budget_items.case_id and c.owner_id=demo_budget_items.owner_id));
create policy customer_case_select on civitas_private.demo_document_requirements for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_document_requirements.case_id and c.owner_id=demo_document_requirements.owner_id));
create policy customer_case_select on civitas_private.demo_audit for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_cases c where c.id=demo_audit.case_id and c.owner_id=demo_audit.owner_id));
grant select(owner_id,case_id,code,status) on civitas_private.demo_checklists to civitas_customer_executor;
grant select(owner_id,case_id,type,starts_at,status) on civitas_private.demo_appointments to civitas_customer_executor;
grant select(owner_id,case_id,sender,template,created_at) on civitas_private.demo_messages to civitas_customer_executor;
grant select(owner_id,case_id,category,estimate_cents) on civitas_private.demo_budget_items to civitas_customer_executor;
grant select(owner_id,case_id,type,status,updated_at) on civitas_private.demo_document_requirements to civitas_customer_executor;
grant select(owner_id,case_id,action,occurred_at) on civitas_private.demo_audit to civitas_customer_executor;
create policy customer_preferences_select on civitas_private.demo_client_preferences for select to civitas_customer_executor using(exists(select 1 from civitas_private.demo_customer_scope() s where s.owner_id=demo_client_preferences.owner_id and s.client_id=demo_client_preferences.client_id));
create policy customer_preferences_insert on civitas_private.demo_client_preferences for insert to civitas_customer_executor with check(exists(select 1 from civitas_private.demo_customer_scope() s where s.owner_id=demo_client_preferences.owner_id and s.client_id=demo_client_preferences.client_id));
create policy customer_preferences_update on civitas_private.demo_client_preferences for update to civitas_customer_executor using(exists(select 1 from civitas_private.demo_customer_scope() s where s.owner_id=demo_client_preferences.owner_id and s.client_id=demo_client_preferences.client_id)) with check(exists(select 1 from civitas_private.demo_customer_scope() s where s.owner_id=demo_client_preferences.owner_id and s.client_id=demo_client_preferences.client_id));
grant select,insert on civitas_private.demo_client_preferences to civitas_customer_executor;
grant update(language,date_format,version) on civitas_private.demo_client_preferences to civitas_customer_executor;
create function civitas_private.customer_demo_preferences() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s record;v jsonb;
begin
 select * into s from civitas_private.demo_customer_scope();
 if not found then raise exception 'Access denied' using errcode='42501';end if;
 select jsonb_build_object('language',language,'dateFormat',date_format,'version',version) into v from civitas_private.demo_client_preferences p where p.owner_id=s.owner_id and p.client_id=s.client_id;
 return coalesce(v,jsonb_build_object('language','en','dateFormat','iso','version',0));
end $$;
create function civitas_private.customer_set_demo_preferences(p_language text,p_format text,p_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s record;v integer;
begin
 select * into s from civitas_private.demo_customer_scope();
 if not found then raise exception 'Access denied' using errcode='42501';end if;
 if p_language is null or p_language not in ('en','fr') or p_format is null or p_format not in ('iso','local') or p_version is null or p_version<0 then raise exception 'Invalid preferences' using errcode='22023';end if;
 insert into civitas_private.demo_client_preferences(owner_id,client_id) values(s.owner_id,s.client_id) on conflict do nothing;
 update civitas_private.demo_client_preferences p set language=p_language,date_format=p_format,version=p.version+1 where p.owner_id=s.owner_id and p.client_id=s.client_id and p.version=p_version returning p.version into v;
 if not found then raise exception 'Conflict' using errcode='40001';end if;
 return v;
end $$;
create function civitas_private.customer_demo_workspace() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s record;v jsonb;
begin
 select * into s from civitas_private.demo_customer_scope();
 if not found then raise exception 'Access denied' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'country',c.country_code,'status',c.status,
 'checklist',(select coalesce(jsonb_agg(jsonb_build_object('code',q.code,'status',q.status) order by q.code),'[]'::jsonb) from civitas_private.demo_checklists q where q.case_id=c.id and q.owner_id=c.owner_id),
 'appointments',(select coalesce(jsonb_agg(jsonb_build_object('type',a.type,'status',a.status,'startsAt',to_char(a.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by a.starts_at),'[]'::jsonb) from civitas_private.demo_appointments a where a.case_id=c.id and a.owner_id=c.owner_id),
 'messages',(select coalesce(jsonb_agg(jsonb_build_object('sender',m.sender,'template',m.template,'at',to_char(m.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by m.created_at),'[]'::jsonb) from civitas_private.demo_messages m where m.case_id=c.id and m.owner_id=c.owner_id),
 'budget',jsonb_build_object('currency','USD','items',(select coalesce(jsonb_agg(jsonb_build_object('category',b.category,'estimateCents',b.estimate_cents) order by b.category),'[]'::jsonb) from civitas_private.demo_budget_items b where b.case_id=c.id and b.owner_id=c.owner_id),'totalCents',(select coalesce(sum(b.estimate_cents),0) from civitas_private.demo_budget_items b where b.case_id=c.id and b.owner_id=c.owner_id)),
 'documents',(select coalesce(jsonb_agg(jsonb_build_object('type',d.type,'status',d.status,'updatedAt',to_char(d.updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by d.type),'[]'::jsonb) from civitas_private.demo_document_requirements d where d.case_id=c.id and d.owner_id=c.owner_id),
 'timeline',(select coalesce(jsonb_agg(jsonb_build_object('action',a.action,'at',to_char(a.occurred_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order by a.occurred_at),'[]'::jsonb) from civitas_private.demo_audit a where a.case_id=c.id and a.owner_id=c.owner_id and a.action in ('case.create','case.transition','checklist.initialize','checklist.transition'))) order by c.id),'[]'::jsonb) into v
 from civitas_private.demo_cases c where c.owner_id=s.owner_id and c.client_id=s.client_id;
 return jsonb_build_object('cases',v);
end $$;
grant create on schema civitas_private to civitas_customer_executor;
alter function civitas_private.customer_demo_preferences() owner to civitas_customer_executor;
revoke all on function civitas_private.customer_demo_preferences() from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
grant execute on function civitas_private.customer_demo_preferences() to civitas_customer_gateway;
alter function civitas_private.customer_set_demo_preferences(text,text,integer) owner to civitas_customer_executor;
revoke all on function civitas_private.customer_set_demo_preferences(text,text,integer) from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
grant execute on function civitas_private.customer_set_demo_preferences(text,text,integer) to civitas_customer_gateway;
alter function civitas_private.customer_demo_workspace() owner to civitas_customer_executor;
revoke all on function civitas_private.customer_demo_workspace() from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor;
grant execute on function civitas_private.customer_demo_workspace() to civitas_customer_gateway;
revoke create on schema civitas_private from civitas_customer_executor;
commit;
