<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-visual-photography-directives-and-sample-output-preview -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 03: Visual "Show, Don't Tell" Photography Directives and Sample Output Preview

**What to build:** In `PhotographyDirectives.tsx`, replace verbose text-only green/red boxes with side-by-side visual comparison thumbnails featuring clear `✓ Good` (green) and `✕ Avoid` (red) badges and descriptive ARIA labels across Directive 1 (Single Leaf vs Canopy), Directive 2 (Natural Daylight vs Glare/Shadow), and Directive 3 (70–80% Frame vs Far/Blurry). In `HerbariumSpecimenTray.tsx`, demote specimen action buttons to secondary tonal buttons (`#E8F3EC` mint tint with dark botanical green text and border) and repurpose the section into a **Sample Output Preview** showing an authentic diagnosis preview (optical leaf alignment reticle, confirmed diagnosis badge e.g. `Tomato Bacterial Spot • 96.4% Confidence`, and DA-BAR organic IPM remediation excerpt).

**Blocked by:** Ticket 01 (container & layout foundation)

**Status:** resolved

- [x] `PhotographyDirectives.tsx` renders 3 directive cards with side-by-side visual comparison pairs with `✓ Good` and `✕ Avoid` badge overlays, descriptive `alt` text, and accessible ARIA attributes.
- [x] `HerbariumSpecimenTray.tsx` specimen action buttons use secondary tonal styling (`#E8F3EC` tint with dark green text and border) preventing competition with the primary upload workflow.
- [x] Specimen tray incorporates a live **Sample Output Preview** illustrating a completed diagnosis (leaf with optical reticle, confirmed disease badge, calibrated confidence score, and DA-BAR organic IPM remediation snippet).
- [x] `herbarium-specimen-tray.test.tsx` tests pass with updated assertions.

## Comments

### Resolution Summary
- **Visual Photography Directives (`web/src/app/_components/PhotographyDirectives.tsx`)**: Replaced text-heavy green/red boxes with side-by-side visual thumbnails (`✓ Good` emerald badge vs `✕ Avoid` rose badge) with descriptive `alt` text and ARIA attributes across all 3 directives. Expanded container to `max-w-[1140px] px-6 sm:px-8`.
- **Sample Output Preview & Secondary Tonal Buttons (`web/src/app/_components/HerbariumSpecimenTray.tsx`)**: Demoted specimen action buttons to secondary tonal styling (`bg-[#E8F3EC] text-[#144222] border border-emerald-200/80 hover:bg-emerald-100/60`, `min-h-[48px]`). Added live Sample Output Preview card showing Tomato Bacterial Spot specimen with active `FoliarReticle` overlay, confirmed diagnosis pill (`96.4% Confidence`), and DA-BAR organic IPM remediation snippet.
- **Verification**: Verified via `web/src/__tests__/herbarium-specimen-tray.test.tsx` (34/34 passing) and `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`.
