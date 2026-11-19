---
version: alpha
name: CropLens Redwood Botanical System
description: An enterprise agronomic design system built on Oracle's disciplined neutral ladder and Georgia display typography, paired with an intentional Canopy Forest floating pill masthead (#144222) and Buttercup SCAN CTA (#fef08a) for CropLens foliar pathology. A six-step warm botanical neutral ladder carries every content surface, a single dark Action Charcoal (#2a2e2a) carries every in-page primary action, and QCU Leaf Green (#15803d) is reserved for light-ground brand lockups and PWA icons. Full-bleed square-cornered bands, 1px hairlines, opaque solid caption surfaces, a 12px functional text floor, and absolute zero elevation shadows yield an archival Linnaean research instrument calibrated for 100,000-lux daylight glare.

colors:
  primary: "#2a2e2a"
  primary-pressed: "#3e443e"
  on-primary: "#ffffff"
  brand-mark: "#15803d"
  mast-forest: "#144222"
  mast-cta: "#fef08a"
  mast-cta-hover: "#fef9c3"
  ink: "#141813"
  ink-deep: "#1b211a"
  canvas: "#ffffff"
  canvas-soft: "#faf9f5"
  canvas-tint: "#f4f3ec"
  canvas-warm: "#ece9df"
  hairline: "#cfcabf"
  divider: "#d5d0c5"
  field-border: "#b8b3a7"
  link: "#1b6e4e"
  accent-gold: "#f0cc71"
  accent-gold-soft: "#f7e0a1"
  band-teal: "#d6e5db"
  band-forest: "#2c4834"
  focus: "#1b6e4e"
  error: "#d63b25"
  disabled-ink: "#aba69e"
  etiology-healthy-bg: "#e8f3ec"
  etiology-healthy-border: "#8cc2a1"
  etiology-healthy-ink: "#14532d"
  etiology-healthy-accent: "#15803d"
  etiology-fungal-bg: "#faeedb"
  etiology-fungal-border: "#d9ad6b"
  etiology-fungal-ink: "#6b3e08"
  etiology-fungal-accent: "#b45309"
  etiology-bacterial-bg: "#fbe9e6"
  etiology-bacterial-border: "#e09b90"
  etiology-bacterial-ink: "#881b0f"
  etiology-bacterial-accent: "#d63b25"
  etiology-viral-bg: "#f1ebf8"
  etiology-viral-border: "#b8a3d6"
  etiology-viral-ink: "#432371"
  etiology-viral-accent: "#6d28d9"
  crop-tomato-bg: "#faeae8"
  crop-tomato-border: "#dca09b"
  crop-tomato-ink: "#99241b"
  crop-eggplant-bg: "#f2eaf7"
  crop-eggplant-border: "#bfa3d1"
  crop-eggplant-ink: "#512169"
  crop-okra-bg: "#e6f2ed"
  crop-okra-border: "#8ebfb0"
  crop-okra-ink: "#135c40"

typography:
  display-serif-xl:
    fontFamily: Georgia
    fontSize: 56px
    fontWeight: 400
    lineHeight: 67.2px
    letterSpacing: 0
  display-serif-lg:
    fontFamily: Georgia
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: 0
  display-serif-md:
    fontFamily: Georgia
    fontSize: 36px
    fontWeight: 400
    lineHeight: 43.2px
    letterSpacing: 0
  display-sans-lg:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: 300
    lineHeight: 52px
    letterSpacing: 0
  display-sans-md:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 300
    lineHeight: 44px
    letterSpacing: 0
  heading-xl:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: 800
    lineHeight: 33.6px
    letterSpacing: 0
  heading-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 800
    lineHeight: 28.8px
    letterSpacing: 0
  heading-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 800
    lineHeight: 24px
    letterSpacing: 0
  heading-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 800
    lineHeight: 21.6px
    letterSpacing: 0
  heading-card:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0
  lead:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 400
    lineHeight: 33.6px
    letterSpacing: 0
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 22.4px
    letterSpacing: 0
  body-loose:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 350
    lineHeight: 24px
    letterSpacing: 0
  body-strong:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22.4px
    letterSpacing: 0
  label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 16.8px
    letterSpacing: 0
  label-strong:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0

rounded:
  none: 0px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 15px
  full: 9999px

spacing:
  xs: 10px
  sm: 12px
  md: 16px
  lg: 18px
  xl: 20px
  xxl: 24px
  xxxl: 32px
  section: 48px
  gutter: 72px

components:
  masthead:
    description: "Floating Canopy Forest pill masthead (max-w 1140px) replacing the legacy full-bleed white bar; zero box-shadow, crisp 1px white/15 border, English-only navigation (Home, History, Classes Soon), quiet ghost auth controls, and no global language toggle (ADR-0025)."
    backgroundColor: "{colors.mast-forest}"
    textColor: "{colors.on-primary}"
    borderColor: "rgba(255, 255, 255, 0.15)"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    maxWidth: 1140px
  masthead-cta:
    description: "Sole Buttercup Gold pill CTA inside the floating masthead, reserved exclusively for SCAN (/scan)."
    backgroundColor: "{colors.mast-cta}"
    hoverBackgroundColor: "{colors.mast-cta-hover}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 8px 20px
  logo-wordmark:
    description: "Monochrome white wordmark inside the Canopy Forest masthead; QCU Leaf Green (#15803d) is used on light-ground lockups and PWA icons."
    backgroundColor: "{colors.mast-forest}"
    textColor: "{colors.on-primary}"
    typography: "{typography.heading-lg}"
    rounded: "{rounded.none}"
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    borderColor: "{colors.field-border}"
    rounded: "{rounded.sm}"
    padding: 12px 18px
  product-subnav:
    status: retired
    description: "Retired in favor of an in-flow workstation toolbar on /scan to prevent masthead collisions and dead pre-scan anchors."
    backgroundColor: "{colors.ink-deep}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    height: 64px
  product-subnav-light:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    height: 64px
  subnav-active-bar:
    backgroundColor: "{colors.accent-gold-soft}"
    rounded: "{rounded.none}"
    height: 5px
    width: 67px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-primary-pressed:
    backgroundColor: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-primary-disabled:
    backgroundColor: "{colors.canvas-soft}"
    textColor: "{colors.disabled-ink}"
    typography: "{typography.label}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    borderColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-tertiary:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-primary-inverse:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  button-secondary-inverse:
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    borderColor: "{colors.on-primary}"
    rounded: "{rounded.xs}"
    padding: 10px 16px
  hero-band:
    backgroundColor: "{colors.canvas-warm}"
    textColor: "{colors.ink}"
    typography: "{typography.display-serif-md}"
    rounded: "{rounded.none}"
    padding: 48px
  hero-eyebrow-rule:
    backgroundColor: "{colors.accent-gold}"
    rounded: "{rounded.none}"
    width: 40px
    height: 4px
  section-band-white:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  section-band-soft:
    backgroundColor: "{colors.canvas-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  section-band-tint:
    backgroundColor: "{colors.canvas-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  section-band-warm:
    backgroundColor: "{colors.canvas-warm}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  section-band-teal:
    backgroundColor: "{colors.band-teal}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  section-band-forest:
    backgroundColor: "{colors.band-forest}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 48px
  content-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-loose}"
    rounded: "{rounded.xl}"
    padding: "{spacing.xxxl}"
  stat-panel:
    backgroundColor: "{colors.canvas-warm}"
    textColor: "{colors.ink}"
    typography: "{typography.body-loose}"
    rounded: "{rounded.xl}"
    padding: "{spacing.xl}"
  product-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  product-card-warm:
    backgroundColor: "{colors.canvas-warm}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  nav-tile:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.label-strong}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  media-frame:
    backgroundColor: "{colors.canvas}"
    rounded: "{rounded.md}"
  play-button-circular:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 40px
  channel-column:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-lg}"
    borderColor: "{colors.divider}"
    rounded: "{rounded.none}"
    padding: "{spacing.xxl}"
  link-inline:
    textColor: "{colors.link}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
  footer:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
    height: 105px
  footer-link:
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"

  # ─── Examples (illustrative) — kit-mirror demonstration surfaces ───
  ex-pricing-tier:
    description: "Default diagnostic remediation tier card (e.g. Cultural or Organic protocol). Product-card chrome with a hairline border, separating same-rung surfaces with a rule rather than a shadow."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  ex-pricing-tier-featured:
    description: "Featured primary diagnosis tier — polarity-flipped to the action charcoal with white text, the same inversion the dark bands perform."
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  ex-product-selector:
    description: "Crop cultivar summary card (Tomato, Eggplant, Okra), one rung up the neutral ladder. Rows borrow navigation-tile chrome."
    backgroundColor: "{colors.canvas-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  ex-cart-drawer:
    description: "Diagnostic field dispatch drawer. Protocol items separated by the same warm rule the channel columns use."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
    item-divider: "{colors.divider}"
  ex-app-shell-row:
    description: "Navigation row at the product-card radius. Active state is marked by the action charcoal, the system's only emphasis fill."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    activeIndicator: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.md}"
  ex-data-table-cell:
    description: "Pathology telemetry and validation matrix table. The header sits one rung up the ladder and rows are divided by a hairline."
    headerBackground: "{colors.canvas-tint}"
    headerTypography: "{typography.caption}"
    bodyTypography: "{typography.body}"
    cellPadding: "{spacing.sm} {spacing.md}"
    rowBorder: "{colors.hairline}"
  ex-auth-form-card:
    description: "Agronomist authentication card. Product-card chrome with the search field's text-input treatment inside."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  ex-modal-card:
    description: "Specimen inspection modal dialog — product-card chrome with a hairline border and no shadow, because the system has none."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxl}"
  ex-empty-state-card:
    description: "Empty inspection tray frame one rung up the ladder, padded to the section rhythm."
    backgroundColor: "{colors.canvas-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "{spacing.section}"
    captionTypography: "{typography.body}"
  ex-toast:
    description: "Telemetry and offline sync toast notification — product-card radius on a white surface, bounded by a hairline instead of elevation."
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.xl}"
    typography: "{typography.body}"
---

## Overview

CropLens V2 adopts Oracle's Redwood design language, translating its enterprise discipline into an authoritative botanical research instrument. The system is built on a six-step ladder of warm botanical neutrals that runs from pure herbarium white through three subtle off-whites to a deep near-black forest loam. That ladder performs virtually all structural work: sections are distinguished not by floating drop shadows or heavy colored fills, but by which rung of the ladder they sit on, stacked full-bleed and square-cornered so the page reads as a succession of calm, clinical tonal shifts.

To avoid generic white SaaS header boilerplate, the global application chrome uses an intentional **Canopy Forest Floating Pill Masthead** (`{colors.mast-forest}` — `#144222`, `rounded-full`, `max-w-[1140px]`) on desktop (`md+`)—and shifts to a mobile-only Canopy Forest floating bottom navigation pill (`<768px`, with the upper pill removed on mobile)—paired with a crisp CropLens logo/wordmark, concise navigation (`Home`, `History`, `Classes`), quiet session controls, and a single **Buttercup Gold** `SCAN` pill/shutter CTA (`{colors.mast-cta}` — `#fef08a`). Beneath that navigation chrome, every in-page primary action across CropLens is carried by `{colors.primary}`, a warm dark Action Charcoal (`#2a2e2a`), inside a small 4px-radius button (`rounded-xs`) that never competes with the foliar specimen or the diagnostic data. QCU Leaf Green (`{colors.brand-mark}` — `#15803d`) is reserved for light-ground brand lockups, PWA icons, and the institutional hero eyebrow leaf mark—never applied to CTA buttons or generic badges. When chromatic color arrives inside the page body, it arrives at full-band scale as `{colors.band-forest}` or `{colors.band-teal}`, providing a calm atmospheric anchor before returning to neutral ground.

Per **ADR-0025 (Scoped Vernacular Localization)**, the masthead and overarching application shell are strictly English (`en`) and **never** render a global `[EN | FIL]` language switcher. Bilingual English/Filipino (`EN | FIL`) toggling is strictly scoped to diagnostic scan cards, the `/scan` workstation, and historical scan inspection dialogs.

Typographic hierarchy runs in two distinct registers. Diagnostic headlines, crop botanical taxonomy, and primary section titles are set in Georgia, a transitional serif whose bookish bracketed serifs evoke historical Linnaean herbarium folios and university agricultural bulletins. Beneath the serif headers, Inter handles all clinical telemetry, running copy, table cells, and button labels across a wide weight range (from 350 for running text to 800 for section subheadings) with a hard `12px` minimum floor on every functional UI label. A single gold rule (`{colors.accent-gold}` — #f0cc71), 40 by 4 pixels, sits under the hero headline: it is the system's sole piece of ornament, representing sunlight and harvest maturity against the quiet neutral canvas.

**Key Characteristics:**
- A six-rung warm neutral ladder — `{colors.canvas}` → `{colors.canvas-soft}` → `{colors.canvas-tint}` → `{colors.canvas-warm}` → `{colors.hairline}` → `{colors.ink-deep}` — carrying nearly every content surface, backed by RGB channel variables so opacity utilities compile reliably
- An intentional Canopy Forest floating pill masthead (`#144222`, `rounded-full`, zero box-shadow/glow) with a monochrome white wordmark and sole Buttercup Gold `#fef08a` `SCAN` CTA—replacing generic full-bleed white header bars
- English-only application shell with zero global language switcher in the masthead (bilingual `EN | FIL` lives exclusively on diagnostic scan cards and `/scan`)
- Every in-page primary action in one warm Action Charcoal `{colors.primary}` (`#2a2e2a`, mapped to CSS `--primary`) at `{rounded.xs}` (4px), with zero bright green or pastel CTA buttons
- Two display registers: Georgia serif for editorial headlines and plant taxonomy; Inter humanist sans across all telemetry and running copy, with a strict `12px` functional text floor
- Full-bleed square-cornered bands with absolute zero box-shadows and zero colored glows — depth comes exclusively from tonal steps, opaque solid surfaces, and 1px hairlines
- A 40 × 4px `{colors.accent-gold}` rule under the hero headline as the system's only ornament
- Chromatic green deployed only at whole-band scale (`{colors.band-forest}` or `{colors.band-teal}`), in the masthead pill, or via calibrated semantic etiology/tier accents—never as generic uncalibrated decorative buttons or card glows

## Colors

### Brand & Accent
- **Canopy Forest Masthead & Mobile Dock** (`{colors.mast-forest}` — `#144222`): the intentional floating pill masthead surface on desktop (`md+`) and the mobile-only floating bottom navigation pill + upward account sheet (`<768px`), anchored cleanly with a subtle `1px` `rgba(255,255,255,0.15)` border and zero colored glow shadow. Never reused for in-page hero crop pills or secondary card buttons.
- **Masthead Buttercup CTA** (`{colors.mast-cta}` — `#fef08a`, hover `{colors.mast-cta-hover}` — `#fef9c3`): reserved exclusively for the `SCAN` pill action inside the top Canopy Forest masthead and the mobile bottom navigation shutter trigger, carrying `{colors.ink}` (`#141813`) text.
- **QCU Leaf Green** (`{colors.brand-mark}` — `#15803d`): reserved for light-ground brand lockups, PWA app icons, and the institutional hero leaf mark—never used for CTA buttons, status dots, or condition pills.
- **Action Charcoal** (`{colors.primary}` — `#2a2e2a`): the fill behind every in-page primary action and crop scope active state in CropLens. CSS `--primary` MUST resolve to Action Charcoal (`120 5% 17%`), never legacy emerald green.
- **Action Charcoal Pressed** (`{colors.primary-pressed}` — `#3e443e`): the active pressed state of that button.
- **On Primary** (`{colors.on-primary}` — `#ffffff`): the label on a filled charcoal action, and the text color on every inverted dark surface.
- **Gold Rule** (`{colors.accent-gold}` — `#f0cc71`): a 40 × 4px bar sitting directly under the hero headline. The system's single ornamental gesture, symbolizing sunlight and harvest amber.
- **Gold Tab** (`{colors.accent-gold-soft}` — `#f7e0a1`): softer harvest gold accent used on dark `#1b211a` / `#2a2e2a` diagnostic workstation headers for AAA contrast.

### Surface
The surface set is a numbered ladder. Its rungs are spaced closely enough that a band change reads as a shift in natural light rather than an intrusive new panel.

#### Calibrated 6-Rung Neutral Ladder (100,000-Lux Outdoor Sunlight Glare)

| Ladder Rung | Token | Hex Code | Calibrated Role for 100,000-Lux Ambient Glare Readability |
|---|---|---|---|
| Rung 1 | `canvas` | `#ffffff` | Primary high-luminance ground, diagnostic specimen cards, masthead |
| Rung 2 | `canvas-soft` | `#faf9f5` | Section ground, subtle linen undertone preventing harsh screen glare |
| Rung 3 | `canvas-tint` | `#f4f3ec` | Telemetry summary wells, table headers, supporting background panels |
| Rung 4 | `canvas-warm` | `#ece9df` | Intake consoles and archival voucher specimen frames |
| Structural | `hairline` | `#cfcabf` | Calibrated outdoor contrast border separating same-rung surfaces |
| Structural | `divider` | `#d5d0c5` | Calibrated 2px vertical rules separating multi-column matrices |
| Interactive | `field-border` | `#b8b3a7` | High-contrast interactive border for inputs and dropzone controls |
| Inverted Anchor | `ink-deep` | `#1b211a` | Dark bedrock band for camera viewports and sticky sub-navigation |

- **Canvas** (`{colors.canvas}` — #ffffff): the masthead, footer, diagnostic specimen cards, and the brightest analysis bands.
- **Canvas Soft** (`{colors.canvas-soft}` — #faf9f5): the primary section fill across diagnostic workflows. A pale, sunlit linen one step off pure white.
- **Canvas Tint** (`{colors.canvas-tint}` — #f4f3ec): supporting sections, telemetry summary wells, and table headers.
- **Canvas Warm** (`{colors.canvas-warm}` — #ece9df): the warmest neutral tint, carrying the home hero intake band and archival specimen frames.
- **Hairline** (`{colors.hairline}` — #cfcabf): calibrated outdoor sunlight contrast border, acting as the structural separator between same-rung surfaces under 100,000-lux ambient glare.
- **Divider** (`{colors.divider}` — #d5d0c5): the 2px vertical rule calibrated for intense field daylight that separates 3-column IPM remediation protocols and comparative symptom matrices under 100,000-lux sunlight.
- **Field Border** (`{colors.field-border}` — #b8b3a7): the 1px border around search inputs and threshold controls, calibrated darker than `{colors.hairline}` to guarantee interactive edge readability in 100,000-lux outdoor sunlight.
- **Ink Deep** (`{colors.ink-deep}` — #1b211a): the dark end of the ladder, used as a full-bleed band behind the sticky diagnostic sub-navigation and camera viewports.

### Text
- **Ink** (`{colors.ink}` — #141813): every heading, plant condition label, and line of body copy. A botanical near-black that softens high-contrast display weights.
- **Link** (`{colors.link}` — #1b6e4e): inline links in diagnostic notes and remediation documentation. A deep spruce teal set without an underline at identical size and weight — color alone carries the affordance.
- On dark bands, text inverts completely to `{colors.on-primary}` with no intermediate grey tone; the system maintains one text tone per polarity.

### Semantic
- **Focus** (`{colors.focus}` — #1b6e4e): the keyboard focus indicator, declared once and applied identically on light and dark surfaces.
- **Error / Blight Alert** (`{colors.error}` — #d63b25): out-of-distribution (OOD) rejection alerts, acute bacterial blight warnings, and critical invalid input messages.
- **Disabled Ink** (`{colors.disabled-ink}` — #aba69e): the label on disabled controls, paired with a `{colors.canvas-soft}` fill and `{colors.hairline}` border.

### Semantic & Taxonomic Coding (100,000-Lux Sunlight Calibrated)
To make the 24 Diagnostic Classes, 4 Etiology Categories, 3 Crop Species, and 3 IPM Remediation Tiers distinguishable at a glance under 100,000-lux field glare while guaranteeing WCAG AA/AAA contrast ($\ge 8.0:1$ ink-on-tint) and color-blind legibility, semantic color is always paired with distinct icons and text labels (never color alone) while keeping specimen card bodies on crisp `bg-canvas`:

| Semantic Role | Surface (`bg`) | Border (`border`) | Ink (`ink`) | Accent (`accent`) | Paired Icon / Use |
|---|---|---|---|---|---|
| **Healthy** (*Chlorophyll Sprout*) | `#e8f3ec` | `#8cc2a1` | `#14532d` | `#15803d` | `Sprout` — Healthy baselines & Tier 1 Cultural Sanitation |
| **Fungal** (*Spore Ochre*) | `#faeedb` | `#d9ad6b` | `#6b3e08` | `#b45309` | `CircleDot` — Fungal pathogens, Tier 2 Organic Solutions & FPA allowlist pills |
| **Bacterial** (*Blight Terracotta*) | `#fbe9e6` | `#e09b90` | `#881b0f` | `#d63b25` | `Droplets` — Bacterial wilt/spot & Tier 3 Chemical Last Resort / PPE caution |
| **Viral & Pests** (*Mosaic Plum*) | `#f1ebf8` | `#b8a3d6` | `#432371` | `#6d28d9` | `Bug` — Arthropod pests and mosaic/curl viruses |
| **Tomato** (*Lycopene Terracotta*) | `#faeae8` | `#dca09b` | `#99241b` | — | *Solanum lycopersicum* species markers & active crop pills |
| **Eggplant** (*Botanical Aubergine*) | `#f2eaf7` | `#bfa3d1` | `#512169` | — | *Solanum melongena* species markers & active crop pills |
| **Okra** (*Malvaceae Emerald*) | `#e6f2ed` | `#8ebfb0` | `#135c40` | — | *Abelmoschus esculentus* species markers & active crop pills |

### Band Colours
Chromatic color enters page-level structure at full-bleed band scale (`{colors.band-teal}` and `{colors.band-forest}`) and as `3px` top accent bars or tinted top header strips (never >1px `border-left` / `border-right` bars):
- **Band Teal** (`{colors.band-teal}` — #d6e5db): a pale foliar sprout wash, roughly 120 to 160px tall, used to break a long run of neutral inspection panels.
- **Band Forest** (`{colors.band-forest}` — #2c4834): a deep, rich botanical forest band carrying white text, multi-column IPM remediation guidance, or institutional research dispatches.

## Typography

### Font Family
Three typefaces manage the cognitive load of plant pathology:

**Georgia** is the display serif for editorial and taxonomic hierarchy. It carries `display-serif-xl`, `display-serif-lg`, and `display-serif-md` at 36px to 56px in regular weight. Its bracketed serifs and open proportions give scientific crop names (*Solanum lycopersicum*, *Abelmoschus esculentus*) clinical dignity.

**Inter** (Oracle Sans substitute) is the workhorse sans-serif for running copy, field notes, diagnostic telemetry, and buttons. Its weight axis is used aggressively: running copy sits at 350 or 400, while section headings jump straight to 800.

**JetBrains Mono** / **Consolas** is reserved for telemetry figures, model inference timestamps, ArcMargin angular margins (`Δθ = 0.384 rad`), and manifest class IDs. It never appears in general page chrome.

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use in CropLens |
|---|---|---|---|---|---|
| `{typography.display-serif-xl}` | 56px | 400 | 67.2px | 0 | Primary editorial page title, Georgia |
| `{typography.display-serif-lg}` | 40px | 400 | 48px | 0 | Major diagnostic section headline, Georgia |
| `{typography.display-serif-md}` | 36px | 400 | 43.2px | 0 | Crop pathology condition title (*Fusarium Wilt*), Georgia |
| `{typography.display-sans-lg}` | 40px | 300 | 52px | 0 | High-level archive index headline, Inter Light |
| `{typography.display-sans-md}` | 32px | 300 | 44px | 0 | Specimen archive headline, Inter Light |
| `{typography.heading-xl}` | 28px | 800 | 33.6px | 0 | Differential diagnosis section heading |
| `{typography.heading-lg}` | 24px | 800 | 28.8px | 0 | Remediation column heading (Cultural, Organic, Chemical) |
| `{typography.heading-md}` | 20px | 800 | 24px | 0 | Telemetry and saliency sub-section heading |
| `{typography.heading-sm}` | 18px | 800 | 21.6px | 0 | Diagnostic card title |
| `{typography.heading-card}` | 24px | 600 | 32px | 0 | Archive summary card title |
| `{typography.lead}` | 24px | 400 | 33.6px | 0 | Standfirst paragraph beneath diagnostic hero |
| `{typography.body}` | 16px | 400 | 22.4px | 0 | Running pathology diagnosis and field instructions |
| `{typography.body-loose}` | 16px | 350 | 24px | 0 | Linnaean historical notes and agronomic context |
| `{typography.body-strong}` | 16px | 700 | 22.4px | 0 | Emphasized chemical dosage and safety warnings |
| `{typography.label}` | 14px | 500 | 16.8px | 0 | Primary and secondary button label |
| `{typography.label-strong}` | 14px | 600 | 20px | 0 | Crop selector tile label |
| `{typography.caption}` | 12px | 400 | 20px | 0 | Field telemetry timestamps, footer links, fine print |

### Principles
- **Zero Letter-Spacing**: Letter-spacing is zero (`tracking-normal`) on every single role without exception. There are no tracked-out uppercase eyebrows (`tracking-wider` / `tracking-widest`) or tightened display numbers (`tracking-tight`); the typefaces' natural metrics are preserved across every scale.
- **12px Functional Text Floor**: `{typography.caption}` (`12px` / `text-xs`) is the strict minimum size for all user-facing functional text, badges, photo captions, table cells, and mobile dock labels. Sub-12px micro-text (`8px`–`11px`) is prohibited because it fails readability under 100,000-lux tropical sunlight.
- **Opaque Surface & RGB Alpha Integrity**: All neutral ladder tokens (`canvas`, `canvas-soft`, `canvas-tint`, `canvas-warm`, `hairline`, `divider`, `field-border`, `ink`, `ink-deep`) must expose RGB channel triplets (`rgb(var(--*-rgb) / <alpha-value>)`) in Tailwind configuration so text hierarchy modifiers (`text-ink/80`, `text-ink/70`) compile cleanly. Simultaneously, photographic caption strips MUST use opaque solid fills (`bg-canvas`, never `bg-canvas/95` + `backdrop-blur`) so dark ink never renders transparently over dark foliage imagery, while the mobile floating Canopy Forest bottom pill (`bg-[#144222]`) uses solid `#144222` for crisp contrast over scrolled field content.

Line-height moves in two exact registers:
- Headings and display titles maintain a tight ratio of **1.2** (e.g. 67.2/56, 48/40, 28.8/24, 21.6/18 all equal 1.2).
- Body copy opens up to **1.4** (22.4/16) or **1.5** (24/16) for effortless sustained reading of complex chemical protocols.

Weight contrast creates hierarchy: jumping from 350-weight running text directly to an 800-weight section heading creates an unmistakable division of content without inflating font sizes.

### Note on Font Substitutes
Georgia ships as a system serif across Windows, macOS, and Linux; when a webfont is required, Gelasio provides metric-compatible parity. Inter provides the humanist skeleton and full variable weight stops (350 and 800). All replacements must preserve the 1.2 heading and 1.4 body line-height ratios with zero tracking.

## Layout

### Spacing System
- **Base unit**: 8px.
- **Tokens**: `{spacing.xs}` 10px · `{spacing.sm}` 12px · `{spacing.md}` 16px · `{spacing.lg}` 18px · `{spacing.xl}` 20px · `{spacing.xxl}` 24px · `{spacing.xxxl}` 32px · `{spacing.section}` 48px · `{spacing.gutter}` 72px
- `{spacing.section}` (48px) is the universal rhythm constant. Every full-width section band across the home and diagnostic suite is padded exactly `48px 0` (`py-12`). This cadence allows the subtle tonal steps of the neutral ladder to be felt as distinct structural regions.
- Card interiors use `{spacing.xxl}` (24px); high-level archive intake cards use `{spacing.xxxl}` (32px).
- Headings maintain an 18px bottom margin before copy blocks.

### Grid & Container
- **Outer container**: 1744px maximum with a 72px side gutter on ultra-wide screens.
- **Context container**: 1140px (`max-w-[1140px]`, `px-6 sm:px-8`) for the primary home editorial bands and floating masthead, expanding up to 1280px (`max-w-7xl`) for the post-scan split-plane diagnostic workstation.
- **Minimum container**: 272px floor on compact mobile devices.
- **Grid gap**: 32px between columns, used in the 3-up remediation protocol columns and crop selector tiles.
- **Masthead**: Floating Canopy Forest (`#144222`) pill container (`max-w-[1140px]`, `rounded-full`) sticky at top (`z-50`) on desktop/tablet (`md+`) and hidden on mobile (`<768px`), keeping full-bleed bands visible behind its margins while mobile navigation consolidates into the bottom thumb-zone pill.
- **Anchor Scroll Clearance**: Anchored sections (such as `#hero-intake-console` and `#photography-directives`) MUST apply `scroll-mt-24` (`96px`) so smooth-scrolling beneath the sticky floating masthead never occludes the target card header.
- **Footer**: 105px minimum height, full-width, pure white canvas (`#ffffff`) aligned to the `1140px` editorial grid, with zero dead desktop bottom-dock padding (`pb-24 md:pb-0` on `<main>`).
- Bands are full-bleed and square-cornered; containers only constrain content width, never the band itself.

### Whitespace Philosophy
Space makes the neutral ladder legible. Because adjacent ladder rungs differ by as little as three or four lightness points, each region requires adequate vertical breathing room (`48px`) to be perceived as a distinct plane. Inside a container, content is tightly organized with 32px gutters and disciplined card padding, ensuring the open outer rhythm reads as structural clarity rather than empty void.

### Responsive Strategy

#### Breakpoints
| Name | Width | Key Diagnostic Layout Behaviors |
|---|---|---|
| Small mobile | ≤ 450px | Single column layout; upper top masthead is hidden (`<768px`) so pages open directly into content; floating Canopy Forest (`#144222`) bottom pill provides CropLens brandmark, `Home`, Buttercup Gold `Scan` shutter, `History`, `Classes`, and upward Account menu trigger |
| Mobile | 451–600px | 3-step pipeline and photography/crop rails snap horizontally (`scroll-snap`); comparison grids collapse to 1-up |
| Tablet | 601–770px | Grids expand to 2-up; remediation columns stack vertically without dividers |
| Laptop | 771–974px | Multi-column diagnostic views activate; side gutters compress from 72px toward container bounds |
| Desktop | 975–1344px | Full 2-column asymmetric hero (`5:7`), 3-column photography/crop grids (static grid semantics, no desktop carousel ARIA), and 4-column guarantees band |
| Wide | 1345–1744px | Content caps at editorial `1140px` (or `1280px` workstation) boundary; bands extend full-bleed |
| Ultra-wide | ≥ 1744px | Outer container caps at 1744px; surplus margin absorbed by band neutral fills |

#### Touch Targets
For outdoor agricultural field conditions, touch targets on buttons are expanded via surrounding padding to satisfy the 44×44px (`min-h-[48px]` / `field-touch-target` on primary field controls) touch envelope while retaining the sharp 4px border radius.

#### Collapsing Strategy
On desktop (`md+`), the floating Canopy Forest masthead maintains its horizontal presentation at top; on mobile (`<768px`), the upper masthead is hidden and navigation consolidates into a `#144222` floating bottom pill with an upward `#144222` account sheet (`rounded-xl`, zero box-shadow). The 3-column IPM remediation cards drop their `{colors.divider}` 2px vertical separators when stacked into a single column. On desktop (`md+`), 3-column grids render as standard CSS grids without carousel ARIA roles (`aria-roledescription="carousel"` is restricted to active mobile horizontal rails).

#### Image Behavior
Leaf specimen photography is full-bleed inside its container with square corners when spanning a section, and takes `{rounded.md}` (8px) when placed inside a diagnostic card. Photographic comparison captions use opaque solid `bg-canvas` strips (`border-t border-hairline`) rather than translucent overlays so text remains crisp over dark foliage. Saliency heatmap overlays and specimen previews never crop to a circle.

## Elevation & Depth

| Level | Treatment | Use in CropLens |
|---|---|---|
| 0 | Flat fill on the neutral ladder | Every full-width section band and footer |
| 1 | One rung step on the ladder | Diagnostic cards on a tinted band; floating Canopy Forest masthead (`border-white/15`) |
| 2 | 1px `{colors.hairline}` border | Crop cultivar tiles, inspection modals, and disabled controls |

**The system carries absolute zero box-shadows and zero colored glows**. Elevation is produced exclusively through tonal contrast: a pure white card on an aged linen band (`{colors.canvas-warm}`) reads as raised because it is lighter, and the Canopy Forest floating pills (`#144222`) read as anchors because they are deeply saturated against warm linen. Even floating chrome (`navbar.tsx`, `bottom-action-dock.tsx`, `#mobile-dock-account-sheet`) MUST NOT apply colored `rgba(...)` drop shadows or `shadow-*` utilities; a `1px` border (`border-white/15`) and tonal polarity provide crisp separation. Where two content surfaces share the same rung, a `1px` hairline border (`{colors.hairline}` — #cfcabf) provides physical separation without nesting bordered cards inside bordered cards.

### Decorative Depth
Hero bands feature subtle, low-contrast topographic contour line overlays drawn one point away from the band fill. They read as natural organic texture (reminiscent of leaf vein venation or contour farming terraces) rather than loud graphics, preventing expansive neutral sections from feeling barren.

## Shapes

### Border Radius Scale

| Token | Value | Use in CropLens |
|---|---|---|
| `{rounded.none}` | 0px | Every full-bleed section band, footer, and column divider |
| `{rounded.xs}` | 4px | Every in-page primary, secondary, and tertiary action button, condition tag, and crop filter chip |
| `{rounded.sm}` | 6px | Diagnostic search input, dropzone wells, and threshold adjustment inputs |
| `{rounded.md}` | 8px | Specimen diagnostic cards, remediation protocol panels, and media frames |
| `{rounded.lg}` | 12px | Crop selection cultivar tiles (Tomato, Eggplant, Okra) |
| `{rounded.xl}` | 15px | High-level diagnostic intake console, mobile nav drawer, and summary metric wells |
| `{rounded.full}` | 9999px | Floating Canopy Forest masthead (`navbar`) and mobile bottom dock pill (`bottom-action-dock`), sole `SCAN` pill CTA, and mobile camera shutter trigger |

The radius scale is disciplined: `4px` for all in-page interactive buttons and tags, `6px` for form inputs and dropzones, `8px` for standard cards, `15px` for top-level consoles and mobile account sheet, and `9999px` strictly reserved for the floating Canopy Forest navigation pills (desktop top masthead and mobile bottom dock), the sole `SCAN` CTA, and the circular mobile camera shutter. In-page buttons (`Select Leaf Photo`, `Scan [Crop] Leaf`) never use pill (`9999px`) geometry.

## Components

### Masthead & Navigation

**`masthead`**
- Floating container (desktop `md+`, hidden on mobile `<768px` via `hidden md:flex`): `max-w-[1140px]`, background `{colors.mast-forest}` (`#144222`), text `{colors.on-primary}` (`#ffffff`), `1px` border `rgba(255,255,255,0.15)`, rounded `{rounded.full}`, **zero box-shadow / zero colored glow**
- Intentional design rationale: Replaced the generic full-bleed white 85px bar to avoid SaaS boilerplate while anchoring brand identity above the warm linen hero
- English-only shell (ADR-0025): Contains monochrome white CropLens wordmark, focused navigation links (`Home`, `History`, `Classes`, conditional `Admin`), quiet ghost session controls (`Sign In` / user profile + `Sign Out`), and sole Buttercup Gold `SCAN` pill CTA. **Never** includes a global `[EN | FIL]` language switcher

**`mobile-bottom-pill`** (`bottom-action-dock`)
- Mobile-only (`md:hidden`) floating Canopy Forest pill (`bg-[#144222]`, `border-white/15`, `rounded-full`, zero box-shadow) anchored in the bottom thumb-zone, freeing mobile top-of-screen real estate by replacing the upper mobile pill
- Houses the official `CropLensLogo` brandmark on the left, white navigation links (`Home`, `History`, `Classes`), a Buttercup Gold (`#fef08a`) `Scan` shutter trigger, and a right-end Account/Menu trigger opening an upward `#144222` session sheet (`CropLensWordmark`, `My Profile`, conditional `Admin Console`, `Sign In` / `Sign Out`)

**`masthead-cta`**
- Background `{colors.mast-cta}` (`#fef08a`), hover `{colors.mast-cta-hover}` (`#fef9c3`), text `{colors.ink}` (`#141813`), font-bold `text-xs`, rounded `{rounded.full}`, padding `8px 20px`
- Exclusively for the `SCAN` primary navigation shortcut to `/scan`

**`logo-wordmark`**
- Monochrome `#ffffff` (`currentColor`) inside the `#144222` masthead; `{colors.brand-mark}` (`#15803d`) on light-ground lockups and PWA assets
- `<svg>` wordmark omits invalid HTML `width="auto"` attributes and sizes cleanly via `viewBox` aspect ratio and CSS height utilities

**`text-input`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, 1px `{colors.field-border}` border, rounded `{rounded.sm}`, padding `12px 18px`

**`product-subnav`** *(Retired)*
- Removed from `/scan` in favor of an in-flow workstation toolbar (`Scan Another Leaf` + jump pills) to eliminate sticky header collisions and dead pre-scan anchors

### Buttons

Every in-page button in CropLens is `{rounded.xs}` (4px) with `10px 16px` padding (and `min-h-[44px]`/`min-h-[48px]` touch compliance) and a `{typography.label}` label.

**`button-primary`**
- Background `{colors.primary}` (#2a2e2a), text `{colors.on-primary}`, type `{typography.label}`, rounded `{rounded.xs}`, padding `10px 16px`
- The primary action (e.g. *Select Leaf Photo*, *Run Foliar Diagnosis*, *Confirm Specimen*). Never colored green or pastel

**`button-primary-pressed`**
- Background `{colors.primary-pressed}` (#3e443e), otherwise identical

**`button-primary-disabled`**
- Background `{colors.canvas-soft}`, text `{colors.disabled-ink}`, 1px `{colors.hairline}` border, rounded `{rounded.xs}`, padding `10px 16px`

**`button-secondary`**
- Transparent or `bg-canvas-soft` fill, text `{colors.ink}`, 1px `{colors.ink}` or `{colors.hairline}` border, rounded `{rounded.xs}`, padding `10px 16px`
- Outlined companion placed beside the primary action or used for secondary directional triggers

**`button-tertiary`**
- Text `{colors.ink}`, rounded `{rounded.xs}`, padding `10px 16px`, 8% wash fill of `{colors.ink}` over background surface

**`button-primary-inverse`**
- Background `{colors.canvas}`, text `{colors.ink}`, rounded `{rounded.xs}`, padding `10px 16px`
- Primary action when positioned on dark forest bands or Action Charcoal diagnosis cards

**`button-secondary-inverse`**
- Transparent fill, text `{colors.on-primary}`, 1px `{colors.on-primary}` border, rounded `{rounded.xs}`, padding `10px 16px`

### Bands & Sections

All band variants are full-bleed, square-cornered, and padded `48px 0` (`py-12`).

**`hero-band`**
- Background `{colors.canvas-warm}` (#ece9df), text `{colors.ink}`, type `{typography.display-serif-md}`, rounded `{rounded.none}`, padding `48px`
- Opens the home diagnostic console in a 12-column asymmetric layout (`5:7`)

**`hero-eyebrow-rule`**
- Background `{colors.accent-gold}` (#f0cc71), rounded `{rounded.none}`, 40 × 4px
- Positioned directly beneath the primary headline; the system's lone ornament

**`section-band-white`** · **`section-band-soft`** · **`section-band-tint`** · **`section-band-warm`**
- Backgrounds `{colors.canvas}`, `{colors.canvas-soft}`, `{colors.canvas-tint}`, and `{colors.canvas-warm}` respectively
- Text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.none}`, padding `48px`

**`section-band-teal`**
- Background `{colors.band-teal}` (#d6e5db), text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.none}`, padding `48px`
- Chromatic sprout strip breaking up long diagnostic analysis sequences

**`section-band-forest`**
- Background `{colors.band-forest}` (#2c4834), text `{colors.on-primary}`, type `{typography.body}`, rounded `{rounded.none}`, padding `48px`
- Deep green band carrying white text and field-tested guarantees or IPM documentation

### Cards & Media

**`content-card`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body-loose}`, rounded `{rounded.xl}`, padding `{spacing.xxxl}`
- High-level console intake card housing the crop scope toggles, dropzone, and quick sample row

**`stat-panel`**
- Background `{colors.canvas-warm}` or `{colors.canvas-tint}`, text `{colors.ink}`, type `{typography.body-loose}`, rounded `{rounded.md}`, padding `{spacing.xl}`
- Tonal telemetry well showing inference latency, model F1, and ArcMargin angular distance without redundant nested card borders

**`product-card`** and **`product-card-warm`**
- Backgrounds `{colors.canvas}` and `{colors.canvas-warm}`, text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Diagnostic candidate cards displaying condition name, confidence, and vernacular Tagalog identification

**`nav-tile`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.label-strong}`, 1px `{colors.hairline}` border, rounded `{rounded.lg}`, padding `{spacing.md}`
- Crop cultivar selection tiles (Tomato, Eggplant, Okra)

**`media-frame`**
- Background `{colors.canvas}`, rounded `{rounded.md}`
- Frame bounding the inspected leaf specimen or comparison photo; captions sit on solid `bg-canvas` strips (`border-t border-hairline`)

**`play-button-circular`**
- Background `{colors.primary}` (`#2a2e2a`), icon `{colors.on-primary}`, rounded `{rounded.full}`, 56px mobile dock shutter
- Used for the mobile camera shutter trigger in `BottomActionDock`

### Content & Links

**`channel-column`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.heading-lg}`, 2px `{colors.divider}` rule, rounded `{rounded.none}`, padding `{spacing.xxl}`
- 3-column layout organizing the Tri-Tiered IPM Remediation Protocol (Cultural, Organic, Chemical)

**`link-inline`**
- Text `{colors.link}` (#1b6e4e), type `{typography.body}`, rounded `{rounded.none}`
- Set without underlines; color alone indicates navigation

### Footer

**`footer`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.caption}` (`12px`), rounded `{rounded.none}`, `min-h-[105px]` aligned to `max-w-[1140px]`
- Structured institutional footer for Quezon City University Urban Agriculture Program with primary route links and diagnostic scope note

**`footer-link`**
- Text `{colors.ink}`, type `{typography.caption}`, rounded `{rounded.none}`
- Set in ink rather than `{colors.link}` to maintain footer quietness

### Examples (illustrative)

**`ex-pricing-tier`** — default IPM remediation tier card
- Background `{colors.canvas}`, text `{colors.ink}`, 1px `{colors.hairline}` border, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Action from `{components.button-secondary}`

**`ex-pricing-tier-featured`** — primary diagnosis card
- Background `{colors.primary}` (#2a2e2a), text `{colors.on-primary}`, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Polarity-flipped to the action charcoal, matching dark band inversion; action from `{components.button-primary-inverse}`

**`ex-product-selector`** — crop cultivar selection card
- Background `{colors.canvas-soft}`, text `{colors.ink}`, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Rows borrow `{components.nav-tile}` styling

**`ex-cart-drawer`** — diagnostic field dispatch drawer
- Background `{colors.canvas}`, text `{colors.ink}`, rounded `{rounded.md}`, padding `{spacing.xxl}`, items separated by `{colors.divider}`

**`ex-app-shell-row`** — navigation row
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.md}`, padding `{spacing.sm} {spacing.md}`, active indicator `{colors.primary}`

**`ex-data-table-cell`** — pathology telemetry table
- Header background `{colors.canvas-tint}` in `{typography.caption}`, body cells `{typography.body}`, padding `{spacing.sm} {spacing.md}`, row border `{colors.hairline}`

**`ex-auth-form-card`** — agronomist sign-in card
- Background `{colors.canvas}`, text `{colors.ink}`, 1px `{colors.hairline}` border, rounded `{rounded.md}`, padding `{spacing.xxl}`

**`ex-modal-card`** — specimen inspection dialog
- Background `{colors.canvas}`, text `{colors.ink}`, 1px `{colors.hairline}` border, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Zero box-shadow; boundary enforced entirely by 1px hairline rule

**`ex-empty-state-card`** — empty scan dispatch frame
- Background `{colors.canvas-soft}`, text `{colors.ink}`, rounded `{rounded.md}`, padding `{spacing.section}`

**`ex-toast`** — telemetry toast notification
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, 1px `{colors.hairline}` border, rounded `{rounded.md}`, padding `{spacing.sm} {spacing.xl}`

## Do's and Don'ts

### Do
- Build all page structure from the six-step neutral ladder backed by RGB channel tokens so alpha modifiers compile accurately.
- Keep the floating masthead in Canopy Forest (`#144222`, `rounded-full`, zero colored glow) with monochrome white wordmark, English-only navigation, and the sole Buttercup Gold (`#fef08a`) `SCAN` CTA.
- Run every in-page primary action, active crop toggle, and mobile camera shutter through Action Charcoal (`--primary` = `#2a2e2a`) at `{rounded.xs}` (4px) with `min-h-[44px]`/`min-h-[48px]` touch targets.
- Flip polarity rather than changing button color when an action lands on a dark band — use `{components.button-primary-inverse}`.
- Enforce a `12px` (`text-xs`) minimum font size across all functional UI text, badges, captions, and mobile dock labels, with zero letter-spacing (`tracking-normal`).
- Use opaque solid `bg-canvas` strips for photo captions and mobile bottom docks so underlying photos or scrolling cards never bleed through.
- Hold `{spacing.section}` at 48px on every full-width band and add `scroll-mt-24` to anchored sections beneath the sticky masthead.

### Don't
- Don't add box shadows or colored `rgba(...)` glow halos—not even on the floating Canopy Forest masthead or mobile drawer.
- Don't add a global `[EN | FIL]` language switcher to the masthead or home page; Vernacular Localization stays strictly scoped to diagnostic scan cards and `/scan` (ADR-0025).
- Don't use legacy emerald `--primary: 152 75% 34%`, undocumented pastel tags (`rose-*`, `purple-*`, `amber-*`, `emerald-*`), or `#144222`/`#fef08a` outside the masthead.
- Don't use colored `border-left` or `border-right` stripes above 1px on cards, list items, or callouts — use `3px` top accent bars or full-width tinted top header strips instead.
- Don't nest bordered cards inside bordered cards—use tonal step wells (`bg-canvas-soft`/`bg-canvas-tint`) or hairline dividers instead.
- Don't use translucent `bg-canvas/95` + `backdrop-blur` on photo captions or mobile docks, and don't set any functional UI label below `12px`.
- Don't add decorative `animate-pulse` dots to static status labels, or expose `aria-roledescription="carousel"` on desktop CSS grids.
- Don't duplicate photography tips or QCU eyebrow badges across adjacent hero blocks, and don't leave active crop scope pills untoggleable.
- Don't pass invalid `width="auto"` HTML attributes on `<svg>` elements.

## Implementation & Migration Status

### Phase 1: The Token Substrate (Completed)
- **Token Substrate Integration**: Encoded in `web/src/app/globals.css` and `web/tailwind.config.js`.
- **6-Rung Botanical Neutral Ladder**:
  - `canvas`: `#ffffff`
  - `canvas-soft`: `#faf9f5`
  - `canvas-tint`: `#f4f3ec`
  - `canvas-warm`: `#ece9df`
  - `hairline`: `#cfcabf` (calibrated outdoor sunlight contrast border for 100,000-lux ambient glare)
  - `divider`: `#d5d0c5` (calibrated 2px structural divider for 100,000-lux outdoor sunlight readability)
  - `field-border`: `#b8b3a7` (calibrated interactive control border for 100,000-lux outdoor sunlight readability)
  - `ink`: `#141813`
  - `ink-deep`: `#1b211a`
- **Brand & Action Charcoal**:
  - `brand-mark`: `#15803d` (QCU Leaf Green reserved for masthead wordmark)
  - `primary` / `action-charcoal`: `#2a2e2a`
  - `primary-pressed` / `action-charcoal-pressed`: `#3e443e`
  - `on-primary` / `action-charcoal-foreground`: `#ffffff`
- **Accents & Full-bleed Bands**:
  - `accent-gold`: `#f0cc71`
  - `accent-gold-soft`: `#f7e0a1`
  - `band-forest`: `#2c4834`
  - `band-teal`: `#d6e5db`
- **Typography Stacks**:
  - `serif`: Georgia, Times New Roman, serif
  - `sans`: Inter, sans-serif
  - `mono`: JetBrains Mono, Consolas, monospace
- **Border Radii**:
  - `xs`: 4px, `sm`: 6px, `md`: 8px, `lg`: 12px, `xl`: 15px, `full`: 9999px (and `none`: 0px)
- **Spacing Scale Rhythm**:
  - `section`: 48px universal rhythm constant (`py-12`)
  - `gutter`: 72px outer viewport gutter
- **Elevation Baseline**:
  - Absolute zero box-shadow baseline enforced in `globals.css` (`*, *::before, *::after { box-shadow: none; }`).
- **Coexistence**:
  - Preserved existing dark mode tokens and high-contrast botanical tokens (`--botanical-chlorophyll`, etc.) cleanly.

### Phase 2: Atomic UI Component Primitives (Completed)
- **`button.tsx`**:
  - Default radius normalized to `rounded-xs` (4px); absolute zero box-shadow baseline enforced with all shadow classes removed.
  - Primary / Default: Action Charcoal (`bg-[#2a2e2a] text-on-primary hover:bg-primary-pressed`).
  - Secondary: transparent fill with ink border (`border border-ink bg-transparent text-ink hover:bg-canvas-tint`).
  - Tertiary: 8% ink wash (`bg-transparent text-ink hover:bg-ink/10`).
  - Inverse: canvas polarity flip (`bg-canvas text-ink hover:bg-canvas-soft`).
  - Outline: hairline border (`border border-hairline bg-canvas text-ink hover:bg-canvas-soft`).
  - Destructive: error indicator (`bg-error text-white hover:opacity-90`).
  - Size variants normalized to `rounded-xs` (`sm`, `lg`, `icon`, `default`).
  - Compatibility aliases (`ghost`, `link`) maintained for seamless backwards compatibility.
- **`card.tsx`**:
  - Reskinned to default `rounded-md` (8px), 1px hairline border (`border border-hairline`), `bg-canvas`, `text-ink`.
  - Absolute zero box-shadow baseline enforced (removed `shadow-sm`).
  - Padding normalized to 24px (`p-6`, `spacing.xxl`) across `CardHeader`, `CardContent`, and `CardFooter`.
  - Typographic hierarchy aligned with DESIGN.md: `CardTitle` uses `heading-card` (`font-sans text-xl sm:text-2xl font-semibold leading-8 text-ink tracking-normal`) and `CardDescription` uses muted ink (`font-sans text-sm text-ink/70 leading-normal`).
  - First-class support for `product-card-warm` (`bg-canvas-warm`) via `variant="product-card-warm"` / `variant="warm"`.
- **`badge.tsx`**:
  - Transitioned geometry from pill (`rounded-full`) to botanical crisp tag (`rounded-xs` / 4px).
  - Default and outline rendered as crisp hairline border tags (`border border-hairline bg-canvas text-ink font-mono text-xs`).
  - Semantic variants (`success`, `warning`, `destructive`, `secondary`) migrated to hairline borders and tonal text rather than saturated solid fills:
    - `success`: `border-hairline bg-canvas text-link`
    - `warning`: `border-hairline bg-canvas text-amber-800 dark:text-amber-400`
    - `destructive`: `border-hairline bg-canvas text-error`
    - `secondary`: `border-hairline bg-canvas-soft text-ink`
- **`dialog.tsx`**:
  - Removed all `shadow-2xl` and `shadow-xl` elevation classes from `DialogContent`.
  - Standard modal chrome set to `rounded-md` (8px), 1px hairline border (`border border-hairline`), `bg-canvas`, `text-ink`, and 24px padding (`p-6`).
  - Drawer variant updated to square-cornered right sheet (`rounded-none`, `border-l border-divider`, `bg-canvas`, `text-ink`).
  - Mobile `bottom-sheet` variant updated with hairline borders and zero shadows.
  - Close trigger reskinned with `rounded-xs`, `hover:bg-canvas-tint`, and `focus-visible:ring-focus`.

### Phase 3: App Shell & Masthead Chrome (Completed)
- **`navbar.tsx`**:
  - Redesigned into an intentional floating **Canopy Forest pill masthead** (`max-w-[1140px]`, `rounded-full`, `bg-[#144222]`, `border border-white/15`), replacing generic full-bleed white header chrome.
  - Displays monochrome crisp white `CropLensWordmark` on the left, English-only navigation links (`Home`, `History`, `Classes (Soon)`, conditional `Admin`) in the center, quiet ghost account controls on the right, and a sole Buttercup Gold (`#fef08a`) `SCAN` pill CTA (`/scan`).
  - Strictly excludes any global `[EN | FIL]` language switcher per ADR-0025 (vernacular localization is scoped solely to diagnostic scan cards and `/scan`).
  - Mobile drawer (`#mobile-nav-menu`) shares the `#144222` surface with `rounded-xl` (`15px`) and `min-h-[48px]` touch rows.
- **`brand-logo.tsx`**:
  - Stripped `shadow-sm` and `rounded-xl` from `CropLensLogo` icon integration.
  - Aligned light-ground wordmarks with `brand-mark` (`#15803d`) and dark-masthead wordmarks with monochrome `currentColor`.
- **`bottom-action-dock.tsx`**:
  - Stripped all `shadow-lg` and `shadow-xl` elevation classes.
  - Set background to opaque solid `bg-canvas border-t border-hairline` (never translucent `bg-canvas/95`).
  - Shutter button styled with Action Charcoal (`bg-primary` -> `#2a2e2a`), `text-on-primary`, and zero shadow.
  - Normalized mobile dock touch navigation targets to `rounded-xs` (4px) and `min-h-[48px]`.
- **`layout.tsx`**:
  - Root viewport theme color aligned with `brand-mark` (`#15803d`).
  - Global body and structured `min-h-[105px]` institutional footer aligned with quiet botanical canvas ladder (`bg-canvas text-ink`, `border-hairline rounded-none`).

### Phase 4: Home Landing Page (Completed)
- **Hero Band (Asymmetric 12-Column Grid)**:
  - Full-bleed band with `bg-canvas-warm`, padded `py-8 sm:py-10 lg:py-14` inside a `max-w-[1140px]` editorial container.
  - Left column (`lg:col-span-5`): single institutional QCU eyebrow badge, Georgia display serif headline, sole 40 × 4px Harvest Gold bar (`hero-eyebrow-rule`), grounded subheadline (`text-ink/80`), and vertically stacked `01 → 02 → 03` Diagnostic Pipeline Stepper.
  - Right column (`lg:col-span-7`): Eye-level `HeroIntakeConsole` (`content-card`, `rounded-xl`, `scroll-mt-24`) housing toggleable crop scope controls, Action Charcoal upload CTA inside a `field-border` dashed dropzone, clipboard paste support, and quick-pick demonstration specimens.
- **Photography Directives & Supported Crops**:
  - Side-by-side `✓ Good` / `✕ Avoid` field photography comparison cards with opaque `bg-canvas` captions.
  - `SupportedCropsRoster` using neutral hairline category tags and smooth-scrolling `Scan [Crop] Leaf ↑` actions.
  - `band-forest` (`#2c4834`) 4-column Field-Tested Guarantees band and `canvas-tint` Research Methodology drawer.

### Phase 5: Scan Workstation & Sub-Navigation Retirement (Completed)
- **Sub-Navigation Retirement**:
  - Retired the 64px sticky dark `product-subnav` bar beneath the navbar to eliminate masthead collisions and dead pre-scan anchors; replaced with an in-flow workstation toolbar (`Scan Another Leaf` + jump links) when a diagnosis is active.
- **Workstation Split-Plane Architecture & Cards**:
  - **Primary Confirmed Diagnosis**: Styled with `ex-pricing-tier-featured` (polarity-flipped Action Charcoal `bg-primary` / `#2a2e2a`, `text-on-primary`, `rounded-md`, `p-6`, `shadow-none`). Action button uses `button-primary-inverse` (`bg-canvas text-ink rounded-xs px-4 py-2 hover:bg-canvas-soft border-0 min-h-[48px]`).
  - **Differential Diagnostics Candidates & Botanical Symptom Profile**: Structured using `product-card` (`bg-canvas border border-hairline rounded-md text-ink shadow-none p-6`).
  - **Crop Choice Segment Group**: Segmented controls on `bg-canvas-soft` with `border border-hairline`, active buttons styled in Action Charcoal (`#2a2e2a`) with `rounded-xs`.
- **Phased Integrated Pest Management & Viewfinder**:
  - **`phased-remediation.tsx`**: Styled with `product-card channel-column` (`rounded-md border border-hairline bg-canvas text-ink p-6 shadow-none`) and scoped `[EN | FIL]` `DiagnosticLanguageToggle` (ADR-0025).
  - **`foliar-reticle.tsx`**: Stripped all drop-shadow and box-shadow elevation filters (`rounded-none shadow-none`).

### Phase 6: Craft-Floor Reconciliation & Token Integrity (Scheduled)
- **Tracked in Issue Tracker**: `.scratch/home-craft-floor-and-token-reconciliation/spec.md`
  - Expose RGB channel variables in `globals.css` / `tailwind.config.js` so `text-ink/80` and `text-ink/70` compile properly while mapping `--primary` to Action Charcoal (`#2a2e2a`).
  - Fix `HeroIntakeConsole` broken flex header, remove duplicate QCU badge & crushed header drawer, enable crop-pill toggle deselection + Okra specimen coverage + `Ctrl+V` clipboard paste + `scroll-mt-24` clearance.
  - Convert `PhotographyDirectives` comparison captions to opaque `bg-canvas`, raise all sub-12px labels to `>= 12px` (`text-xs`), purge colored glow shadows (`rgba(10, 40, 20, 0.45)`) from `navbar.tsx`, purge undocumented pastel/emerald card badges in `SupportedCropsRoster`, flatten nested card borders, and fix `<svg width="auto">` in `brand-logo.tsx`.

### Phase 7: Diagnostic Class Catalog (`/classes`) Colorization & Taxonomic Wayfinding (Completed)
- **Sunlight-Calibrated Semantic Tokens**: Added 4 Etiology Category token triples (`etiology-healthy-*`, `etiology-fungal-*`, `etiology-bacterial-*`, `etiology-viral-*`) and 3 Crop Species token triples (`crop-tomato-*`, `crop-eggplant-*`, `crop-okra-*`) with RGB channel variables and dark-mode parity in `globals.css`, `tailwind.config.js`, and `DESIGN.md`.
- **Chromatic Framing & Wayfinding on `/classes`**: Added the interactive `band-teal` (`#d6e5db`) 4-category Taxonomic Summary Strip (`data-testid="classes-taxonomic-strip"`) directly below the Band 1 header and the closing `band-forest` (`#2c4834`) 3-crop Field Dispatch CTA band (`data-testid="classes-field-dispatch-band"`) above the footer.
- **Unobstructed Specimen Plates & Taxonomic Headers**: Moved `#ID`, Crop Species pill, and Etiology Category pill off the 4:3 Reference Specimen Image into an opaque `bg-canvas-soft` taxonomic header strip topped by a `3px` semantic etiology accent bar (`h-[3px]`).
- **Context-Aware Morphology & 3-Tier IPM Color Hierarchy**: Updated `SymptomContrastMatrix.tsx` to display `Reference Morphology • Standard Advisory` (without misleading live-scan `Confirmed Diagnosis 100%` badges) when `advisorySource="standard"`, styled the 3 IPM tiers in `PhasedRemediation.tsx` with distinct tinted header strips (`Cultural` Healthy green, `Organic` Spore Ochre, `Chemical` Blight Terracotta + FPA PPE caution), and synchronized semantic category dots and crop accents in `SupportedCropsRoster.tsx` while preserving the `12px` floor and zero letter-spacing.


