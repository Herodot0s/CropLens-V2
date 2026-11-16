<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Decouple Cloud Diagnostic Verifier from Corpus Disk I/O and Consolidate Fallback Assessments -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: codebase-architecture-deepening/spec.md -->
<!-- DSH-CREATED: 2026-11-13T14:00:00.000Z -->

# 02: Decouple Cloud Diagnostic Verifier from Corpus Disk I/O and Consolidate Fallback Assessments

**Parent:** [spec.md](../spec.md)

**What to build:** The Cloud Diagnostic Verifier formats its unified differential pathology and advisory prompt using only the pre-built grounding entries supplied at its interface—deriving the canonical condition menu for a selected target crop directly from those entries without importing the Curated Advisory Corpus module or reading the corpus JSON from disk. In addition, all error, timeout, empty-response, and schema-validation fallback paths in unified verifier assessment route through a single fallback assessment builder while keeping mock verifier support intact.

**Blocked by:** 01: Deepen Curated Advisory Corpus with Unified Dose Stripping, Chemical Allowlist Enforcement, and Grounding Builders

**Status:** resolved (`feature/codebase-architecture-deepening` @ `36a63dc8`, refined @ `cbfdb67f`)

- [x] Unified prompt formatting derives the `Canonical <crop> Condition Menu` directly from supplied `corpus_entries` matching `crop_context`, with zero lazy imports or disk reads of the Curated Advisory Corpus
- [x] All seven error, timeout, missing-key, and schema-validation fallback paths in `GeminiVisionVerifier.assess()` delegate to a single `_build_fallback_assessment` helper
- [x] `MockVisionVerifier` and mock specimen advisory generation remain available at their existing module exports
- [x] Prompt formatting and verifier unit tests pass when supplied with `corpus.build_verifier_grounding(...)`
