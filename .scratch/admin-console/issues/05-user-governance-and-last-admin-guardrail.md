<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-05 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 05: User Account Governance & Last-Admin Guardrail

**Parent:** `admin-console/spec.md`

**What to build:** Build `GET /api/admin/users`, `PATCH /api/admin/users/[id]`, and `/admin/users` UI for listing campus users, filtering by role/status/search, promoting/demoting roles, suspending/reactivating accounts, logging every change in `AdminAuditLog`, and blocking demotion/suspension of the last active Admin or self-suspension.

**Blocked by:** `01`, `02`

**Status:** done

- [x] Users table displays role, status, scan counts (linked to `/admin/scans`), and joined date.
- [x] Role changes and suspensions persist and log to `AdminAuditLog`.
- [x] Last-Admin Guardrail and self-suspension protection return HTTP 400 server-side and disable unsafe buttons in UI.
