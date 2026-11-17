<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Unified TypeScript Taxonomy Module, Server Pre-Built Advisory Loader, and Client Dose-Stripper Retirement -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: unify-curated-advisory-corpus-and-sanitizer/spec.md -->
<!-- DSH-CREATED: 2026-11-17T16:38:00.000Z -->

# 03: Unified TypeScript Taxonomy Module, Server Pre-Built Advisory Loader, and Client Dose-Stripper Retirement

**Parent:** [spec.md](../spec.md)

**What to build:** Introduce `web/src/lib/taxonomy.ts` backed by `web/src/generated/corpus-taxonomy.json`, update `web/src/lib/advisory-server.ts` to serve pre-built advisories and catalog entries from `web/src/generated/corpus-advisories.json` with zero filesystem probing or runtime splitting, retire client-side `DOSE_PATTERN` / `stripDoseExpressions` / `splitRemediationDirectives` and duplicate healthy/etiology sets from `web/src/lib/advisory.ts`, and retire `BOTANICAL_TAXONOMY` from `web/src/lib/i18n.ts`.

**Blocked by:** 02: Generate Checked-In Client Taxonomy and Server Standard Advisory Web Artifacts with Drift Gate

**Status:** resolved (`feature/unify-curated-advisory-corpus-and-sanitizer` @ `5b7665bd`, refined @ `8883ca02`)

- [x] `web/src/lib/taxonomy.ts` exposes `(crop, condition)`-first lookup (`getTaxon`, `getScientificName`, `getVernacularTitle`) with condition-only fallback only when `crop` is omitted, canonical `normalizeCropName`, canonical `isHealthyCondition` (including `LEGACY_HEALTHY_ALIASES`), `ALL_CANONICAL_CROPS`, `CANONICAL_CROP_CONDITIONS`, `HEALTHY_CONDITIONS`, `CROP_ALIASES`, `OOD_RECAPTURE_METADATA`, and `resolveEtiologyCategory`
- [x] Eggplant vs. Okra `Cercospora Leaf Spot` and Tomato vs. Okra `Healthy` disambiguate accurately when `crop` is supplied
- [x] `web/src/lib/advisory-server.ts` reads pre-built data directly from `web/src/generated/corpus-advisories.json` without `fs`/`path` probing, `findEntry`, or runtime directive splitting, while preserving `enrichStandardAdvisory`, `buildStandardAdvisory`, `getAllDiagnosticClasses`, and `filterDiagnosticClasses` contracts and merging `ood_recapture` fallback with requested `(crop, condition)`
- [x] `web/src/lib/advisory.ts` retires `DOSE_PATTERN`, `stripDoseExpressions`, `splitRemediationDirectives`, and hardcoded condition category sets while keeping `parseDirectives` for arrays and legacy semicolon strings
- [x] `web/src/lib/i18n.ts` deletes `BOTANICAL_TAXONOMY` and delegates `getVernacularTitle` and `getScientificName` (with optional `crop`) to `taxonomy.ts`
- [x] Vitest tests cover `(crop, condition)` disambiguation, condition fallback, `isHealthyCondition`, `normalizeCropName`, `parseDirectives`, and `advisory-server` pre-built payloads/fallbacks
