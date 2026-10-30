<!-- DSH-IDEMPOTENCY-KEY: deck-e8ca521e-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:53:55.128Z -->
# CropLens Vector Brand Identity, Public PWA Asset Suite & Manifest

## Parent
#14

## What to build
Establish the custom vector visual identity for CropLens merging a foliar leaf blade with an optical camera aperture ring and diagnostic reticle. Generate the complete public PWA asset suite under `web/public/` (`favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.json`), configure standalone display with `#15803d` theme color, and integrate the brand logo into `web/src/components/navbar.tsx` and `web/src/app/layout.tsx`.

## Acceptance criteria
- [x] `web/public/manifest.json` created with PWA specifications (standalone display mode, name "CropLens", theme color `#15803d`, background `#f8faf9`).
- [x] Public brand icon assets generated: `favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`.
- [x] `web/src/components/navbar.tsx` updated with custom CropLens vector brand logo component, replacing generic placeholder icons.
- [x] `web/src/app/layout.tsx` metadata updated to reference the manifest, apple touch icon, and favicons.
- [x] PWA manifest and icons are accessible over HTTP and valid under standard JSON inspection.

## 进度

- 进度：100%（2026-10-31T01:46:43+08:00）：Completed vector brand identity, PWA assets, manifest, logo component, navbar, and build verification.

Status: resolved
Blocked by: #15
Labels: ready-for-agent

## Comments


### local — 2026-10-30T17:46:43.909Z
Ticket #16 completed successfully:
1. `web/public/`: Created public directory.
2. `web/public/favicon.svg`: Designed sharp botanical green (#15803d, #22c55e) vector brand mark merging a foliar leaf blade with an 8-blade camera aperture iris ring, reticle crosshairs, and viewfinder corner brackets.
3. `web/public/`: Generated valid icon suite including `favicon.svg`, `favicon.ico` (multi-resolution 16/32/48/64), `icon-192.png` (192x192), `icon-512.png` (512x512), and `apple-touch-icon.png` (180x180) via high-precision antialiased PIL rasterizer (`web/scripts/build-brand-assets.py`).
4. `web/public/manifest.json`: Created standard PWA manifest with standalone display, name "CropLens - QCU Urban Farming Foliar Diagnostic", short_name "CropLens", theme color #15803d, background #f8faf9, and icon references. Verified with JSON.parse.
5. `web/src/components/brand-logo.tsx`: Created reusable, accessible `CropLensLogo` React vector component supporting badge and mark variants.
6. `web/src/components/navbar.tsx`: Integrated `CropLensLogo` replacing the generic placeholder Sprout icon.
7. `web/src/app/layout.tsx`: Updated metadata and viewport with manifest, themeColor (#15803d), and icon links.
8. Verification: Verified `npm run build` and `node -e "JSON.parse(fs.readFileSync('web/public/manifest.json'))"` with 0 errors.


## Answer

