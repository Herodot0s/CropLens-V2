---
version: alpha
name: CropLens Redwood Botanical System
description: An enterprise agronomic design system built on Oracle's disciplined neutral ladder and Georgia display typography, adapted for CropLens foliar pathology. A six-step warm botanical neutral ladder carries every surface, a single dark charcoal carries every action, and QCU Leaf Green is held back for the masthead wordmark alone. Full-bleed square-cornered bands, 1px hairlines, and absolute zero elevation shadows yield an archival Linnaean research instrument.

colors:
  primary: "#2a2e2a"
  primary-pressed: "#3e443e"
  on-primary: "#ffffff"
  brand-mark: "#15803d"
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
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    height: 85px
  logo-wordmark:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.brand-mark}"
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

The institutional leaf green (`{colors.brand-mark}` — #15803d) appears exactly once per page, in the masthead wordmark, and nowhere else in the interface controls. Every primary action across CropLens is carried by `{colors.primary}`, a warm dark charcoal (`#2a2e2a`), inside a small 4px-radius button that never competes with the foliar specimen or the diagnostic data. The restraint is deliberate and uncompromising: there are no saturated green buttons, no gradient containers, and no colored card borders. When chromatic color arrives, it arrives at full-band scale as `{colors.band-forest}` or `{colors.band-teal}`, providing a momentary atmospheric anchor before returning to neutral ground.

Typographic hierarchy runs in two distinct registers. Diagnostic headlines, crop botanical taxonomy, and primary section titles are set in Georgia, a transitional serif whose bookish bracketed serifs evoke historical Linnaean herbarium folios and university agricultural bulletins. Beneath the serif headers, Inter handles all clinical telemetry, running copy, table cells, and button labels across a wide weight range (from 350 for running text to 800 for section subheadings). A single gold rule (`{colors.accent-gold}` — #f0cc71), 40 by 4 pixels, sits under the hero headline: it is the system's sole piece of ornament, representing sunlight and harvest maturity against the quiet neutral canvas.

**Key Characteristics:**
- A six-rung warm neutral ladder — `{colors.canvas}` → `{colors.canvas-soft}` → `{colors.canvas-tint}` → `{colors.canvas-warm}` → `{colors.hairline}` → `{colors.ink-deep}` — carrying nearly every surface
- `{colors.brand-mark}` reserved for the masthead wordmark and strictly absent from interactive controls
- Every primary action in one warm charcoal `{colors.primary}` at `{rounded.xs}`, with zero bright green CTA buttons
- Two display registers: Georgia serif for editorial headlines and plant taxonomy; Inter humanist sans across all telemetry and running copy
- An extreme weight jump: 350/400 body copy jumping directly to 800 section headings
- Full-bleed square-cornered bands with absolute zero shadows — depth comes exclusively from tonal steps and 1px hairlines
- A 40 × 4px `{colors.accent-gold}` rule under the hero headline as the system's only ornament
- Chromatic green deployed only at whole-band scale (`{colors.band-forest}` or `{colors.band-teal}`), never on cards or buttons

## Colors

### Brand & Accent
- **QCU Leaf Green** (`{colors.brand-mark}` — #15803d): the wordmark, and only the wordmark. It appears in the masthead at the top of every page and is never used for any button, badge, border, band, or highlight. Elsewhere on the page green appears inside leaf specimen photography or full-bleed forest bands.
- **Action Charcoal** (`{colors.primary}` — #2a2e2a): the fill behind every primary action in CropLens. Warm and earthy rather than sterile grey, positioned several points lighter than `{colors.ink}` so an active button reads as an intentional physical object without shouting over leaf imagery.
- **Action Charcoal Pressed** (`{colors.primary-pressed}` — #3e443e): the active pressed state of that button.
- **On Primary** (`{colors.on-primary}` — #ffffff): the label on a filled action, and the text color on every inverted dark surface.
- **Gold Rule** (`{colors.accent-gold}` — #f0cc71): a 40 × 4px bar sitting directly under the hero headline. The system's single ornamental gesture, symbolizing sunlight and harvest amber.
- **Gold Tab** (`{colors.accent-gold-soft}` — #f7e0a1): a softer gold bar, 5px tall, marking the active item in the dark sticky diagnostic sub-navigation.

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

### Band Colours
Chromatic green enters the system only as a full section band, never as a control, card border, or floating badge.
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
Letter-spacing is zero on every single role without exception. There are no tracked-out uppercase eyebrows or tightened display numbers; the typefaces' natural metrics are preserved across every scale.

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
- **Context container**: 1600px maximum for clinical content positioned inside a section band.
- **Minimum container**: 272px floor on compact mobile devices.
- **Grid gap**: 32px between columns, used in the 3-up remediation protocol columns and crop selector tiles.
- **Masthead**: 85px tall, full-width, pure white canvas (`#ffffff`).
- **Product Sub-navigation**: 64px tall, full-width, sticky dark band (`#1b211a`).
- **Footer**: 105px tall, full-width, pure white canvas (`#ffffff`).
- Bands are full-bleed and square-cornered; containers only constrain content width, never the band itself.

### Whitespace Philosophy
Space makes the neutral ladder legible. Because adjacent ladder rungs differ by as little as three or four lightness points, each region requires adequate vertical breathing room (`48px`) to be perceived as a distinct plane. Inside a container, content is tightly organized with 32px gutters and disciplined card padding, ensuring the open outer rhythm reads as structural clarity rather than empty void.

### Responsive Strategy

#### Breakpoints
| Name | Width | Key Diagnostic Layout Behaviors |
|---|---|---|
| Small mobile | ≤ 450px | Single column layout; masthead collapses to hamburger, CropLens wordmark, and camera shortcut |
| Mobile | 451–600px | Sub-navigation becomes horizontally scrolling strip; 3-step value ribbon and card grids collapse to 1-up |
| Tablet | 601–770px | Grids expand to 2-up; search input collapses to icon; remediation columns stack vertically without dividers |
| Laptop | 771–974px | Multi-column diagnostic views activate; side gutters compress from 72px toward container bounds |
| Desktop | 975–1344px | Full 3-column IPM remediation grid and telemetry sidebars render inline; sticky subnav shows all links |
| Wide | 1345–1744px | Content caps at 1600px context boundary; bands extend full-bleed |
| Ultra-wide | ≥ 1744px | Outer container caps at 1744px; surplus margin absorbed by band neutral fills |

#### Touch Targets
For outdoor agricultural field conditions, touch targets on buttons are expanded via surrounding padding to satisfy the 44×44px touch envelope while retaining the sharp 4px border radius. Form inputs and sub-navigation links comfortably clear 46px and 64px heights respectively.

#### Collapsing Strategy
The masthead maintains its full-width horizontal presentation, collapsing only secondary navigation into a drawer on mobile. The dark sticky sub-navigation transitions into a scrollable horizontal rail, keeping the active `{components.subnav-active-bar}` in view. The 3-column IPM remediation cards drop their `{colors.divider}` 2px vertical separators when stacked into a single column.

#### Image Behavior
Leaf specimen photography is full-bleed inside its container with square corners when spanning a section, and takes `{rounded.md}` (8px) when placed inside a diagnostic card. Saliency heatmap overlays and specimen previews never crop to a circle.

## Elevation & Depth

| Level | Treatment | Use in CropLens |
|---|---|---|
| 0 | Flat fill on the neutral ladder | Every full-width section band, masthead, sticky subnav, and footer |
| 1 | One rung step on the ladder | Diagnostic cards on a tinted band; the dark sticky subnav plane |
| 2 | 1px `{colors.hairline}` border | Crop cultivar tiles, inspection modals, and disabled controls |

**The system carries absolute zero box-shadows**. Elevation is produced exclusively through tonal contrast: a pure white card on an aged linen band (`{colors.canvas-warm}`) reads as raised because it is lighter, and the dark sub-navigation reads as an anchor because it is far deeper. Where two surfaces share the same rung, a 1px hairline border (`{colors.hairline}` — #cfcabf) provides physical separation under high-glare field illumination.

### Decorative Depth
Hero bands feature subtle, low-contrast topographic contour line overlays drawn one point away from the band fill. They read as natural organic texture (reminiscent of leaf vein venation or contour farming terraces) rather than loud graphics, preventing expansive neutral sections from feeling barren.

## Shapes

### Border Radius Scale

| Token | Value | Use in CropLens |
|---|---|---|
| `{rounded.none}` | 0px | Every section band, masthead, sticky sub-navigation, footer, and column divider |
| `{rounded.xs}` | 4px | Every primary, secondary, and tertiary action button |
| `{rounded.sm}` | 6px | Diagnostic search input and threshold adjustment inputs |
| `{rounded.md}` | 8px | Specimen diagnostic cards, remediation protocol panels, and media frames |
| `{rounded.lg}` | 12px | Crop selection cultivar tiles (Tomato, Eggplant, Okra) |
| `{rounded.xl}` | 15px | High-level diagnostic intake console and summary metric wells |
| `{rounded.full}` | 9999px | Camera shutter trigger and circular status markers |

The radius scale is disciplined: 4px for interactive actions, 6px for form inputs, 8px for standard cards, and 15px for top-level consoles. Buttons never use pill (9999px) geometry.

## Components

### Masthead & Navigation

**`masthead`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.none}`, 85px tall
- Full width across all pages. Contains menu trigger, CropLens Leaf Green wordmark, search field, and language toggle

**`logo-wordmark`**
- Text `{colors.brand-mark}` (#15803d), type `{typography.heading-lg}`, rounded `{rounded.none}`
- The sole appearance of institutional leaf green in the interface chrome

**`text-input`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, 1px `{colors.field-border}` border, rounded `{rounded.sm}`, padding `12px 18px`

**`product-subnav`**
- Background `{colors.ink-deep}` (#1b211a), text `{colors.on-primary}`, type `{typography.body}`, rounded `{rounded.none}`, 64px tall
- Sticky strip beneath the masthead holding view links: *Foliar Triage*, *Differential Diagnosis*, *IPM Remediation*, and *Field Guide*

**`product-subnav-light`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.none}`, 64px tall
- Light variant with an ink active underline

**`subnav-active-bar`**
- Background `{colors.accent-gold-soft}` (#f7e0a1), rounded `{rounded.none}`, 67 × 5px
- Marks the selected diagnostic view in the dark subnav strip

### Buttons

Every button in CropLens is `{rounded.xs}` (4px) with `10px 16px` padding and a `{typography.label}` label.

**`button-primary`**
- Background `{colors.primary}` (#2a2e2a), text `{colors.on-primary}`, type `{typography.label}`, rounded `{rounded.xs}`, padding `10px 16px`
- The primary action (e.g. *Run Foliar Diagnosis*, *Confirm Specimen*). Never colored green

**`button-primary-pressed`**
- Background `{colors.primary-pressed}` (#3e443e), otherwise identical

**`button-primary-disabled`**
- Background `{colors.canvas-soft}`, text `{colors.disabled-ink}`, 1px `{colors.hairline}` border, rounded `{rounded.xs}`, padding `10px 16px`

**`button-secondary`**
- Transparent fill, text `{colors.ink}`, 1px `{colors.ink}` border, rounded `{rounded.xs}`, padding `10px 16px`
- Outlined companion placed beside the primary action

**`button-tertiary`**
- Text `{colors.ink}`, rounded `{rounded.xs}`, padding `10px 16px`, 8% wash fill of `{colors.ink}` over background surface

**`button-primary-inverse`**
- Background `{colors.canvas}`, text `{colors.ink}`, rounded `{rounded.xs}`, padding `10px 16px`
- Primary action when positioned on dark forest bands

**`button-secondary-inverse`**
- Transparent fill, text `{colors.on-primary}`, 1px `{colors.on-primary}` border, rounded `{rounded.xs}`, padding `10px 16px`

### Bands & Sections

All band variants are full-bleed, square-cornered, and padded `48px 0` (`py-12`).

**`hero-band`**
- Background `{colors.canvas-warm}` (#ece9df), text `{colors.ink}`, type `{typography.display-serif-md}`, rounded `{rounded.none}`, padding `48px`
- Opens the home diagnostic console. Features subtle leaf-venation texture overlay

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
- Deep green band carrying white text and full IPM remediation protocol documentation

### Cards & Media

**`content-card`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.body-loose}`, rounded `{rounded.xl}`, padding `{spacing.xxxl}`
- High-level console intake card housing the leaf dropzone and demo specimen carousel

**`stat-panel`**
- Background `{colors.canvas-warm}`, text `{colors.ink}`, type `{typography.body-loose}`, rounded `{rounded.xl}`, padding `{spacing.xl}`
- Nested telemetry well showing inference latency, model F1, and ArcMargin angular distance

**`product-card`** and **`product-card-warm`**
- Backgrounds `{colors.canvas}` and `{colors.canvas-warm}`, text `{colors.ink}`, type `{typography.body}`, rounded `{rounded.md}`, padding `{spacing.xxl}`
- Diagnostic candidate cards displaying condition name, confidence, and vernacular Tagalog identification

**`nav-tile`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.label-strong}`, 1px `{colors.hairline}` border, rounded `{rounded.lg}`, padding `{spacing.md}`
- Crop cultivar selection tiles (Tomato, Eggplant, Okra)

**`media-frame`**
- Background `{colors.canvas}`, rounded `{rounded.md}`
- Frame bounding the inspected leaf specimen or saliency heatmap

**`play-button-circular`**
- Background `{colors.ink}`, icon `{colors.on-primary}`, rounded `{rounded.full}`, 40px
- Used for camera shutter triggers and audio pronunciation controls

### Content & Links

**`channel-column`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.heading-lg}`, 2px `{colors.divider}` rule, rounded `{rounded.none}`, padding `{spacing.xxl}`
- 3-column layout organizing the Tri-Tiered IPM Remediation Protocol (Cultural, Organic, Chemical)

**`link-inline`**
- Text `{colors.link}` (#1b6e4e), type `{typography.body}`, rounded `{rounded.none}`
- Set without underlines; color alone indicates navigation

### Footer

**`footer`**
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.caption}`, rounded `{rounded.none}`, 105px tall
- Single horizontal row of fine-print institutional disclosures for Quezon City University Urban Agriculture Program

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
- Build all page structure from the six-step neutral ladder. Moving a section one rung is the system's way of signaling a new region.
- Keep `{colors.brand-mark}` (#15803d) exclusively on the masthead wordmark. Its scarcity is what gives it institutional authority.
- Run every primary action through `{colors.primary}` (#2a2e2a) at `{rounded.xs}` (4px) with `10px 16px` padding.
- Flip polarity rather than changing button color when an action lands on a dark band — use `{components.button-primary-inverse}`.
- Hold `{spacing.section}` at 48px on every full-width band; the uniform rhythm is what makes small tonal steps legible.
- Let weight carry hierarchy: jump from 350-weight body text directly to 800-weight section headings.
- Keep letter-spacing at zero on every role, at every size.
- Deploy chromatic green only at whole-band scale, as `{components.section-band-forest}` or `{components.section-band-teal}`.

### Don't
- Don't add drop shadows. The system has none; elevation is expressed purely by position on the neutral ladder.
- Don't create bright green primary CTA buttons. Actions belong to charcoal; green belongs to the wordmark and the living plant specimen.
- Don't use pure black. `{colors.ink}` is warm near-black and deliberately off-black.
- Don't round a band, section, masthead, or footer — `{rounded.none}` (0px) on full-width chrome is absolute.
- Don't mix the two card radii: `{rounded.xl}` (15px) belongs to high-level intake consoles; `{rounded.md}` (8px) belongs to diagnostic cards.
- Don't set headlines in Inter on editorial headers or in Georgia on telemetry tables — the two typographic registers do not cross.
- Don't underline `{components.link-inline}`; `{colors.link}` alone carries the affordance.
- Don't give `{components.hero-eyebrow-rule}` a second color or duplicate instance per page; one 40 × 4px gold bar is the entire ornament budget.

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
  - Converted global header to 85px masthead (`h-16 sm:h-[85px]`, `bg-canvas border-b border-hairline rounded-none shadow-none`).
  - Purged backdrop blur and elevation shadows to preserve the absolute zero elevation shadow baseline.
  - Aligned wordmark to `text-ink` with "Lens" styled in institutional Leaf Green brand-mark (`#15803d`), `font-sans font-extrabold text-xl sm:text-2xl`.
  - Converted navigation links to quiet neutrals (`text-ink hover:bg-canvas-tint`), with active routes carried by Action Charcoal (`bg-primary text-on-primary rounded-xs`).
  - Reskinned user profile badge and logout action to quiet botanical hairline styles (`border border-hairline`, `bg-canvas-soft`, `rounded-xs`).
- **`brand-logo.tsx`**:
  - Stripped `shadow-sm` and `rounded-xl` from `CropLensLogo` icon integration.
  - Aligned typography and brand accents with `brand-mark` (`#15803d`).
- **`bottom-action-dock.tsx`**:
  - Stripped all `shadow-lg` and `shadow-xl` elevation classes.
  - Set background to `bg-canvas/95 border-t border-hairline`.
  - Shutter button styled with Action Charcoal (`bg-primary` / `#2a2e2a`), `text-white`, and zero shadow.
  - Normalized mobile dock touch navigation targets to `rounded-xs` (4px).
- **`layout.tsx`**:
  - Root viewport theme color updated to `#15803d`.
  - Global body and footer aligned with quiet botanical canvas ladder (`bg-canvas text-ink`, `border-hairline rounded-none`).

### Phase 4: Home Landing Page (Completed)
- **Hero Band**:
  - Full-bleed band with `bg-canvas-warm`, padded 48px 0 (`py-12`).
  - Primary editorial headline set in Georgia display serif (`font-serif text-3xl sm:text-5xl font-normal text-ink leading-[1.2]`).
  - System's sole ornamental 40 × 4px Harvest Gold bar (`hero-eyebrow-rule: w-10 h-1 bg-accent-gold rounded-none mx-auto my-4`) positioned directly beneath the headline.
  - Grounded subheadline in `text-ink/80`.
  - Purged legacy `journal-parchment` and `journal-double-border` styles.
- **3-Step Practical Value Ribbon**:
  - Channel-column treatment: 3 columns divided by 2px vertical dividers (`border-divider`), flat on `bg-canvas`, `border border-hairline rounded-md`, `shadow-none`.
- **Central Diagnostic Intake Console**:
  - High-level intake console wrapped in `content-card` (`bg-canvas rounded-xl border border-hairline p-6 sm:p-8 text-ink shadow-none`).
  - Dropzone styled with `rounded-sm border border-field-border bg-canvas hover:bg-canvas-soft`.
  - Action buttons: primary Action Charcoal (`bg-primary text-on-primary rounded-xs`) and secondary outlined (`border border-ink text-ink rounded-xs`).
  - Demo specimen cards styled with `product-card` (`bg-canvas border border-hairline rounded-md hover:border-ink`).
- **Supported Crops & Research Methodology**:
  - Supported crop cards styled with `nav-tile` (`rounded-md border border-hairline bg-canvas hover:border-ink shadow-none`).
  - Collapsible research methodology accordion styled with `border border-hairline bg-canvas-soft rounded-md shadow-none`, housing telemetry stat panels on `bg-canvas-tint`.

### Phase 5: Scan Workstation & Craft Floor Audit (Completed)
- **Sticky Diagnostic Sub-navigation (`product-subnav`)**:
  - 64px (`h-16`) sticky navigation strip (`bg-ink-deep` / `#1b211a`, `text-on-primary`, `rounded-none`, `shadow-none`, `border-b border-[#2a2e2a]`).
  - 5px Harvest Gold active bar (`accent-gold-soft` / `#f7e0a1`, `w-16 h-[5px] rounded-none`, `subnav-active-bar`) centered beneath active item.
  - Anchors to `foliar-triage` / `capture-triage`, `differential-diagnosis`, `ipm-remediation`, and `field-guide`.
  - Scoped bilingual dictionary parity: `scan.subnavTriage`, `scan.subnavDifferential`, `scan.subnavRemediation`, `scan.subnavGuide` across English and Filipino.
- **Workstation Split-Plane Architecture & Cards**:
  - **Primary Confirmed Diagnosis**: Styled with `ex-pricing-tier-featured` (polarity-flipped Action Charcoal `bg-primary` / `#2a2e2a`, `text-on-primary`, `rounded-md`, `p-6`, `shadow-none`). Action button uses `button-primary-inverse` (`bg-canvas text-ink rounded-xs px-4 py-2 hover:bg-canvas-soft border-0 min-h-[48px]`).
  - **Differential Diagnostics Candidates**: Structured using `product-card` (`bg-canvas border border-hairline rounded-md text-ink shadow-none p-6`). Renders evaluated competing foliar pathologies with confidence scores and scientific taxonomy, or confirms sole high-confidence pathology.
  - **Crop Choice Segment Group**: Segmented controls on `bg-canvas-soft` with `border border-hairline`, buttons styled with `rounded-xs` (`border border-hairline bg-canvas text-ink data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-on-primary shadow-none`).
- **Phased Integrated Pest Management & Viewfinder**:
  - **`phased-remediation.tsx`**: Reskinned cards to `product-card channel-column` (`rounded-md border border-hairline bg-canvas text-ink p-6 shadow-none`), purged all `shadow-xs` classes, aligned status badges (`destructive`, `warning`, `secondary`) and checklist rows (`rounded-xs border border-hairline bg-canvas min-h-[48px]`) with the Redwood Botanical token substrate.
  - **`foliar-reticle.tsx`**: Stripped all drop-shadow and box-shadow elevation filters (`rounded-none shadow-none` on corners, scanline, HUD badges), maintaining clean high-contrast botanical viewfinder geometry.
- **Craft-Floor Zero-Shadow & Field Touch Audit**:
  - Purged 100% of ambient drop-shadow classes across `scan/page.tsx` (`shadow-sm`, `shadow-md`, `shadow-2xl`, `shadow-inner` -> `shadow-none`).
  - Enforced `field-touch-target` and `min-h-[48px]` across all interactive touch surfaces (subnav buttons, camera shutter, file upload, segmented crop items, checkboxes, bottom-sheet and modal triggers/actions).
  - Verified 100% test and build health: `npm run build` (all 11 pages compiled cleanly), `npm run i18n:verify` (337 keys, 100% parity), and `pytest` (242/242 tests passing).


