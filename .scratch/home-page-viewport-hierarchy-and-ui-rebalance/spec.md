<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Home Page Viewport Proportions, Asymmetric Hero, and Redwood Botanical UI/UX Hierarchy Rebalance -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: spec-home-page-viewport-hierarchy-ui-rebalance-20261113 -->
<!-- DSH-CREATED: 2026-11-13T12:20:00.000Z -->

## 维护者原话

出处：本会话（2026-11-13）
> /to-spec The overall aesthetic direction—"botanical field guide" with warm cream tones, forest green accents, editorial serif headings, and localized QCU/QC urban farming context—is strong and cohesive. However, looking at the full-page hierarchy, viewport proportions, and interaction flow, several UI/UX adjustments will make the interface feel much more balanced and intuitive:
>
> 1. Fix the "Skinny Column" Viewport Proportions: Widen main layout container to max-width: 1140px with 24px–32px padding; widen floating navbar to 1140px; convert Hero into a 2-Column Asymmetric Layout (Left: 45% pitch + 01-02-03 steps; Right: 55% Intake card); widen Four Field-Tested Guarantees so cards do not wrap headings across 3 lines.
> 2. Rebalance CTA Contrast & Button Hierarchy: Tone down Log Out button (subtle ghost/outline or inside profile dropdown); give Dropzone a real Primary CTA button (solid forest-green/charcoal Select Leaf Photo / Open Camera); demote Herbarium Tray buttons to secondary tonal buttons (#E8F3EC tint with dark green text/border).
> 3. Eliminate Duplicate "Sample Leaf" Triggers: Consolidate 3 quick-test sample chips into Hero Intake card (40x40px thumbnails) and repurpose Herbarium Tray into a "Sample Output Preview" (detection bounding box/reticle + confidence score + DA-BAR organic treatment snippet).
> 4. Make "Photography Directives" Visual & Contextual: Replace text-heavy green/red boxes with side-by-side visual thumbnails (Good vs Avoid badges); surface micro-checklist at intake ("📸 Photo Tips for 95%+ Accuracy" tooltip/collapsible drawer).
> 5. Reorder the 01 – 02 – 03 Stepper: Move 3 steps into left column of 2-column hero layout above the fold.
> 6. Refine "Crops in the Cooperative Roster" Cards: Group conditions by category (Fungal, Bacterial, Viral/Pest, Healthy) with expander (+N more conditions); update buttons to clearly state navigation/filter action ("Scan Tomato Leaf ↑").

## Problem Statement

Urban Farmers, QCU agriculture students, and evaluators navigating the CropLens V2 home portal encounter viewport crowding, inverted visual contrast, and workflow friction that compromise the botanical field guide experience:

1. **"Skinny Column" Viewport Bottleneck on Desktop Displays**:
   The entire page layout—including the floating pill navbar, hero intake card, 3-column directive and crop grids, and the 4-column guarantee strip—is artificially constrained to a narrow central column (~750px–800px). On standard laptop and desktop monitors (1280px–1920px), this produces vast empty lateral margins while severely cramping multi-column content. In the *Four Field-Tested Guarantees* section, 4 cards are squeezed so tightly that headings wrap across 3 awkward lines, degrading scannability.
2. **Inverted Visual Hierarchy and Mismatched CTA Weight**:
   Button contrast and visual gravity are inverted across the page:
   - In the top-right navbar, an exit action (`Log Out`) or secondary control visually competes with or overpowers navigational tasks.
   - Inside the main *Leaf Diagnosis Intake* dropzone, the primary user action (*"Drop leaf photo here, or click to browse"*) is rendered as passive gray text against a low-contrast dashed border without a dedicated, high-contrast primary CTA button, failing to direct first-time users.
   - Conversely, down the page in the specimen tray, secondary trigger buttons (`Run Sample Diagnosis →`) employ full-bleed high-saturation solid fills, visually dominating the actual image upload area above the fold.
3. **Redundant Specimen Demonstration Triggers**:
   The *Hero Intake Console* features an instant sample strip containing three quick-test demonstration leaves (*Tomato Bacterial Spot*, *Tomato Septoria Leaf Spot*, and *Eggplant Phytophthora Blight*). Halfway down the page, the *Daylight Specimen Herbarium Tray* duplicates those exact same three specimens with large cards and buttons, creating repetitive cognitive load and extending the page scroll length without demonstrating the diagnostic output.
4. **Text-Dense, Retroactive Photography Directives**:
   In *Photography Directives for Clear Diagnosis* (*Capture a Single Leaf*, *Use Even Natural Light*, *Get Close and Clear*), each card relies on verbose text boxes ("DO" and "AVOID") with 40+ words per card rather than visual examples. Furthermore, positioning camera directives below the intake dropzone forces users to scroll past the diagnostic tool before discovering critical framing guidelines, leading to improper leaf submissions that trigger Out-of-Distribution Rejection or Crop Mismatch alerts.
5. **Disconnected Diagnostic Pipeline Stepper Flow**:
   The three-step explanation strip (`01 Capture the Leaf`, `02 Instant AI Diagnosis`, `03 Targeted IPM Solutions`) is placed below the intake console. Users who scroll past the upload card encounter "01 Capture the Leaf" after having already bypassed the capture interface, breaking the natural cognitive sequence of the diagnostic pipeline.
6. **Dense Walls of Condition Pills and Unclear Roster CTAs**:
   In the *Supported Urban Crops* roster, cards for Kamatis (*Tomato*), Talong (*Eggplant*), and Okra (*Lady's Finger*) present unorganized walls of tiny condition badges (up to 10 pills per card). The generic `Diagnose [Crop] →` buttons fail to communicate their operational behavior (smooth-scrolling back to the intake console with the selected crop filter active).

## Solution

Rebalance the full-page viewport proportions, interaction architecture, and Redwood Botanical visual hierarchy across the CropLens V2 home portal while strictly preserving all existing localization contracts, accessibility compliance, and routing integrations:

1. **Widen Main Layout and Floating Navbar to 1140px Container**:
   - Expand the primary desktop container from the cramped 800px constraint to `max-width: 1140px` (or `1200px`) with balanced `24px–32px` horizontal padding (`px-6 sm:px-8`).
   - Widen the floating pill navbar to `max-width: 1140px`, providing generous breathing room for the monochrome wordmark, desktop navigation links (`Home`, `History`, `Classes (Soon)`), user profile credentials, and the signature yellow `SCAN` CTA.
   - Widen the *Four Field-Tested Guarantees* grid across the full 1140px container, allowing all 4 guarantee cards to display single-line or clean two-line headings without text wrapping collisions.
2. **Establish a 2-Column Asymmetric Hero Layout**:
   - Transform the above-the-fold hero section into an asymmetric 2-column layout (`max-w-[1140px]`):
     - **Left Column (~42–45% width)**: Institutional QCU Urban Agriculture eyebrow, authoritative Georgia display serif headline (*"Healthy Leaves, Resilient Harvests for QCU Urban Farms"*), 40×4px Harvest Gold rule, concise grounded subtitle, and the `01 → 02 → 03` Diagnostic Pipeline Stepper vertically stacked with clear monospace step markers and icon badges.
     - **Right Column (~55–58% width)**: Focused, eye-level *Leaf Diagnosis Intake* console (~680px–740px maximum card width) containing the active crop scope, status telemetry pin, primary upload dropzone, micro-checklist drawer, and quick sample chips.
3. **Rebalance CTA Contrast and Interactive Weight**:
   - **Subtle Navbar Sign-Out**: Style the `Log Out` action as a refined ghost/outline button or tuck it within a profile dropdown next to the user name (`Lhar Sabinorio`), reserving high-contrast button fills exclusively for forward-progress actions (`SCAN`).
   - **Solid Primary Dropzone CTA**: Place an authoritative Action Charcoal or deep Forest Green primary button (`Select Leaf Photo` / `Open Camera`) with an upload icon inside the dashed dropzone, establishing an immediate visual anchor above the fold.
   - **Secondary Tonal Buttons for Herbarium Specimens**: Switch specimen action buttons to secondary tonal styling (light botanical tint `#E8F3EC` with dark botanical forest text and hairline border) to prevent competition with the primary upload workflow.
4. **Repurpose Herbarium Tray into a "Sample Output Preview" & Consolidate Quick Chips**:
   - Keep and enlarge the 3 quick-test demonstration sample chips inside the Hero Intake console with `40x40px` botanical thumbnails, Linnaean names, and instant session staging.
   - Repurpose the lower Herbarium Tray into a live **Sample Output Preview**, showcasing an authentic sample diagnosis report (optical leaf alignment reticle, confirmed diagnostic badge, calibrated confidence score, and DA-BAR organic IPM remediation excerpt) to demonstrate diagnostic utility to prospective users before uploading.
5. **Visual "Do / Avoid" Side-by-Side Directives & Header Micro-Checklist**:
   - Replace verbose text-only green/red boxes in *Photography Directives* with clear visual comparison thumbnails: a crisp single leaf blade with a green `✓ Good` badge alongside an off-target/cluttered/shadowed leaf with a red `✕ Avoid` badge.
   - Surface a compact `📸 Photo Tips for 95%+ Accuracy` expandable micro-checklist directly in the *Leaf Diagnosis Intake* header card, giving users proactive framing guidance at the moment of capture.
6. **Categorized Crop Conditions and Contextual Navigation Triggers**:
   - Group the conditions within each crop card into logical botanical categories (`Fungal Pathologies`, `Bacterial Blights`, `Viral & Foliar Pests`, `Healthy Baseline`), or display the top 4 urban campus conditions with a toggleable `+N more conditions` disclosure.
   - Update the crop card action buttons to explicit directional CTAs (`Scan Tomato Leaf ↑`, `Scan Eggplant Leaf ↑`, `Scan Okra Leaf ↑`) that smooth-scroll directly to the hero intake console and pre-select the corresponding target crop.

## User Stories

1. As an Urban Farmer using a desktop browser, I want the home page layout container to expand to 1140px, so that multi-column cards have ample horizontal space and the interface does not feel cramped inside a narrow column.
2. As an Urban Farmer on desktop, I want the floating top navbar to match the widened 1140px container, so that the wordmark, navigation links, and user profile information have comfortable breathing room.
3. As an Urban Farmer landing on the home page, I want an asymmetric 2-column hero layout with the value proposition on the left and the Leaf Diagnosis Intake card on the right, so that the upload tool is immediately accessible at eye level without scrolling.
4. As an Urban Farmer viewing the hero section, I want the `01 → 02 → 03` diagnostic pipeline steps stacked vertically in the left column alongside the headline, so that I understand the capture-to-remediation workflow before I interact with the upload tool.
5. As an Urban Farmer on mobile devices (<768px), I want the asymmetric 2-column hero to collapse gracefully into a stacked single column (headline, intake card, process steps), so that the upload dropzone remains above the mobile fold.
6. As an Authenticated Urban Farmer, I want the `Log Out` button in the top navbar to be styled as a subtle ghost or outline button next to my username, so that an exit action does not distract from scanning tasks with high-contrast bright yellow styling.
7. As an Urban Farmer looking at the Leaf Diagnosis Intake dropzone, I want a prominent, solid primary action button (`Select Leaf Photo` / `Open Camera`), so that the main interactive action on the page visually dominates over passive instructional text.
8. As an Urban Farmer dragging an image or clicking the dropzone, I want the primary upload button to respond with tactile hover and active states while respecting keyboard activation (`Enter` / `Space`), so that submitting a photo is intuitive and accessible.
9. As an Urban Farmer reviewing the Four Field-Tested Guarantees, I want the 4 cards to sit comfortably across the widened 1140px grid, so that card headings remain on 1 or 2 lines without awkward 3-line word wrapping.
10. As an Urban Farmer exploring the home page, I want the quick-test sample chips inside the Hero Intake console to feature enlarged 40x40px thumbnails, so that I can easily inspect the specimen condition before running a test.
11. As a First-Time Visitor evaluating CropLens, I want the specimen section below the hero to preview a completed diagnosis report (showing the leaf alignment reticle, confirmed diagnosis, confidence percentage, and organic IPM snippet), so that I see the diagnostic value before uploading my own photo.
12. As an Evaluator interacting with specimen sample cards, I want their action buttons to use secondary tonal styling (`#E8F3EC` tint with dark green text and border), so that secondary demo actions do not visually compete with the primary hero upload tool.
13. As an Urban Farmer preparing to photograph a leaf, I want a `📸 Photo Tips for 95%+ Accuracy` micro-checklist drawer inside the intake console header, so that I can review framing requirements right before selecting a file.
14. As an Urban Farmer reviewing Photography Directives, I want side-by-side visual comparison thumbnails showing a green `✓ Good` single leaf next to a red `✕ Avoid` cluttered leaf, so that I understand optical framing rules at a glance without reading dense text paragraphs.
15. As an Urban Farmer inspecting the lighting and distance directives, I want visual Do and Avoid image cards for natural daylight vs harsh shadows, and close-up leaf blade vs distant whole-plant photos, so that common photographic errors are eliminated before capture.
16. As an Urban Farmer reviewing Supported Urban Crops, I want the foliar conditions on each crop card organized into categories (Fungal, Bacterial, Viral/Pest, Healthy Baseline) or limited to top campus conditions with an expander, so that the card does not appear as a chaotic wall of text pills.
17. As an Urban Farmer clicking `Scan Tomato Leaf ↑` on a crop card, I want the window to smooth-scroll up to the Hero Intake Console and pre-stage the target crop filter, so that I can immediately upload a photo with the correct crop pre-locked.
18. As a Bilingual Urban Farmer, I want all newly added or restructured home page text (photo tips drawer, visual comparison captions, category headers, directional CTAs) to be fully localized in both English and Filipino, so that vernacular language preferences are respected without untranslated strings.
19. As a Screen Reader User, I want all visual comparison thumbnails to have descriptive `alt` text and ARIA badges (`aria-label="Good: Single centered leaf blade"`, `aria-label="Avoid: Multiple overlapping leaves"`), so that non-sighted users receive identical photographic guidance.
20. As a Developer maintaining the CropLens test suite, I want comprehensive component integration tests covering container widths, 2-column hero structure, primary CTA prominence, visual directives, and smooth-scroll triggers, ensuring zero regressions across all responsive breakpoints.

## Implementation Decisions

### 1. Viewport Container Expansion & Responsive Grid System
- Modify the main layout container width on the Home page and the floating Navbar from `max-w-5xl` (~1024px) to `max-w-[1140px]` (matching standard 1140px desktop grid systems with `px-6 sm:px-8` horizontal gutters).
- The *Four Field-Tested Guarantees* section will span the full 1140px container using a 4-column desktop grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6`), giving each card ~250px of horizontal room to keep headings on 1–2 lines.
- The footer and auxiliary research accordion will adopt the matching 1140px container for full visual alignment.

### 2. Two-Column Asymmetric Hero Architecture
- Restructure the top hero section (`bg-canvas-warm`) into a 12-column asymmetric desktop grid (`lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12 items-start`):
  - **Left Column (`lg:col-span-5` / ~42%)**:
    - Institutional badge (`QCU Urban Agriculture Program`) and leaf icon.
    - Georgia display serif headline (`display-serif-md` / `text-3xl lg:text-4xl xl:text-[42px] leading-tight`).
    - Signature 40×4px Harvest Gold rule (`accent-gold`).
    - Grounded subheadline in `text-ink/80` (`text-sm lg:text-base`).
    - Vertically stacked `01 → 02 → 03` Diagnostic Pipeline Stepper: each step rendered as a compact botanical card with monospace step number (`01`, `02`, `03`), Lucide icon (`Camera`, `Leaf`, `ShieldCheck`), bold title, and concise explanation.
  - **Right Column (`lg:col-span-7` / ~58%)**:
    - Houses the *Leaf Diagnosis Intake Console* right at eye level (`max-w-[640px] xl:max-w-[680px]` width constraint to keep upload ergonomics focused).
  - On mobile viewports (`<1024px`), the layout gracefully collapses into a vertical stack: Headline & subheadline first, then the Intake Console, followed by a compact horizontal or stacked 3-step pipeline.

### 3. CTA Contrast & Button Hierarchy Realignment
- **Floating Navbar Sign-Out**:
  - Update the user profile display in `web/src/components/navbar.tsx`: render the authenticated user's name (`Lhar Sabinorio`) and role badge alongside a subtle ghost/outline sign-out button (`variant="ghost"` with low-contrast `text-white/80 hover:text-white hover:bg-white/10`).
  - Reserve the signature buttercup yellow pill (`bg-[#fef08a]`) strictly for the `SCAN` CTA.
- **Dropzone Primary Action Button**:
  - Inside `HeroIntakeConsole.tsx`, add an authoritative primary CTA button directly below the upload icon and prompt:
    - Text: `Select Leaf Photo` (or `Open Camera` on touch devices) paired with an upload icon.
    - Styling: Solid Action Charcoal (`bg-[#2a2e2a] hover:bg-[#3e443e] text-white`) or deep botanical forest (`bg-[#144222] hover:bg-[#1b552c] text-white`) with high-contrast text, `min-h-[44px]`, rounded corners (`rounded-xs`), and tactile hover/focus states.
- **Herbarium Specimen Buttons**:
  - Demote specimen action buttons from full-bleed solid green to secondary tonal styling:
    - Background: Light botanical mint tint (`#E8F3EC` or `bg-emerald-50/60`).
    - Text & Border: Deep botanical forest (`text-[#144222]` or `text-emerald-900`, `border border-emerald-200/80 hover:bg-emerald-100/60`).

### 4. Specimen Output Preview & Quick-Test Chip Enhancement
- In `HeroIntakeConsole.tsx`, enhance the quick-sample strip:
  - Increase thumbnail dimensions to `40x40px` (`w-10 h-10 rounded-xs`).
  - Display the crop badge, condition title, and Linnaean scientific binomial in Georgia serif italic.
- Repurpose the lower specimen section into a **Sample Diagnostic Report Preview**:
  - Instead of acting as an identical duplicate trigger to the hero chips, present an interactive or static preview card illustrating a verified diagnosis report:
    - Sample scanned leaf with the Redwood Botanical reticle and foreground isolation frame.
    - Confirmed diagnosis pill (`Tomato Bacterial Spot • 96.4% Confidence`).
    - Highlighted DA-BAR organic remediation snippet (e.g., copper hydroxide application and affected leaf pruning).
    - An invitation button (`Try This Sample in Workstation →`) styled with secondary tonal aesthetics.

### 5. Visual "Show, Don't Tell" Photography Directives & Intake Micro-Checklist
- **Side-by-Side Visual Directives**:
  - In `PhotographyDirectives.tsx`, transform each of the 3 directive cards from text-heavy colored boxes into side-by-side visual examples:
    - **Directive 1 (Single Leaf)**: Good photo (isolated single leaf blade on neutral ground with `✓ Good` green badge) vs Avoid photo (cluttered canopy/overlapping foliage with `✕ Avoid` red badge).
    - **Directive 2 (Natural Light)**: Good photo (diffused even daylight with `✓ Good`) vs Avoid photo (harsh glare/deep flash shadow with `✕ Avoid`).
    - **Directive 3 (Framing & Focus)**: Good photo (filling 70–80% frame, sharp lesion focus with `✓ Good`) vs Avoid photo (blurry, distant whole plant with `✕ Avoid`).
- **Intake Header Micro-Checklist Drawer**:
  - In `HeroIntakeConsole.tsx`, add a collapsible or popover micro-checklist trigger in the console header:
    - Label: `📸 Photo Tips for 95%+ Accuracy`.
    - Content: Compact 3-point checklist (`1 Single Leaf`, `Even Daylight`, `Fill 70–80% Frame`) with quick reference visual cues, accessible without scrolling down the page.

### 6. Supported Crops Card Refinement & Directional Scrolling
- In `SupportedCropsRoster.tsx`:
  - Categorize the conditions list for each crop (Tomato, Eggplant, Okra) into botanical groupings (`Fungal`, `Bacterial`, `Viral & Pests`, `Healthy Baseline`), or display the top 4 most prevalent conditions on QCU urban farms with a `+N more conditions` expandable disclosure.
  - Revise the card footer CTA button from generic `Diagnose [Crop] →` to an explicit directional action:
    - Label: `Scan Tomato Leaf ↑` / `Scan Eggplant Leaf ↑` / `Scan Okra Leaf ↑` (and Filipino equivalents: `I-scan ang Dahon ng Kamatis ↑`, etc.).
    - Action: Smoothly scrolls the window to `#hero-intake-console` and passes the selected crop key to the intake state.

### 7. Bilingual i18n Dictionary Additions
- Extend both `web/src/locales/en.json` and `web/src/locales/fil.json` with all new keys for:
  - Hero primary CTA button (`home.console.selectFileCta`, `home.console.openCameraCta`).
  - Micro-checklist drawer (`home.console.photoTipsTitle`, `home.console.photoTipsSummary`).
  - Visual directive badges and captions (`home.photography.goodLabel`, `home.photography.avoidLabel`, etc.).
  - Crop condition categories and expander toggles (`home.crops.showMore`, `home.crops.showLess`, `home.crops.categoryFungal`, etc.).
  - Directional scan buttons (`home.crops.scanTomatoAction`, `home.crops.scanEggplantAction`, `home.crops.scanOkraAction`).

## Testing Decisions

### Good Test Principles
- Test external behavior and user-perceivable DOM output rather than internal React state or private helpers.
- Verify responsive layout class contracts (`max-w-[1140px]`, 2-column grid structure on `lg` breakpoint).
- Verify interactive triggers: clicking dropzone primary button triggers file selection; clicking crop card CTA smooth-scrolls and pre-selects crop; expanding photo tips drawer reveals framing criteria.
- Verify accessibility attributes: `aria-expanded` on drawers/expanders, descriptive `alt` text on visual comparison thumbnails, and appropriate touch targets (`>=44px`/`>=48px`).

### Seams to Test
1. **Primary Testing Seam**: Vitest + React Testing Library component integration suite at `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`:
   - Viewport container width verification on `HomePage` and `Navbar` (`max-w-[1140px]` or `max-w-6xl`).
   - Asymmetric 2-column hero structure: left column contains the headline, gold rule, and `01-02-03` stepper; right column contains `HeroIntakeConsole`.
   - Dropzone primary CTA button rendering (`Select Leaf Photo`), styling, and keyboard/click event dispatch.
   - Navbar authentication state: user name `Lhar Sabinorio` rendered with ghost/outline sign-out button; no bright yellow exit buttons.
   - Photography tips micro-drawer toggle in the intake header.
   - Side-by-side visual Do/Avoid cards in `PhotographyDirectives`.
   - Supported crops condition categorizations, expander toggle, and directional `Scan [Crop] Leaf ↑` smooth-scroll trigger.
2. **Contract & Regression Seams**:
   - Updates to `web/src/__tests__/herbarium-specimen-tray.test.tsx` and `web/src/__tests__/guarantee-card.test.ts` to validate the secondary tonal button styling and 4-column layout without heading truncation.
   - Bilingual dictionary verification: `node web/scripts/verify-i18n.js` ensuring 100% parity across English and Filipino keys.
   - Next.js production build: `npm.cmd --prefix web run build`.
   - Pytest contract validation: `py -m pytest tests/test_web_pwa_arkui.py`.

### Prior Art
- `web/src/__tests__/herbarium-specimen-tray.test.tsx` (carousel testing, touch targets, keyboard navigation).
- `web/src/__tests__/guarantee-card.test.ts` (guarantee strip layout tokens and accessibility).
- `web/src/__tests__/crop-mismatch-alert.test.tsx` (Ark UI dialog integration, bilingual state).

## Out of Scope

- Changes to the core deep learning inference pipeline, DINOv3 model weights, or Python FastAPI endpoints.
- Changes to the post-scan diagnosis workstation layout on `/scan` (which was already redesigned and stabilized under ADR-0024/ADR-0025).
- Modifying database schemas or Prisma models for scan history records.
- Creating native mobile camera drivers beyond standard HTML5 `<input type="file" capture="environment">`.

## Further Notes

- The 1140px maximum container width aligns with classical editorial grid systems (12 columns at 72px with 24px gutters, totaling 1128px–1140px), resolving the "skinny column" visual squeeze while maintaining Redwood Botanical elegance.
- The 2-column asymmetric hero places the primary utility (leaf intake) immediately adjacent to the value proposition, reducing interaction distance and time-to-first-scan for smallholder farmers.
