-- Isolated PostgreSQL schema draft. No live migration or runtime grants.
begin;
create table civitas_private.demo_appointments(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, case_id uuid not null,
 type text not null check(type in ('planning_review','checklist_review','relocation_orientation')),
 starts_at timestamptz not null, status text not null default 'requested' check(status in ('requested','scheduled','completed','cancelled')),
 version integer not null default 1 check(version>0),
 foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create unique index demo_active_appointment_slot on civitas_private.demo_appointments(owner_id,case_id,starts_at) where status in ('requested','scheduled');
create table civitas_private.demo_messages(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null,case_id uuid not null,
 sender text not null check(sender in ('staff','client')),template text not null,
 created_at timestamptz not null default now(),
 check((sender='staff' and template in ('workspace_ready','review_underway','checklist_updated','appointment_updated')) or (sender='client' and template in ('acknowledged','request_review','request_appointment'))),
 foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create index demo_messages_case_idx on civitas_private.demo_messages(owner_id,case_id,created_at,id);
create table civitas_private.demo_budgets(
 owner_id uuid not null,case_id uuid not null,version integer not null default 0 check(version>=0),
 currency text not null default 'USD' check(currency='USD'),
 primary key(owner_id,case_id),foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create table civitas_private.demo_budget_items(
 owner_id uuid not null,case_id uuid not null,
 category text not null check(category in ('travel','housing','documentation','professional_services','healthcare','contingency')),
 estimate_cents integer not null check(estimate_cents between 1 and 100000000),
 primary key(owner_id,case_id,category),foreign key(owner_id,case_id) references civitas_private.demo_budgets(owner_id,case_id)
);
create table civitas_private.demo_client_preferences(
 owner_id uuid not null,client_id uuid not null,language text not null default 'en' check(language in ('en','fr')),
 date_format text not null default 'iso' check(date_format in ('iso','local')),version integer not null default 0 check(version>=0),
 primary key(owner_id,client_id),foreign key(owner_id,client_id) references civitas_private.demo_clients(owner_id,id)
);
create table civitas_private.demo_document_requirements(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null,case_id uuid not null,
 type text not null check(type in ('identity_document','civil_record','residence_evidence','travel_document','supporting_record')),
 status text not null default 'requested' check(status in ('requested','sample_received','in_review','demo_checked','revision_required')),
 version integer not null default 1 check(version>0),updated_at timestamptz not null default now(),
 unique(owner_id,case_id,type),foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
-- Extend the append-only audit action allowlist; keep immutable trigger unchanged.
alter table civitas_private.demo_audit drop constraint demo_audit_action_check;
alter table civitas_private.demo_audit add constraint demo_audit_action_check check(action in ('client.create','case.create','case.transition','checklist.initialize','checklist.transition','task.create','task.update','partner.create','partner.review','partner.transition','partner.link','partner.unlink','appointment.create','appointment.transition','message.send','budget.set','document.request','document.transition','preferences.set'));
do $$ declare t text; begin
 foreach t in array array['demo_appointments','demo_messages','demo_budgets','demo_budget_items','demo_client_preferences','demo_document_requirements'] loop
 execute format('alter table civitas_private.%I enable row level security',t);
 execute format('alter table civitas_private.%I force row level security',t);
 execute format('revoke all on table civitas_private.%I from public,anon,authenticated,civitas_demo_gateway,civitas_demo_executor',t);
 end loop;
end $$;
commit;
