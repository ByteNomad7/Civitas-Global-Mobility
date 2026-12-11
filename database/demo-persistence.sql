-- Draft, dedicated disposable database only; no live migration.
begin;
create table civitas_private.demo_clients (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references civitas_private.staff(user_id),
 created_at timestamptz not null default now(), unique(owner_id,id)
);
create table civitas_private.demo_cases (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, client_id uuid not null,
 country_code text not null references civitas_private.countries(code),
 status text not null default 'draft' check(status in ('draft','review','planning','closed')),
 version integer not null default 1 check(version>0),
 foreign key(owner_id,client_id) references civitas_private.demo_clients(owner_id,id),
 unique(owner_id,id), unique(owner_id,id,country_code)
);
create table civitas_private.demo_checklists (
 owner_id uuid not null, case_id uuid not null,
 code text not null check(code in ('identity_requirements','entry_requirements','civil_record_requirements','professional_review','travel_preparation')),
 status text not null default 'pending' check(status in ('pending','in_review','demo_checked')),
 version integer not null default 1 check(version>0),
 primary key(owner_id,case_id,code), foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create table civitas_private.demo_tasks (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, case_id uuid not null,
 code text not null check(code in ('requirements_review','planning_review','checklist_review','professional_consultation','case_milestone')),
 priority text not null default 'normal' check(priority in ('low','normal','high')),
 assignment text not null default 'unassigned' check(assignment in ('unassigned','case_owner','demo_reviewer')),
 due_date date check(due_date between date '2000-01-01' and date '2099-12-31'),
 status text not null default 'pending' check(status in ('pending','in_progress','completed','cancelled')),
 version integer not null default 1 check(version>0),
 foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create table civitas_private.demo_partners (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references civitas_private.staff(user_id),
 country_code text not null references civitas_private.countries(code),
 category text not null check(category in ('immigration_lawyer','healthcare_provider','translator','relocation_specialist')),
 status text not null default 'research_pending' check(status in ('research_pending','demo_review','demo_reviewed','suspended')),
 version integer not null default 1 check(version>0), updated_at timestamptz not null default now(),
 unique(owner_id,id), unique(owner_id,id,country_code)
);
create table civitas_private.demo_partner_checks (
 owner_id uuid not null, partner_id uuid not null,
 requirement text not null check(requirement in ('identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review')),
 status text not null default 'pending' check(status in ('pending','demo_checked','needs_review')),
 primary key(owner_id,partner_id,requirement), foreign key(owner_id,partner_id) references civitas_private.demo_partners(owner_id,id)
);
create table civitas_private.demo_case_partners (
 owner_id uuid not null, case_id uuid not null, partner_id uuid not null, country_code text not null,
 primary key(owner_id,case_id,partner_id),
 foreign key(owner_id,case_id,country_code) references civitas_private.demo_cases(owner_id,id,country_code),
 foreign key(owner_id,partner_id,country_code) references civitas_private.demo_partners(owner_id,id,country_code)
);
create table civitas_private.demo_notification_history (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references civitas_private.staff(user_id),
 case_id uuid, kind text not null check(kind in ('task_overdue','task_due_soon','checklist_not_initialized','checklist_incomplete','partner_review_pending','partner_suspended','partner_demo_review_due')),
 entity_id uuid not null, created_at timestamptz not null default now(), resolved_at timestamptz,
 check(resolved_at is null or resolved_at>=created_at),
 foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create unique index demo_open_notification_unique on civitas_private.demo_notification_history(owner_id,kind,entity_id,coalesce(case_id,'00000000-0000-0000-0000-000000000000'::uuid)) where resolved_at is null;
create table civitas_private.demo_audit (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references civitas_private.staff(user_id),
 case_id uuid, entity_id uuid not null,
 action text not null check(action in ('client.create','case.create','case.transition','checklist.initialize','checklist.transition','task.create','task.update','partner.create','partner.review','partner.transition','partner.link','partner.unlink')),
 occurred_at timestamptz not null default now(),
 foreign key(owner_id,case_id) references civitas_private.demo_cases(owner_id,id)
);
create function civitas_private.reject_demo_audit_mutation() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'Audit history is append-only'; end $$;
revoke all on function civitas_private.reject_demo_audit_mutation() from public,anon,authenticated;
create trigger demo_audit_immutable before update or delete or truncate on civitas_private.demo_audit for each statement execute function civitas_private.reject_demo_audit_mutation();
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='civitas_private' and tablename like 'demo_%' loop
 execute format('alter table civitas_private.%I enable row level security',t);
 execute format('alter table civitas_private.%I force row level security',t);
 execute format('revoke all on table civitas_private.%I from public, anon, authenticated',t);
 end loop;
end $$;
-- Intentionally no policies or runtime grants: deny by default until transactional service is tested.
commit;
