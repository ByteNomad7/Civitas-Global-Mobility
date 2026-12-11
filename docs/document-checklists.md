# Phase 14 — Document and checklist architecture

Server-only extension of the Phase 13 synthetic case service. Existing administrator authorization, AAL2, active session and case ownership apply before any checklist operation. No separate HTTP endpoint.

Commands:
- checklist.initialize: {caseId}; creates five generic demo requirement categories once.
- checklist.read: {caseId}; returns template revision, item statuses, versions and progress.
- checklist.transition: {caseId, code, status, version}; pending → in_review → demo_checked, with return to review or pending through permitted transitions.

The template is a design fixture, not a country-specific legal document list. demo_checked never means a document was received, authenticated or legally accepted. Closed cases are read-only. Checklist mutations produce case-scoped audit events; rejected operations do not mutate state. No files, document identifiers, names, notes, URLs, actual evidence or customer information accepted. No storage buckets, public routes or deployment changes.

Future persistence requires a dedicated Civitas database, case-linked checklist rows with unique (case_id, code), versioned templates, ownership isolation and transactional version checks/audit. Real document handling requires separate privacy and security approval, retention/deletion controls, malware scanning, private storage and independently reviewed jurisdiction requirements. No changes to Hermetic Audit or Cotiz.
