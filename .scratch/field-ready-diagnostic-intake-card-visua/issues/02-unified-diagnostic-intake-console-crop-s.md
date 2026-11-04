<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-unified-intake-console -->
<!-- DSH-CREATED: 2026-11-04T13:56:40.161Z -->
# 02: Unified Diagnostic Intake Console, Crop Scope Badges, and Instant Sample Trigger Bar

**What to build:** Redesign the diagnostic intake card to merge redundant upload buttons into a unified dashed browse-and-drop zone alongside the primary Open Field Camera button, position prominent crop scope badges (Kamatis, Talong, Okra) directly beneath the card title, pull photography rules into inline icon tags ("1 Leaf • Bright Daylight • Fill the Frame") within dropzone micro-copy, and add an instant sample test bar ("No photo? Test with a sample leaf") with clickable mini-specimen thumbnails for one-click diagnosis.

**Blocked by:** 01 (Hero Copy Tightening, Static Section Affordance Decoupling, and Herbarium Card Refactoring)

**Status:** resolved

- [x] Redundant "Upload Leaf Photo" button eliminated in favor of a single unified dropzone beside "Open Field Camera".
- [x] Visual crop scope badges for Kamatis, Talong, Okra displayed prominently at the top of the intake card.
- [x] Inline photography checklist tags ("1 Leaf", "Bright Daylight", "Fill the Frame") rendered inside dropzone subtext.
- [x] Instant sample bar rendered below dropzone with mini-specimen pickers triggering one-click leaf diagnosis.
- [x] Bilingual translations added for all intake console badges, tags, and micro-guidance strings.
- [x] Automated UI contract tests verify unified dropzone interaction, scope badges, checklist tags, and instant sample triggers.

## Comments

### local — 2026-11-04T14:45:00.000Z
Unified diagnostic intake console implemented with crop scope badges (Kamatis, Talong, Okra), redundant upload button removed in favor of a unified dashed browse/drop target beside Open Field Camera, inline photography checklist tags embedded, and an instant sample trigger bar added for one-click voucher specimen testing. All automated UI contract tests and verify-i18n pass.

## 进度

- 进度：100%（2026-11-04T22:45:00+08:00）：Completed Ticket 02 intake card overhaul, crop scope badges, inline checklist, instant sample bar, and automated contract tests.
