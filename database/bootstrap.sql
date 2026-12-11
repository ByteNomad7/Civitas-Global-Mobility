-- Draft bootstrap for a dedicated Civitas development database only.
-- No client data, public API access, or publication enabled.
begin;
create schema civitas_private;
revoke all on schema civitas_private from public, anon, authenticated;
create table civitas_private.staff (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('researcher','reviewer','administrator')),
 active boolean not null default false
);
create table civitas_private.countries (
 code text primary key check(code ~ '^[A-Z]{2}$'),
 name_en text not null, name_fr text not null
);
create table civitas_private.pathways (
 id uuid primary key default gen_random_uuid(),
 country_code text not null references civitas_private.countries(code),
 title text not null, revision integer not null check(revision>0),
 evidence_status text not null check(evidence_status in ('authority_located','official_pathway_found')),
 created_at timestamptz not null default now(),
 unique(country_code, title, revision)
);
create table civitas_private.sources (
 id uuid primary key default gen_random_uuid(),
 pathway_id uuid not null references civitas_private.pathways(id),
 url text not null check(url ~ '^https://'), title text not null,
 recorded_check date, unique(pathway_id,url)
);
create table civitas_private.review_requirements (
 pathway_id uuid not null references civitas_private.pathways(id),
 topic text not null check(topic in ('entry','birth_citizenship','parental_residence','documents','fees','processing','presence','naturalization')),
 primary key(pathway_id,topic)
);
create table civitas_private.legal_reviews (
 id uuid primary key default gen_random_uuid(),
 pathway_id uuid not null references civitas_private.pathways(id),
 reviewer_id uuid not null references civitas_private.staff(user_id),
 decision text not null check(decision in ('needs_changes','reviewed')),
 evidence_reference text not null check(length(trim(evidence_reference))>0),
 reviewed_at timestamptz not null default now(),
 expires_at timestamptz not null check(expires_at>reviewed_at)
);
create table civitas_private.launch_gates (
 gate text primary key, status text not null default 'pending' check(status in ('pending','cleared')),
 evidence_reference text, check(status='pending' or nullif(trim(evidence_reference),'') is not null)
);
create table civitas_private.audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 action text not null, entity_id uuid, occurred_at timestamptz not null default now()
);
-- Deny-by-default: no browser grants or policies until tested identity workflows exist.
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='civitas_private' loop
 execute format('alter table civitas_private.%I enable row level security',t);
 execute format('revoke all on table civitas_private.%I from public, anon, authenticated',t);
 end loop;
end $$;
insert into civitas_private.countries values ('BR','Brazil','Brésil'),('MX','Mexico','Mexique'),('UY','Uruguay','Uruguay'),('CR','Costa Rica','Costa Rica');
insert into civitas_private.launch_gates(gate) values ('entity_and_scope'),('brand_clearance'),('local_counsel'),('legal_review'),('consumer_contracts'),('privacy_security'),('payments_and_deployment');
-- Publication deliberately has no table, endpoint or grant in this phase.
commit;
