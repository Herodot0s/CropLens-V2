<!-- DSH-IDEMPOTENCY-KEY: deck-ded88ff1-5977988 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 23 -->
<!-- created: 2026-10-30T21:41:09.011Z -->
# Strand-Style Diagnostic Command Center & Field Leaf Demo Tray

## Parent

Spec #23: Strand-Inspired Diagnostic Command Center, Monoline Brand Identity, and Foliar Saliency Visualization

## What to build

Re-architect the homepage (`web/src/app/page.tsx`) into a high-density, Strand-inspired **Diagnostic Command Center**. 

Replace standard marketing copy with an authoritative technical headline (*"The Foliar Diagnostic Layer for Urban Agriculture"*), an institutional badge (`Quezon City University ⁝ Urban Farming Initiative`), and a prominent **3-Step Botanical Value Ribbon**:
1. `1. Optical Alignment`: Elliptical reticle framing a single leaf blade.
2. `2. DINOv3 ViT-B Representation`: 512x512 resolution with Sub-Center ArcMargin metric projection.
3. `3. Phased IPM Remediation`: Tiered Cultural, Organic, and DA-registered Chemical controls.

Introduce a central interactive diagnostic card supporting drag-and-drop file upload, direct camera invocation, and a **One-Click Field Leaf Demo Tray** featuring 3 bundled samples in `web/public/samples/`:
- `[Tomato Bacterial Spot]` (`Solanum lycopersicum` with halo lesions)
- `[Tomato Septoria Leaf Spot]` (`Solanum lycopersicum` with dark concentric rings)
- `[Eggplant Phytophthora Blight]` (`Solanum melongena` with water-soaked margins)

Clicking any sample chip immediately triggers an instant, zero-friction diagnostic demonstration with pre-packaged telemetry, routing the user into the complete diagnostic workstation without requiring external leaf photos.

## Acceptance criteria

- [ ] `web/src/app/page.tsx` renders the Strand-inspired dark technical command center layout with the institutional badge and botanical value ribbon.
- [ ] Central console card features an active drag-and-drop dropzone and direct camera viewfinder trigger.
- [ ] 3 field sample leaf images and matching diagnostic telemetry manifests are packaged under `web/public/samples/`.
- [ ] Clicking any demo sample chip instantly populates the diagnostic session with pre-computed telemetry and routes seamlessly into the workstation.
- [ ] The command center seamlessly supports zero-reload bilingual switching (English/Tagalog).

## Blocked by

- Spec-Ticket #24: Monoline Vector Brandmark & PWA Asset Synchronization

## 进度

- 进度：100%（2026-10-31T06:24:25+08:00）：Completed Strand command center layout, demo tray, sample packaging, and contract tests
- 进度：10%（2026-10-31T06:11:48+08:00）：Starting implementation of command center layout and demo tray

Status: resolved
Assignees: lead, Frontend Developer
Blocked by: #24
Labels: ready-for-agent

## Comments


### local — 2026-10-30T22:24:25.660Z
Implemented and verified Ticket #25: Strand-Style Diagnostic Command Center & Field Leaf Demo Tray:
1. Re-architected `web/src/app/page.tsx` with dark technical Strand-inspired layout, institutional badge ("Quezon City University ⁝ Urban Farming Initiative"), authoritative headline ("The Foliar Diagnostic Layer for Urban Agriculture"), and 3-Step Botanical Value Ribbon (Optical Alignment, DINOv3 ViT-B Representation, Phased IPM Remediation).
2. Added interactive console card with drag-and-drop dropzone, live camera trigger, and One-Click Field Leaf Demo Tray.
3. Packaged 3 high-resolution field leaf specimen images and diagnostic telemetry manifests in `web/public/samples/` (Tomato Bacterial Spot, Tomato Septoria Leaf Spot, Eggplant Phytophthora Blight) with top-3 differential diagnoses, Sub-Center ArcMargin Delta Theta (>0.25 rad High Separation tier), and Phased IPM remediation.
4. Created `web/src/lib/demo-samples.ts` and integrated `sessionStorage` ('croplens_demo_session') loading and reset in `web/src/app/scan/page.tsx`.
5. Added zero-reload bilingual English and Tagalog localization with 100% key parity in `web/src/lib/i18n.ts`.
6. Expanded contract test suite in `tests/test_web_pwa_arkui.py` with `TestStrandCommandCenterAndDemoTrayContract`, passing all 35 tests. Verified Next.js static production build via `npm run build`.


## Answer

