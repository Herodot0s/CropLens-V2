<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-04 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 04: Mobile (`390×844`) Layout Ergonomics, `?trigger=camera` Intent & `resetScan()`

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Update `web/src/app/scan/_components/CropSelectorCard.tsx` `SegmentGroup` layout to `grid-cols-1 sm:grid-cols-3`.
- Fix `web/src/app/scan/_components/ViewfinderConsole.tsx` capture tile buttons (`h-auto min-h-[124px] py-4 whitespace-normal text-center`) and `"One-Click Test →"` mobile wrapping (`whitespace-nowrap shrink-0`).
- Update `web/src/components/diagnostic-language-toggle.tsx` so `[EN]` / `[FIL]` buttons satisfy mobile touch target minimums (`min-h-[44px] min-w-[44px]`).
- Fix horizontal overflow at `390px` on `web/src/app/page.tsx` (`overflow-x-hidden`, `min-w-0`).
- In `web/src/app/scan/page.tsx`, preserve pending `?trigger=camera` intent until Step 1 crop selection completes (clearing it on capture/upload/demo/reset) and clear `selectedCrop` + `croplens_staged_image` + `croplens_selected_crop` inside `resetScan()`.
- Extend `web/src/__tests__/mandatory-crop-selection.test.tsx`.

**Blocked by:** None

**Status:** in-progress

- [ ] `CropSelectorCard` stacks cleanly on `390px` viewports (`grid-cols-1 sm:grid-cols-3`).
- [ ] `ViewfinderConsole` tiles and `"One-Click Test →"` render cleanly without clipping or awkward wrapping.
- [ ] `DiagnosticLanguageToggle` meets `>=44px` mobile touch target ergonomics.
- [ ] `?trigger=camera` launches camera once Step 1 crop is chosen; `resetScan()` clears `selectedCrop`.
