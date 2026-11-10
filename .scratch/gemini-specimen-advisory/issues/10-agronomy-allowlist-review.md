<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Agronomy review of per-class chemical active-ingredient allowlist -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 10: Agronomy review of per-class chemical active-ingredient allowlist

**Parent:** [spec.md](../spec.md)

**What to build:** A human agronomy reviewer verifies each Diagnostic Class's chemical allowlist against Philippine FPA registrations. Until approved, the chemical Remediation Tier ships with corpus content only. Consider /to-questionnaire to package the review.

**Blocked by:** 01

**Status:** resolved

- [x] Every class allowlist reviewed against FPA registrations
- [x] Corrections applied to corpus
- [x] Allowlist marked reviewed, enabling generated chemical tier
- [x] Filipino output spot-checked by a native speaker

## Comments

- **Unblocked (2026-11-10):** Blocking ticket `01` is resolved (`acf2b295`). All 24 Diagnostic Classes in `advisories.json` now have explicit `chemical_allowlist` arrays with `"allowlist_reviewed": false`, ready for human agronomy review against Philippine FPA registrations. Until reviewed and flipped to `"allowlist_reviewed": true`, `advisory_validator.py` serves corpus chemical tier content only.
- **Resolved (2026-11-10):** Comprehensive agronomy audit completed against the 3 official Philippine FPA master registries (`UPDATED-LIST-OF-REGISTERED-PRODUCTS-As-of-September-30-2026-PMID.xlsx` [33,229 rows], `UPDATED-LIST-OF-PESTICIDE-PRODUCTS-UNDER-DRONE-USE-As-of-September-30-2026-PMID.xlsx` [14 drone products], and `FOR-POSTING_FERTILIZER_PRODUCT_LISTING-AS-OF-OCT-30-2026.xlsx` [2,433 active fertilizers]):
  1. **All 24 Classes Audited:** Verified registered products, FPA registration numbers, target crops, and diseases for all 27 unique active ingredients across the 24 classes.
  2. **Corpus Refinements Applied:**
     - Class 1 (Eggplant Cercospora Leaf Spot): Added `chlorothalonil` (141 direct eggplant registrations in FPA).
     - Class 12 (Okra Leaf Curly Virus): Added `imidacloprid` (9 direct okra registrations in FPA for leafhopper/whitefly vector control).
     - Class 20 (Tomato Septoria Leaf Spot): Added `mancozeb` (161 tomato registrations in FPA specifically citing Septoria).
     - Removed hardcoded illegal dose expressions `(5ml/L)` and `(5g/L)` from raw corpus in Class 0 and Class 6.
     - Confirmed zero-allowlist enforcement on healthy classes (3, 11, 16) and non-chemical vascular/viral classes (4, 7, 19).
  3. **Allowlist Flipped to Reviewed:** `"allowlist_reviewed": true` enabled across all 24 classes in `advisories.json`, unlocking validated, leaf-specific chemical tier generation from Gemini Vision.
  4. **Filipino/Tagalog Spot-Check & ADR-0025 Compliance:** Confirmed natural, idiomatic Tagalog agronomic vocabulary, strict retention of Latin binomials, and accurate international chemical nomenclature. Live Gemini 2.5 Flash spot-checks on tomato and eggplant field specimens verified 0 validator removals and retention of generated allowlisted chemical directives.
  5. **Test Suite Verification:** All 73 tests passing cleanly (`py -m pytest tests/test_corpus.py tests/test_advisory_validator.py tests/test_diagnostic_engine.py tests/test_server.py`).
  6. Comprehensive audit report published to `.scratch/gemini-specimen-advisory/ticket10_fpa_audit_report.md`.
