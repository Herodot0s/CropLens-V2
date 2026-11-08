<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-evaluation-benchmark-reports-consolidation -->
<!-- DSH-CREATED: 2026-11-08T07:42:42.000Z -->
# 03: Evaluation & Benchmark Artifact Consolidation into Reports Directory

**What to build:** Consolidate all local zero-dependency evaluation metrics, tri-modal Confidence-Gated Cascade benchmark reports, and confusion matrix PNG visualizations from the repository root into a dedicated `reports/` directory, and update the default output arguments in the evaluation and cascade benchmark CLI modules so newly generated reports land in `reports/` by default while keeping all evaluation and benchmark tests green.

**Blocked by:** 01: Workspace Cache Purge, Duplicate Tracker Removal, and Gitignore Hardening

**Status:** done

- [x] `metrics.json`, `benchmark_report.md`, and all four confusion matrix PNGs are moved from the repository root into `reports/`.
- [x] Default CLI and function output paths in the evaluation and cascade benchmark modules point to `reports/` (ensuring parent directory creation when writing artifacts).
- [x] Evaluation, TorchScript export, and tri-modal cascade benchmark test suites pass 100%.
