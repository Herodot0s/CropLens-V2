<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: /history Clean Rejected Dossiers and /admin Integrity Telemetry, Drawer, and CSV Export -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: specimen-integrity-guardrail/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: specimen-integrity-guardrail-ticket-04 -->
<!-- DSH-CREATED: 2026-11-30T11:52:00.000Z -->

# 04: /history Clean Rejected Dossiers and /admin Integrity Telemetry, Drawer, and CSV Export

**Parent:** [spec.md](../spec.md)

**What to build:** Ensure **Specimen Integrity Rejection** records render cleanly across personal `/history` dossiers and give **Admins** complete structured visibility across the **Admin Console** (`ADR-0028`, `ADR-0032`, `ADR-0036`):
- Update `/history` record cards and inspection dossiers so integrity-rejected and OOD records display a clear typed rejection badge and diagnostic rationale (using the bilingual localization keys from Ticket 03) while suppressing empty Symptom Profile, Suggested IPM Actions, and Philippine Sources sections on rejected dossiers.
- Update Admin domain helpers, `/api/admin/telemetry`, `/api/admin/scans`, the scan detail drawer, and CSV export helpers to recognize `verificationStatus === "integrity_rejected"` with an `"Integrity Rejected"` resolution stage badge, track `integrityRejected` separately from `oodRejected`, `localResolved`, and `cloudVerified` in `cascadeBreakdown` (preventing always-on integrity checks from inflating escalation rates), classify integrity-rejected conditions under `"Guardrail / OOD"` (never triggering **Outbreak Signals**), display `rejectionReason` in the drawer, and include it in telemetry CSV exports.
- Verify `/history` and `/admin` behavior through Vitest route and component tests.

**Blocked by:**
- `02: ADR-0032 Database Migration, Immutability Trigger, and BFF Scan Persistence`
- `03: Farmer /scan Typed Rejection Alerts, Bilingual QC Taglish Copy, and Universal Gemini Disclosure`

**Status:** done

- [x] `/history` cards and inspection dossiers display typed integrity rejection badges and rationale on rejected records while hiding empty Symptom Profile, Suggested IPM Actions, and Philippine Sources sections
- [x] Admin resolution stage metadata distinguishes `"Integrity Rejected"` from `"Unrecognized Leaf"`, `"Crop Mismatch"`, `"Cloud Verified"`, and `"Local DINOv3"`
- [x] `/api/admin/telemetry` counts `integrityRejected` cleanly in `cascadeBreakdown` without inflating `cloudVerified` or `verifierEscalations`, and **Outbreak Signals** continue excluding all rejected scans
- [x] Admin scan detail drawer displays `rejectionReason` when present, and CSV telemetry exports include the rejection reason field
- [x] `/history` and `/admin` Vitest tests pass cleanly

## Comments

- Implemented on `feature/specimen-integrity-guardrail` (`aac14bae`, card-level OOD/mismatch dual-cue icon badges & `line-clamp-2` rejection summary + `DESIGN.md` `accent-gold` / `3px` tokens added in `8b10b5b0`): `web/src/app/history/_components/*`, `web/src/lib/admin-domain.ts`, `web/src/lib/telemetry-export.ts`, `web/src/app/api/admin/{telemetry,scans}/route.ts`, `web/src/components/admin/scan-detail-drawer.tsx`, `web/src/app/admin/{page,scans/page,surveillance/page}.tsx`, and `web/src/__tests__/specimen-integrity-history-admin.test.tsx`. All `462/462` Vitest tests and `next build` pass green.
