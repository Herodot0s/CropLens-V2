<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Backend Curated Advisory Corpus module and Standard Advisory in prediction response -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 01: Backend Curated Advisory Corpus module and Standard Advisory in prediction response

**Parent:** [spec.md](../spec.md)

**What to build:** The curated per-class advisory data becomes the Curated Advisory Corpus, served from one backend module. Each Diagnostic Class gains a structured chemical active-ingredient allowlist (canonical IDs + bilingual names; provisional until agronomy review). The prediction endpoint returns advisory_source (standard for in-distribution, none for OOD) and a complete bilingual standard_advisory payload, so any client always has actionable fallback content.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Corpus module exposes per-class grounding payload and bilingual Standard Advisory builder
- [x] Each of the 24 Diagnostic Classes has an explicit, reviewable chemical allowlist marked as pending review
- [x] Prediction response includes advisory_source and standard_advisory; OOD returns advisory_source none and no advisory
- [x] Existing response fields unchanged (backward compatible)
- [x] Advisories-completeness test extended: complete EN/FIL Standard Advisory for all 24 classes; Latin binomials preserved in Filipino (ADR-0025)

## Comments

### Resolution Summary
- Implemented `AdvisoryCorpus` in `corpus.py` and added explicit `chemical_allowlist` and `allowlist_reviewed: false` to all 24 Diagnostic Classes in `advisories.json` (`acf2b295`).
- Extended `diagnostic_engine.py`, `server.py`, `tests/test_corpus.py`, `tests/test_diagnostic_engine.py`, and `tests/test_server.py`.
