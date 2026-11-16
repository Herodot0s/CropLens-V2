<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Home Craft-Floor Reconciliation, Token Substrate Integrity, and Directive Palette Discipline -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: spec-home-craft-floor-and-token-reconciliation-20261113 -->
<!-- DSH-CREATED: 2026-11-13T12:30:00.000Z -->

## Origin

Critique synthesis and maintainer alignment (2026-11-13) against the homepage audit (`2026-11-13T12-09-53Z__web-src-app-page-tsx`) and updated `DESIGN.md`:
- Address every usability, contrast, typography, token, layout, and accessibility defect surfaced in the critique.
- **Explicit Exclusion — No Shell Language Switcher (ADR-0025)**: Do **not** add an `EN | FIL` language switcher to the masthead or home page. Vernacular Localization remains strictly scoped to diagnostic scan cards, historical scan inspection dialogs, and the scan workstation.
- **Explicit Design Direction — Retain Canopy Forest Floating Pill Masthead**: Retain the redesigned Canopy Forest (`#144222`) floating pill navbar and Buttercup Gold (`#fef08a`) `SCAN` CTA (codified in `DESIGN.md` to reject generic white SaaS header boilerplate), while eliminating its colored glow shadow, off-ramp mobile sheet radius, SVG width attribute error, and sub-12px badge text.

## Problem Statement

Urban Farmers, QCU students, and field evaluators landing on the CropLens V2 home portal face severe visual legibility failures, broken layout proportions inside the intake console, dead crop-filter states, and design-token drift that undermine an otherwise strong botanical field instrument:

1. **Crushed Flex Header and Cramped Photo Tips Drawer inside the Intake Console (P0)**:
   The intake console header wraps the duplicate institutional badge, card title, subtitle, crop scope selector, and 3-column `Photo Tips for 95%+ Accuracy` drawer inside a single flex child beside the non-shrinking engine-ready status pill. On desktop viewports, this squeezes the left stack into roughly 260px—crushing the 3-column drawer into overlapping 75px strips (`"1 Sing..."`, `"Even Daylig..."`) while leaving an awkward white void beneath the status pill.
2. **Dark-on-Dark Illegible Photography Captions and Flattened Text Hierarchy (P1)**:
   Because neutral tokens in the Tailwind theme reference raw hex CSS variables without RGB channels, Tailwind opacity utilities (`bg-canvas/95`, `text-ink/80`, `text-ink/70`, `text-ink/60`) fail to resolve alpha properly. As a result, all six `Good` vs. `Avoid` caption strips in the Photography Directives section render transparent over dark leaf photography, leaving near-black `#141813` text unreadable at 10px–11px. Across the page, 30+ functional labels also drop below the 12px floor (8px–11px), degrading outdoor daylight legibility.
3. **Stale Primary Token, Undocumented Pastel Badges, Glow Shadows, and SVG Console Error (P1)**:
   The root `--primary` CSS variable still resolves to legacy bright emerald (`152 75% 34%`) instead of Action Charcoal (`#2a2e2a`), painting the mobile camera shutter and active dock tabs bright green. Meanwhile, undocumented pastel (`rose-*`, `purple-*`, `amber-*`, `emerald-*`) badges clutter Band 5 (`SupportedCropsRoster`), the floating pill masthead carries an inline colored glow shadow (`rgba(10, 40, 20, 0.45)`), the mobile drawer uses an off-ramp `rounded-2xl` radius, the wordmark `<svg>` throws a DOM console error (`width="auto"`), the viewport `themeColor` uses stale `#16a34a`, and the footer collapses to an anemic single line beneath excessive bottom padding.
4. **Above-the-Fold Content Triplication and Nested Borders (P1)**:
   The QCU Urban Agriculture badge appears twice side-by-side in the hero; photography guidance repeats three times across the hero header drawer, dropzone checklist, and Band 3; and nested bordered cards appear in Band 3 and Band 7.
5. **Disconnected Crop Scope Controls, Missing Okra Sample, and Scroll Occlusion (P2)**:
   Clicking a crop scope button (`Tomato`, `Eggplant`, `Okra`) in the intake console locks it into an untoggleable `#144222` state with no way to clear back to All Crops, fails to update the dropzone prompt, and exposes zero Okra demonstration samples anywhere on the page. Clicking `Scan [Crop] Leaf ↑` in Band 5 scrolls `#hero-intake-console` under the sticky floating masthead without scroll-margin clearance, and desktop 3-column grids announce `aria-roledescription="carousel"` to screen readers despite rendering as static grids. Users also lack keyboard clipboard image paste (`Ctrl+V`) on the intake dropzone.

## Solution

Reconcile the home portal's layout, token substrate, typography, and directive workflow with the updated `DESIGN.md` Redwood Botanical specification while preserving the Canopy Forest floating pill masthead and strictly English shell (ADR-0025):

1. **Distill and Fix the Intake Console Header & Add Ergonomic Intake Shortcuts**:
   - Place the flex header row strictly on the console title and static engine status indicator (removing the decorative `animate-pulse` animation and green dot), allowing the subtitle and crop scope controls to span the full card width cleanly.
   - Eliminate the duplicate QCU eyebrow badge and the crushed collapsible `Photo Tips` drawer from the intake console header, keeping the concise 3-pill inline framing reminder at the point of upload and Band 3's visual directives below.
   - Make crop scope pills (`Tomato`, `Eggplant`, `Okra`) toggleable back to `null` (All Crops), style active selection in Action Charcoal (`#2a2e2a`), dynamically reflect the active crop in the dropzone prompt and primary CTA label, add `scroll-mt-24` clearance so smooth-scroll from Band 5 never tucks under the sticky masthead, support `Ctrl+V` clipboard image paste, and provide Okra demonstration specimen coverage.
2. **Repair the Tailwind RGB Alpha Substrate, Solid Caption Surfaces, and 12px Text Floor**:
   - Expose RGB channel variables for all neutral ladder tokens so Tailwind `/opacity` modifiers compile natively across the app, restoring subtle ink hierarchy (`text-ink/80`, `text-ink/70`).
   - Replace broken `bg-canvas/95` translucent overlays on all six Photography Directives comparison tiles with opaque solid `bg-canvas` strips (`border-t border-hairline`, zero `backdrop-blur`), guaranteeing high contrast in 100,000-lux daylight.
   - Raise every sub-12px functional label, badge, photo caption, and mobile dock label across the homepage and shell to at least `12px` (`text-xs`), normalize cramped `py-0.5` pill padding to comfortable spacing (`py-1 px-2.5`), and enforce zero letter-spacing (`tracking-normal`).
3. **Remap `--primary` to Action Charcoal, Polish the Canopy Forest Masthead, and Unify Neutral Tokens**:
   - Update root CSS `--primary` to Action Charcoal (`#2a2e2a`, HSL `120 5% 17%`) so the mobile camera shutter and active dock tabs unify under Action Charcoal.
   - Preserve the Canopy Forest (`#144222`) floating pill masthead and Buttercup Gold (`#fef08a`) `SCAN` pill CTA per updated `DESIGN.md`, while removing inline colored `rgba(...)` box-shadows (`dark-glow`), aligning the mobile sheet radius to `rounded-xl` (`15px`), omitting the invalid `<svg width="auto">` attribute on the wordmark, raising masthead micro-badges to `12px`, and restoring a structured `min-h-[105px]` institutional QCU footer with `themeColor` aligned to `#15803d`.
   - Replace undocumented pastel (`rose-*`, `purple-*`, `amber-*`, `emerald-*`) condition tags and buttons in Band 5 (`SupportedCropsRoster`) with Redwood Botanical hairline neutral tokens (`bg-canvas-soft`, `border-hairline`, `text-ink`) and `button-secondary` / `button-primary` polarity.
4. **Flatten Nested Card Borders & Restrict Carousel Semantics to Mobile Rails**:
   - Remove redundant nested card borders in Photography Directives comparison frames and Band 7's Research Methodology drawer (using flat tonal wells instead of cards inside bordered cards).
   - Restrict `aria-roledescription="carousel"` and `slide` semantics strictly to mobile horizontal swipe rails rather than static desktop 3-column grids.

## User Stories

1. As an Urban Farmer opening the homepage on desktop, I want the intake console header to align the title and engine status cleanly on one row without crushing the subtitle or crop scope controls into a narrow half-column, so that the upload card reads smoothly with zero dead whitespace.
2. As an Urban Farmer preparing to scan a leaf, I want the intake console to avoid repeating the QCU institutional badge and a crushed `Photo Tips` drawer inside its header, so that I immediately reach the crop selector and leaf dropzone without visual clutter.
3. As an Urban Farmer viewing the `COOPERATIVE DIAGNOSTIC ENGINE: READY` badge, I want a calm static status marker rather than a decorative pulsing green dot, so that static UI labels do not simulate fake real-time telemetry.
4. As an Urban Farmer selecting a target crop (`Tomato`, `Eggplant`, or `Okra`) in the intake console, I want clicking an already active crop button to deselect it back to All Crops, so that I am never trapped in a locked crop selection.
5. As an Urban Farmer who selected a specific crop such as `Okra`, I want the upload dropzone prompt and CTA button to confirm the active crop (and include an Okra quick-sample option), so that I can verify my crop scope and test Okra foliar pathology directly from the homepage.
6. As an Urban Farmer uploading a leaf photo on desktop, I want to paste an image directly from my clipboard (`Ctrl+V` / `Cmd+V`) into the intake console in addition to dragging, browsing, or picking a sample, so that desktop evaluation is effortless.
7. As an Urban Farmer clicking `Scan Tomato Leaf ↑`, `Scan Eggplant Leaf ↑`, or `Scan Okra Leaf ↑` in the supported crops section, I want the page to smooth-scroll with enough top clearance below the sticky Canopy Forest pill masthead, so that the top of the intake console is never occluded.
8. As an Urban Farmer reading the six `Good` vs. `Avoid` Photography Directives comparison cards under bright sunlight, I want every bottom caption to sit on an opaque solid white strip rather than a broken transparent overlay, so that dark `#141813` instructions are 100% legible over leaf photos.
9. As an Urban Farmer or Field Evaluator scanning badges, captions, condition tags, and mobile dock labels, I want every functional text label to be at least `12px` with comfortable padding (`py-1 px-2.5`), so that no text renders as illegible `8px`–`11px` micro-print.
10. As an Urban Farmer on mobile (`390x844`) using the thumb-zone Bottom Action Dock, I want the circular `Scan` camera shutter and active dock state to render in Action Charcoal (`#2a2e2a`) rather than legacy bright emerald green, so that mobile controls match the Redwood Botanical system.
11. As an Urban Farmer viewing the Supported Urban Crops cards (Tomato, Eggplant, Okra), I want category and condition tags to use crisp neutral hairline botanical styling rather than pastel pink, purple, and amber pills, so that the page preserves calm archival visual authority.
12. As an Urban Farmer opening the Research & Methodology accordion in Band 7, I want metric wells to sit inside a single clean surface without double-nested card borders, so that the drawer remains uncluttered.
13. As an Urban Farmer scrolling to the bottom of any page, I want a structured `105px`-height QCU institutional footer aligned to the `1140px` editorial grid without a large empty white gap above it on desktop.
14. As a Screen Reader User on desktop, I want 3-column static grids in Photography Directives and Supported Crops to expose standard grid/list landmark semantics rather than announcing `carousel` slides, while keeping carousel semantics for mobile horizontal swipe rails.
15. As an Urban Farmer or Developer inspecting the Canopy Forest floating pill masthead (`#144222`), I want the redesigned pill masthead and Buttercup Gold (`#fef08a`) `SCAN` button preserved without colored `rgba(...)` glow shadows, without `rounded-2xl` mobile drawer drift, and without any global `[EN | FIL]` language switcher (ADR-0025).
16. As a Developer checking browser developer tools, I want the SVG wordmark to render with zero `<svg> attribute width: Expected length, "auto"` console errors and with Tailwind ink/canvas opacity utilities resolving accurately from RGB CSS channel tokens.

## Implementation Decisions

- **Token Substrate & Primary Color Reconciliation** (in the root stylesheet and Tailwind configuration):
  - Define RGB channel variables (for `canvas`, `canvas-soft`, `canvas-tint`, `canvas-warm`, `hairline`, `divider`, `field-border`, `ink`, `ink-deep`, `brand-mark`, `link`, `focus`, `error`) alongside existing hex variables and configure Tailwind colors with `rgb(var(--*-rgb) / <alpha-value>)` so every opacity modifier (`text-ink/80`, `text-ink/70`, `border-hairline/60`, `ring-ink/20`) resolves natively in Tailwind v3.
  - Remap the root `--primary` HSL token to Action Charcoal (`#2a2e2a` / `120 5% 17%`), `--primary-foreground` to `#ffffff`, and `--ring` to `#1b6e4e`, unifying `bg-primary` / `text-primary` across the mobile dock shutter and active controls.
- **Canopy Forest Masthead Polish & Shell Language Discipline** (in the Global Navigation Masthead, Brand Wordmark, Mobile Bottom Action Dock, and Root Layout):
  - Retain the Canopy Forest (`#144222`) floating pill masthead (`max-w-[1140px]`, `rounded-full`) and Buttercup Gold (`#fef08a`) `SCAN` pill CTA as codified in `DESIGN.md`; remove inline colored `boxShadow` glows from both the desktop pill and mobile drawer (`border border-white/15` + `shadow-none`), update mobile drawer radius from `rounded-2xl` to `rounded-xl`, raise sub-12px text (`SoonBadge`, role label, mobile `SCAN`, dock labels, `Soon` tag) to `text-xs` (`12px`), and remove `tracking-wider` / `tracking-tight` tracking classes.
  - Strictly exclude any global `[EN | FIL]` language toggle from the masthead and homepage per **ADR-0025** (English-only web shell; Vernacular Localization stays exclusively on diagnostic scan cards and the scan workstation).
  - Omit `width="auto"` on the wordmark `<svg>` element so CSS `w-auto` and `viewBox` handle sizing without browser console attribute errors.
  - Update root viewport `themeColor` to `#15803d`, replace `pb-24 md:pb-16` main spacing with `pb-24 md:pb-0`, and expand the footer to a structured `min-h-[105px]` `1140px`-aligned QCU institutional footer.
- **Hero Intake Console Simplification & Interactive Hardening** (in the Hero Intake Console module and Demo Specimen Data module):
  - Restrict the top header flex row solely to the console title and static engine status indicator (`bg-link` static dot, removing `animate-pulse` and `bg-brand-mark`), letting the subtitle and crop scope controls span 100% width cleanly.
  - Remove the duplicate QCU eyebrow badge and the collapsible `Photo Tips` header drawer from the intake console, relying on the 3 inline capture-time checklist pills (upgraded to `text-xs` and `py-1 px-2.5`) and Band 3's visual guide.
  - Change crop scope click handling so clicking the active crop toggles `selectedCrop` back to `null` and removes the stored `sessionStorage` key; style active crop pills with Action Charcoal (`bg-primary text-on-primary border-primary`) instead of `#144222` / `#fef08a`; reflect the active crop in the dropzone prompt/CTA; add `scroll-mt-24` clearance on `#hero-intake-console`; and attach a clipboard `paste` handler for image files.
  - Add an authentic **Okra** foliar pathology specimen (sourced from the workspace dataset/corpus) to the demonstration sample catalog so Okra is represented alongside Tomato and Eggplant in the hero quick-sample row (and filter/prioritize samples when a crop scope is active).
- **Opaque Photography Captions & Anti-Nesting Cleanup** (in the Photography Directives module and Home Page):
  - Replace broken `bg-canvas/95 backdrop-blur-xs` caption wrappers on all six comparison images with opaque solid `bg-canvas border-t border-hairline px-2.5 py-1.5` caption bars, raise all badge/caption text to `text-xs` (`12px`), and remove nested card-in-card borders inside comparison frames and Band 7's Research Methodology accordion.
- **Neutral Roster Badges & Mobile-Only Carousel Semantics** (in the Supported Crops Roster module):
  - Replace all undocumented `#E8F3EC`, `#144222`, `emerald-*`, `rose-*`, `purple-*`, and `amber-*` colors across Band 5 (`SupportedCropsRoster`) with Redwood Botanical neutral hairline tokens (`bg-canvas-soft`, `border-hairline`, `text-ink`, `bg-canvas-tint`), raise sub-12px metadata to `text-xs`, remove `tracking-*` classes, and apply `aria-roledescription="carousel"` / `slide` conditionally only at mobile viewport widths (`< 768px`) so desktop 3-column CSS grids expose clean non-carousel semantics.

## Testing Decisions

- **Good Test Principles**: Verify externally observable DOM structure, computed/applied token contracts, accessibility attributes (`aria-pressed`, `aria-expanded`, `aria-roledescription` conditional behavior, `>= 12px` functional text sizing, `>= 48px` touch targets), and interactive user flows (crop toggle deselection, clipboard paste, smooth-scroll clearance) rather than private React state variables.
- **Single Highest-Altitude Testing Seam**: The Vitest React integration & layout contract suite (`home-page-layout-and-hierarchy` test suite) paired with the repository's existing verification gates (`verify-i18n.js`, `test_scoped_bilingual_localization.py`, `test_web_pwa_arkui.py`, and the Next.js production build):
  1. **Layout, Header & Craft-Floor Contracts**: Assert that `HeroIntakeConsole` header omits the duplicate QCU badge and crushed header drawer, separates the title/status row from full-width crop scope controls, omits `animate-pulse` on the static status dot, applies `scroll-mt-24`, and renders zero sub-12px (`text-[8px]`–`text-[11px]`) or `tracking-wider`/`tracking-widest` classes across homepage modules.
  2. **Token, Opaque Caption & Masthead Contracts**: Assert that the CSS/Tailwind substrate exposes RGB channels alongside Action Charcoal `--primary`, `PhotographyDirectives` uses solid `bg-canvas` (never `bg-canvas/95`), `Navbar` retains the `#144222` pill masthead and `#fef08a` `SCAN` CTA with zero inline `boxShadow` glow and zero global language switcher, `CropLensWordmark` omits `width="auto"`, and `SupportedCropsRoster` uses neutral hairline tokens instead of pastel `rose-*`/`purple-*`/`amber-*`/`emerald-*` classes.
  3. **Interactive Behavior Contracts**: Assert that clicking an active crop pill toggles it back to `null` (All Crops), Okra is represented in demonstration samples, `Ctrl+V` paste stages image files, and `aria-roledescription="carousel"` is suppressed on desktop grids.
  4. **Parity & Build Gates**: Existing ADR-0025 tests (`test_scoped_bilingual_localization.py`), `verify-i18n.js`, `test_web_pwa_arkui.py`, and `npm.cmd --prefix web run build` pass cleanly.
- **Prior Art**: `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`, `tests/test_scoped_bilingual_localization.py`, and `tests/test_web_pwa_arkui.py`.

## Out of Scope

- **Adding a Global `[EN | FIL]` Language Switcher**: Explicitly excluded per **ADR-0025** and maintainer directive. Bilingual toggling exists strictly on diagnostic scan cards, historical scan dialogs, and the `/scan` workstation.
- **Reverting to a Full-Bleed White 85px Masthead**: Explicitly excluded; the Canopy Forest (`#144222`) floating pill masthead and Buttercup Gold (`#fef08a`) `SCAN` CTA are intentional brand design codified in `DESIGN.md`.
- **Implementing the `/classes` Library Route**: Remains marked `Classes (Soon)` for a separate feature track.
- **Modifying Backend Inference, Verifier, or Database Schemas**: No changes to DINOv3 PyTorch models, FastAPI endpoints, `advisories.json` class definitions, or Prisma schemas.

## Further Notes

- `DESIGN.md` has been updated concurrently in Phase 3–6 to codify the Canopy Forest floating pill masthead, RGB channel alpha substrate, `12px` functional text floor, opaque solid caption rule, and ADR-0025 English-only shell policy so design documentation and implementation stay in sync.
