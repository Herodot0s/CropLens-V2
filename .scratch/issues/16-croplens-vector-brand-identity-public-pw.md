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
- [ ] `web/public/manifest.json` created with PWA specifications (standalone display mode, name "CropLens", theme color `#15803d`, background `#f8faf9`).
- [ ] Public brand icon assets generated: `favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`.
- [ ] `web/src/components/navbar.tsx` updated with custom CropLens vector brand logo component, replacing generic placeholder icons.
- [ ] `web/src/app/layout.tsx` metadata updated to reference the manifest, apple touch icon, and favicons.
- [ ] PWA manifest and icons are accessible over HTTP and valid under standard JSON inspection.

## 进度

Status: ready-for-agent
Blocked by: #15
Labels: ready-for-agent

## Comments


## Answer

