# Phase 05 — data and security foundation (draft)
A dedicated Civitas Supabase project is required. Do not apply to Cotiz or Hermetic Audit. No project was provisioned and no SQL was executed. The bootstrap is deliberately a draft SQL file, not a CLI-generated migration.
## Apply in an isolated development environment
Review bootstrap.sql, execute in a fresh dedicated database using an administrator, then run verify.sql and Supabase security advisors. Check actual API requests as anonymous and ordinary authenticated users. Generate a versioned migration using the installed Supabase CLI after validation.
## Access model
All eight tables are in a non-exposed schema with RLS and no browser grants or policies. Staff membership is inactive by default; no self-provisioning. Future authenticated server workflows must enforce active staff roles, reviewer independence, immutable versioned legal evidence and expiry checks. Audit table is structural only; append-only enforcement and event writers remain outstanding. No publication endpoint, client case table, storage bucket, or payment workflow exists. Do not enter real personal data.
## Acceptance
Verify cross-role denial, reviewer authorization, session revocation and audit integrity before enabling any staff endpoint. Add public content only via an explicitly reviewed projection with expiry and release checks. Keep secrets server-side. Existing static JSON remains research-only; it is not synchronized to the database.
