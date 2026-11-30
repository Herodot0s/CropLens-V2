<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Always-On Multimodal Specimen Integrity Gate and FastAPI Contract -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: specimen-integrity-guardrail/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: specimen-integrity-guardrail-ticket-01 -->
<!-- DSH-CREATED: 2026-11-30T11:52:00.000Z -->

# 01: Always-On Multimodal Specimen Integrity Gate and FastAPI Contract

**Parent:** [spec.md](../spec.md)

**What to build:** Deliver the complete Python diagnostic guardrail from the **Cloud Diagnostic Verifier** (`gemini-3.5-flash-lite`) through the **Confidence-Gated Cascade** and FastAPI prediction endpoint (`ADR-0036`, amending `ADR-0019` and `ADR-0027`):
- Extend the **Cloud Diagnostic Verifier** contract with a compact integrity-gate schema (`SpecimenIntegritySchema`: `integrity_ok`, `rejection_reason`, `is_ood`, `detected_crop`, `confidence`, `rationale`) and lightweight integrity check operation for confident scans, plus nullable `rejection_reason` on `UnifiedAssessmentSchema` and `CloudVerificationResult` so borderline scans check integrity, **Out-of-Distribution Rejection**, **Crop Mismatch Rejection**, and differential pathology in one call.
- Codify all five rejection categories (`composite_or_collage`, `multi_species_frame`, `digitally_edited_or_annotated`, `indirect_or_synthetic_media`, `insufficient_leaf_quality`) and all five field allow-list boundaries (normal single-leaf cropping, non-overlapping corner phone camera watermarks/timestamps, compound Tomato leaves & blurred same-species background foliage, natural farm backgrounds, and benefit of the doubt on powdery mildew/sooty mold/dried mud/spray residue, while rejecting screenshots with UI chrome/letterboxing) in Gemini's instructions using the existing `10.0s` timeout budget and failover chain.
- Update the **Confidence-Gated Cascade** so scans below `peak_cosine < 0.25` still reject locally with zero cloud calls, while every scan clearing `0.25` runs multimodal verification when a verifier is configured: confident scans that pass integrity & species agreement retain `verification_status: "local_resolved"`, `verifier_used: false`, and `integrity_checked: true`; confident scans with wrong species reject as **Crop Mismatch Rejection**; non-leaf captures reject as **Out-of-Distribution Rejection**; integrity failures reject with `is_ood: true`, `verifier_used: true`, `verification_status: "integrity_rejected"`, `rejection_reason`, `integrity_checked: true`, and `advisory_source: "none"`; and outages/timeouts preserve the split policy (fail closed when `peak_cosine < 0.50`, fail open to `local_timeout_fallback` when `peak_cosine >= 0.50`).
- Expose `rejection_reason` and `integrity_checked` on the FastAPI prediction response contract, update prior ADR-0019 confident-bypass unit tests to reflect the new two-track behavior while keeping local-only `verifier=None` benchmarks working, and verify via `pytest`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Scans with `peak_cosine < 0.25` reject locally without invoking the Cloud Diagnostic Verifier (`verifier_used = false`, `integrity_checked = false`)
- [x] Confident scans (`>= 0.50` cosine, `>= 0.75` confidence, `>= 0.15` margin, no local conflict) invoke the compact integrity gate when a verifier is configured and preserve `verification_status = "local_resolved"`, `verifier_used = false`, and `integrity_checked = true` when valid
- [x] All five `rejection_reason` values are rejected with `is_ood = true`, `verifier_used = true`, `verification_status = "integrity_rejected"`, `integrity_checked = true`, and `advisory_source = "none"` on both confident and borderline paths
- [x] Confident-scan species disagreements trigger `Crop Mismatch Rejection` (`crop_mismatch = true`, `detected_crop`, `verification_status = "crop_mismatch"`)
- [x] Cloud timeouts/errors fail closed on `peak_cosine < 0.50` and fail open to `local_timeout_fallback` (`integrity_checked = false`) on `peak_cosine >= 0.50`
- [x] Verifier prompts codify both the 5 rejection rules and the 5 Philippine field allow-list boundaries, and the FastAPI `/api/predict` contract tests pass in `pytest`

## Comments

- Implemented on `feature/specimen-integrity-guardrail` (`43698856`, tightened `RejectionReason` typing and `MockVisionVerifier.check_integrity` deduplication in `8b10b5b0`): `verifier.py`, `diagnostic_engine.py`, `server.py`, `tests/test_specimen_integrity_gate.py`. Targeted Pytest suites pass (`199 passed, 1 skipped`).
