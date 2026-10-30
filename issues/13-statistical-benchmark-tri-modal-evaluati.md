<!-- DSH-IDEMPOTENCY-KEY: deck-d075de5e-5977815 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 08 -->
<!-- created: 2026-10-30T07:16:10.938Z -->
# Statistical Benchmark & Tri-Modal Evaluation Suite


## 维护者原话

出处：本会话 (2026-10-30)
> Ticket 5: Statistical Benchmark & Tri-Modal Evaluation Suite

## Parent
#08

## What to build
Build a tri-modal evaluation and statistical benchmarking harness:
- Create benchmark_cascade.py evaluating the 6,461 held-out test images across three operational configurations:
  1) Baseline Local-Only (DINOv3 ViT-B/16 at 512x512)
  2) Gemini-Only Multimodal LLM
  3) Confidence-Gated Cascade Verifier
- Measure Overall Accuracy, Macro F1, Minority-5 F1, Tomato Bacterial Spot vs Septoria error rate, P95 latency (ms), and Cloud API call reduction percentage (target: >= 80% calls avoided).
- Output comprehensive comparative metrics to metrics.json and generate an auditable markdown evaluation summary.

## Acceptance criteria
- [x] Evaluates all three modes on the 6,461 clean test images (or offline deterministic test split).
- [x] Measures accuracy, Macro F1, Minority-5 F1, and latency across each mode.
- [x] Proves >= 80% cloud API call reduction in cascade mode compared to cloud-only.
- [x] Confirms Macro F1 improvement over baseline 84.61%.
- [x] Writes structured results to metrics.json.

## Blocked by
#10, #11, #12

## 进度

- 进度：100%（2026-10-30T16:57:16+08:00）：Implemented benchmark_cascade.py, tests/test_benchmark.py, generated metrics and report

Status: resolved
Blocked by: #10, #11, #12
Labels: ready-for-agent

## Comments


### local — 2026-10-30T08:57:16.807Z
### Ticket 13 Completion Summary: Statistical Benchmark & Tri-Modal Evaluation Suite

1. **Created `benchmark_cascade.py`**:
   - Implements evaluation across all 3 operational paradigms:
     1. Local Edge DINOv3 alone (0% cloud)
     2. Cloud Alone (Gemini Flash-Lite / Verifier alone, 100% cloud)
     3. Hybrid Confidence-Gated Cascade (Local + Gating at 0.75 + Cloud Verifier)
   - Computes:
     - Top-1 Accuracy, Macro F1, Recall Floor across 24 classes (using `compute_metrics_from_confusion_matrix` from `evaluate.py`)
     - Minority-5 F1
     - Tomato Bacterial Spot vs Septoria Leaf Spot confusion error rate
     - Cloud Call Fraction (% escalated) and Cloud API calls avoided (% >= 80% SLA)
     - Mean and P95 latency per query (ms)
     - Estimated API cost per 10,000 queries based on Gemini 2.0 Flash-Lite official token pricing ($0.075 / 1M input, $0.30 / 1M output)
   - CLI flags supported: `--manifest`, `--split`, `--artifact`, `--advisories`, `--max-samples`, `--max-samples-per-class`, `--device`, `--output-json`, `--output-dir`, `--output-md`, `--verifier`, `--mock-mode`, `--mock-delay`, `--cascade-threshold`, `--ood-threshold`, `--paradigms`, `--gemini-model`, `--gemini-api-key`, `--crop-context`, `--no-optimize`.
   - Saves results into `metrics.json` (embedding `tri_modal_benchmark` and maintaining backward-compatible top-level keys), renders confusion matrix PNGs (`confusion_matrix_local_edge.png`, `confusion_matrix_cloud_alone.png`, `confusion_matrix_hybrid_cascade.png`, `confusion_matrix.png`), and generates `benchmark_report.md`.

2. **Created `tests/test_benchmark.py`**:
   - 12 comprehensive, deterministic offline unit tests using `MockVisionVerifier` with 0 network calls.
   - Tested pricing math, class taxonomy resolution, percentile calculations, Minority-5 F1, Bacterial Spot vs Septoria error rate, latency measurement, artifact persistence, and CLI dry-run.
   - All 12 unit tests pass in ~2 seconds.
   - Full test suite (86 items) passes with 100% success rate (85 passed, 1 skipped for unauthenticated network test).


## Answer
Implemented Statistical Benchmark & Tri-Modal Evaluation Suite with metrics computation, CLI harness, report export, and offline tests.
