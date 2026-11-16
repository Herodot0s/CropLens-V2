<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-interactive-herbarium-preview-and-palette-discipline -->
<!-- DSH-CREATED: 2026-11-13T12:48:00.000Z -->
# 04: Opaque Photography Captions & Redwood Botanical Palette Reconciliation

**What to build:** Replace all off-palette `emerald-*`, `rose-*`, `purple-*`, `amber-*`, `#E8F3EC`, and `#144222` classes in `SupportedCropsRoster.tsx` with Redwood Botanical neutral hairline tokens. Replace `backdrop-blur-xs` and translucent overlays in `PhotographyDirectives.tsx` with opaque solid `bg-canvas border-t border-hairline` surfaces. Conditionally apply `aria-roledescription="carousel"` and `aria-roledescription="slide"` strictly at mobile viewports (`< 768px`).

**Blocked by:** 01, 03

**Status:** resolved

- [x] Replace `bg-canvas/95 backdrop-blur-xs` overlays in `PhotographyDirectives.tsx` with opaque solid `bg-canvas border-t border-hairline` bottom bars and neutral hairline tokens.
- [x] Replace all `emerald-*`, `rose-*`, `purple-*`, `amber-*`, `#E8F3EC`, and `#144222` classes in `SupportedCropsRoster.tsx` with Redwood Botanical neutral hairline tokens.
- [x] Conditionally emit `aria-roledescription="carousel"` and `aria-roledescription="slide"` only on mobile viewports (`< 768px`) across carousel bands.
