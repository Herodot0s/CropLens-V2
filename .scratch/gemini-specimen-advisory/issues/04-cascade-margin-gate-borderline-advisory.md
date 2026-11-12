<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Confidence-Gated Cascade margin gate and borderline Specimen Advisory -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 04: Confidence-Gated Cascade margin gate and borderline Specimen Advisory

**Parent:** [spec.md](../spec.md)

**What to build:** The prediction endpoint accepts generate_advisory (default false). Escalation now triggers when peak confidence < 0.75 OR top-2 margin < 0.15 (both configurable). Borderline + advisory requested: one unified override-allowed call may confirm/correct the diagnosis (crop pinning enforced) and returns a Specimen Advisory. Confident: local result is final, no Gemini call, advisory_source pending with standard_advisory included. Guests: borderline still verified, advisory_source standard. OOD unchanged.

**Blocked by:** 02, 03

**Status:** resolved

- [x] Confidence gate and margin gate each independently escalate; neither fires for confident scans
- [x] Thresholds configurable via backend env
- [x] Borderline + generate_advisory: correction replaces diagnosis, advisory_source specimen
- [x] Pinned crop enforced against verifier crop disagreement (Hierarchical Crop Gating)
- [x] Confident: diagnosis unchanged, advisory_source pending, standard_advisory present, no verifier call
- [x] generate_advisory false: never a specimen advisory
- [x] Timeout/error/schema-invalid: advisory_source standard, diagnosis still returned
- [x] Response includes specimen_advisory, verifier_dissent, validator_removed_count; top-3 candidates kept for telemetry only
- [x] OOD: advisory_source none, verifier not invoked
- [x] Seam 1 FastAPI TestClient tests cover all of the above

## Comments

Implemented end-to-end Confidence-Gated Cascade margin gate and borderline Specimen Advisory (Ticket 04) per ADR-0019, ADR-0026, and canonical architecture contracts:
1. **Configurable Thresholds**:
   - `FoliarDiagnosticEngine` and `create_app` accept optional `cascade_threshold` (env `CASCADE_CONFIDENCE_THRESHOLD` / `CASCADE_THRESHOLD`, default `0.75`) and `margin_threshold` (env `CASCADE_MARGIN_THRESHOLD`, default `0.15`), with per-call overrides supported on `diagnose()`.
2. **Confidence-Gated Cascade Logic**:
   - Computes `top2_margin = p1 - p2` from effective crop class probabilities.
   - Evaluates `is_borderline = (confidence < effective_threshold) or (top2_margin < effective_margin_threshold)`.
   - **Case A (OOD)**: `advisory_source="none"`, `standard_advisory=None`, `specimen_advisory=None`, verifier never invoked.
   - **Case B (Confident)**: local DINOv3 diagnosis is final; verifier bypassed (`verifier_used=False`, `verification_status="local_resolved"`). If `generate_advisory=True`: `advisory_source="pending"`, `standard_advisory` populated; if `generate_advisory=False`: `advisory_source="standard"`.
   - **Case C (Borderline + verifier None)**: resolves locally, `advisory_source="standard"`.
   - **Case D (Borderline + verifier present)**:
     - If `generate_advisory=True`: unified `assess(..., allow_override=True, generate_advisory=True)`. Enforces hierarchical crop gating against crop overrides and out-of-crop conditions; runs `validate_specimen_advisory` and returns `advisory_source="specimen"`, `specimen_advisory`, `standard_advisory`, `verifier_dissent`, and `validator_removed_count`. On timeout/error/schema-invalid: fails open to local prediction with `advisory_source="standard"`.
     - If `generate_advisory=False` (guest): borderline verified with `generate_advisory=False`, returning `advisory_source="standard"`.
3. **FastAPI Endpoint (`server.py`)**:
   - `/api/predict` accepts `generate_advisory` as form field or query parameter (parsing `"true"`, `"1"`, `"yes"`, case-insensitively, defaulting to `False`).
4. **Automated Verification**:
   - Added comprehensive Seam 1 unit and integration test coverage across `tests/test_diagnostic_engine.py` and `tests/test_server.py`.
   - All 101 tests pass cleanly across `tests/test_server.py`, `tests/test_diagnostic_engine.py`, `tests/test_verifier.py`, `tests/test_advisory_validator.py`, and `tests/test_corpus.py`.
