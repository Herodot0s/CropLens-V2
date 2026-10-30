<!-- DSH-IDEMPOTENCY-KEY: deck-9036fe6d-5977333 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 01 -->
<!-- created: 2026-10-28T15:06:48.928Z -->
# Foliar Diagnostic Engine with 3-View TTA, OOD Guardrail & Localized IPM Advisory

## What to build
Build the core diagnostic runtime engine (`diagnostic_engine.py` and `advisories.json`) that consumes the traced TorchScript artifact for field prediction.

The engine executes 3-view test-time augmentation (canonical scale, horizontal flip, slight zoom) averaged in cosine embedding space (ADR-0013) to eliminate orientation bias. It enforces a calibrated out-of-distribution rejection floor ($\tau_{\text{reject}} = 0.50$) to reject non-leaf or non-target images with actionable recapture guidance (ADR-0010). For recognized foliar conditions, it maps predictions to localized vernacular names (Tagalog/English) and three-tiered Integrated Pest Management (IPM) recommendations (cultural, organic, chemical) based on Philippine Department of Agriculture guidelines (ADR-0011).

## Acceptance criteria
- [ ] `diagnostic_engine.py` loads the compiled TorchScript artifact and runs 3-view TTA inference.
- [ ] Rejection floor detects out-of-distribution inputs (cosine similarity $< 0.50$), setting `is_ood: true` with standardized recapture instructions.
- [ ] `advisories.json` catalogs all 24 classes with Tagalog vernacular names and cultural, organic, and chemical IPM remediation protocols.
- [ ] Returns complete diagnostic payload matching the ADR-0011 schema.
- [ ] Unit tests verify TTA ensembling, OOD rejection triggering, and advisory lookup correctness.

## 进度

- 进度：100%（2026-10-28T23:43:21+08:00）：Foliar diagnostic engine with 3-view TTA, OOD guardrail, and IPM advisories completed and verified (uncommitted)

Status: resolved
Blocked by: #04
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:43:22.883Z
Completed Ticket #05. Implemented FoliarDiagnosticEngine in diagnostic_engine.py consuming croplens_dinov3_vitb16_512.pt. Implemented 3-view Test-Time Augmentation (canonical resize, horizontal flip, mild central zoom) averaged in cosine embedding space per ADR-0013. Integrated calibrated Out-of-Distribution rejection floor (tau = 0.50) with standardized recapture guidance per ADR-0010. Authored comprehensive advisories.json covering all 24 classes with bilingual vernacular Tagalog/English names and tiered cultural, organic, and chemical IPM remediation protocols per ADR-0011. Unit tests in tests/test_diagnostic_engine.py all pass. Fallback mode: uncommitted.


## Answer

