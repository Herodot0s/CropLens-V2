<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-scan-route-component-modularization -->
<!-- DSH-CREATED: 2026-11-05T05:08:04.599Z -->
# 03: Scan Route Co-located Component Architecture Modularization

**What to build:** Deconstruct monolithic `web/src/app/scan/page.tsx` (1,450 lines) into dedicated, co-located sub-components inside `web/src/app/scan/_components/` while strictly preserving camera stream lifecycle, Ark UI state primitives, responsive desktop split-plane / mobile bottom sheet architecture, and DOM contract selectors:

**Blocked by:** 01 (Dev Acceleration and Build Concurrency Optimization)

**Status:** resolved

- [x] Extract sub-components into `web/src/app/scan/_components/` with clean TypeScript interface contracts.
- [x] Preserve camera stream acquisition, cleanup, and canvas snapshot capture without memory leaks.
- [x] Maintain Ark UI Dialog and Sheet accessibility attributes and trigger semantics.
- [x] Verify `web/src/app/scan/page.tsx` renders identically in desktop split-plane and mobile bottom sheet viewports.

- `CropSelectorCard`: Ark UI SegmentGroup allowing the farmer to pin or auto-detect target crop species.
- `ViewfinderConsole`: Foliar reticle HUD, camera streaming lifecycle, file input staging, and LeafSpecimenPreview integration.
- `DiagnosisWorkstation`: Confirmed sole diagnosis card, confidence score, Linnaean taxonomic details, and PrescriptionCardDialog trigger.
- `DifferentialList`: Secondary candidate hypotheses, margin verifications, and candidate expansion.
- `SymptomMatrixSection`: Physical botanical symptom contrast matrix comparing morphological markers (lesion size, concentric rings, chlorotic halo).
- `OodWarningDialog`: Self-contained Ark UI dialog presenting structured recapture checklist upon out-of-distribution rejection.
- `MobileOutcomesSheet`: Ark UI fluid bottom sheet providing touch-optimized access to diagnosis and remediation on mobile viewports.
Transform `web/src/app/scan/page.tsx` into a lean state orchestrator under 300 lines.

## Comments

### local — 2026-11-05T06:46:06.993Z
Completed Ticket 03: Deconstructed monolithic scan page into CropSelectorCard, ViewfinderConsole, DiagnosisWorkstation, DifferentialList, SymptomMatrixSection, OodWarningDialog, and MobileOutcomesSheet in web/src/app/scan/_components/. Preserved camera stream lifecycle with track cleanup, Ark UI primitives, desktop split-plane and mobile bottom-sheet architecture. Reduced web/src/app/scan/page.tsx to 289 lines. Added read_scan_page_composite_source() to tests/test_web_pwa_arkui.py. All 271 test suite tests and Next.js build pass cleanly.

### local — 2026-11-05T06:46:07.051Z
Modularized monolithic scan page into 7 co-located components in web/src/app/scan/_components/, reduced page.tsx to 289 lines, verified all contract tests and full test suite pass cleanly (271/271 tests passing), and verified Next.js production build compiles successfully.




## 进度
