<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Migrate Web Consumers, Scan Intake, BFF Route, Admin Domain, and ArcMargin Meter to Unified Taxonomy -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: unify-curated-advisory-corpus-and-sanitizer/spec.md -->
<!-- DSH-CREATED: 2026-11-17T16:38:00.000Z -->

# 04: Migrate Web Consumers, Scan Intake, BFF Route, Admin Domain, and ArcMargin Meter to Unified Taxonomy

**Parent:** [spec.md](../spec.md)

**What to build:** Remove remaining duplicated `HEALTHY_CONDITIONS`, `CANONICAL_CROP_CONDITIONS`, `BOTANICAL_TAXONOMY` lookups, and hardcoded crop-alias tables across `admin-domain.ts`, `scan-detail-drawer.tsx`, `api/admin/scans/route.ts`, `api/scan/route.ts`, `scan/page.tsx`, and `arcmargin-meter.tsx` by migrating all consumers to the unified `@/lib/taxonomy` seam.

**Blocked by:** 03: Unified TypeScript Taxonomy Module, Server Pre-Built Advisory Loader, and Client Dose-Stripper Retirement

**Status:** resolved (`feature/unify-curated-advisory-corpus-and-sanitizer` @ `e3d03950`)

- [x] `web/src/lib/admin-domain.ts` derives `ALL_CANONICAL_CROPS`, `CANONICAL_CROP_CONDITIONS`, `HEALTHY_CONDITIONS`, and `isHealthyCondition` from `@/lib/taxonomy` with no duplicated class/condition literals
- [x] `web/src/components/admin/scan-detail-drawer.tsx`, `web/src/app/api/scan/route.ts`, and `web/src/app/scan/page.tsx` replace local crop-alias tables (`normalizeCanonicalCrop`, `ALLOWED_SCAN_CROPS`, `normalizeCropChoice`) with `@/lib/taxonomy`
- [x] `web/src/components/arcmargin-meter.tsx` (and any remaining callers of `getScientificName` / `getVernacularTitle` where `crop` is available) migrates off `BOTANICAL_TAXONOMY` to `(crop, condition)`-aware helpers
- [x] `web/src/app/api/admin/scans/route.ts` and Admin Console outbreak/filter behavior stay consistent with corpus-backed healthy aliases
- [x] All Vitest suites and `npm.cmd --prefix web run build` pass
