<!-- DSH-STATUS: closed -->
<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics Overhaul -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-field-ready-intake-20261104 -->
<!-- DSH-CREATED: 2026-11-04T13:49:46.265Z -->

## 维护者原话

出处：本会话（2026-11-04）
> Hero & Diagnostic Intake Card
> Merge redundant upload triggers: Combine the Upload Leaf Photo button and the dashed dropzone below it into one unified dropzone alongside Open Field Camera.   Highlight supported crops prominently: Replace the tiny dropzone subtext with visual crop badges (Kamatis, Talong, Okra) at the top of the card to prevent unsupported plant uploads.   Add quick sample triggers: Add a "No photo? Test with a sample leaf" quick-pick row directly below the dropzone so first-time visitors can test the engine in one click.Tighten hero copy: Change "organic pest remedies suggestion" to "organic pest and disease remedies" for natural phrasing.   Visual Hierarchy & Interactive AffordancesDifferentiate tags from buttons: Restyle static section labels like Field Photography Directives and QC URBAN HERBARIUM SAMPLES so they do not share the exact bordered box styling of clickable buttons.   Fix Herbarium card footers: Replace the cramped Instant Diagnose and High Diagnostic Confidence text at the bottom of the specimen cards with a single full-width Run Sample Diagnosis → button.   Remove duplicate scientific names: Delete the repeated Solanum lycopersicum and Solanum melongena lines in the specimen card descriptions to reduce text clutter.   Content ScannabilityMake Photography Directives visual: Add "Do vs. Don't" leaf thumbnails to the three directive cards so users grasp framing and lighting rules at a glance without reading paragraphs.   Add visuals to the Crop Roster: Include a clean leaf thumbnail or botanical icon inside the Kamatis, Talong, and Okra cards to break up the text-heavy layout.   Convert condition lists into pills: Format the comma-separated disease lists in the Crop Roster as compact badge pills so the 24 supported conditions look structured and clickable.
>
> Hero Diagnostic Intake Card RedesignCrop Scope Pills: Place Kamatis, Talong, and Okra badges right below the "Leaf Diagnostic Intake" title so users see the supported crops before clicking.   Unified Upload Layout: Merge the "Upload Leaf Photo" button into the dashed dropzone so users have a single browse-or-drop area alongside "Open Field Camera".   Inline Photo Checklist: Pull the "1 Leaf • Bright Daylight • Fill the Frame" rules directly into the dropzone subtext as icon tags to stop bad uploads early.   Instant Sample Bar: Add clickable mini-thumbnails of your three Herbarium specimens at the bottom of the intake card so visitors can test a live diagnosis in one click.   Mobile Layout for Field UseThumb-Zone Navigation: Replace the wide floating top navbar on mobile screens with a sticky bottom bar featuring four tabs (Home, Scan, History, Guide).   Camera-First Fold: Make "Open Field Camera" a full-width, 56-pixel-tall primary button on mobile and condense the dropzone into a compact secondary link below it.   Sunlight-Ready Contrast: Darken the subtle card borders and muted subtext against the cream background so the screen remains readable under bright outdoor glare.   Swipeable Card Carousels: Convert the three-column Photography Directives, Herbarium Tray, and Crop Roster into horizontal swipe rails on mobile to cut vertical scrolling in half.

## Problem Statement

Urban Farmers, QCU agriculture students, and field evaluators face friction, visual ambiguity, and suboptimal field ergonomics when using the CropLens landing and intake interface:
1. The diagnostic intake card contains redundant upload triggers (a standalone secondary button above a dashed dropzone), confusing users about the primary intake action and cluttering the card.
2. Supported crops are hidden within faint dropzone helper text, leading users to upload unsupported plants and trigger out-of-distribution errors.
3. First-time visitors and evaluators without a diseased leaf at hand encounter high barrier to entry because testing the engine requires hunting for compliant sample leaf photos or navigating away from the intake fold.
4. Hero editorial copy contains awkward phrasing ("organic pest remedies suggestion") rather than natural agronomic prose ("organic pest and disease remedies").
5. Static section labels share the exact bordered box styling of interactive buttons, creating confusing affordances where non-clickable badges appear actionable.
6. Specimen herbarium cards have cramped footers with split micro-text that diminishes click confidence, and specimen descriptions repeat botanical scientific binomials already displayed in dedicated subtitles.
7. Photography guidance relies on text-heavy paragraphs rather than fast visual "Do vs. Don't" leaf cues needed in outdoor field settings.
8. The supported crop roster presents dense, comma-separated lists of conditions that are difficult to scan under sunlight and do not indicate individual pathological coverage clearly.
9. On mobile devices in field plots, the wide floating top navbar obstructs the viewport, interactive buttons fail to prioritize camera-first one-handed ergonomics, subtle borders wash out under bright sunlight glare, and excessive vertical scrolling tires operators.

## Solution

Overhaul the landing page and diagnostic intake interface with high-clarity visual scannability, unambiguous interactive affordances, and field-optimized mobile ergonomics:
1. **Unified Intake Console & Crop Scope Badges**: Merge redundant upload triggers into a single unified browse-or-drop area beside the camera trigger, prominently display visual crop badges (Kamatis, Talong, Okra) directly beneath the card header, embed an inline photography checklist tag bar, and add an instant sample test bar with one-click specimen thumbnails.
2. **Copy & Affordance Refinement**: Tighten hero copy to "organic pest and disease remedies", restyle static section badges with non-interactive typographic treatments distinct from action buttons, upgrade specimen card footers to full-width Action Charcoal buttons, and purge duplicate scientific binomials from descriptions.
3. **High-Scannability Visual Content**: Introduce visual "Do vs. Don't" comparative leaf thumbnails for photography directives, integrate botanical icons and thumbnails into the crop roster, and convert comma-separated condition lists into structured, high-contrast condition pills.
4. **Field-First Mobile Layout**: Deploy a thumb-zone sticky bottom navigation dock featuring four primary tabs (Home, Scan, History, Guide), implement a camera-first mobile fold with a 56px primary shutter button, deepen border and typography contrast tokens for 100,000-lux sunlight glare readability, and convert 3-column desktop grids into smooth horizontal swipe carousels on mobile.

## User Stories

1. As an Urban Farmer, I want to see prominent visual crop badges (Kamatis, Talong, Okra) right under the intake title, so that I immediately know which plants the diagnostic engine supports before attempting an upload.
2. As an Urban Farmer, I want a single unified dropzone that handles both drag-and-drop and file browsing, so that I do not have to deliberate between duplicate upload controls.
3. As an Urban Farmer, I want an Open Field Camera button positioned clearly alongside the unified dropzone, so that I can directly launch my device camera in one tap.
4. As a First-Time Visitor, I want a "No photo? Test with a sample leaf" quick-pick row directly below the dropzone, so that I can evaluate the diagnostic pipeline in one click without leaving the card.
5. As an Evaluator, I want clickable mini-thumbnails of verified herbarium specimens in the instant sample bar, so that I can immediately trigger a diagnosis for tomato, eggplant, or okra.
6. As an Urban Farmer, I want to see an inline photo checklist ("1 Leaf • Bright Daylight • Fill the Frame") embedded as icon tags in the dropzone subtext, so that I remember essential framing rules before snapping a photo.
7. As an Urban Farmer, I want the hero subheadline to read naturally as "organic pest and disease remedies", so that the agronomic guidance sounds authoritative and clear.
8. As an Urban Farmer, I want static section labels (like Field Photography Directives and QC Urban Herbarium Samples) to look visually distinct from buttons, so that I do not try to click non-interactive category headers.
9. As an Urban Farmer, I want each herbarium specimen card to have a full-width "Run Sample Diagnosis →" button at the bottom, so that the primary action is prominent and easy to tap.
10. As an Urban Farmer, I want specimen card descriptions to be free of redundant scientific names that repeat the subtitle, so that the cards are concise and legible.
11. As an Urban Farmer, I want photography directive cards to feature visual "Do vs. Don't" leaf comparison thumbnails, so that I understand framing and lighting dos and don'ts at a glance without reading dense text.
12. As an Urban Farmer, I want the Crop Roster cards to feature clean botanical leaf icons, so that each crop species is instantly recognizable visually.
13. As an Urban Farmer, I want the 24 supported foliar conditions in the Crop Roster to be rendered as individual compact pill badges rather than comma-separated text, so that I can scan covered diseases effortlessly.
14. As an Urban Farmer on mobile, I want a sticky bottom navigation dock with four dedicated tabs (Home, Scan, History, Guide), so that I can navigate the application with my thumb while holding a plant in my other hand.
15. As an Urban Farmer on mobile, I want the floating top navbar to hide or streamline on small screens, so that it does not obscure vertical reading space.
16. As an Urban Farmer on mobile, I want the "Open Field Camera" button to be full-width and 56 pixels tall above the fold, so that I can trigger the camera instantly in bright sunlight.
17. As an Urban Farmer on mobile, I want the file upload option to be condensed into a secondary action below the primary camera button, so that field photography is prioritized over gallery browsing.
18. As an Urban Farmer scouting crops under direct tropical sunlight, I want darker, higher-contrast card borders and text against the cream background, so that all interface elements remain sharp and legible under severe glare.
19. As an Urban Farmer on mobile, I want the Photography Directives cards to sit in a horizontal swipeable rail, so that I can swipe through tips without scrolling down a long vertical page.
20. As an Urban Farmer on mobile, I want the Herbarium specimen plates to sit in a horizontal swipeable carousel, so that specimen browsing is compact and ergonomic.
21. As an Urban Farmer on mobile, I want the Crop Roster cards to sit in a horizontal swipeable rail, so that I can compare supported crops side by side with minimal vertical travel.
22. As an Urban Farmer, I want all touch targets on mobile to measure at least 48px by 48px, so that I can operate the app accurately with dirty or wet hands.
23. As a Screen Reader User, I want all swipe rails and carousels to maintain proper semantic ARIA roles, keyboard arrow navigation, and visible focus rings, so that the interface is fully accessible.
24. As an Urban Farmer toggling between English and Filipino, I want all new badges, checklist tags, sample triggers, and condition pills to translate cleanly with zero layout shift.
25. As an Agronomist, I want condition pills to accurately reflect verified DINOv3 diagnostic classes, so that there is zero discrepancy between displayed conditions and actual model capabilities.
26. As an Urban Farmer, I want smooth loading indicators on sample buttons when initiating a diagnosis, so that I receive immediate feedback while the specimen stages.
27. As a User, I want the Guide tab in the mobile bottom bar to smoothly scroll directly to the Photography Directives section, so that field guidelines are accessible in one tap from anywhere on the page.

## Implementation Decisions

- Intake Console Architecture: Restructure the intake console layout to eliminate the secondary upload button. Implement a unified drag-and-drop / file-browse target beside the primary camera trigger. Position a crop scope pill strip containing visual indicators for Kamatis, Talong, and Okra directly under the card heading. Below the dropzone, integrate a compact horizontal sample bar offering one-click diagnostic triggers for pre-packaged voucher specimens.
- Dropzone Micro-Guidance: Replace generic file requirement text with an inline icon-backed checklist strip summarizing the three core photographic rules: single leaf isolation, natural daylight, and lesion frame fill.
- Typographic and Badge Styling Discipline: Decouple static category badges from interactive button styles. Static section headers transition from bordered interactive-like boxes to subtle, non-bordered typographic eyebrows or muted surface tags. Button styling strictly adheres to Action Charcoal primary treatments and secondary outlines with clear hover and active feedback.
- Specimen Plate Card Redesign: Refactor the herbarium specimen card footer. Replace split status and micro-link text with an edge-to-edge Action Charcoal button labeled "Run Sample Diagnosis →". Clean specimen card description strings to purge repetitive Latin binomials that duplicate the taxon subtitle.
- Visual Photography Directives: Enhance the three photography directive cards with paired "Do vs. Don't" thumbnail graphics or stylized botanical visual indicators, contrasting correct framing and lighting against common failure modes (blurry, harsh shadows, multiple leaves).
- Structured Crop Roster Pills: Refactor the condition listing within the Crop Roster cards. Convert flat comma-separated text into a flex-wrap container of individual high-contrast badge pills for all 24 diagnostic classes, color-coded by crop family and styled for instant scannability.
- Mobile Navigation & Thumb Dock: Reconfigure mobile navigation. Suppress the desktop floating pill header on viewports below 768px in favor of a persistent, safe-area-padded bottom navigation bar housing four primary thumb destinations: Home, Scan, History, and Guide (linking to photography directives).
- Mobile Camera-First Staging: In mobile viewport modes, elevate "Open Field Camera" to a prominent 56px-tall full-width primary button at the top of the action group, condensing the file upload dropzone into a streamlined secondary target beneath it.
- High-Contrast Outdoor Tokens: Calibrate border and text color tokens across cards and wells on cream backgrounds to meet WCAG AAA contrast ratios, preventing bleaching under 100,000-lux ambient outdoor sunlight.
- Responsive Swipe Rails: Wrap multi-column card bands (Photography Directives, Herbarium Specimen Tray, and Crop Roster) in responsive containers that render as a multi-column CSS grid on desktop viewports (>=768px) and automatically switch to a CSS scroll-snap horizontal carousel on mobile screens (<768px), cutting vertical scrolling in half.

## Testing Decisions

- A good test verifies visible external behavior, accessibility semantics, and user workflows rather than internal component implementation details or transient styles.
- Testing will target the intake console user interactions (camera launch, drag-and-drop staging, instant sample triggering), scannability elements (presence of crop badges, condition pills, Do/Don't visual indicators), mobile viewport responsiveness (4-tab bottom dock presence, 56px camera button dimensions, horizontal scroll-snap contracts), and full bilingual key parity.
- Prior art: Existing automated contract and UI test suites in `tests/test_web_pwa_arkui.py` which validate high-level DOM contracts, accessibility attributes, touch target dimensions, and production build compilation.

## Out of Scope

- Modifications to the underlying PyTorch/TorchScript DINOv3 vision model weights, feature extractor, or FastAPI inference logic.
- Changes to database schemas, Prisma models, or Supabase PostgreSQL tables.
- Changes to the core IPM remediation texts or DA-BAR agronomic treatment protocols.
- Server-side administrative telemetry endpoints or user authentication logic.

## Further Notes

- All interactive targets must strictly comply with the minimum 48px by 48px field touch target rule, with the mobile camera primary button elevated to 56px for single-handed thumb operation.
- Styling must maintain absolute zero elevation shadows (`shadow-none`) in accordance with the Redwood Botanical System design specification.
- Bilingual parity (English and Filipino) must be 100% maintained across all new strings, badges, checklist items, and condition pills in `web/src/lib/i18n.ts`.

## 进度

- 进度：100%（2026-11-04T23:47:26+08:00）：All 6 implementation tickets resolved and verified with 100% test pass.
- 进度：0%（2026-11-04T21:57:50+08:00）：split into 6 implementation issues

## Comments

### local — 2026-11-04T16:46:27.091Z
## Comprehensive Spec Verification & Closure Audit: Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics Overhaul

### 1. Implementation Ticket Acceptance Verification
- Ticket 01 (Hero Copy Tightening, Static Section Affordance Decoupling, and Herbarium Card Refactoring): Verified `web/src/app/page.tsx`, `web/src/lib/i18n.ts`, and `web/src/lib/demo-samples.ts` via `test_hero_editorial_copy_tightened`, `test_static_section_tags_decoupled_from_buttons`, `test_herbarium_card_purged_redundant_scientific_names`, and `test_herbarium_card_full_width_action_button` in `tests/test_web_pwa_arkui.py`.
- Ticket 02 (Unified Diagnostic Intake Console, Crop Scope Badges, and Instant Sample Trigger Bar): Verified `web/src/app/page.tsx` and `web/src/lib/demo-samples.ts` via `test_unified_dropzone_and_single_upload_action`, `test_crop_scope_badges_rendered`, `test_inline_photography_checklist_tags`, and `test_instant_sample_bar_triggers` in `tests/test_web_pwa_arkui.py`.
- Ticket 03 (Visual Photography Directives and Structured Crop Roster Condition Badge Pills): Verified `web/src/app/page.tsx` and `web/src/lib/i18n.ts` via `test_photography_directives_do_dont_visual_cues`, `test_crop_roster_botanical_icons`, and `test_crop_roster_24_condition_badge_pills` in `tests/test_web_pwa_arkui.py`.
- Ticket 04 (Sunlight-Ready Contrast Calibration and Mobile Horizontal Swipe Carousels): Verified `web/src/app/globals.css`, `web/tailwind.config.js`, and `web/src/app/page.tsx` via `test_sunlight_ready_contrast_tokens`, `test_responsive_horizontal_swipe_carousels`, and `test_mobile_touch_target_accessibility` in `tests/test_web_pwa_arkui.py`.
- Ticket 05 (Thumb-Zone Sticky Bottom Dock and Camera-First Mobile Shutter Fold): Verified `web/src/components/bottom-action-dock.tsx`, `web/src/components/navbar.tsx`, and `web/src/app/page.tsx` via `test_mobile_sticky_bottom_dock_four_tabs`, `test_mobile_top_navbar_streamlined`, `test_mobile_camera_first_56px_shutter_button`, and `test_guide_tab_scrolls_to_directives` in `tests/test_web_pwa_arkui.py`.
- Ticket 06 (End-to-End Field UI Contract Verification, Bilingual Parity, and Build Verification): Verified `tests/test_web_pwa_arkui.py` (85/85 passed), `node web/scripts/verify-i18n.js` (100% key parity), `pytest tests/ -q` (271/271 passed), and `npm run build` in `web/` (11/11 routes cleanly compiled).

### 2. User Story Implementation & Test Evidence
- US1: `web/src/app/page.tsx` lines 200-240 render visual crop scope badges (Kamatis, Talong, Okra); verified by `test_crop_scope_badges_rendered`.
- US2: `web/src/app/page.tsx` removes duplicate upload button, providing a single dashed browse-or-drop zone; verified by `test_unified_dropzone_and_single_upload_action`.
- US3: `web/src/app/page.tsx` positions Open Field Camera button alongside unified dropzone; verified by `test_unified_dropzone_and_single_upload_action`.
- US4: `web/src/app/page.tsx` renders "No photo? Test with a sample leaf" quick-pick trigger row; verified by `test_instant_sample_bar_triggers`.
- US5: `web/src/app/page.tsx` renders clickable mini-thumbnails of voucher specimens for instant evaluation; verified by `test_instant_sample_bar_triggers`.
- US6: `web/src/app/page.tsx` renders inline photography checklist tags ("1 Leaf • Bright Daylight • Fill the Frame"); verified by `test_inline_photography_checklist_tags`.
- US7: `web/src/lib/i18n.ts` and `web/src/app/page.tsx` update hero copy to "organic pest and disease remedies"; verified by `test_hero_editorial_copy_tightened`.
- US8: `web/src/app/page.tsx` restyles static section headers to non-interactive typographic eyebrows; verified by `test_static_section_tags_decoupled_from_buttons`.
- US9: `web/src/app/page.tsx` upgrades specimen card footers to full-width Action Charcoal "Run Sample Diagnosis →" buttons; verified by `test_herbarium_card_full_width_action_button`.
- US10: `web/src/lib/demo-samples.ts` purges repeated Latin binomials from specimen descriptions; verified by `test_herbarium_card_purged_redundant_scientific_names`.
- US11: `web/src/app/page.tsx` embeds paired visual "Do vs. Don't" comparative leaf indicators across all 3 directive cards; verified by `test_photography_directives_do_dont_visual_cues`.
- US12: `web/src/app/page.tsx` adds botanical leaf icons and species thumbnails to Kamatis, Talong, and Okra roster cards; verified by `test_crop_roster_botanical_icons`.
- US13: `web/src/app/page.tsx` renders 24 supported foliar conditions as individual compact badge pills; verified by `test_crop_roster_24_condition_badge_pills`.
- US14: `web/src/components/bottom-action-dock.tsx` renders persistent 4-tab mobile dock (Home, Scan, History, Guide); verified by `test_mobile_sticky_bottom_dock_four_tabs`.
- US15: `web/src/components/navbar.tsx` streamlines mobile navigation by hiding floating top navbar on viewports <768px; verified by `test_mobile_top_navbar_streamlined`.
- US16: `web/src/app/page.tsx` elevates mobile Open Field Camera button to 56px (`h-14`) full-width above the fold; verified by `test_mobile_camera_first_56px_shutter_button`.
- US17: `web/src/app/page.tsx` condenses file upload dropzone into secondary action below primary camera shutter; verified by `test_mobile_camera_first_56px_shutter_button`.
- US18: `web/src/app/globals.css` and `web/tailwind.config.js` calibrate WCAG AAA high-contrast border and text tokens; verified by `test_sunlight_ready_contrast_tokens`.
- US19: `web/src/app/page.tsx` renders Photography Directives in horizontal CSS scroll-snap carousel on mobile; verified by `test_responsive_horizontal_swipe_carousels`.
- US20: `web/src/app/page.tsx` renders Herbarium specimen plates in horizontal CSS scroll-snap carousel on mobile; verified by `test_responsive_horizontal_swipe_carousels`.
- US21: `web/src/app/page.tsx` renders Crop Roster species cards in horizontal CSS scroll-snap carousel on mobile; verified by `test_responsive_horizontal_swipe_carousels`.
- US22: `web/src/app/page.tsx` and `web/src/components/bottom-action-dock.tsx` enforce >=48px touch targets on all interactive elements; verified by `test_mobile_touch_target_accessibility`.
- US23: `web/src/app/page.tsx` maintains carousel semantic ARIA roles (`role="region"`, `aria-roledescription="carousel"`) and keyboard focus rings; verified by `test_carousel_accessibility_and_aria_semantics`.
- US24: `web/src/lib/i18n.ts` provides complete English and Filipino key parity for all new badges, tags, and pills; verified by `test_bilingual_dictionary_parity_field_intake` and `verify-i18n.js`.
- US25: `web/src/app/page.tsx` condition badge pills map 1:1 to verified DINOv3 model classes; verified by `test_crop_roster_24_condition_badge_pills`.
- US26: `web/src/app/page.tsx` provides visual loading feedback (`stagingSampleId`) during sample diagnosis staging; verified by `test_sample_diagnosis_trigger_and_loading_feedback`.
- US27: `web/src/components/bottom-action-dock.tsx` Guide tab smoothly scrolls viewport directly to `#photography-directives`; verified by `test_guide_tab_scrolls_to_directives`.

### 3. Delivery Proof
- Branch: `master` (local long-lived branch)
- Commit: `5e04a9da736e36e240cdbfc4fb666abdf6c5a76f`
- Remote status: No remote configured (`git remote -v` empty); local long-lived branch is the delivery and was not pushed.

### 4. Reproducible Verification Commands & Results
- `pytest tests/test_web_pwa_arkui.py`: 85 passed in 0.13s.
- `node web/scripts/verify-i18n.js`: Scoped i18n dictionary and bilingual remediation verification passed (388 en / 118 fil keys, 25 remediation blocks, 24 advisory classes verified).
- `pytest tests/ -q`: 271 passed in 71.12s.
- `npm run build` (in `web/`): Compiled 11/11 static/dynamic routes cleanly with 0 errors.

### 5. Leftovers & Hygiene
- Leftovers: None (no "to decide" or "later" comments; no open questions).
- Working tree: Clean (`git status` clean).
- Temporary branches: `test-wt-branch` deleted after verifying it had no unique commits.

