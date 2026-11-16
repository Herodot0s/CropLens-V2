<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Codebase Architecture Deepening: Corpus Safety Gate, Cascade Orchestration, Verifier Fallback, and BFF Advisory Resolution -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: spec-codebase-architecture-deepening-20261113 -->
<!-- DSH-CREATED: 2026-11-13T13:35:00.000Z -->

## Problem Statement

Maintaining and extending the CropLens V2 diagnostic pipeline across the Python runtime and Next.js Backend-for-Frontend (BFF) currently involves navigating shallow module seams and duplicated orchestration across four areas:

1. **Fragmented Curated Advisory Corpus and Post-Generation Safety Enforcement (Candidate 1)**:
   - The diagnostic engine loads the Curated Advisory Corpus JSON twice at startup—once into raw dictionaries and once into the corpus module—and maintains its own private taxonomic matching fallback logic alongside the corpus module's matching logic.
   - Whenever a client crop context is provided, the Cloud Diagnostic Verifier lazily imports the Curated Advisory Corpus module and re-reads the corpus JSON from disk during prompt formatting to build the canonical condition menu and backfill grounding entries.
   - Quantitative dose stripping is implemented twice with different regular expressions—a basic single-pattern stripper used for Standard Advisories in the corpus module and a comprehensive four-pattern bilingual stripper in a separate post-generation validator module.
2. **Duplicated Cascade Response Assembly and Fail-Open Branches in the Diagnostic Engine (Candidate 2)**:
   - Inside the diagnostic engine, `diagnose()` and `generate_advisory()` duplicate image byte/PIL decoding, construct 11 separate 18-key response dictionary literals by hand, and repeat a 60-line fail-open fallback sequence (`is_borderline_ood` -> `severe_local_conflict` -> `local_resolved`) across both the verifier-fallback result branch and the verifier exception branch.
3. **Repeated Bilingual Advisory Field Extraction Across Next.js UI Views (Candidate 3)**:
   - Even after calling `resolveActiveAdvisory`, UI consumers across the Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal repeatedly extract `scientific_name`, `clinical_description`, `lesion_distribution`, `symptom_profile`, and `remediation` from the active language block and standard advisory payload.
4. **Repeated Error Fallback Assembly in the Cloud Diagnostic Verifier (Candidate 5)**:
   - Inside `GeminiVisionVerifier.assess()`, fallback `VerifierAssessmentResult` construction is repeated across 7 separate validation, timeout, and error paths.

## Solution

Deepen the existing modules in-place (`AdvisoryCorpus`, `FoliarDiagnosticEngine`, `GeminiVisionVerifier`, and the BFF `resolveActiveAdvisory` module) without introducing shallow pass-through adapters:

1. **Deepen the Curated Advisory Corpus & Retire the Standalone Validator (Candidate 1)**:
   - Fold the four-pattern bilingual dose stripper and active-ingredient allowlist enforcement directly into `AdvisoryCorpus`, deleting the standalone post-generation validator module and its pass-through class so both Standard Advisories and Specimen Advisories share one dose-stripping implementation.
   - Expose high-leverage methods on `AdvisoryCorpus` for canonical entry resolution (`resolve_entry`), in-crop condition membership checks (`is_crop_condition`), single-pass verifier grounding (`build_verifier_grounding`), Specimen Advisory validation (`validate_specimen_advisory`), and complete advisory bundle resolution (`resolve_advisory_bundle`).
   - Make `AdvisoryCorpus` the sole reader of the corpus JSON in `FoliarDiagnosticEngine`, and derive the canonical condition menu in `GeminiVisionVerifier` directly from the supplied `corpus_entries` with zero disk I/O.
2. **Consolidate Cascade Response Builders and Fail-Open Handling in `FoliarDiagnosticEngine` (Candidate 2)**:
   - Keep the external `diagnose()` and `generate_advisory()` interfaces unchanged while extracting `_decode_image_input`, cohesive response builders (`_build_ood_response`, `_build_crop_mismatch_response`, `_build_diagnosis_response`) backed by `self.corpus.resolve_advisory_bundle(...)`, and a shared `_resolve_verifier_fallback(...)` helper for both fail-open branches.
3. **Deepen `resolveActiveAdvisory` in the Next.js BFF Advisory Module (Candidate 3)**:
   - Extend `resolveActiveAdvisory(record, lang)` and `ActiveAdvisoryResolution` to return resolved `scientificName`, `clinicalDescription`, `lesionDistribution`, `symptomProfile`, and `remediation` fields directly, and consume them across the Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal.
4. **Unify Fallback Assessment Construction in `GeminiVisionVerifier` (Candidate 5)**:
   - Keep `MockVisionVerifier` in the verifier module to avoid import churn across callers, and consolidate the 7 repeated fallback return blocks in `GeminiVisionVerifier.assess()` into a single `_build_fallback_assessment(candidates, crop_context, status, reason)` helper.

## User Stories

1. As an Urban Farmer scanning a leaf, I want every generated Specimen Advisory and fallback Standard Advisory to pass through the same four-pattern bilingual dose-stripping guardrail, so that unsafe or unverified quantitative mixing rates (including parenthesized rates, knapsack sprayer ratios, ppm, and Tagalog dose phrases) are never displayed.
2. As an Urban Farmer viewing a Remediation Protocol in English or Tagalog, I want chemical directives restricted strictly to the Curated Advisory Corpus active-ingredient allowlist with mandatory product-label and municipal agriculturist dosage guidance, so that hallucinated or prohibited agricultural chemicals are never recommended.
3. As an Urban Farmer whose scan triggers a chemical tier fallback (when all generated chemical directives are stripped or when a class allowlist is unreviewed), I want the Curated Advisory Corpus to automatically substitute the canonical corpus chemical directives, so that my Remediation Protocol never renders an empty chemical tier.
4. As an Urban Farmer selecting a target crop during scan intake, I want the Cloud Diagnostic Verifier prompt to include the complete canonical condition menu and botanical grounding facts for my selected crop without re-reading the corpus from disk on every request, so that cloud verification remains fast and deterministic.
5. As an Urban Farmer scanning under unstable network conditions, I want verifier timeouts, schema validation failures, and runtime exceptions to route through a single deterministic fail-open fallback policy in the diagnostic engine and Cloud Diagnostic Verifier, so that borderline Out-of-Distribution Rejection, Crop Mismatch Rejection, and local Standard Advisory fallbacks behave identically across all failure modes.
6. As an Urban Farmer toggling between English and Tagalog across the Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal, I want all four views to derive their localized title, scientific name, clinical description, lesion distribution, 5-trait Botanical Physical Symptom Profile, and 3-tier Remediation Protocol from one shared advisory resolver, so that bilingual presentation stays consistent across every screen.
7. As a developer maintaining the Foliar Pathology diagnostic runtime, I want `AdvisoryCorpus` to be the single module owning corpus JSON loading, taxonomic resolution, verifier grounding, and Specimen Advisory sanitization, so that corpus invariants can be understood and tested in one place.

## Implementation Decisions

- **In-Process Python Corpus Consolidation (Candidate 1)**:
  - Fold the four-pattern bilingual dose stripper (`strip_dose_from_text`), active-ingredient allowlist extractor, chemical directive validator, and Specimen Advisory sanitizer into the Curated Advisory Corpus module. Delete the standalone validator module and retire the pass-through `AdvisoryValidator` class.
  - Use `strip_dose_from_text(text) -> Tuple[str, int]` across both `split_remediation_directives` (for Standard Advisories) and `validate_specimen_advisory` (for Specimen Advisories). Keep `strip_dose_expressions(text) -> str` delegating to `strip_dose_from_text(text)[0]`.
  - Expose on `AdvisoryCorpus`:
    - `resolve_entry(crop, condition) -> Dict[str, Any]` (exact -> relaxed in-crop substring and healthy/fresh synonym -> cross-crop condition -> safe default fallback dict).
    - `is_crop_condition(crop, condition) -> bool` (exact or substring match against canonical conditions of `crop`).
    - `build_verifier_grounding(candidates, crop_context=None) -> List[Dict[str, Any]]` (deduplicated grounding payloads for `crop_context` plus any cross-crop candidate priors, or for `candidates` when `crop_context` is unset).
    - `validate_specimen_advisory(specimen_advisory, crop="", condition="", *, entry_override=None) -> Tuple[Dict[str, Any], int]`.
    - `resolve_advisory_bundle(crop, condition, raw_specimen_advisory=None, requested_specimen=False) -> Dict[str, Any]`.
  - Remove the lazy corpus import and disk read from `GeminiVisionVerifier._format_unified_prompt`; derive the `Canonical <crop> Condition Menu` directly from `corpus_entries` matching `crop_context`.
  - Remove the duplicate JSON file load (`self.advisory_data`) and private `_find_advisory` method from `FoliarDiagnosticEngine`, binding `self.classes_advisories = self.corpus.classes` and `self.ood_advisory = self.corpus.ood_advisory` as aliases to `self.corpus`.
- **Diagnostic Engine Cascade & Payload Consolidation (Candidate 2)**:
  - Keep `FoliarDiagnosticEngine.diagnose(...)` and `FoliarDiagnosticEngine.generate_advisory(...)` external interfaces and return schemas unchanged.
  - Extract `_decode_image_input(image_input, require_pil=True) -> Tuple[Optional[Image.Image], bytes]` to eliminate duplicated `bytes | str | Path | Image.Image` handling across `diagnose()` and `generate_advisory()`.
  - Extract internal response builders (`_build_ood_response`, `_build_crop_mismatch_response`, and `_build_diagnosis_response`) that delegate advisory fields (`advisory_source`, `standard_advisory`, `specimen_advisory`, `validator_removed_count`) to `self.corpus.resolve_advisory_bundle(...)`.
  - Extract `_resolve_verifier_fallback(...)` to unify the duplicated `is_borderline_ood` -> `severe_local_conflict` -> `local_resolved` fail-open logic shared by the verifier non-verified branch and exception handler.
- **Next.js BFF Active Advisory Resolution Deepening (Candidate 3)**:
  - Extend `ActiveAdvisoryResolution` and `resolveActiveAdvisory(record, lang)` in the BFF advisory module with:
    - `scientificName: string | null`
    - `clinicalDescription: string`
    - `lesionDistribution: string | null`
    - `symptomProfile: AdvisorySymptomProfile | null`
    - `remediation: AdvisoryRemediation | null`
  - Preserve all existing properties on `ActiveAdvisoryResolution` for backward compatibility, and update the Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal to consume the newly resolved fields.
- **Skip BFF Persistence Route Extraction (Candidate 4)**:
  - Keep the three Next.js BFF scan routes (`/api/scan`, `/api/scan/[id]/advisory`, `/api/scans`) direct and self-contained rather than introducing a shallow pass-through persistence module across distinct Prisma/Supabase operations.
- **Cloud Diagnostic Verifier Fallback Consolidation (Candidate 5)**:
  - Keep `MockVisionVerifier` and `_generate_mock_specimen_advisory` in the verifier module so existing test and benchmark imports remain untouched.
  - Extract `_build_fallback_assessment(candidates, crop_context, verification_status, reason)` on `GeminiVisionVerifier` and replace the 7 repeated fallback `VerifierAssessmentResult` blocks in `assess()`.

## Testing Decisions

- **What Makes a Good Test**: Tests should assert on observable outputs at module seams (`AdvisoryCorpus`, `FoliarDiagnosticEngine`, `GeminiVisionVerifier`, and `resolveActiveAdvisory`) rather than internal helper structure.
- **Primary Test Seams**:
  1. **`AdvisoryCorpus` seam**: Merge all Specimen Advisory validator tests into the corpus test suite, add unit tests for `resolve_entry`, `is_crop_condition`, `build_verifier_grounding`, `validate_specimen_advisory`, and `resolve_advisory_bundle`, and delete the standalone validator test file.
  2. **`GeminiVisionVerifier` seam**: Pass `corpus.build_verifier_grounding(...)` in prompt formatting unit tests and verify that all timeout, HTTP error, schema error, and empty-response paths in `assess()` return consistent fallback assessments through the unified helper.
  3. **`FoliarDiagnosticEngine` & FastAPI server seam**: Run the full diagnostic engine, cascade, OOD rescue, crop mismatch, and server test suites to verify bit-identical external payloads across all 11 diagnostic outcome paths.
  4. **Next.js BFF `resolveActiveAdvisory` & UI contract seam**: Add Vitest assertions for the extended `ActiveAdvisoryResolution` fields (`scientificName`, `clinicalDescription`, `lesionDistribution`, `symptomProfile`, `remediation`) in English and Tagalog, and run the full Vitest suite, `verify-i18n.js`, and PWA UI contract tests.
- **Prior Art**: Existing pytest suites (`tests/test_corpus.py`, `tests/test_diagnostic_engine.py`, `tests/test_verifier.py`, `tests/test_server.py`, `tests/test_web_pwa_arkui.py`) and Vitest suites (`web/tests/advisory.test.ts`, `web/tests/scan-advisory-flow.test.ts`).

## Out of Scope

- Extracting a shared BFF scan persistence module across the Next.js API route handlers (Candidate 4 — rejected via the deletion test to avoid shallow pass-through layering).
- Replacing the Next.js BFF's local Standard Advisory reader (`advisory-server.ts`) with network calls to the Python backend.
- Moving `MockVisionVerifier` out of `verifier.py`.
- Altering the 24-class taxonomic schema or FPA chemical allowlist entries in `advisories.json`.

## Further Notes

- Created and refined via `/improve-codebase-architecture`, `/grilling`, `/domain-modeling`, and `/to-spec` across Candidates 1 through 5.
