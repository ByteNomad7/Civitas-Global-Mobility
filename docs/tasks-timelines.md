# Phase 15 — Task management and case timelines

Synthetic server-only commands extend the existing administrator/AAL2/ownership guard. No new HTTP route, real staff directory, notifications or persistence.

- task.create: caseId, code, priority, dueDate (YYYY-MM-DD or null), assignment.
- task.update: caseId, id, status, priority, dueDate, assignment, version. Optimistic version checking; completed and cancelled tasks terminal.
- task.read: caseId; returns tasks, completion and overdue totals. Pending/in-progress tasks become overdue after the UTC calendar due date. No scheduled jobs.
- timeline.read: caseId; returns successful case/checklist/task audit events in insertion order, scoped to owner and case. No client creation events or unrelated cases.

Codes are fixed synthetic task categories, including case_milestone. Assignment is a demo slot (unassigned, case_owner, demo_reviewer), not a real staff assignment. Priorities low/normal/high. No free text, contact data, uploads or legal decisions. Closed cases remain readable and prohibit task changes; outstanding tasks do not block closure in this phase.

Future database integration requires dedicated Civitas project, transactional audit and version checks, actual verified staff assignment, retention controls, and timezone requirements. No changes to existing deployment or other projects.
