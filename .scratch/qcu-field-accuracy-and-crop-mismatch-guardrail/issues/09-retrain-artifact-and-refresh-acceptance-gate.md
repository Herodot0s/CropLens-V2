<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-09-retrain-artifact-and-refresh-acceptance-gate -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 09: Retrain Local Inference Artifact & Refresh Model Acceptance Gate Reports

**What to build:** With the field-optical training pipeline, Foreground Leaf Isolation views, and calibrated cascade in place, the agent autonomously runs full-capacity DINOv3 training and export on the local CUDA GPU (RTX 3070), regenerates the `croplens_dinov3_vitb16_512.pt` Inference Artifact, refreshes the Model Acceptance Gate metrics, confusion matrices, and tri-modal cascade benchmark report under `reports/`, and decides on its own whether to promote the new artifact using the objective rule below. No human intervention is required: the GPU is available at any time, so the agent launches training as a background task immediately once its blockers are done and continues when it completes.

**Autonomous promotion rule:**

1. Before training, back up the current Inference Artifact and the current `reports/` metrics as the baseline.
2. After training/export, evaluate **both** the baseline and the new artifact on the same full held-out test split (the previous `reports/metrics.json` used a capped 24-sample split, so it is not comparable on its own).
3. **Promote** the new artifact if its Macro F1 is ≥ the baseline's and its per-class recall floor is > 0 (no class at `0%` recall). Otherwise restore the baseline artifact, keep the new run's metrics as a separate report for reference, and record why in a ticket comment.
4. The ADR-0017 gates (Top-1 ≥ 0.95, Macro F1 ≥ 0.90, recall floor ≥ 0.80) are reported in `metrics.json` either way but do **not** block promotion.

**Blocked by:** 02: Foreground Leaf Isolation Diagnostic Views; 03: Calibrated Confidence-Gated Cascade & Complete Canonical Crop Condition Menu; 08: Field-Optical Foliar-Safe Augmentation & Full-Capacity Training Defaults

**Status:** ready-for-agent

- [ ] Baseline artifact and reports are backed up before training starts.
- [ ] Training runs unattended in the background with the new defaults (2 warmup + 8 fine-tune epochs) and export produces a new Inference Artifact that loads in the diagnostic engine.
- [ ] Baseline and new artifacts are both evaluated on the full held-out test split; `reports/metrics.json` and confusion matrix PNGs reflect the promoted artifact.
- [ ] The promotion decision follows the rule above and is recorded in a ticket comment with a baseline-vs-new comparison (Top-1, Macro F1, recall floor, and recall for Eggplant Aphids, Eggplant Leaf Wilt, Okra Alternaria Leaf Spot, Okra Downy Mildew).
- [ ] `reports/benchmark_report.md` is refreshed using the calibrated `logit_scale = 20.0` cascade.
- [ ] The full `pytest` suite passes against the promoted artifact.
