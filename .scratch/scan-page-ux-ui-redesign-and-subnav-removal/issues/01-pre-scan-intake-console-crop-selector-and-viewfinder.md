<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-pre-scan-intake-console-crop-selector-and-viewfinder -->
<!-- DSH-CREATED: 2026-11-09T08:51:00.000Z -->
# 01: Pre-Scan Intake Console Redesign (Taxonomic Crop Selector, Framing Checklist & Viewfinder Capture Ergonomics)

**What to build:** Redesign the pre-scan intake console components (`CropSelectorCard` and `ViewfinderConsole`) on the Foliar Leaf Scanner page with `STEP 01` and `STEP 02` monospace badges, non-redundant italicized Georgia serif Linnaean scientific binomials (`All Supported Crops`, `Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`) in place of duplicate vernacular sub-labels, high-contrast Action Charcoal (`#2a2e2a`) active crop tiles and primary capture actions, an inline 3-pill foliar framing reminder (`1 Single Leaf`, `Natural Daylight`, `Fill 70–80% Frame`), a tactile dashed gallery upload dropzone, and a compact one-click demo specimen bar.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `CropSelectorCard` renders a `STEP 01` monospace badge, a Georgia serif / bold step heading (`Step 1: Select Target Crop`), and non-redundant italicized Georgia serif taxonomic subtitles (`All Supported Crops`, `Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`) instead of duplicate `Kamatis`, `Talong`, and `Lady's Finger` sub-labels.
- [x] Checked `SegmentGroup` crop items in `CropSelectorCard` highlight in high-contrast Action Charcoal (`#2a2e2a`) with crisp white text and an active status indicator rather than bright saturated green, maintaining `>=48px` touch targets (`field-touch-target min-h-[48px]`) and `shadow-none`.
- [x] `ViewfinderConsole` renders a `STEP 02` monospace badge, step title (`Step 2: Foliar Leaf Inspection Viewfinder`), camera instruction subtitle, and an inline 3-pill foliar framing reminder (`1 Single Leaf`, `Natural Daylight`, `Fill 70–80% Frame`).
- [x] In initial capture mode (Mode C), `Open Camera Viewfinder` is styled as a high-contrast Action Charcoal card (`bg-[#2a2e2a] hover:bg-[#3e443e] text-white`) and `Upload from Gallery` is styled as a tactile dashed dropzone (`border-2 border-dashed border-field-border bg-canvas-soft hover:bg-canvas-tint`), accompanied by a compact quick-sample voucher bar when `onLoadDemoSpecimen` or `onLoadDemoFallback` is provided.
- [x] Action buttons across live video (Mode A: `Snap Photo`), staged image preview (Mode B: `Diagnose Leaf`), and backend error fallback (`data-testid="load-demo-fallback-button"`) use Action Charcoal (`#2a2e2a`) with `min-h-[48px]` touch targets and `shadow-none`.
- [x] Automated contract tests in `tests/test_scan_flow_reticle.py` and `tests/test_web_pwa_arkui.py` pass with new assertions covering the redesigned `CropSelectorCard` and `ViewfinderConsole`.

## Comments

### Resolution Summary
- **Taxonomic Crop Selector (`CropSelectorCard.tsx`)**: Added `STEP 01` monospace badge, Georgia serif step header, and italicized Georgia serif Linnaean binomials (`All Supported Crops`, `Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`), eliminating duplicate vernacular sub-labels (`Kamatis`, `Talong`, `Lady's Finger`).
- **Action Charcoal Active States**: Replaced bright green `bg-primary` checked states with high-contrast Action Charcoal (`data-[state=checked]:bg-[#2a2e2a] data-[state=checked]:border-[#2a2e2a] data-[state=checked]:text-white`) and an active `bg-accent-gold-soft` indicator dot.
- **Viewfinder Console & Framing Checklist (`ViewfinderConsole.tsx`)**: Added `STEP 02` monospace badge, inline 3-pill framing reminder (`1 Single Leaf`, `Natural Daylight`, `Fill 70–80% Frame`), Action Charcoal primary camera trigger (`bg-[#2a2e2a] hover:bg-[#3e443e]`), tactile dashed upload dropzone (`border-2 border-dashed`), and compact quick-demo specimen trigger bar (`data-testid="quick-demo-specimen-trigger"`).
- **Verification**: Verified via contract tests in `tests/test_scan_flow_reticle.py` (`a86edab5`, `903fe34e`).
