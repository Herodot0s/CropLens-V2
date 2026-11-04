<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-mobile-thumb-dock -->
<!-- DSH-CREATED: 2026-11-04T13:57:20.821Z -->
# 05: Thumb-Zone Sticky Bottom Dock and Camera-First Mobile Shutter Fold

**What to build:** Optimize mobile navigation and field photography ergonomics for single-handed plot scouting: replace the desktop floating pill navbar with a sticky, thumb-zone bottom navigation bar on mobile viewports (<768px) featuring four dedicated tabs (Home, Scan, History, Guide), where Guide triggers a smooth scroll directly to Photography Directives; elevate "Open Field Camera" to a prominent 56px-tall full-width primary shutter button on mobile screens; and condense the dropzone into a compact secondary link below it.

**Blocked by:** 02 (Unified Diagnostic Intake Console, Crop Scope Badges, and Instant Sample Trigger Bar), 04 (Sunlight-Ready Contrast Calibration and Mobile Horizontal Swipe Carousels)

**Status:** resolved

- [x] Desktop floating pill navbar hidden or streamlined on mobile viewports (<768px).
- [x] Persistent sticky bottom navigation dock renders with 4 primary tabs: Home, Scan, History, Guide, styled with safe area padding (`pb-safe`).
- [x] Tapping the "Guide" tab smoothly scrolls the viewport to the Photography Directives section.
- [x] Tapping "Scan" focuses or triggers the intake camera input immediately.
- [x] "Open Field Camera" renders as a 56px-tall full-width primary button on mobile above the fold, with file upload presented as a compact secondary target.
- [x] Automated UI and responsive contract tests verify bottom dock presence, tab navigation behaviors, and 56px shutter button dimensions.

## Comments

### local — 2026-11-04T15:26:46.522Z
Implemented thumb-zone sticky 4-tab bottom dock (Home, Scan, History, Guide), camera-first 56px mobile shutter button, and comprehensive responsive contract tests.







## 进度

- 进度：100%（2026-11-04T23:26:46+08:00）：Thumb-zone sticky 4-tab bottom dock, camera-first mobile shutter fold (56px), and responsive contract tests implemented
