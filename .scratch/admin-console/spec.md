<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Full-Fledged Admin Console, Pathology Surveillance, Non-Destructive Scan Review, and Governance Audit Loop -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-admin-console-20261114 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->

## Origin

Grilling session (2026-11-14)
> /grill-with-docs Lets Focus on the admin side, Reorganize, remove unnecessary, Add what must, Improve readability of the text. Wire up whats needed. Track whats needed. a Full fledge Admin Side.

Decisions recorded in `docs/adr/0028-admin-console-surveillance-and-field-audit-loop.md` and `GLOSSARY.md` (`Admin Console`, `Outbreak Signal`, `Admin Review`, `Admin Action Log`; updated `Admin`, `Diagnostic Scan Record`).

## Problem Statement

1. **Monolithic & Misleading Single-Page Portal**: `web/src/app/admin/page.tsx` packs 810 lines into one client-gated page capped at 100 scans, reports a hard-coded `18.4 ms` "Edge SqueezeNet" latency, labels all-time diseased scans as "Outbreak Alerts," displays an admin terminal password-reset command in the UI, and prints cryptic labels (`RFC 4180`, `Nominal`, `cloud_mobilenet_v4`) alongside Tagalog subtitles prohibited in the English-only shell (ADR-0025).
2. **Broken Boundaries & Immutability**: `GET /api/scans` returns all campus scans to Admins (mixing surveillance into personal `/history`), `DELETE /api/scans` permanently deletes immutable `Diagnostic Scan Record` rows and storage images, `GET /api/auth/profile` honors mutable `user_metadata.role`, `schema.sql` lacks column guards on `profiles.role`, and `navbar.tsx` contains a hardcoded identity fallback.
3. **Missing Administrative Workflows**: Admins cannot inspect stored Differential Diagnosis Candidates (`topDiagnoses`), Verifier Dissent (`verifierDissent`), cascade resolution stages, or Specimen Advisories; cannot confirm or dispute field scans for ADR-0027 domain adaptation; cannot view live FastAPI health alongside `reports/metrics.json` Model Acceptance Gates; and cannot manage user roles, suspensions, or audit logs.

## Solution

1. **Database & Security Hardening**: Add `Profile.status`, `DiagnosticScan.inferenceLatencyMs`, `DiagnosticScan.archivedByUser`, `DiagnosticScan.cropMismatch`, `DiagnosticScan.detectedCrop`, `AdminScanReview`, and `AdminAuditLog`; enforce `requireActiveUser` and `requireAdminUser`; remove `user_metadata.role` auto-promotion and hardcoded fallbacks; scope `/api/scans` strictly to personal non-archived scans with soft-archiving.
2. **Six-Route Admin Console (`AdminShell`)**: Reorganize into `/admin` (Overview), `/admin/scans` (Server-paginated Scan Explorer + Detail Drawer + Admin Review + Dual CSV Exports), `/admin/surveillance` (Rolling Outbreak Signals, Crop/Condition breakdowns, Cascade resolution), `/admin/users` (Role/Suspension management with Last-Admin Guardrail), `/admin/model` (Live FastAPI `/api/health` + `reports/metrics.json` Acceptance Gates + Field Review accuracy), and `/admin/audit` (Append-only Admin Action Log).

## Tickets

- `01`: Schema, Auth Hardening, and Scan Immutability
- `02`: Admin Console Shell & Overview Route (`/admin`)
- `03`: Scan Explorer, Detail Drawer, Admin Review, and Dual CSV Exports (`/admin/scans`)
- `04`: Campus Surveillance & Rolling Outbreak Signals (`/admin/surveillance`)
- `05`: User Account Governance & Last-Admin Guardrail (`/admin/users`)
- `06`: Model Health, Acceptance Gates, and Admin Action Log (`/admin/model`, `/admin/audit`)
