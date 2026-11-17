<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Replace Source-Scraping Contract Tests with Corpus-to-Taxonomy Data Validation -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: unify-curated-advisory-corpus-and-sanitizer/spec.md -->
<!-- DSH-CREATED: 2026-11-17T16:38:00.000Z -->

# 05: Replace Source-Scraping Contract Tests with Corpus-to-Taxonomy Data Validation

**Parent:** [spec.md](../spec.md)

**What to build:** Update cross-language localization and PWA contract test suites (`tests/test_i18n.py`, `tests/test_scoped_bilingual_localization.py`, `tests/test_web_pwa_arkui.py`, `web/scripts/verify-i18n.js`) to validate taxonomy completeness and bilingual parity directly from `web/src/generated/corpus-taxonomy.json` (and `corpus-advisories.json`) against `advisories.json`, eliminating brittle regex scraping for `BOTANICAL_TAXONOMY` inside raw TypeScript source files.

**Blocked by:** 02: Generate Checked-In Client Taxonomy and Server Standard Advisory Web Artifacts with Drift Gate, 03: Unified TypeScript Taxonomy Module, Server Pre-Built Advisory Loader, and Client Dose-Stripper Retirement

**Status:** resolved (`feature/unify-curated-advisory-corpus-and-sanitizer` @ `cbe644ae`)

- [x] `tests/test_i18n.py`, `tests/test_scoped_bilingual_localization.py`, and `tests/test_web_pwa_arkui.py` no longer scrape `"BOTANICAL_TAXONOMY"` from raw `i18n.ts` source text
- [x] Cross-language contract tests assert all 24 classes (keyed by `(crop, condition)`), `oodRecapture` metadata, `cropAliases`, and `legacyHealthyAliases` in `web/src/generated/corpus-taxonomy.json` match `advisories.json`
- [x] `web/scripts/verify-i18n.js` validates taxonomy/advisory parity cleanly against the generated artifacts / corpus without broken assumptions
- [x] `npm.cmd --prefix web run i18n:verify` and full `py -m pytest` suite pass
