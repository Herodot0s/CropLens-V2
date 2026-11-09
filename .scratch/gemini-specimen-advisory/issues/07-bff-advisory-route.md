<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: BFF per-scan advisory route with immutable once-only persistence -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 07: BFF per-scan advisory route with immutable once-only persistence

**Parent:** [spec.md](../spec.md)

**What to build:** Signed-in farmers' pending scans get their Specimen Advisory through a per-scan BFF route. It enforces auth and ownership, refuses already-resolved scans, fetches the stored image, calls the FastAPI advisory endpoint, and persists exactly once via a conditional update (only while source is pending). Any failure persists the Standard Advisory permanently with no retry.

**Blocked by:** 05, 06

**Status:** resolved

- [x] Unauthenticated -> 401; another user's scan -> 404
- [x] Scan with Specimen Advisory or non-pending source -> 409
- [x] Happy path persists Specimen Advisory once
- [x] Two concurrent requests -> exactly one persisted advisory; other gets 409
- [x] Missing stored image -> persisted Standard Advisory
- [x] Backend failure/timeout -> persisted Standard Advisory, no retry
- [x] Vitest coverage for all cases

## Comments

### Resolution Summary
Implemented the per-scan BFF advisory endpoint and helper utilities adhering strictly to TDD (Red-Green-Refactor):

1. **Canonical Standard Advisory Generator (`web/src/lib/advisory.ts`)**:
   - Implemented `buildStandardAdvisory(crop, condition)` loading and caching the single canonical `advisories.json` from repo root.
   - Preserves bilingual English and Filipino standard advisories, regex dose expression stripping (`DOSE_PATTERN`), and guidance insertion for chemical remedies (`splitRemediationDirectives`), with safe fallback for uncatalogued/OOD conditions matching `corpus.py`.

2. **Per-Scan Advisory Route Handlers (`web/src/app/api/scan/[id]/advisory/route.ts` & re-export `web/src/app/api/scans/[id]/advisory/route.ts`)**:
   - `POST /api/scan/[id]/advisory` enforces:
     - Auth: `getAuthenticatedUser(request)` check yielding 401 on missing or invalid session.
     - Ownership: `prisma.diagnosticScan.findUnique({ where: { id: scanId } })` yielding 404 if record is missing or `scan.userId !== user.id`.
     - Already-resolved guard: Returns 409 Conflict if `specimenAdvisory !== null` or `advisorySource !== "pending"`.
     - Image retrieval: Downloads stored image asset from Supabase Storage (`scan-images` bucket via `scan.storagePath`).
     - Image missing/download error fallback: Permanently transitions record to `advisorySource: "standard"` and `specimenAdvisory: Prisma.JsonNull` using conditional update (`where: { id: scanId, userId: user.id, advisorySource: "pending" }`), returning HTTP 200 with populated `standard_advisory`.
     - FastAPI inference dispatch: Posts `file`, `crop`, `condition`, and `candidates` to `${FASTAPI_URL}/api/advisory` with a 20s timeout signal.
     - Backend failure or timeout fallback: Transitions to `advisorySource: "standard"` with no retry (fetch called only once), returning HTTP 200 with populated `standard_advisory`.
     - Atomic once-only persistence: Conditionally updates `prisma.diagnosticScan.updateMany({ where: { id: scanId, userId: user.id, advisorySource: "pending" }, data: { advisorySource, specimenAdvisory, verifierDissent } })`. If `count === 0`, returns 409 Conflict to prevent duplicate/concurrent resolution races.
   - Dual route support: Re-exported from `web/src/app/api/scans/[id]/advisory/route.ts` ensuring both singular (`/api/scan/[id]/advisory`) and plural (`/api/scans/[id]/advisory`) API conventions function identically.

3. **Vitest Test Suite (`web/tests/advisory-route.test.ts` & `web/tests/advisory.test.ts`)**:
   - Verified all 8 required test cases covering 401 unauthenticated, 404 not found/unowned, 409 already-resolved, happy path 200 with specimen advisory, stateful concurrent request race test (count: 1 vs count: 0), storage failure fallback to standard, backend 500/timeout fallback with no retry, and route re-export parity.
   - All tests passing with 0 TypeScript errors (`npx tsc --noEmit` clean).
