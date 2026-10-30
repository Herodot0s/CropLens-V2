<!-- DSH-IDEMPOTENCY-KEY: deck-52a2c321-5977988 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 23 -->
<!-- created: 2026-10-30T21:41:02.131Z -->
# Monoline Vector Brandmark & PWA Asset Synchronization

## Parent

Spec #23: Strand-Inspired Diagnostic Command Center, Monoline Brand Identity, and Foliar Saliency Visualization

## What to build

Completely purge the legacy skeuomorphic 8-blade camera shutter badge with multi-stop gradients and drop shadows ("AI slop") from `web/src/components/brand-logo.tsx`. Replace it with an ultra-clean, monoline geometric vector mark featuring an interlocking foliar leaf contour and an optical lens aperture focal arc rendered with pure SVG paths (`stroke-width: 2.5px`, `stroke-linecap: round`, `stroke-linejoin: round`) in canonical botanical emerald (`#16a34a`) and mint (`#4ade80`). 

Synchronize this new minimalist visual identity across all public PWA assets (`web/public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`), ensuring proper maskable safe zones and clean contrast under both dark baseline and light backgrounds. Update `web/public/manifest.json` with theme color `#16a34a` and background color `#09130d`.

## Acceptance criteria

- [ ] `web/src/components/brand-logo.tsx` renders the new monoline vector identity with no multi-stop radial gradients, fake optical flare circles, or 8-blade camera shutter polygons.
- [ ] The brandmark renders cleanly across all size variants (`sm`, `md`, `lg`) and is paired with clean sans typography ("Crop" in foreground, "Lens" in emerald `#16a34a`).
- [ ] All public icon assets (`web/public/favicon.svg`, `web/public/favicon.ico`, `web/public/apple-touch-icon.png`, `web/public/icon-192.png`, `web/public/icon-512.png`) are physically generated and verified with valid file signatures.
- [ ] `web/public/manifest.json` specifies `#16a34a` for `theme_color` and `#09130d` for `background_color`.
- [ ] Visual verification confirms zero "AI-slop" artifacts in the browser navbar, tab favicon, and mobile home-screen icon.

## Blocked by

None (can start immediately).

## 进度

Status: ready-for-agent
Blocked by:
Labels: ready-for-agent

## Comments


## Answer

