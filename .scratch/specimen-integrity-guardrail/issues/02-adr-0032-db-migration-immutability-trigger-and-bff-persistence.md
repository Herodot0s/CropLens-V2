<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: ADR-0032 Database Migration, Immutability Trigger, and BFF Scan Persistence -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: specimen-integrity-guardrail/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: specimen-integrity-guardrail-ticket-02 -->
<!-- DSH-CREATED: 2026-11-30T11:52:00.000Z -->

# 02: ADR-0032 Database Migration, Immutability Trigger, and BFF Scan Persistence

**Parent:** [spec.md](../spec.md)

**What to build:** Establish durable database storage, immutability governance, and Next.js Backend-for-Frontend (BFF) persistence/projection for **Specimen Integrity Rejection** (`ADR-0032`, `ADR-0036`):
- Extend the Prisma data model and author a non-destructive Prisma migration adding nullable `rejection_reason` (with a `CHECK` constraint permitting `NULL` or the 5 canonical values: `composite_or_collage`, `multi_species_frame`, `digitally_edited_or_annotated`, `indirect_or_synthetic_media`, `insufficient_leaf_quality`) and expanding `diagnostic_scans_verification_status_check` to include `'integrity_rejected'`.
- Update the Supabase client-immutability trigger overlay so `rejection_reason` cannot be modified by direct client updates (matching all other immutable columns on `diagnostic_scans`), and deploy/verify the migration and overlay against the live database.
- Update the Next.js scan submission BFF route (`/api/scan`) so signed-in **Diagnostic Scan Records** persist `rejectionReason` alongside `verificationStatus`, `isOod`, and `diagnosticRationale`, while forwarding `rejection_reason` and `integrity_checked` cleanly in the response payload.
- Update the personal scan history BFF route (`/api/scans`) and admin scan projection queries so `rejectionReason` is returned to downstream UI views, and verify all route contracts with Vitest and database verification checks.

**Blocked by:**
- `01: Always-On Multimodal Specimen Integrity Gate and FastAPI Contract`

**Status:** ready-for-agent

- [ ] Prisma schema and non-destructive SQL migration add nullable `rejection_reason` with a 5-value `CHECK` constraint and allow `'integrity_rejected'` in `verification_status`
- [ ] Supabase immutability trigger prevents client-side mutation of `rejection_reason` while allowing soft-archiving via `archived_by_user`
- [ ] Live database migration and governance verification (`db:verify`) succeed cleanly
- [ ] `/api/scan` persists `rejectionReason` and `'integrity_rejected'` for signed-in users and forwards `rejection_reason` and `integrity_checked` for both guests and signed-in users
- [ ] `/api/scans` projects `rejectionReason` cleanly and Vitest BFF route tests pass
