<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: mobile-ergonomics-and-plain-language-farmer-ux/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: mobile-ergonomics-farmer-ux-ticket-03 -->
<!-- DSH-CREATED: 2026-11-19T08:00:00.000Z -->
# 03: Unified Single-Card Camera-First Intake on `/scan`

**Parent:** `mobile-ergonomics-and-plain-language-farmer-ux/spec.md`

**What to build:**
- `web/src/app/scan/page.tsx`:
  - Remove `"DINOv3 Engine Ready"` / `"Inspection Complete"` status badges and `"Foliar Diagnostic Workstation"` header jargon; use plain `"Scan a Leaf"` copy.
  - Merge `CropSelectorCard` and `ViewfinderConsole` into one cohesive above-the-fold card inside `#capture-triage` (`embedded` flat sub-sections without nested card borders).
  - Wire `handleCropChange` so tapping `Tomato`, `Eggplant`, or `Okra` after staging/capturing a photo immediately runs `executeDiagnosis(crop)`.
- `web/src/app/scan/_components/CropSelectorCard.tsx`:
  - Render the 3 crop choices (`tomato`, `eggplant`, `okra`) in a single-row `grid-cols-3` bar with `min-h-[48px]` touch targets and remove scientific Latin binomial subtitles.
  - Remove `"STEP 01"` / `"Taxonomic Filter"` telemetry headers and highlight the inline crop selection prompt when `hasStagedImage` is true and `!selectedCrop`.
- `web/src/app/scan/_components/ViewfinderConsole.tsx`:
  - Remove `"STEP 02"` / `"Optical Alignment"` headers when embedded so Camera and Gallery triggers sit immediately above the fold.
  - Keep `"Open Camera"` and `"Upload from Gallery"` buttons and file/camera inputs always enabled when `!loading`, even when `selectedCrop === null`, staging and previewing photos captured before crop selection.
  - Replace `"DINOv3"` cold-start wait wording with plain farmer language.
- Update `web/src/__tests__/mandatory-crop-selection.test.tsx`, `web/src/__tests__/scan-crop-submission.test.tsx`, `web/src/__tests__/scan-results-layout.test.tsx`, and `tests/test_scan_flow_reticle.py`.

**Blocked by:** Ticket 01 (`i18n.ts` dictionary updates)

**Status:** done

- [x] `/scan` removes `"DINOv3 Engine Ready"` and `"Foliar Diagnostic Workstation"` telemetry clutter.
- [x] `CropSelectorCard` and `ViewfinderConsole` merge into a single above-the-fold card with `grid-cols-3` crop pills (`min-h-[48px]`, no Latin subtitles).
- [x] Camera & Gallery controls remain enabled before crop selection; staging a photo prompts crop selection and tapping a crop pill triggers diagnosis immediately.
- [x] Scan Vitest and Pytest contract suites pass.
