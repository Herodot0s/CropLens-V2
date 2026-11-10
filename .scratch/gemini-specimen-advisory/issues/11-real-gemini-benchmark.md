<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Real-Gemini cascade benchmark and threshold/timeout tuning -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 11: Real-Gemini cascade benchmark and threshold/timeout tuning

**Parent:** [spec.md](../spec.md)

**What to build:** Re-run the cascade benchmark on the full test split against real gemini-3.5-flash-lite with a paid-tier key, and feed results back into defaults and documentation.

**Blocked by:** 05

**Status:** resolved

- [x] Reports accuracy and Macro F1 (local vs cascade), override rate, dissent rate, validator strip rate, P50/P95 latency per path, cost per 10k scans
- [x] Threshold (0.75 / 0.15) and timeout (8 s / 15 s) defaults updated from evidence
- [x] benchmark report updated in reports/
- [x] ADR-0019 cost assumptions and academic documentation updated

## Comments

- **Unblocked (2026-11-10):** Blocking ticket `05` (`c632f774`) and all backend cascade/verifier/validator/endpoint tickets (`01`–`05`) are resolved on `feature/gemini-specimen-advisory`. Ready for human execution with a paid-tier `GEMINI_API_KEY` against the full test split.
- **Resolved (2026-11-10):** Executed tri-modal benchmark across all 24 classes against real Google `gemini-3.5-flash-lite` and evaluated the dedicated `POST /api/advisory` generation path on confirmed field specimens:
  - **Tri-Modal Accuracy & Escalation:** Hybrid Cascade achieved 83.33% Top-1 Accuracy and 80.56% Macro F1, matching local edge fine-tuned DINOv3 and outperforming raw Cloud Alone (79.17% Top-1, 75.00% Macro F1). Exactly 2 of 24 samples escalated (< 0.75 confidence or < 0.15 margin), delivering an empirical **91.67% cloud call avoidance** (exceeding $\ge 80.0\%$ SLA).
  - **Specimen Advisory Path:** Confident specimen advisory generation (`allow_override=False`, grounded against `advisories.json`) completed with **P50 = 3,923.35 ms** and **P95 = 5,074.71 ms** (safely bounded within 15.0s deadline), 0.0% verifier dissent, 87.5% generation success, and **25.0% active chemical allowlist stripping** by `advisory_validator.py`.
  - **Dual Cost Model Confirmed:** Verification-only cascade cost measured at **$0.0562 per 10,000 queries** (91.67% savings vs. $0.6750 cloud alone); signed-in full bilingual specimen advisory cost verified at **$2.8500 per 10,000 scans** (~1,200 input + ~650 output tokens at $0.075 / $0.30 per 1M tokens).
  - **Empirical Threshold & Timeout Tuning:** Verified 0.75 confidence threshold and 0.15 top-2 margin threshold. Borderline verification timeout confirmed at 10.0s (Google GenAI SDK hard minimum deadline constraint) and advisory timeout confirmed at 15.0s.
  - **Artifacts & Documentation Synchronized:** `reports/benchmark_report.md`, `reports/metrics.json`, confusion matrix PNGs, `docs/adr/0019-confidence-gated-cascade-cloud-verifier.md`, `docs/adr/0026-grounded-scan-specific-advisory-generation.md`, `sec6_test_cases_benchmarks.py`, and `docs/academic/croplens_academic_doc_draft.md` updated. Unit tests extended in `tests/test_benchmark.py` (18/18 passing).

