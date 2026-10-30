<!-- DSH-IDEMPOTENCY-KEY: deck-ec41b91e-5977815 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 08 -->
<!-- created: 2026-10-30T07:15:38.144Z -->
# Confidence-Gated Cascade Diagnostic Engine & Extended API Schema


## 维护者原话

出处：本会话 (2026-10-30)
> Ticket 2: Confidence-Gated Cascade Diagnostic Engine & Extended API Schema

## Parent
#08

## What to build
Integrate the confidence-gated cascade verifier into the foliar diagnostic engine and FastAPI server:
- Update FoliarDiagnosticEngine to accept an injected CloudVisionVerifier.
- Implement cascade decision gate: if peak confidence >= 0.75 or sample is OOD, resolve locally (~22ms); if peak confidence < 0.75, escalate to verifier seeded with top candidates.
- Add fail-open fallback: upon verifier timeout or exception, return local prediction with verification_status="local_timeout_fallback".
- Extend DiagnosticResponse in server.py with non-breaking fields: verifier_used: bool, verification_status: str, and diagnostic_rationale: Optional[str].
- Write FastAPI tests testing instant bypass, escalation with agreement, escalation with correction, and timeout degradation.

## Acceptance criteria
- [x] Local confidence >= 0.75 bypasses verifier with 0 overhead and verifier_used=False.
- [x] Ambiguous predictions (< 0.75) invoke verifier with top candidate priors and return verification_status="cloud_verified".
- [x] Verifier network failures fail open to local prediction with verification_status="local_timeout_fallback".
- [x] API endpoint /api/predict passes all existing test contracts plus new cascade verifier tests.

## Blocked by
#09

## 进度

- 进度：100%（2026-10-30T15:58:17+08:00）：Implemented confidence-gated cascade engine, extended server schema, and zero-network test suite with 62 passing tests.

Status: resolved
Blocked by: #09
Labels: ready-for-agent

## Comments


### local — 2026-10-30T07:58:17.056Z
### Ticket 10 Implementation & Verification Summary

1. **`diagnostic_engine.py`**:
   - `FoliarDiagnosticEngine.__init__` accepts `verifier: Optional[CloudVisionVerifier] = None` and `cascade_threshold: float = 0.75`.
   - Confidence-gated cascade in `diagnose()`:
     - Out-of-Distribution (`is_ood=True`), high confidence (`confidence >= cascade_threshold`), or missing verifier (`verifier is None`) instantly resolves locally (~22ms edge latency) with `verifier_used=False`, `verification_status="local_resolved"`, and `diagnostic_rationale=None`.
     - Ambiguous cases (`confidence < cascade_threshold` and verifier provided) escalate with top-3 candidate priors and optional `crop_context`.
     - On cloud verification agreement/correction, adopts verified crop, condition, confidence, differential rationale, and dynamically retrieves matching IPM advisory; sets `verifier_used=True`, `verification_status="cloud_verified"`.
     - On timeout, error, or exception, fails open to local prediction with `verification_status="local_timeout_fallback"` and `verifier_used=False`.
   - Returns non-breaking extended dictionary payload (`crop`, `condition`, `vernacular_name`, `confidence`, `is_ood`, `remediation`, `verifier_used`, `verification_status`, `diagnostic_rationale`).

2. **`server.py`**:
   - Extended `DiagnosticResponse` schema with `verifier_used: bool = False`, `verification_status: str = "local_resolved"`, and `diagnostic_rationale: Optional[str] = None`.
   - `create_app` accepts `verifier: Optional[CloudVisionVerifier] = None` and `cascade_threshold: float = 0.75`, and auto-instantiates `GeminiVisionVerifier` if `GEMINI_API_KEY` is present in the environment.
   - Passes raw uploaded file bytes directly into `eng.diagnose(contents, crop_context=crop)` to avoid redundant re-encoding.

3. **Test Suites (`tests/test_diagnostic_engine.py` and `tests/test_server.py`)**:
   - Implemented tests for instant bypass when confidence >= 0.75 (`mock_verifier.call_count == 0`).
   - Implemented tests for escalation with agreement when confidence < 0.75.
   - Implemented tests for escalation with differential correction.
   - Implemented tests for timeout and error fallback (`verification_status="local_timeout_fallback"`).
   - 100% test pass (62 passed, 1 skipped live-only) with zero network calls during tests.


## Answer
Implemented Confidence-Gated Cascade Diagnostic Engine and Extended API Schema with all acceptance criteria satisfied and tested.
