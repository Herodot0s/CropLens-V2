<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Mobile-First Ergonomics, Compact Mobile Views, and Plain-Language Farmer UX Overhaul -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-mobile-ergonomics-and-plain-language-farmer-ux-20261119 -->
<!-- DSH-CREATED: 2026-11-19T07:51:00.000Z -->

## Origin & Maintainer's Words

Source: `/grill-with-docs` + live `/browser` mobile (`375×812`) responsiveness and copy audit session (2026-11-19):
> "/grill-with-docs Can you open the /browser and observe/analyze the web app responsiveness in the mobile, analyze what to remove and improve, also analyze the language and text used if its relevant or too much overcomplex word used."

Governing decisions: **ADR-0031** (new), amending ADR-0024, ADR-0025, ADR-0027, and ADR-0030.
Terminology aligned strictly with [`GLOSSARY.md`](../../GLOSSARY.md): `Primary Diagnosis`, `Specimen Advisory`, `Standard Advisory`, `Advisory Reference`, `Curated Advisory Corpus`, `Diagnostic Class Catalog` (user-facing UI label: **Leaf Disease & Pest Guide** / **Guide**), `Diagnostic Scan Record`, `Diagnostic Summary Card`, `Vernacular Localization`, `Hierarchical Crop Gating`, `Crop Mismatch Rejection`, `Out-of-Distribution Rejection`, `Admin Console`, `Urban Farmer`, `Admin`.

## Problem Statement

A live mobile browser audit (`http://localhost:3000` at `375×812`) across `/`, `/scan`, `/history`, `/classes`, `/auth/login`, `/auth/register`, and `/admin` identified three systemic problems hurting mobile field usability for QCU students and community `Urban Farmers`:

1. **Mobile Responsiveness, Above-the-Fold Pushdown & Scroll Exhaustion (`375×812`)**:
   - **Primary Camera Action Below the Fold**: On [`web/src/app/page.tsx`](../../web/src/app/page.tsx), the 2-line QCU badge, 3-line H1, subtitle, `"Leaf Diagnostic Intake"` card header, 2-line `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` badge, and 2-row crop filter pills push `"Open Camera"` below the fold (`y ≈ 705px+`). On [`web/src/app/scan/page.tsx`](../../web/src/app/scan/page.tsx), the hero header plus [`CropSelectorCard.tsx`](../../web/src/app/scan/_components/CropSelectorCard.tsx) (`"Step 1: Select Target Crop"`) push [`ViewfinderConsole.tsx`](../../web/src/app/scan/_components/ViewfinderConsole.tsx) (`"Step 2"`) completely offscreen and lock the camera until a crop is selected in Step 1.
   - **21 Touch Targets Under `44×44px`**: Top masthead `"SCAN"` pill (`62×28px`), hamburger button (`32×32px`), brand logo link (`86×24px`), home crop filter pills (`26px` tall), 12 condition links inside [`SupportedCropsRoster.tsx`](../../web/src/app/_components/SupportedCropsRoster.tsx) (`26px` tall), and 3 `"+N more conditions"` buttons (`36px` tall).
   - **Extreme Vertical Scroll Depth**:
     - `/` stretches to `4,624px` (~5.7 phone screens) across 5 content bands plus the `"Research & ML Architecture Methodology"` accordion and a `~120px` bottom gap.
     - `/history` stretches to `7,212px` (~8.9 phone screens for 10 records) because every record renders a full `4:3` image card overlaid with 3 floating pills (`"On-Device DINOv3"` / `"Cloud Verified"`, `"Specimen Advisory"`, crop pill).
     - `/classes` stretches to `16,665px` (~20.5 phone screens) stacking all 24 full-detail class cards vertically.
   - **Top Masthead & Bottom Dock Collisions**: Every mobile screen renders both the sticky top `"SCAN"` pill in [`navbar.tsx`](../../web/src/components/navbar.tsx) and the fixed center `"Scan"` shutter in [`bottom-action-dock.tsx`](../../web/src/components/bottom-action-dock.tsx). Full-height modals (`/history` Details, `/classes` Inspect) collide with the floating top masthead, while `/auth/register` and `/scan` lower controls sit behind the fixed bottom dock before scrolling.

2. **Redundant & Cluttered Mobile UI Blocks**:
   - `"Research & ML Architecture Methodology"` accordion on `/` exposes `DINOv3 ViT-B/16 @ 512px`, `Sub-Center ArcMargin (s=64, m=0.5, K=3)`, and `intra-class angular clusters` on the farmer landing page.
   - `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` on `/` and `"DINOv3 Engine Ready"` on `/scan` consume vertical height above the fold for developer telemetry.
   - Sample leaf buttons in [`HeroIntakeConsole.tsx`](../../web/src/app/_components/HeroIntakeConsole.tsx) and filter buttons in [`history/page.tsx`](../../web/src/app/history/page.tsx) and [`CropSelectorCard.tsx`](../../web/src/app/scan/_components/CropSelectorCard.tsx) render scientific Latin binomials (*Solanum lycopersicum (Xanthomonas perforans)*) that truncate or crowd narrow mobile buttons.
   - Floating technical badges (`"On-Device DINOv3"`, `"Cloud Verified"`, `"Specimen Advisory"`) cover leaf thumbnails on `/history`, and the `/history` Details modal renders a raw `"Cloud Verifier Rationale"` box (`"Local model resolved diagnosis with high margin; escalation threshold not triggered."`).
   - Inline academic citation chips (`[4 · UC IPM 2022]`, `[1 · FPA 2026]`) appear at the end of every treatment bullet inside [`PhasedRemediation.tsx`](../../web/src/components/phased-remediation.tsx) and [`ClassesCatalogClient.tsx`](../../web/src/app/classes/_components/ClassesCatalogClient.tsx), duplicating the collapsible `"Sources & Review"` ([`AdvisorySourcesSection.tsx`](../../web/src/components/advisory-sources-section.tsx)) drawer directly below.

3. **Over-Complex English Jargon & Unnatural/Incomplete `FIL` Copy**:
   - **Clinical & ML English Jargon in [`web/src/lib/i18n.ts`](../../web/src/lib/i18n.ts)**: Terms like `"Leaf Diagnostic Intake"`, `"Foliar Diagnostic Workstation"`, `"Herbarium Diagnostic Archives"`, `"campus diagnostic examinations"`, `"Diagnostic Class Catalog"`, `"Classes"` (nav tab), `"Solanaceous and Malvaceous staples"`, `"arthropod pest damage pattern"`, `"morphological symptom traits"`, `"bio-rational remedies"`, `"chlorotic boundary margin around necrotic center"`, `"fungal pycnidia, or bacterial ooze"`, and the global footer `"DINOv3 ViT-B/16 Metric Taxonomy & DA-BAR 3-Tier IPM Field Protocol"` read like a computer-vision thesis rather than a practical field tool.
   - **Restrictive Auth Copy**: `/auth/login` and `/auth/register` ask for `"Campus Email Address"` (`farmer@qcu.edu.ph`) and display `"Linnaean Research Instrument"`, confusing community/barangay urban farmers who use personal email addresses.
   - **Jarring English Chrome Inside `FIL` Views**: Toggling `FIL` on `/classes` and `/history` translates card paragraphs while leaving page headings, filter chips (`"All Crops"`, `"All Categories"`, `"Healthy Baselines"`), etiology badges (`"Viral & Pests"`, `"Fungal"`), and card CTAs (`"Inspect Class & IPM"`) in English.
   - **Awkward Conyo Taglish & Unexplained Pathology Terms in [`i18n.ts`](../../web/src/lib/i18n.ts) and [`advisories.json`](../../advisories.json)**: Phrases such as `"Mga actual na signs at itsura ng spots para sa na-detect na sakit"`, `"nagiging cause ng paninilaw"`, `"I-check ang ilalim ng mga dahon every week"`, `"Huwag patayin ang mga friendly insects"`, and unexplained English terms inside Tagalog sentences (`"pycnidia"`, `"water-soaked lesions"`, `"bacterial ooze"`, `"sooty mold"`) reduce clarity for Filipino farmers.

## Solution & Implementation Decisions

### 1. Plain-Language Farmer Register & Admin-Only Telemetry (Amends ADR-0024)
- **Confine ML & Pipeline Telemetry to `/admin/*`**:
  - Remove the `"Research & ML Architecture Methodology"` accordion section from [`web/src/app/page.tsx`](../../web/src/app/page.tsx).
  - Remove `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` from [`HeroIntakeConsole.tsx`](../../web/src/app/_components/HeroIntakeConsole.tsx) and `"DINOv3 Engine Ready"` / `"Foliar Diagnostic Workstation"` from [`web/src/app/scan/page.tsx`](../../web/src/app/scan/page.tsx).
  - Remove `"On-Device DINOv3"`, `"Cloud Verified"`, and `"Specimen Advisory"` floating badges from `/history` card thumbnails, and remove the `"Cloud Verifier Rationale"` block from the farmer-facing `/history` Details modal and [`PrescriptionCardDialog.tsx`](../../web/src/components/prescription-card-dialog.tsx) (retaining verifier telemetry strictly in `/admin/scans` and `/admin/model`).
  - Update the global footer in [`web/src/app/layout.tsx`](../../web/src/app/layout.tsx) from `"DINOv3 ViT-B/16 Metric Taxonomy & DA-BAR 3-Tier IPM Field Protocol"` to plain farmer-facing copy (`"Leaf Disease & Pest Guide • Practical 3-Step IPM Care"`).
- **Plain-Language English Copy in [`web/src/lib/i18n.ts`](../../web/src/lib/i18n.ts) & Routes**:
  - Rename user-facing navigation and dock labels for `/classes` from `"Classes"` to **`"Guide"`**, and rename the `/classes` page heading from `"Diagnostic Class Catalog"` / `"QCU Herbarium Reference • 24 Diagnostic Classes"` to **`"Leaf Disease & Pest Guide"`** / **`"QCU Urban Farming Guide • 24 Plant Conditions"`**.
  - Rename `"Leaf Diagnostic Intake"` → **`"Check a Leaf"`**, `"Foliar Leaf Scanner"` → **`"Scan a Leaf"`**, `"Herbarium Diagnostic Archives"` / `"Diagnostic Scan History"` → **`"Saved Leaf Scans"`** / **`"Scan History"`**, `"campus diagnostic examinations"` → **`"saved scans"`**.
  - Replace botanical/academic jargon on `/`, `/scan`, `/classes`, and `/history` (`"Solanaceous and Malvaceous staples"` → `"Tomato, Eggplant, and Okra"`, `"foliar diagnostics"` → `"leaf disease and pest checks"`, `"bio-rational remedies"` → `"safe organic treatments"`, `"Photography Directives"` → `"Photo Tips"`).
  - Simplify `matrix.*` symptom profile descriptions in `en` (`"Lesion diameter and geometric boundary shape"` → `"Size and shape of the spots"`, `"Yellowish chlorotic boundary margin around necrotic center"` → `"Yellow ring around the dead spot"`, `"Visible fruiting bodies, fungal pycnidia, or bacterial ooze"` → `"Visible mold, tiny black dots, or sticky bacterial droplets"`).
  - Update `/auth/login` and `/auth/register` labels: `"Campus Email Address"` → **`"Email Address"`** (`"farmer@qcu.edu.ph or personal email"`), and remove `"Linnaean Research Instrument"`.
  - Restrict scientific Latin binomials (*Solanum lycopersicum*, *Xanthomonas perforans*, etc.) to a quiet secondary subtitle inside full detail headers (`DiagnosisWorkstation`, `/classes` modal header, `/history` modal header), removing them from crop filter pills, sample chips, and summary cards.

### 2. Expanded Scoped `Vernacular Localization` & Natural Tagalog Copy (Amends ADR-0025)
- **Full In-View `FIL` Localization on `/scan`, `/classes`, and `/history`**:
  - Keep the top masthead and bottom dock navigation shell in concise English (`Home`, `Scan`, `History`, `Guide`), while localizing all supporting filter chips, category pills, counts, section headers, and modal CTAs within `/scan`, `/classes`, and `/history` whenever `diagnosticLanguage === "fil"` (e.g., `"Lahat ng Pananim"`, `"Lahat ng Kategorya"`, `"Amag (Fungal)"`, `"Virus at Peste"`, `"Bacteria"`, `"Malusog na Dahon"`, `"Tingnan ang Sintomas at Lunas"`, `"I-scan ang Dahon ng..."`).
- **Natural Conversational Filipino/Taglish in [`i18n.ts`](../../web/src/lib/i18n.ts) & [`advisories.json`](../../advisories.json)**:
  - Replace awkward conyo Taglish in `i18n.ts` and `advisories.json` (e.g., `"Mga actual na signs at itsura ng spots para sa na-detect na sakit"` → `"Mga nakikitang palatandaan at itsura ng batik sa dahon"`, `"nagiging cause ng paninilaw"` → `"nagdudulot ng paninilaw"`, `"I-check ang ilalim ng mga dahon every week"` → `"Suriin ang ilalim ng mga dahon linggo-linggo"`, `"Huwag patayin ang mga friendly insects"` → `"Huwag patayin ang mga kakamping insekto"`).
  - Pair retained English pathology terms in `advisories.json` (`pycnidia`, `bacterial ooze`, `water-soaked lesions`, `chlorotic halo`, `sooty mold`, `shot-hole`) with plain Tagalog explanations in parentheses or direct conversational Tagalog equivalents, then run `python scripts/sync_web_corpus.py` and `npm.cmd --prefix web run i18n:verify`.

### 3. Above-the-Fold Camera-First Mobile Layout (`/` & `/scan`, Amends ADR-0027)
- **Top Masthead & Bottom Dock Deduplication**:
  - In [`web/src/components/navbar.tsx`](../../web/src/components/navbar.tsx), hide the top-bar yellow `"SCAN"` pill on mobile viewports (`hidden md:inline-flex`) where [`BottomActionDock`](../../web/src/components/bottom-action-dock.tsx) is active, and enlarge the mobile hamburger button and brand link to `min-h-[44px] min-w-[44px]`.
- **Home (`/` — [`page.tsx`](../../web/src/app/page.tsx) & [`HeroIntakeConsole.tsx`](../../web/src/app/_components/HeroIntakeConsole.tsx))**:
  - Compact mobile hero spacing (`py-5 sm:py-10`) and headline sizing (`text-2xl sm:text-4xl`) so the intake card starts high in the viewport.
  - Inside `HeroIntakeConsole`, remove the `"ENGINE: READY"` banner, render the 3 crop scope pills (`Tomato`, `Eggplant`, `Okra`) in a single-row `grid-cols-3` bar with `min-h-[44px]` touch targets, reduce mobile dropzone vertical padding (`py-5 sm:py-10`), and remove Latin binomials from the 3 sample leaf buttons so `"Open Camera"` / `"Select Leaf Photo"` is visible above the fold on `375×812`.
  - Collapse the 3-step `"Diagnostic Pipeline"` on mobile (`<640px`) into a compact single-card 1-line summary strip (`"1. Snap Leaf → 2. Get Diagnosis → 3. Follow Care Steps"`), keeping the 3 cards on `sm:+`.
- **Scanner (`/scan` — Single-Card Unified Intake)**:
  - Merge Step 1 ([`CropSelectorCard.tsx`](../../web/src/app/scan/_components/CropSelectorCard.tsx)) and Step 2 ([`ViewfinderConsole.tsx`](../../web/src/app/scan/_components/ViewfinderConsole.tsx)) into a single compact above-the-fold intake workspace on `/scan`:
    - Top of card: single-row 3-pill crop selector (`Tomato`, `Eggplant`, `Okra`, `min-h-[48px]`, no Latin subtitles).
    - Directly below inside the same card: **always-enabled** `"Open Camera"` and `"Upload from Gallery"` buttons (plus the 1-line demo leaf trigger).
    - If the user captures or selects a photo before tapping a crop pill, stage and preview the photo immediately, highlight the 3 crop pills at the top of the card with a clear inline prompt (`"Tap Tomato, Eggplant, or Okra above to analyze this leaf"`), and automatically trigger diagnosis (`executeDiagnosis(crop)`) as soon as they tap a crop pill (or via the `"Analyze Leaf"` button once a crop is chosen).

### 4. Compact Mobile Row Layouts (`/classes` & `/history`) & Clean Treatment Bullets (Amends ADR-0030)
- **Compact Mobile Rows on `/classes` ([`ClassesCatalogClient.tsx`](../../web/src/app/classes/_components/ClassesCatalogClient.tsx))**:
  - On mobile (`<640px` / `sm:hidden`), render each class in `filteredClasses` as a compact horizontal touch row (`min-h-[76px]`, `64×64px` square `rounded-xs` leaf thumbnail on the left, condition title + crop pill + etiology pill + 1-line clinical summary on the right, `ChevronRight` affordance) that opens the inspection dialog on tap—reducing mobile scroll depth from `16,665px` (~20.5 screens) to ~3.5 screens.
  - Preserve the existing `sm:grid-cols-2 lg:grid-cols-3` visual card grid for `sm:+` viewports.
- **Compact Mobile Rows on `/history` ([`web/src/app/history/page.tsx`](../../web/src/app/history/page.tsx))**:
  - On mobile (`<640px`), render each `Diagnostic Scan Record` as a compact horizontal touch row (`64×64px` clean leaf thumbnail on the left + condition title, crop pill, confidence band badge, formatted date, and a `44×44px` delete button on the right; tapping the row opens the Details modal).
  - On tablet/desktop (`sm:+`), retain the 2/3-column card grid with the floating `"On-Device DINOv3"` / `"Cloud Verified"` / `"Specimen Advisory"` badges removed from the photo.
- **Remove Inline Citation Brackets from Treatment Bullets**:
  - In [`PhasedRemediation.tsx`](../../web/src/components/phased-remediation.tsx) and [`ClassesCatalogClient.tsx`](../../web/src/app/classes/_components/ClassesCatalogClient.tsx), remove inline `<CitationChipList>` rendering from individual remediation bullet items so treatment instructions read cleanly on mobile. Keep [`AdvisorySourcesSection.tsx`](../../web/src/components/advisory-sources-section.tsx) (`"Sources & Review"`) directly below the remediation block as the sole, clean reference drawer.
- **Touch Target Floor (`≥44×44px`) & Safe Modal/Dock Clearance**:
  - Upgrade all condition links and `"+N more"` buttons in [`SupportedCropsRoster.tsx`](../../web/src/app/_components/SupportedCropsRoster.tsx) to `min-h-[44px]`.
  - Update [`dialog.tsx`](../../web/src/components/ui/dialog.tsx) and modal containers in `/classes` and `/history` so mobile dialogs respect top safe clearance below the sticky masthead (or render above with clean sticky header bar and `44×44px` close button) and pad above the bottom safe area.
  - Ensure `/auth/login`, `/auth/register`, `/scan`, `/history`, and `/classes` containers have bottom padding clearance above the fixed `BottomActionDock`.

## Proposed Ticket Slicing

1. **Ticket 01 — Domain Docs (`GLOSSARY.md`, `ADR-0031`), Plain-Language English Copy, and Natural `FIL` Corpus & Dictionary Overhaul**:
   Update `GLOSSARY.md` and `ADR-0031`; rewrite clinical/ML English strings and awkward conyo Taglish in `web/src/lib/i18n.ts` and `advisories.json`; pair retained pathology terms in `advisories.json` with plain Tagalog explanations; re-run `scripts/sync_web_corpus.py`; update `web/scripts/verify-i18n.js` if new diagnostic/catalog keys are added; and update auth email labels on `/auth/login` and `/auth/register`.
2. **Ticket 02 — Mobile Navigation Deduplication, `≥44px` Touch Targets, and Home (`/`) Above-the-Fold & Scroll Compression**:
   Hide the duplicate mobile top-masthead `"SCAN"` pill (`hidden md:inline-flex`), rename `"Classes"` to `"Guide"` in `navbar.tsx` and `bottom-action-dock.tsx`, enforce `≥44×44px` touch targets across `navbar.tsx`, `HeroIntakeConsole.tsx`, and `SupportedCropsRoster.tsx`, remove `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` and Latin binomials from `HeroIntakeConsole`, collapse the mobile 3-step pipeline strip, and remove the `"Research & ML Architecture Methodology"` section from `web/src/app/page.tsx`.
3. **Ticket 03 — Unified Single-Card Camera-First Intake on `/scan`**:
   Remove `"DINOv3 Engine Ready"` / `"Foliar Diagnostic Workstation"` header telemetry on `/scan`, merge `CropSelectorCard` and `ViewfinderConsole` into a single above-the-fold card with a single-row 3-pill crop selector (`min-h-[48px]`, no Latin binomials) above always-enabled Camera/Gallery triggers, and support staging a captured photo before crop selection with one-tap crop-pill execution.
4. **Ticket 04 — Compact Mobile Rows on `/classes` & `/history`, Inline Citation Chip Removal, and Modal/Dock Clearance**:
   Implement compact horizontal touch rows (`<640px`) on `/classes` and `/history`, localize all supporting controls on `/classes` and `/history` when `FIL` is active, strip floating pipeline badges and `"Cloud Verifier Rationale"` from `/history` and `PrescriptionCardDialog`, remove inline `<CitationChipList>` brackets from individual IPM bullets in `PhasedRemediation.tsx` and `ClassesCatalogClient.tsx`, and fix modal top-masthead and bottom-dock overlap across mobile routes.

## User Stories

1. As an `Urban Farmer` on a `375×812` mobile phone, I want the crop pills and `"Open Camera"` button visible above the fold on both `/` and `/scan` without scrolling past status banners or locked Step 1 cards.
2. As an `Urban Farmer` on `/scan`, I want to be able to snap or pick a leaf photo immediately even if I haven't tapped a crop pill yet, and then tap `Tomato`, `Eggplant`, or `Okra` to run the diagnosis right away.
3. As an `Urban Farmer` browsing `/classes` (`"Guide"`) or `/history` on a phone, I want a compact list of horizontal rows with thumbnails so I can scan all 24 conditions or my past scans in a few flicks instead of scrolling 20 phone screens.
4. As an `Urban Farmer`, I want plain, practical English and natural conversational Filipino/Taglish without computer-vision jargon (`DINOv3`, `ArcMargin`, `On-Device DINOv3`, `Cloud Verifier Rationale`, `Solanaceous and Malvaceous`) or inline `[4 · UC IPM 2022]` citation brackets interrupting treatment instructions.
5. As a Filipino-speaking `Urban Farmer`, I want toggling `FIL` on `/classes`, `/scan`, and `/history` to translate the filter chips, category badges, and modal buttons alongside the disease guide and treatment steps.
6. As a barangay or community `Urban Farmer` without a `@qcu.edu.ph` address, I want `/auth/login` and `/auth/register` to ask for my `"Email Address"` rather than `"Campus Email Address"`.

## Testing Decisions

Verify via Vitest (`npm.cmd --prefix web test`), `npm.cmd --prefix web run i18n:verify`, `npm.cmd --prefix web run build`, and Pytest (`pytest`):
1. **Bilingual Corpus & Dictionary Gate (`verify-i18n.js` & `test_corpus.py`)**: All 24 classes in `advisories.json` and generated `web/src/generated/corpus-advisories.json` stay in sync, pass `test_corpus.py` reference/allowlist integrity checks, and pass `npm.cmd --prefix web run i18n:verify`.
2. **Home (`/`) & Navigation Render Contracts**: Assert `"Research & ML Architecture Methodology"` and `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` are absent from `/`; nav and dock label `/classes` as `"Guide"`; top-masthead `"SCAN"` link carries responsive `hidden md:inline-flex` visibility; sample chips render crop + condition without Latin binomials; all interactive pills and roster links meet `min-h-[44px]`.
3. **Unified `/scan` Intake Behavior**: Assert `/scan` renders the 3 crop pills (`Tomato`, `Eggplant`, `Okra`) and enabled Camera/Gallery controls inside the unified intake view; capturing/staging an image before selecting a crop displays the image preview and prompts the user to tap a crop pill; selecting a crop when an image is staged enables/triggers diagnosis; `"DINOv3 Engine Ready"` is absent.
4. **`/classes` & `/history` Mobile Rows, `FIL` Control Localization & Clean IPM Bullets**: Assert `/classes` and `/history` render compact row items alongside desktop cards (or responsive unified items), localize filter chips and modal CTAs when `FIL` is active, omit `"On-Device DINOv3"` and `"Cloud Verifier Rationale"` from farmer views, and omit inline `[N · Publisher Year]` citation chips inside `PhasedRemediation` bullets while still rendering `AdvisorySourcesSection` (`"Sources & Review"`).

## Out of Scope

- Changing backend DINOv3 model weights, `Confidence-Gated Cascade` thresholds, or `Hierarchical Crop Gating` backend validation rules.
- Modifying `/admin/*` telemetry tables or removing `DINOv3` / `ArcMargin` / `Cloud Verifier` metrics from the `Admin Console`.
- Removing `AdvisorySourcesSection` (`"Sources & Review"`) or altering the `Curated Advisory Corpus` reference schema established in `ADR-0030`.
