<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Diagnostic Scan Record advisory fields and BFF scan route (with Vitest) -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 06: Diagnostic Scan Record advisory fields and BFF scan route (with Vitest)

**Parent:** [spec.md](../spec.md)

**What to build:** The Diagnostic Scan Record gains three nullable fields (Specimen Advisory JSON, advisory source, verifier dissent JSON) via an additive migration; legacy records read as Standard-sourced. The BFF scan route sends generate_advisory true only for authenticated users, persists source/advisory/dissent, and returns the scan identifier so a pending advisory can be requested. Vitest is introduced to the web workspace.

**Blocked by:** 04

**Status:** resolved

- [x] Additive Prisma migration; legacy records treated as standard
- [x] Aggregate telemetry keeps working with new fields
- [x] Authenticated -> generate_advisory true; guest -> false
- [x] Advisory source, Specimen Advisory, dissent persisted for authenticated users; guests not persisted
- [x] Scan ID returned in response
- [x] Existing timeout/unavailable error mapping preserved
- [x] No Gemini env vars added to web tier
- [x] Vitest added with test script; route handler tests with mocked Supabase/Prisma and stubbed fetch

## Comments

### Resolution Summary (2026-11-10)
- **Prisma Schema & Migration:**
  - Added additive nullable fields to `DiagnosticScan` in `web/prisma/schema.prisma`: `specimenAdvisory Json? @map("specimen_advisory")`, `advisorySource String? @map("advisory_source")`, and `verifierDissent Json? @map("verifier_dissent")`.
  - Added additive idempotent SQL migration in `web/prisma/migrations/20261109120000_add_specimen_advisory_fields/migration.sql`.
  - Added `resolveAdvisorySource(scan)` in `web/src/lib/advisory.ts` ensuring legacy records with null advisorySource default to `"standard"`.
  - Regenerated Prisma Client with `npx.cmd prisma generate`.
- **BFF Scan Route (`web/src/app/api/scan/route.ts`):**
  - Appends `generate_advisory`: `"true"` for authenticated users, `"false"` for guests in forwarded form data to FastAPI backend.
  - Persists `advisorySource`, `specimenAdvisory`, and `verifierDissent` for authenticated users; guests bypass DB storage.
  - Returns `scan_id`, `image_url`, and all diagnosis fields (`advisory_source`, `specimen_advisory`, `standard_advisory`).
  - Preserves 504 `BACKEND_TIMEOUT`, 503 `BACKEND_UNAVAILABLE`, and upstream error mappings.
  - Verified no Gemini environment variables are referenced in the web tier.
- **Vitest & Test Suite:**
  - Added `vitest` devDependency, configured `web/vitest.config.ts` (node environment, `@` path alias), and added `"test": "vitest run"` script in `web/package.json`.
  - Created unit and contract tests in `web/tests/advisory.test.ts`, `web/tests/scan-route.test.ts`, and `web/tests/telemetry-route.test.ts`.
  - All 13 tests pass, `npx.cmd tsc --noEmit` clean, and `node scripts/verify-i18n.js` verified.
