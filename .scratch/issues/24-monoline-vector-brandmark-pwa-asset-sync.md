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

- 进度：100%（2026-10-31T06:10:57+08:00）：Monoline vector brandmark and PWA asset synchronization complete and verified
- 进度：10%（2026-10-31T05:53:21+08:00）：Starting implementation of monoline vector brandmark and PWA asset sync

Status: resolved
Assignees: lead, UI Designer
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-30T22:10:57.627Z
### Ticket #24 Implementation Completed

1. **Purged Skeuomorphism & "AI Slop"**:
   - Removed all 8-blade shutter polygons, multi-stop radial and linear gradients, drop shadow filters (`feDropShadow`), and fake optical flare circles from `web/src/components/brand-logo.tsx`.
   - Replaced with pure monoline vector paths (`fill="none"`, `strokeWidth: 2.5px`, `strokeLinecap="round"`, `strokeLinejoin="round"`).

2. **Interlocking Monoline Brandmark**:
   - Engineered balanced vector geometry in `0 0 48 48` coordinates:
     - Optical lens aperture ring (`r=17`, `#4ade80` mint).
     - Viewfinder reticle horizontal alignment ticks (`#4ade80`).
     - Optical lens center focal ring (`r=7.5`, `#4ade80`).
     - Foliar leaf contour, central midrib, and lateral diagnostic veins (`#16a34a` canonical botanical emerald).
     - Optional dark baseline squircle badge container (`#09130d` with `#16a34a` outline).

3. **Exported Components & Size Variants**:
   - `CropLensLogo`: supports size variants `'sm'` (24px), `'md'` (36px), `'lg'` (48px), numeric pixels, and string CSS units. Supports `variant="badge"` and `variant="mark"`.
   - `BrandLogo`: pairs the vector brandmark with clean sans typography ("Crop" in foreground, "Lens" in `#16a34a` emerald) with size variants `'sm'`, `'md'`, `'lg'`.
   - Maintained full backwards compatibility across all call sites (`navbar.tsx`, `prescription-card-dialog.tsx`).

4. **PWA Manifest & Theme Alignment**:
   - Updated `web/public/manifest.json` with `theme_color: "#16a34a"` and `background_color: "#09130d"`.
   - Updated `web/src/app/layout.tsx` with `themeColor: "#16a34a"`.

5. **Synchronized Public PWA Assets**:
   - Generated `web/public/favicon.svg` with pure vector paths and `#09130d` background.
   - Generated `web/public/favicon.ico` (multi-resolution 16x16, 32x32, 48x48, 64x64).
   - Generated `web/public/apple-touch-icon.png` (180x180).
   - Generated `web/public/icon-192.png` (192x192 maskable).
   - Generated `web/public/icon-512.png` (512x512 maskable).
   - Verified valid PNG (`\x89PNG\r\n\x1a\n`), ICO (`\x00\x00\x01\x00`), and SVG headers.

6. **Automated Verification**:
   - Added `TestBrandMarkAndPwaAssetContract` to `tests/test_web_pwa_arkui.py`.
   - All 31 contract tests in `test_web_pwa_arkui.py` passed (100%).
   - All 8 PWA tests in `test_pwa.py` passed (100%).
   - Next.js production build (`npm run build`) compiled successfully with zero type or lint errors.


## Answer

