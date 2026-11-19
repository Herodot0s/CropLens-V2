<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: urban-farmer-profile-and-supabase-optimization/spec.md -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: urban-farmer-profile-supabase-ticket-02 -->
<!-- DSH-CREATED: 2026-11-19T20:24:00.000Z -->
# 02: Profile BFF API, Auth Sync, Query Consolidation, and Slim Projections

**Parent:** `urban-farmer-profile-and-supabase-optimization/spec.md`

**What to build:**
- Extend `GET /api/auth/profile` (`web/src/app/api/auth/profile/route.ts`) to expose `createdAt` on `profile` while preserving the single-query fast path by default, and return `scanSummary` (`totalScans`, `lastScanAt`, `byCrop`) only when `?include=summary` is requested (scoped to `userId` and `archivedByUser = false`).
- Implement `PATCH /api/auth/profile` gated by `requireActiveUser`: validate `fullName` (`2–100` chars trimmed), reject immutable field tampering (`role`, `status`, `email`, `id`), update `Profile`, best-effort sync `user_metadata.full_name` in Supabase Auth, and return `{ profile }`.
- Update `AuthProfileProvider` (`web/src/components/auth-provider.tsx`) to expose `createdAt` on `AuthProfile` and handle live profile updates cleanly.
- Consolidate `/api/admin/telemetry` (`web/src/app/api/admin/telemetry/route.ts`) multi-query fan-out into efficient aggregate SQL/Prisma queries with slim `SELECT` projections (omitting `remediation`, `topDiagnoses`, `specimenAdvisory` JSONB blobs on summary scans) while preserving exact JSON contracts.
- Slim list `SELECT` projections in `/api/scans` (`web/src/app/api/scans/route.ts`) and `/api/admin/scans` (`web/src/app/api/admin/scans/route.ts`) without breaking detail modal contracts, and handle `DiagnosticScan.userId === null` (`user === null`) safely across `/api/scans`, `/api/admin/scans`, `/api/admin/telemetry`, and exports.

**Blocked by:** `01-supabase-schema-migration-rls-triggers-and-storage-hardening.md`

**Status:** open

- [ ] `GET` and `PATCH /api/auth/profile` implemented with `fullName` validation, auth metadata sync, and opt-in `?include=summary`.
- [ ] `/api/admin/telemetry` consolidated and list queries slimmed with full API contract parity.
- [ ] Null/anonymized `userId` / `user` handled safely in all scan and telemetry routes.
