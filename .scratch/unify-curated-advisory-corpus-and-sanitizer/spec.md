<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Unify the Curated Advisory Corpus, Taxonomic Aliases, and Dose Sanitizer Across Python and Web -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-unify-curated-advisory-corpus-and-sanitizer-20261117 -->
<!-- DSH-CREATED: 2026-11-17T16:25:00.000Z -->

## Problem Statement

CropLens V2 maintains one authoritative `Curated Advisory Corpus` JSON dataset, yet seven separate modules across the Python diagnostic runtime and the Next.js web application re-implement corpus lookup, dose stripping, `Diagnostic Class` taxonomy, healthy-condition detection, and crop-alias normalization independently:

1. **Divergent Dose Stripping Across Three Implementations**: Generated `Specimen Advisory` protocols pass through a comprehensive four-pattern bilingual dose stripper, `Standard Advisory` protocols built in Python pass through a narrower single-pattern stripper, and the browser-side advisory module carries a third partial regex in client bundles—creating silent safety inconsistencies across scan paths.
2. **Duplicated Corpus Lookup and Runtime File-Path Probing**: The diagnostic engine re-implements the same three-tier `(crop, condition)` lookup already provided by the Python corpus module, while the Next.js server advisory module probes four relative filesystem paths at runtime to find the root corpus JSON and rebuilds all 24 `Standard Advisory` payloads in TypeScript.
3. **Colliding and Drifting Taxonomic Maps**: Botanical taxonomy in the localization module is keyed solely by condition name, causing Eggplant and Okra `Cercospora Leaf Spot` (and Tomato vs. Okra `Healthy`) to collide. Healthy-condition sets disagree between the farmer advisory module and the `Admin Console` domain module, crop-alias tables (`tomato`/`kamatis`, `eggplant`/`talong`, `okra`) are repeated across five Python and TypeScript modules, and `Out-of-Distribution Rejection` copy is duplicated outside the corpus.
4. **Brittle Source-Scraping Contract Tests**: Cross-language localization tests inspect raw TypeScript source text looking for an exported `BOTANICAL_TAXONOMY` identifier instead of validating generated taxonomy data against the `Curated Advisory Corpus`.

## Solution

Establish the `Curated Advisory Corpus` JSON as the single authoritative data source feeding one deep Python corpus and sanitizer module and one checked-in generated web artifact seam:

1. **Unify Python Corpus Lookup, Crop Normalization, and Dose Sanitization**: Consolidate the full four-pattern bilingual dose stripper inside the Python `Curated Advisory Corpus` module (re-exported by the post-generation validator for compatibility), delete the diagnostic engine's duplicate entry-lookup implementation, and share one canonical crop-alias map and `normalize_crop_name` helper (with strict mode for HTTP validation) between the engine and FastAPI intake.
2. **Generate Checked-In Client and Server Corpus Artifacts**: Introduce a Python synchronization script that compiles the corpus JSON through the Python corpus module into two checked-in artifacts inside the web workspace: a lightweight client-safe taxonomy artifact (`(crop, condition)` primary keys with condition-only fallback, `scientific_name`, bilingual names, `Etiology Category`, crop aliases, healthy flags including documented legacy aliases, and `Out-of-Distribution Rejection` metadata) and a server-only pre-built `Standard Advisory` + `Diagnostic Class Catalog` artifact.
3. **Replace Runtime Parsing and Duplicate Maps in the Web Application**: Update the Next.js server advisory module to serve pre-built `Standard Advisory` and catalog data directly without filesystem probing or runtime splitting, delete duplicate taxonomy, healthy sets, crop aliases, and client-side dose-stripping regexes across the web modules, and point all UI and verification consumers to the unified taxonomy seam.

## User Stories

1. As an Urban Farmer viewing a `Standard Advisory` or a `Specimen Advisory`, I want both advisories sanitized by the exact same bilingual dose-stripping rules, so that quantitative mixing rates and knapsack ratios are never shown inconsistently between guest, offline-fallback, and signed-in scans.
2. As an Urban Farmer viewing a `Primary Diagnosis` for Eggplant `Cercospora Leaf Spot` or Okra `Cercospora Leaf Spot`, I want botanical `scientific_name` and `Vernacular Localization` resolved by `(crop, condition)` rather than condition alone, so that the two distinct fungal species never collide in the interface.
3. As an Urban Farmer inspecting a healthy Tomato, Eggplant, or Okra leaf, I want the UI to show the crop-specific host `scientific_name` and healthy baseline title derived from the `Curated Advisory Corpus`, so that Tomato (`Solanum lycopersicum`), Eggplant (`Solanum melongena`), and Okra (`Abelmoschus esculentus`) never overwrite one another.
4. As an Urban Farmer toggling between English and conversational Taglish (`FIL`), I want class titles and vernacular condition names in the scan workstation, differential meter, `Diagnostic Summary Card`, and `Diagnostic Class Catalog` to come from one canonical corpus-backed taxonomy source, so that labels match everywhere.
5. As an Urban Farmer selecting or switching crops using English or Filipino crop names (`tomato`, `kamatis`, `eggplant`, `talong`, `okra`, `auto`, `awtomatiko`), I want crop-alias normalization to behave identically across the scan page, BFF intake, FastAPI validation, and diagnostic engine, so that bilingual crop contexts never misroute or fail unexpectedly.
6. As an Urban Farmer encountering `Out-of-Distribution Rejection`, I want the recapture guidance and metadata sourced from the `Curated Advisory Corpus` rather than duplicated copy maps, so that prompt instructions and fallback cards stay aligned.
7. As an Urban Farmer viewing historical `Diagnostic Scan Record` entries created before the `Specimen Advisory` upgrade, I want legacy semicolon-delimited remediation text and legacy healthy labels (`Fresh Healthy Leaf`, `Fresh Tomato Leaf`) to still render and classify cleanly, so that my older scan history remains intact.
8. As an `Admin` monitoring `Outbreak Signal` counts and filtering `Diagnostic Scan Record` rows in the `Admin Console`, I want healthy-condition exclusions and canonical crop-condition rosters derived from the exact same `Curated Advisory Corpus` taxonomy used by the diagnostic engine, so that non-healthy outbreak telemetry never drifts from model classes.
9. As an `Admin` auditing historical scans in the scan detail drawer, I want crop normalization and healthy-class classification to match the rest of the system without local hardcoded alias tables, so that scan reviews target the exact canonical `Diagnostic Class`.
10. As a First-Time Visitor browsing the public `Diagnostic Class Catalog`, I want all 24 `Diagnostic Class` entries, `Etiology Category` tags, `Advisory Reference` lists, and bilingual `Standard Advisory` panels served reliably in serverless deployments without cross-directory filesystem probing, so that catalog loading never fails when deployed standalone.
11. As a Developer deploying the web application to Vercel or Node serverless environments, I want the web workspace to consume checked-in generated JSON artifacts inside its own source tree without requiring Python or parent-directory filesystem access during `next build`, so that production builds stay fast and self-contained.
12. As a Developer editing the `Curated Advisory Corpus`, I want a single synchronization script and an automated drift test in the Python test suite, so that any un-synced corpus edit fails CI immediately before stale taxonomy or `Standard Advisory` data can ship.
13. As a Developer maintaining the Python diagnostic runtime, I want `FoliarDiagnosticEngine` to delegate all corpus lookups to `AdvisoryCorpus` and share one crop-alias normalizer with FastAPI, so that there is only one place to update class matching or crop aliases.
14. As a Developer maintaining client bundle size in the web application, I want lightweight taxonomy metadata split from the full bilingual `Standard Advisory` payloads, so that client views import only class names, scientific names, etiology, and aliases without bundling all 24 remediation and citation payloads.
15. As a Developer maintaining TypeScript advisory helpers, I want `DOSE_PATTERN`, `stripDoseExpressions`, and `splitRemediationDirectives` retired from client code while keeping `parseDirectives` for pre-split arrays and legacy semicolon strings, so that stale partial regexes are eliminated from browser bundles.
16. As a Developer maintaining localization and PWA contract tests, I want tests to verify taxonomy completeness against the generated taxonomy JSON and `Curated Advisory Corpus` rather than regex-scraping `BOTANICAL_TAXONOMY` out of TypeScript source files, so that refactoring TypeScript internals does not break unrelated contract checks.

## Implementation Decisions

- **Single Authoritative Python Corpus & Sanitizer Module**:
  - Consolidate the four-pattern bilingual dose-stripping regular expressions (`DOSE_PATTERNS`) and `strip_dose_from_text` into the Python `Curated Advisory Corpus` module, replacing the older single-pattern `strip_dose_expressions` function so both `Standard Advisory` construction and post-generation `Specimen Advisory` validation enforce identical sanitization rules.
  - Re-export `strip_dose_from_text` and `DOSE_PATTERNS` from the post-generation advisory validator module to preserve compatibility for direct validator callers and existing unit tests.
  - Delete the diagnostic engine's private `_find_advisory` helper and delegate all `(crop, condition)` lookups to `AdvisoryCorpus.find_entry`.
  - Expose one canonical `CROP_ALIASES` dictionary and `normalize_crop_name(crop, strict=False)` interface from the Python corpus/engine seam; the FastAPI inference intake module calls `normalize_crop_name(..., strict=True)` so invalid crop values continue returning HTTP 422 without duplicating alias tables.
- **Synchronized Web Artifacts (Client/Server Split)**:
  - Create a Python synchronization utility that invokes the Python corpus module against the `Curated Advisory Corpus` JSON to emit two deterministic, checked-in JSON artifacts inside a dedicated generated directory in the web workspace:
    - **Client-safe taxonomy artifact**: Contains canonical crop names and bilingual aliases (`CROP_ALIASES` including `"auto"`/`"awtomatiko"` handling), all 24 `Diagnostic Class` descriptors keyed by `(crop, condition)` (including `classId`, `slug`, `crop`, `crop_fil`, `condition`, `condition_en`, `condition_fil`, `vernacular_name`, `scientific_name`, `category` as `Etiology Category`, and `isHealthy`), the `LEGACY_HEALTHY_ALIASES` list (`"Fresh Healthy Leaf"`, `"Fresh Tomato Leaf"`), and `ood_recapture` metadata.
    - **Server-only `Standard Advisory` artifact**: Contains pre-built bilingual `Standard Advisory` payloads (already dose-stripped and directive-split by Python), full `Diagnostic Class Catalog` entries (with `chemical_allowlist`, `allowlist_reviewed`, `Advisory Reference` arrays, and review metadata), and the pre-built `ood_recapture` fallback advisory.
  - No Python runtime or parent-directory filesystem access is required during Next.js build or serverless execution; freshness is enforced by a Python drift test.
- **Unified TypeScript Taxonomy & Server Advisory Modules**:
  - Introduce a single shared TypeScript taxonomy module backed by the generated client-safe taxonomy JSON, exposing:
    - `(crop, condition)`-first resolution (`getTaxon(crop, condition)` / `getScientificName(condition, crop?)` / `getVernacularTitle(condition, lang, crop?)`), falling back to condition-only lookup only when `crop` is omitted.
    - Canonical `normalizeCropName` (supporting English and Taglish crop aliases across scan intake, BFF scan routes, and `Admin Console` drawers).
    - Canonical `isHealthyCondition` derived from corpus classes whose `Etiology Category` is `Healthy` plus the documented `LEGACY_HEALTHY_ALIASES` set.
    - Canonical `CANONICAL_CROP_CONDITIONS` derived from the generated classes for the `Admin Console` domain module.
  - Update the Next.js server advisory module to read the pre-built `Standard Advisory` JSON directly, deleting runtime `fs` path-probing, duplicate `findEntry` matching, and runtime `Standard Advisory` string splitting. Keep `enrichStandardAdvisory` and `buildStandardAdvisory` external interfaces intact, with `buildFallbackAdvisory` returning the corpus-derived `ood_recapture` fallback merged with the requested `(crop, condition)`.
  - Remove `BOTANICAL_TAXONOMY` from the `Vernacular Localization` module, remove duplicate `HEALTHY_CONDITIONS` and `CANONICAL_CROP_CONDITIONS` literals from the `Admin Console` domain module and advisory module, remove `DOSE_PATTERN`, `stripDoseExpressions`, and `splitRemediationDirectives` from the client advisory module (retaining `parseDirectives` for array/legacy-string display), and delete duplicated crop-alias helpers in the scan page, BFF scan route, and admin scan detail drawer.
  - Migrate the `ArcMargin` angular separation meter view and any remaining taxonomy consumers from `BOTANICAL_TAXONOMY` to the unified taxonomy module.

## Testing Decisions

- **Good Test Principles**: Test externally observable contracts, data parity, and runtime module interfaces rather than scraping raw TypeScript source files for internal constant names. Delete obsolete shallow wrapper tests rather than layering redundant tests on top.
- **Highest-Altitude Testing Seams**:
  1. **Python Corpus, Sanitizer, and Artifact-Drift Seam**: Verify via `AdvisoryCorpus` tests that `(crop, condition)` lookup, unified four-pattern bilingual dose stripping (`strip_dose_from_text`), strict vs. permissive `normalize_crop_name`, `Standard Advisory` generation, and `Specimen Advisory` validation behave consistently, and assert in a drift test that re-running the web corpus generator produces output identical to the checked-in client taxonomy and server `Standard Advisory` JSON artifacts.
  2. **Python Diagnostic Engine & FastAPI Intake Seam**: Run existing diagnostic engine, crop-mismatch, and FastAPI server contract suites to verify `_find_advisory` removal preserves all lookup behavior and `server.py` continues returning HTTP 422 on unsupported crop contexts via the shared strict crop normalizer.
  3. **TypeScript Taxonomy, Advisory & Admin Domain Seam**: Update Vitest suites to test `(crop, condition)` disambiguation (Eggplant vs. Okra `Cercospora Leaf Spot`; Tomato vs. Okra `Healthy`), condition-only fallback, `isHealthyCondition` (including `LEGACY_HEALTHY_ALIASES`), `normalizeCropName`, `parseDirectives` on legacy semicolon strings, pre-built `Standard Advisory` / `enrichStandardAdvisory` / `getAllDiagnosticClasses` contracts, and `Admin Console` outbreak/condition consistency.
  4. **Cross-Language Localization Contract Seam**: Update the Python localization and web contract suites (`i18n`, scoped bilingual localization, and web PWA contract tests) to assert taxonomy completeness directly from the generated taxonomy JSON vs. the `Curated Advisory Corpus` JSON instead of asserting `"BOTANICAL_TAXONOMY"` inside raw TypeScript source text.
- **Prior Art**: Existing corpus integrity tests, advisory validator dose-stripping tests, BFF advisory Vitest suite, `Admin Console` domain tests, and scoped bilingual localization tests.

## Out of Scope

- Refactoring `FoliarDiagnosticEngine.diagnose()` response builders, lazy JPEG encoding, or injecting an in-memory predictor for TorchScript-free unit tests (Candidate 3).
- Deepening `resolveActiveAdvisory` into a unified Scan Display View-Model or removing `SymptomMatrixSection` (Candidate 2).
- Modifying the `CloudVisionVerifier` interface or relocating `MockVisionVerifier` out of the verifier module (Candidate 4).
- Consolidating BFF scan authentication/persistence routes or extracting `ScanPage` hooks (Candidate 5).
- Unifying `Admin Console` cascade outcome predicates across telemetry and scan filter routes (Candidate 6).
- Moving UI localization dictionaries from TypeScript into standalone JSON files beyond removing `BOTANICAL_TAXONOMY` (Candidate 7).
- Backfilling or mutating historical `Diagnostic Scan Record` rows in PostgreSQL (legacy healthy labels and legacy semicolon remediation strings remain supported on read).

## Further Notes

- Aligns with **ADR-0021** (self-contained Next.js BFF deployment without runtime Python dependency), **ADR-0025** (scoped bilingual diagnostic localization), **ADR-0026** (grounded `Specimen Advisory` + unified dose-stripping + `Standard Advisory` fallback), and **ADR-0030** (`Curated Advisory Corpus` as authoritative reference and review source).
- All domain terms align with `GLOSSARY.md`; no new glossary entries are required.
