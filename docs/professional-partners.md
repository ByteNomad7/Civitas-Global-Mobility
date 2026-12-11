# Phase 16 — Professional partner management

Synthetic server-only directory, behind administrator authorization, AAL2, active session and owner isolation. Extends Phase 07 fictional partner research categories without changing preview interfaces.

Commands: partner.create (country, category); partner.read (country, category; null means all); partner.review (id, requirement, status, version); partner.transition (id, status, version); partner.link/unlink (caseId, id); partner.case.read (caseId).
Countries BR/MX/UY/CR; categories immigration_lawyer, healthcare_provider, translator, relocation_specialist. Nine existing Phase 07 requirements. research_pending → demo_review → demo_reviewed only after all nine synthetic checks. Suspension and fresh review supported; fresh review resets checks. Case links require matching owner and destination and demo-reviewed state. Existing links remain visible after suspension but never authorize a referral.

All responses containing partner records explicitly set referralAllowed=false. No contact details, licence numbers, real identities, files, contracts, regulator lookup, actual verification, referrals, lead generation or payment. demo_reviewed is not professional approval. Process-local storage only. Global partner changes appear in owner audit history; case links appear in timeline.

Future production requires independently verified licensing and scope, valid insurance or lawful exception, lawful disciplinary checks, consent, conflicts and fee-sharing review, secure private storage, periodic expiration and re-verification, staff roles and transactional persistence. No provisioning into Hermetic Audit or Cotiz.

Release policy: development branches only, GitHub CI only, no main merge or Netlify deployment until owner approves consolidated release.
