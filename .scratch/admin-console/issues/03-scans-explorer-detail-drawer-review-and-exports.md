<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-03 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 03: Scan Explorer, Detail Drawer, Admin Review, and Dual CSV Exports

**Parent:** `admin-console/spec.md`

**What to build:** Build `GET /api/admin/scans`, `PUT /api/admin/scans/[id]/review`, `ScanDetailDrawer`, `/admin/scans` UI with server-side filters & pagination, and dual RFC 4180 exporters (`formatTelemetryCsv` and `formatReviewedManifestCsv`) covering the full filtered dataset.

**Blocked by:** `01`, `02`

**Status:** done

- [x] Server-side filtering (crop, outcome, review status, date window, search) and pagination work cleanly.
- [x] Detail drawer renders image zoom, Top-3 Differential Diagnosis Candidates, verifier rationale/dissent, advisory preview, and Admin Review controls.
- [x] `PUT /api/admin/scans/[id]/review` upserts `AdminScanReview` and records `AdminAuditLog`.
- [x] Both Filtered Telemetry CSV and Reviewed Ground-Truth Manifest CSV export cleanly.
