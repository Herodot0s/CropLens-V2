<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-masthead-wordmark-dock-and-layout-reconciliation -->
<!-- DSH-CREATED: 2026-11-13T12:48:00.000Z -->
# 02: Canopy Forest Masthead Polish, Wordmark SVG Fix, Mobile Dock & Institutional Footer

**What to build:** Polish `web/src/components/navbar.tsx` while retaining the Canopy Forest (`#144222`) floating pill navbar (`max-w-[1140px]`, `rounded-full`) and Buttercup Gold (`#fef08a`) `SCAN` CTA with zero language switcher per ADR-0025: remove inline colored `boxShadow` glows from desktop pill and mobile drawer, use `shadow-none`, change mobile drawer radius to `rounded-xl` and border to `border-white/15`, raise sub-12px badges/labels to `text-xs`, and remove `tracking-*` classes. In `web/src/components/brand-logo.tsx`, omit `width="auto"` on `CropLensWordmark` `<svg>` and remove `tracking-tight`. In `web/src/components/bottom-action-dock.tsx`, raise all sub-12px labels (`Home`, `Scan`, `History`, `Classes`, `Soon`) to `text-xs` and remove `tracking-*`. In `web/src/app/layout.tsx`, update `viewport.themeColor` to `#15803d`, `<main>` padding to `pb-24 md:pb-0`, and expand `<footer>` to a structured `min-h-[105px]` `1140px`-aligned QCU institutional footer.

**Blocked by:** 01

**Status:** resolved

- [x] Remove inline `boxShadow` styles in `web/src/components/navbar.tsx`; change mobile menu radius to `rounded-xl` and border to `border-white/15`; enforce `text-xs` floor and zero `tracking-*`.
- [x] Omit `width="auto"` on `CropLensWordmark` `<svg>` in `web/src/components/brand-logo.tsx`.
- [x] Raise all sub-12px labels to `text-xs` and remove `tracking-*` in `web/src/components/bottom-action-dock.tsx`.
- [x] Update `themeColor: "#15803d"`, `pb-24 md:pb-0`, and structured `min-h-[105px]` QCU institutional footer in `web/src/app/layout.tsx`.
