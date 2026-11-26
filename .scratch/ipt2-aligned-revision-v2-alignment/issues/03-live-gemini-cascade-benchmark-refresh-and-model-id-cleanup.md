<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Live Gemini 3.5 Flash-Lite Cascade Benchmark Refresh and Model ID Cleanup -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: ipt2-aligned-revision-v2-alignment/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: ipt2-alignment-ticket-03 -->
<!-- DSH-CREATED: 2026-11-26T03:32:00.000Z -->

# 03: Live Gemini 3.5 Flash-Lite Cascade Benchmark Refresh & Model ID Cleanup

**Parent:** [spec.md](../spec.md)

**What to build:** Eliminate stale mock cascade telemetry and pre-retrain model drift so the repository reports and documentation share one verified truth against the promoted `99.21%` Colab L4 `Inference Artifact`:
- Replace all stale `"gemini-4-hydrogen"` model identifiers across the cascade benchmark tool and verifier contract tests with `gemini-3.5-flash-lite`.
- Run a fresh live `gemini-3.5-flash-lite` `Confidence-Gated Cascade` and `Specimen Advisory` evaluation on local RTX 3070 CUDA against the promoted `99.21%` Colab L4 `Inference Artifact`.
- Refresh the saved metrics report artifacts (JSON and markdown benchmark summary) with the new live Gemini cascade and advisory telemetry — preserving the intact `99.21%` Colab L4 `Model Acceptance Gate` metrics block — and synchronize ADRs `0019` and `0026` to match the refreshed live accuracy, cloud call avoidance, `P50`/`P95` latencies, validator sanitization rate, and 10k-scan cost projections.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Zero stale `"gemini-4-hydrogen"` strings remain in cascade benchmark tooling or verifier test modules
- [ ] Live `gemini-3.5-flash-lite` cascade and `Specimen Advisory` evaluation completes cleanly on local CUDA against the promoted `99.21%` Colab L4 `Inference Artifact`
- [ ] Saved metrics JSON and markdown benchmark report reflect the fresh live Gemini cascade & advisory telemetry alongside the intact `99.21%` Colab L4 `Model Acceptance Gate` block (no leftover mock verifier block)
- [ ] ADRs `0019` and `0026` match the refreshed live numbers, and the Pytest suite passes cleanly
