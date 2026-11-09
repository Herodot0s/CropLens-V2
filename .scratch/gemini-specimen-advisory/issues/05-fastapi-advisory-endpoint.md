<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: FastAPI advisory endpoint for confident scans (no override, silent dissent) -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 05: FastAPI advisory endpoint for confident scans (no override, silent dissent)

**Parent:** [spec.md](../spec.md)

**What to build:** A new advisory endpoint accepts the image, confirmed crop/condition, and ranked candidates, runs the unified call with override disallowed, and returns advisory_source (specimen or standard), the advisory payload, verifier_dissent and validator_removed_count. It never changes the diagnosis; Gemini disagreement is returned only as dissent for retraining harvest.

**Blocked by:** 04

**Status:** resolved

- [x] Endpoint never alters crop/condition
- [x] Dissent returned, not applied
- [x] Validator applied to generated advisory
- [x] Uses advisory-generation timeout budget
- [x] Failure modes return advisory_source standard with Standard Advisory payload
- [x] Seam 1 tests

## Comments

### Resolution Summary
1. **Engine Orchestration (`FoliarDiagnosticEngine.generate_advisory`)**:
   - Added `generate_advisory(...)` to `diagnostic_engine.py` ensuring input `(crop, condition)` is locked as confirmed Rank-1 diagnosis.
   - Invokes multimodal verifier with `allow_override=False` and `generate_advisory=True` (selecting the 15-second advisory timeout budget).
   - Sanitizes generated specimen advisory through `validate_specimen_advisory(...)` enforcing chemical active ingredient allowlists and dose stripping.
   - Captures any Gemini disagreement into `verifier_dissent` for retraining dataset harvesting without altering the confirmed diagnosis.
   - Implements fail-open fallback returning `advisory_source="standard"`, `specimen_advisory=None`, and `standard_advisory` populated on any timeout, verifier error, missing key, or schema-invalid response.

2. **FastAPI Endpoint (`POST /api/advisory`)**:
   - Registered `POST /api/advisory` in `server.py` with `AdvisoryResponse` schema (`crop`, `condition`, `advisory_source`, `specimen_advisory`, `standard_advisory`, `verifier_dissent`, `validator_removed_count`).
   - Enforces identical input image guardrails as `/api/predict` (HTTP 503 standby, HTTP 415 unsupported format, HTTP 400 empty or corrupt payload, HTTP 422 missing required fields).

3. **Advisory Validator Substring Masking**:
   - Resolved token collision in `advisory_validator.py` (`_is_chemical_directive_allowlisted`) by masking allowlisted terms before evaluating unallowed chemical keywords, preventing false-positive rejection of valid multi-word ingredients (such as `copper` inside `copper hydroxide`).

4. **Verification & Testing (Seam 1)**:
   - Added 6 integration test cases in `tests/test_server.py` covering:
     - Happy path specimen generation with verifier call contracts (`allow_override=False`).
     - Dissent mode preserving confirmed diagnosis while capturing silent dissent.
     - Non-allowlisted chemical and numeric dose stripping with positive `validator_removed_count`.
     - Graceful fallback to standard advisory across timeout, error, schema_invalid, and unconfigured verifier states with HTTP 200.
     - Unknown condition fallback handling without HTTP 500 crashes.
     - Error and status validation across corrupt, empty, and unsupported inputs.
   - All 108 pytest test cases pass across `tests/test_server.py`, `tests/test_diagnostic_engine.py`, `tests/test_verifier.py`, `tests/test_advisory_validator.py`, and `tests/test_corpus.py`.
