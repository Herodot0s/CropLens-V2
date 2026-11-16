<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Deepen Curated Advisory Corpus with Unified Dose Stripping, Chemical Allowlist Enforcement, and Grounding Builders -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: codebase-architecture-deepening/spec.md -->
<!-- DSH-CREATED: 2026-11-13T14:00:00.000Z -->

# 01: Deepen Curated Advisory Corpus with Unified Dose Stripping, Chemical Allowlist Enforcement, and Grounding Builders

**Parent:** [spec.md](../spec.md)

**What to build:** The Curated Advisory Corpus module becomes the single in-process owner of four-pattern bilingual dose stripping, active-ingredient allowlist enforcement, canonical class entry resolution, in-crop condition membership checks, single-pass Cloud Diagnostic Verifier grounding assembly, Specimen Advisory validation, and complete advisory bundle resolution. Both Standard Advisories and Specimen Advisories pass through the same dose-stripping implementation, and the corpus test suite exercises all taxonomic, grounding, Standard Advisory, and Specimen Advisory safety invariants through the corpus interface.

**Blocked by:** None (can start immediately)

**Status:** resolved (`feature/codebase-architecture-deepening` @ `ab7eb631`, refined @ `cbfdb67f`)

- [x] Both Standard Advisory directive splitting and Specimen Advisory validation use the unified four-pattern bilingual dose stripper (stripping parenthesized rates, `per/bawat/kada` phrases, `16L knapsack sprayer` expressions, `ppm`, and orphaned English/Tagalog prepositions)
- [x] Curated Advisory Corpus exposes `resolve_entry(crop, condition)` returning a canonical entry or safe default fallback dictionary
- [x] Curated Advisory Corpus exposes `is_crop_condition(crop, condition)` for Hierarchical Crop Gating membership checks
- [x] Curated Advisory Corpus exposes `build_verifier_grounding(candidates, crop_context)` returning deduplicated grounding entries for a target crop (including cross-crop candidate priors) or candidate list
- [x] Curated Advisory Corpus exposes `validate_specimen_advisory(specimen_advisory, crop, condition, *, entry_override=None)` and `resolve_advisory_bundle(crop, condition, raw_specimen_advisory, requested_specimen)`
- [x] All Specimen Advisory safety gate tests (four-pattern dose stripping, allowlisted vs. non-allowlisted active ingredients, unreviewed allowlist fallback, zero-allowlist classes, safety reminder retention, dosage guidance appending, and malformed payload handling) are consolidated into the corpus test suite and pass
