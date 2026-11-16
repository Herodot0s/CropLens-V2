<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-06 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 06: Model Health, Acceptance Gates, and Admin Action Log

**Parent:** `admin-console/spec.md`

**What to build:** Build `GET /api/admin/model` + `/admin/model` combining live FastAPI `/api/health`, field review accuracy, `reports/metrics.json` Acceptance Gates, and 24-class breakdown; plus `GET /api/admin/audit` + `/admin/audit` Action Log viewer; and complete Vitest + Pytest contract verification.

**Blocked by:** `01`, `02`, `03`, `05`

**Status:** done

- [x] `/api/admin/model` and `/admin/model` expose live runtime status, 3 Acceptance Gate cards, 24-class breakdown, and field review stats.
- [x] `/api/admin/audit` and `/admin/audit` show filterable, paginated `AdminAuditLog` events.
- [x] Vitest, Pytest, `verify-i18n.js`, and `next build` all pass with zero failures.
