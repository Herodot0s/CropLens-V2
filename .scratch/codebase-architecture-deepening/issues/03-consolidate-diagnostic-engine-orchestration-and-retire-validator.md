<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Consolidate Diagnostic Engine Cascade Orchestration, Response Builders, and Retire Standalone Validator -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: codebase-architecture-deepening/spec.md -->
<!-- DSH-CREATED: 2026-11-13T14:00:00.000Z -->

# 03: Consolidate Diagnostic Engine Cascade Orchestration, Response Builders, and Retire Standalone Validator

**Parent:** [spec.md](../spec.md)

**What to build:** The Foliar Pathology diagnostic engine loads the Curated Advisory Corpus once at startup and delegates taxonomic lookup, in-crop condition checks, verifier grounding assembly, and advisory bundle resolution to its corpus instance. Internal image decoding, response dictionary assembly across all eleven diagnostic outcomes, and fail-open verifier fallback handling are consolidated into cohesive internal helpers while keeping external `diagnose()` and `generate_advisory()` contracts unchanged. With no remaining callers, the standalone validator module and its separate test file are deleted.

**Blocked by:** 01: Deepen Curated Advisory Corpus with Unified Dose Stripping, Chemical Allowlist Enforcement, and Grounding Builders; 02: Decouple Cloud Diagnostic Verifier from Corpus Disk I/O and Consolidate Fallback Assessments

**Status:** resolved (`feature/codebase-architecture-deepening` @ `7a614394`, refined @ `cbfdb67f`)

- [x] Diagnostic engine loads the Curated Advisory Corpus once via `self.corpus`, aliasing `self.classes_advisories` and `self.ood_advisory` to `self.corpus` and removing duplicate JSON loading and private `_find_advisory`
- [x] `diagnose()` and `generate_advisory()` share a single `_decode_image_input` helper and delegate advisory payload construction and sanitization to `self.corpus.resolve_advisory_bundle(...)`
- [x] Out-of-Distribution Rejection, Crop Mismatch Rejection, and diagnosis outcome payloads are constructed through shared internal response builders (`_build_ood_response`, `_build_crop_mismatch_response`, `_build_diagnosis_response`)
- [x] Verifier non-verified fallback and exception branches share a single `_resolve_verifier_fallback` helper covering borderline OOD rejection, severe local taxonomic conflict rejection, and local Standard Advisory resolution
- [x] The standalone validator module and its separate test file are deleted, and the full Python test suite passes with zero regressions
