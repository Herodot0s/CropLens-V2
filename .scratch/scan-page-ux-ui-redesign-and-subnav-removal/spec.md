<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scan Page UX/UI Redesign, Sub-Navigation Removal, and Redwood Botanical Typography & Surface Alignment -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-scan-page-ux-ui-redesign-subnav-removal-20261109 -->
<!-- DSH-CREATED: 2026-11-09T08:27:00.000Z -->

## 维护者原话

出处：本会话（2026-11-09）
> /to-spec I want to redesign the @[web/src/app/scan] page removing those upper additional navigation on the bottom part of navbar, I want improve The UX/UI of that scan page, making it user friendly and easy to navigate without changing any structure content, I just want to improve the layout, color, typesets and the UI/UX.

## Problem Statement

Urban Farmers, QCU students, and field evaluators using the Foliar Leaf Scanner experience visual clutter, navigation friction, and jarring color and typographic inconsistencies on the scan page:
1. **Clashing Sticky Sub-Navigation Below the Navbar**: Directly beneath the floating forest-green pill navbar sits a full-bleed dark sub-navigation strip (`Foliar Triage`, `Differential Diagnosis`, `IPM Remediation`, `Field Guide`). This secondary bar collides visually with the floating navbar, renders an unsightly vertical scrollbar inside its 64px strip on desktop browsers, clips the top of the `Foliar Leaf Scanner` heading when scrolling, and presents three dead anchor links (`Differential Diagnosis`, `IPM Remediation`, `Field Guide`) during the pre-scan capture state when those sections are not yet in the DOM.
2. **Flat White-on-White Surface Hierarchy & Unbalanced Pre-Scan Width**: The scan page background uses stark white (`canvas`) behind white cards (`canvas`), erasing the warm tonal separation of the Redwood Botanical neutral ladder. Furthermore, the pre-scan intake state stretches two single-column step cards across an ultra-wide `1280px` container, making the crop selector and camera/upload triggers feel disconnected and cavernous on laptop and desktop screens.
3. **Jarring Saturated Green Fill Overrides & Low-Contrast Text**: Because the legacy `--primary` CSS variable resolves to a bright saturated green (`hsl(152 75% 34%)`) rather than the Redwood Botanical Action Charcoal (`#2a2e2a`) or deep botanical forest (`#144222`), passing `bg-primary` on the active crop segment item, the `Open Camera Viewfinder` button, and the `Primary Confirmed Diagnosis` workstation card overrides the design system's dark charcoal action palette with loud bright green. On the `Primary Confirmed Diagnosis` card, light harvest-gold labels (`accent-gold-soft`) sit on bright green with poor contrast.
4. **Redundant Vernacular Sub-Labels & Unrefined Typesets**: In `Step 1: Select Target Crop`, the localized crop labels already include vernacular names (`Tomato (Kamatis)`, `Eggplant (Talong)`, `Okra (Lady's Finger)`), yet the sub-labels immediately repeat `Kamatis`, `Talong`, and `Lady's Finger` beneath them instead of displaying the authoritative Linnaean scientific binomials in Georgia serif italics (`Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`). Meanwhile, the page header and section headings lack the Georgia display serif register (`font-serif`) and Harvest Gold eyebrow rule established across the Home and History pages.
5. **High-Friction Post-Scan Navigation**: When viewing a confirmed diagnosis, resetting the workstation to scan another leaf requires scrolling all the way to the bottom `Field Inspection Completed` footer card, and the sticky specimen preview column uses a `top-36` offset calibrated for the removed sub-navigation bar.

## Solution

Redesign the layout, color palette, typography, and UX/UI of the Foliar Leaf Scanner page while strictly preserving 100% of its structural content, components, state flows, and localization contracts:
1. **Remove the Upper Diagnostic Sub-Navigation Bar**:
   - Completely remove the sticky dark `Diagnostic Sub-navigation` strip (`Foliar Triage`, `Differential Diagnosis`, `IPM Remediation`, `Field Guide`) from beneath the top navbar, eliminating the visual collision with the floating pill navbar, the nested scrollbar bug, dead pre-scan anchor clicks, and heading overlap.
2. **Establish Warm Botanical Neutral Ladder Surfaces & Balanced Container Proportions**:
   - Set the scan page ground to warm sunlit linen (`canvas-soft` / `#faf9f5`) so crisp white (`canvas` / `#ffffff`) step cards and diagnostic panels sit one rung up the Redwood Botanical neutral ladder with `1px` `hairline` borders (`#cfcabf`) and zero elevation shadows (`shadow-none`).
   - Constrain the pre-scan intake workflow (`!result`) to a focused, ergonomic container width (`max-w-4xl`) centered cleanly below an editorial header card/band, while expanding smoothly to the full 12-column split-plane container (`max-w-6xl` / `max-w-7xl`) when displaying a confirmed diagnosis (`result`).
3. **Elevate Typography to the Redwood Botanical Two-Register System**:
   - Render the primary page title (`Foliar Leaf Scanner`) and major workstation section headings in authoritative Georgia serif (`font-serif`), paired with a monospace institutional eyebrow (`QCU Urban Agriculture • Foliar Diagnostic Workstation`), the signature 40×4px Harvest Gold rule (`accent-gold`), and clean Inter (`font-sans`) running copy.
   - Replace the duplicate vernacular sub-labels in `Step 1: Select Target Crop` with italicized Georgia serif Linnaean binomials (`All Supported Crops`, `Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`), matching the taxonomic register on the History page.
4. **Harmonize Action Charcoal & Deep Botanical Forest Colors**:
   - Replace the bright saturated green `bg-primary` overrides on the checked crop selector tile, the `Open Camera Viewfinder` primary trigger, the `Diagnose Leaf` CTA, and the `Primary Confirmed Diagnosis` featured card with the high-contrast Redwood Botanical palette: Action Charcoal (`#2a2e2a`, hover `#3e443e`) for interactive primary buttons and controls, and deep charcoal/forest (`#1b211a` / `#144222`) for the featured `Primary Confirmed Diagnosis` card so `accent-gold-soft` (`#f7e0a1`) eyebrows and white typography achieve WCAG AAA contrast.
5. **Streamline Pre-Scan Capture & Post-Scan Workstation Ergonomics**:
   - Enhance `Step 1` and `Step 2` cards with clear monospace step badges (`STEP 01`, `STEP 02`), an inline 3-tag foliar framing reminder (`1 Single Leaf`, `Natural Daylight`, `Fill 70–80% Frame`), tactile dual capture tiles (`Open Camera Viewfinder` alongside a dashed `Upload from Gallery` dropzone), and a compact one-click demonstration specimen bar for instant testing without leaving the scan page.
   - When a diagnosis result is active, provide an inline workstation action bar at the top of the results view featuring quick jump pills (`Diagnosis`, `Differential`, `IPM Remediation`) and an immediate `Scan Another Leaf` reset button, and calibrate the sticky specimen column offset (`lg:top-24`) to track cleanly below the floating pill navbar.

## User Stories

1. As an Urban Farmer navigating to the scan page, I want the dark horizontal sub-navigation bar beneath the main navbar removed, so that the top of the page is clean, uncluttered, and free of conflicting navigation bars.
2. As an Urban Farmer on desktop, I want the page header (`Foliar Leaf Scanner`) to sit with comfortable breathing room below the floating pill navbar without being clipped or overlapped by a sticky sub-header, so that the page title is immediately legible.
3. As an Urban Farmer in the pre-scan state, I do not want to see clickable links for `Differential Diagnosis`, `IPM Remediation`, or `Field Guide` before I have scanned a leaf, so that I never click dead navigation buttons that do nothing.
4. As an Urban Farmer scouting in bright daylight, I want the scan page background to use warm sunlit linen (`canvas-soft`) behind pure white (`canvas`) intake and diagnostic cards bounded by calibrated `hairline` borders, so that each card region is clearly distinguishable without drop shadows.
5. As an Urban Farmer, I want the `Foliar Leaf Scanner` header to feature the `QCU Urban Agriculture` monospace eyebrow, Georgia serif display title, 40×4px Harvest Gold rule, and clear subtitle, so that the scan workstation matches the visual authority of the Home and History pages.
6. As an Urban Farmer on a laptop or desktop monitor, I want the pre-scan `Step 1` and `Step 2` intake cards to sit in a focused, well-proportioned column (`max-w-4xl`) rather than stretching excessively wide across the screen, so that my eyes and cursor travel minimal distance between crop selection and image capture.
7. As an Urban Farmer, I want `Step 1: Select Target Crop` to display a clear `STEP 01` monospace badge and distinct section header, so that the two-step intake sequence is immediately intuitive.
8. As an Urban Farmer selecting a target crop in `Step 1`, I want each option button to display the localized crop name (`Auto-Detect`, `Tomato (Kamatis)`, `Eggplant (Talong)`, `Okra (Lady's Finger)`) paired with its non-redundant Linnaean scientific subtitle (`All Supported Crops`, `Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`) in Georgia serif italics, so that I do not see duplicate `Kamatis` or `Talong` text on the same button.
9. As an Urban Farmer selecting a crop in `Step 1`, I want the active crop tile to highlight in high-contrast Action Charcoal (`#2a2e2a`) with crisp white text and an active indicator dot rather than neon green, so that the selected state is unmistakable under outdoor glare and adheres to the Redwood Botanical palette.
10. As an Urban Farmer, I want `Step 2: Foliar Leaf Inspection Viewfinder` to display a `STEP 02` monospace badge alongside compact framing reminder tags (`1 Leaf`, `Bright Daylight`, `Fill Frame`), so that I am reminded how to position the leaf blade before opening the camera or uploading.
11. As an Urban Farmer in `Step 2`, I want the `Open Camera Viewfinder` primary trigger and the `Upload from Gallery` dashed dropzone to be styled as balanced, high-contrast interactive cards (`min-h-[120px]`, `>=48px` touch targets) using Action Charcoal (`#2a2e2a`) for the primary camera action and a tactile dashed `field-border` surface for file browsing/drag-and-drop, so that both capture methods are inviting and effortless to use.
12. As a First-Time Visitor or Evaluator who clicked `SCAN` in the navbar without a leaf photo on hand, I want a compact quick-sample trigger bar at the bottom of the `Step 2` viewfinder card, so that I can load a verified campus specimen voucher in one click without navigating back to the Home page.
13. As an Urban Farmer using the live camera stream or reviewing a staged leaf photo, I want the optical viewport framed in a clean dark bezel with the `Foliar Alignment Reticle` and high-contrast `48px+` action buttons (`Snap Photo`, `Diagnose Leaf`, `Choose Different Photo`) beneath it, so that capturing and submitting a leaf is fast and error-free.
14. As an Urban Farmer viewing a confirmed diagnosis on desktop, I want the 12-column split-plane layout to keep my `Leaf Specimen Preview` sticky on the left at `lg:top-24` (aligned cleanly beneath the floating pill navbar) while the diagnostic findings and IPM remediation scroll smoothly on the right.
15. As an Urban Farmer viewing a confirmed diagnosis, I want a compact top workstation bar showing a `Scan Another Leaf` button and quick jump links to `Primary Diagnosis`, `Differential Candidates`, and `IPM Remediation`, so that I can jump to treatment steps or start a new scan immediately without scrolling to the bottom of the page.
16. As an Urban Farmer reading the `Primary Confirmed Diagnosis` card (`#foliar-triage`), I want the card surface to use deep Action Charcoal (`#2a2e2a` / `#1b211a`) with crisp white typography, Georgia serif scientific binomials, and warm `accent-gold-soft` (`#f7e0a1`) badges rather than bright green, so that all diagnostic text and confidence figures have maximum legibility.
17. As an Urban Farmer reviewing `Differential Diagnostic Candidates` (`#differential-diagnosis`), `Botanical Physical Symptom Profile`, and `Phased Remediation` (`#ipm-remediation`), I want consistent card padding, Georgia serif and Inter typographic hierarchy, and `1px` `hairline` borders, so that I can scan competing hypotheses, morphological traits, and 3-tier Philippine IPM checklists effortlessly.
18. As an Urban Farmer on a mobile phone (`<1024px`), I want the `MobileOutcomesSheet` quick trigger bar and bottom sheet to remain accessible with `>=48px` touch targets and clean Redwood Botanical styling, so that I can inspect diagnostic outcomes one-handed in the field.
19. As a Bilingual Urban Farmer, I want the scoped `[EN | FIL]` `DiagnosticLanguageToggle` on the confirmed diagnosis card and remediation protocol to continue switching diagnostic findings and IPM directives instantaneously between English and Filipino while keeping the scan page shell in English (ADR-0025).
20. As a Developer maintaining CropLens V2, I want all existing component exports, DOM IDs (`#capture-triage`, `#foliar-triage`, `#differential-diagnosis`, `#ipm-remediation`, `#field-guide`), `data-testid` attributes, and i18n dictionary keys preserved, so that the redesign introduces zero regressions across the automated contract suite.

## Implementation Decisions

- **Sub-Navigation Removal & Workstation Bar Replacement**:
  - Remove the `<nav aria-label="Diagnostic Sub-navigation">` element (`product-subnav`), `subnavItems`, and `activeSubnav` state from the scan page component.
  - Retain all target section DOM IDs (`id="capture-triage"`, `id="foliar-triage"`, `id="differential-diagnosis"`, `id="ipm-remediation"`, `id="field-guide"`) and retain the `scan.subnav*` keys in the localization dictionary so existing i18n parity scripts remain 100% satisfied.
  - When a `DiagnosisResult` is active (`result !== null`), render a lightweight, in-flow workstation toolbar above the result grid containing quick section jump pills (`Primary Diagnosis`, `Differential`, `IPM Protocol`) and an immediate `Scan Another Leaf` reset button (`min-h-[48px]`).
- **Page Surface, Editorial Header, and Responsive Container Width**:
  - Update the outer scan page wrapper to `bg-canvas-soft text-ink` (`#faf9f5`) to provide warm neutral ladder contrast against `bg-canvas` (`#ffffff`) cards.
  - Style the scan page header as an authoritative Redwood Botanical header card/section featuring:
    - An institutional eyebrow with a `Leaf` / `Camera` icon, `QCU Urban Agriculture • Foliar Diagnostic Workstation` in `font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold`, and a live status pill (`DINOv3 Engine Ready` or `Inspection Complete`).
    - The primary title `t("scan.title", "Foliar Leaf Scanner")` in Georgia serif (`font-serif text-3xl sm:text-4xl font-normal text-ink leading-[1.2]`), followed by the 40×4px Harvest Gold rule (`w-10 h-1 bg-accent-gold rounded-none`) and the subtitle `t("scan.subtitle")` in `font-sans text-sm sm:text-base text-ink/75 leading-relaxed`.
  - Dynamically size the main content container: use `max-w-4xl` during pre-scan intake (`!result`) so `Step 1` and `Step 2` form a cohesive, centered diagnostic console, and expand to `max-w-6xl lg:max-w-7xl` when `result` is present to accommodate the 12-column desktop split-plane workstation.
- **Step 1 (`CropSelectorCard`) Layout, Color & Typographic Refinement**:
  - Add a structured header with a `STEP 01` monospace badge (`bg-canvas-warm border border-hairline text-ink font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs`), bold step title (`Step 1: Select Target Crop`), and clear helper description.
  - Replace the duplicate vernacular sub-labels (`Kamatis`, `Talong`, `Lady's Finger`) with non-redundant taxonomic subtitles in Georgia serif italics (`font-serif italic text-[11px]`):
    - `auto`: `All Supported Crops`
    - `tomato`: `Solanum lycopersicum`
    - `eggplant`: `Solanum melongena`
    - `okra`: `Abelmoschus esculentus`
  - Style the `SegmentGroup` items (`min-h-[56px] field-touch-target`) so the checked item uses Action Charcoal (`data-[state=checked]:bg-[#2a2e2a] data-[state=checked]:border-[#2a2e2a] data-[state=checked]:text-white`) with a subtle status dot indicator instead of bright green `bg-primary`.
- **Step 2 (`ViewfinderConsole`) Layout, Color & Quick-Sample Ergonomics**:
  - Add a structured header with a `STEP 02` monospace badge, step title (`Step 2: Foliar Leaf Inspection Viewfinder`), camera instruction subtitle, and an inline 3-pill framing checklist (`1 Single Leaf`, `Natural Daylight`, `Fill 70–80% Frame`).
  - In Mode C (Initial Capture Options), style the primary `Open Camera Viewfinder` button in Action Charcoal (`bg-[#2a2e2a] hover:bg-[#3e443e] text-white min-h-[124px] rounded-xs`) and the companion `Upload from Gallery` trigger as an inviting dashed dropzone (`border-2 border-dashed border-field-border bg-canvas-soft hover:bg-canvas-tint hover:border-ink text-ink min-h-[124px] rounded-xs`).
  - Include a compact quick-sample voucher strip at the bottom of Mode C (when `onLoadDemoSpecimen` or `onLoadDemoFallback` is provided) so users on `/scan` can trigger a verified demonstration specimen with one tap.
  - Ensure Mode A (Live Camera Stream) and Mode B (Staged Image Preview) action buttons (`Snap Photo`, `Diagnose Leaf`) use Action Charcoal (`bg-[#2a2e2a] hover:bg-[#3e443e] text-white`) with `min-h-[48px]` touch targets.
- **Post-Scan Workstation (`DiagnosisWorkstation`, `DifferentialList`, `ScanPage`) Refinement**:
  - In `DiagnosisWorkstation` (`#foliar-triage`), replace `bg-primary` (which resolved to bright green) with deep Action Charcoal (`bg-[#2a2e2a] text-on-primary border border-hairline`), ensuring high-contrast legibility for `text-accent-gold-soft` labels, white condition titles, Georgia serif scientific binomials, and the inverse `Prescription Card` button (`bg-canvas text-ink hover:bg-canvas-soft`).
  - Update the sticky offset on the left specimen column in `ScanPage` from `lg:top-36` to `lg:top-24` so `LeafSpecimenPreview` aligns properly beneath the floating pill navbar now that the 64px sub-navigation bar is removed.
  - Preserve all existing props, types, `data-testid` attributes (`demo-session-banner`, `arcmargin-telemetry-badge`, `backend-error-banner`, `load-demo-fallback-button`, `ood-warning-dialog`, `open-mobile-sheet-trigger`, `mobile-bottom-sheet`), and DOM structure across `ScanPage` and its `_components/`.

## Testing Decisions

- A good test validates user-facing structure, absence of the removed sub-navigation bar, presence of accessible step controls and workstation outcomes, Redwood Botanical color/typography classes, and zero regressions across existing scan flows rather than fragile implementation internals.
- **Single High-Altitude Testing Seam — Automated Scan Flow & PWA UI Contract Suite (`tests/test_scan_flow_reticle.py`, `tests/test_web_pwa_arkui.py`, `tests/test_differential_prescription.py`, `tests/test_scoped_bilingual_localization.py`) + Bilingual Verifier (`web/scripts/verify-i18n.js`) + Next.js Production Build (`npm run build`)**:
  1. **Sub-Navigation Removal Contract**: Verify `scan/page.tsx` no longer renders `<nav aria-label="Diagnostic Sub-navigation">` or `product-subnav` below the main navbar.
  2. **Editorial Typography & Taxonomic Crop Selector Contract**: Verify `ScanPage` and `CropSelectorCard` apply Georgia serif typography (`font-serif`), warm neutral ladder surfaces (`bg-canvas-soft`, `bg-canvas`, `border-hairline`), Action Charcoal active states (`#2a2e2a`), and Linnaean binomial subtitles (`Solanum lycopersicum`, `Solanum melongena`, `Abelmoschus esculentus`) without duplicate vernacular sub-labels.
  3. **Viewfinder & Workstation Preservation Contract**: Verify all existing contracts in `tests/test_scan_flow_reticle.py`, `tests/test_differential_prescription.py`, `tests/test_scoped_bilingual_localization.py`, and `tests/test_web_pwa_arkui.py` pass 100%, along with `node web/scripts/verify-i18n.js` and `npm run build`.
- Prior art: `test_scan_flow_reticle.py`, `test_differential_prescription.py`, `test_scoped_bilingual_localization.py`, and `TestDevPerformanceAndCloudResilienceContract` in `tests/test_web_pwa_arkui.py`.

## Out of Scope

- Modifying the top floating pill navbar (`Navbar`) or mobile `BottomActionDock` navigation links.
- Changing the underlying `/api/scan` BFF route, FastAPI DINOv3 inference engine, or Cloud Diagnostic Verifier logic.
- Adding or removing diagnostic data fields, IPM remediation tiers, or modifying the 24 canonical Diagnostic Classes.
- Altering database schemas or authentication flows.

## Further Notes

- All interactive controls on `/scan` must maintain minimum `48px` touch targets (`field-touch-target min-h-[48px]`) and zero box-shadow elevation (`shadow-none`) per the Redwood Botanical design system (`DESIGN.md`).
