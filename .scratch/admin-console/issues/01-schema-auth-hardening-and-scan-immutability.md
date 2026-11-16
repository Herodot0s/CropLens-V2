<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-01 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 01: Schema, Auth Hardening, and Scan Immutability

**Parent:** `admin-console/spec.md`

**What to build:** Update Prisma schema, migration SQL, and Supabase RLS (`schema.sql`) with `Profile.status`, scan immutability/latency fields, `AdminScanReview`, and `AdminAuditLog`. Implement `admin-domain.ts` and `admin-auth.ts`, harden `profile/route.ts` and `navbar.tsx`, capture `inferenceLatencyMs` in `POST /api/scan`, isolate personal `GET /api/scans` + soft-archive `DELETE /api/scans`, and expose `verifier_ready` on FastAPI `/api/health`.

**Blocked by:** None

**Status:** done

- [x] `Profile.status`, `DiagnosticScan` fields, `AdminScanReview`, `AdminAuditLog` added and `prisma generate` succeeds.
- [x] `web/supabase/schema.sql` blocks self-promotion of `role`/`status` and prevents hard scan deletion.
- [x] `GET /api/auth/profile` defaults auto-created users to `urban_farmer` and blocks suspended users (`403`).
- [x] `GET /api/scans` returns only caller's non-archived scans; `DELETE /api/scans` soft-archives via `archivedByUser = true`.
- [x] `POST /api/scan` measures and persists `inferenceLatencyMs`, `cropMismatch`, `detectedCrop`.
- [x] `server.py` `/api/health` includes `verifier_ready`.
