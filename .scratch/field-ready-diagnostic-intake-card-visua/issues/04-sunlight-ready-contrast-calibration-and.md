<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-contrast-carousels -->
<!-- DSH-CREATED: 2026-11-04T13:56:59.486Z -->
# 04: Sunlight-Ready Contrast Calibration and Mobile Horizontal Swipe Carousels

**What to build:** Calibrate outdoor visual contrast and implement swipeable horizontal card carousels for mobile field use: darken subtle card borders, dividers, and secondary text tokens against the cream background to withstand 100,000-lux tropical outdoor glare (WCAG AAA compliant), and convert the 3-column desktop layouts of Photography Directives, Herbarium Specimen Tray, and Crop Roster into smooth CSS scroll-snap horizontal rails on mobile viewports (<768px), halving vertical scroll travel.

**Blocked by:** 02 (Unified Diagnostic Intake Console, Crop Scope Badges, and Instant Sample Trigger Bar), 03 (Visual Photography Directives and Structured Crop Roster Condition Badge Pills)

**Status:** resolved

- [x] Card borders, hairline dividers, and muted text tokens calibrated for high outdoor contrast under direct sunlight glare.
- [x] Photography Directives cards render in a CSS scroll-snap horizontal carousel on viewports <768px and retain 3-column grid on >=768px.
- [x] Herbarium specimen cards render in a CSS scroll-snap horizontal carousel on viewports <768px and retain 3-column grid on >=768px.
- [x] Crop Roster species cards render in a CSS scroll-snap horizontal carousel on viewports <768px and retain 3-column grid on >=768px.
- [x] All interactive elements on mobile meet or exceed the >=48px touch target threshold.
- [x] Automated UI and responsive layout tests verify scroll-snap properties and contrast token application.

## Comments

### local — 2026-11-04T15:11:00.000Z
Completed sunlight-ready contrast calibration in globals.css and tailwind.config.js, converted Photography Directives, Herbarium Specimen Tray, and Crop Roster into smooth CSS scroll-snap horizontal rails on mobile viewports (<768px), ensured field touch targets >=48px, and added comprehensive automated contract tests.

## 进度

- 进度：100%（2026-11-04T23:11:00+08:00）：Completed Ticket 04 sunlight-ready contrast calibration, mobile horizontal scroll-snap carousels, touch target verification, and contract tests passing.
