---
name: "CropLens V2 — The Agronomic Instrument"
description: "Precision field-lab foliar pathology system calibrated for 100,000-lux outdoor legibility with flat layered plates, zero shadows, and high-contrast etiology coding."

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
  focus: "#1b6e4e"
  accent-gold: "#f0cc71"
  accent-gold-soft: "#f7e0a1"
  band-teal: "#d6e5db"
  band-forest: "#2c4834"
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
  display:
    fontFamily: "Georgia, Times New Roman, serif"
    fontSize: "42px"
    fontWeight: 400
    lineHeight: 1.18
    letterSpacing: "0em"
  headline:
    fontFamily: "Georgia, Times New Roman, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0em"
  title:
    fontFamily: "Inter, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "0em"
  subheading:
    fontFamily: "Inter, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0em"
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  body-sm:
    fontFamily: "Inter, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
    letterSpacing: "0em"
  caption:
    fontFamily: "Inter, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0em"

rounded:
  none: "0px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "15px"
  full: "9999px"

spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
  section: "48px"
  gutter: "72px"

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "8px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "8px 16px"
    height: "40px"
  button-inverse:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "8px 16px"
    height: "40px"
  button-destructive:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "8px 16px"
    height: "40px"
  masthead:
    backgroundColor: "{colors.mast-forest}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
    width: "1140px"
  masthead-cta:
    backgroundColor: "{colors.mast-cta}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  masthead-cta-hover:
    backgroundColor: "{colors.mast-cta-hover}"
    textColor: "{colors.ink}"
  dock-shutter:
    backgroundColor: "{colors.mast-cta}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "48px"
  card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.xl}"
  card-warm:
    backgroundColor: "{colors.canvas-warm}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.xl}"
  badge:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.xs}"
    padding: "10px 14px"
    height: "48px"
  dialog:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.xl}"
    width: "512px"
  footer:
    backgroundColor: "{colors.canvas-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
    padding: "24px 0px"
    height: "105px"
---

# Design System: CropLens V2

## Overview

**Creative North Star: "The Agronomic Instrument"**

Field-lab console for 100,000-lux sunlight (`web/src/app/globals.css`, `web/tailwind.config.js`). Linen plates step via `1px` hairlines; CTAs use Action Charcoal, nav uses Canopy Forest with one Buttercup Signal trigger. No shadows, gradients, pastels, or sub-12px text; English chrome (ADR-0025; `EN | FIL` on `/scan` and cards).

**Key Characteristics:**
- Zero shadows on plates, modals, pills.
- Four-step linen scale with `1px` hairlines.
- Action Charcoal CTAs; Buttercup Signal nav trigger.
- Semantic colors paired with icons and labels.

## Colors

- **Primary**: Action Charcoal (`primary`, `primary-pressed`, `on-primary`) CTAs and active pills; Canopy Forest (`mast-forest`) masthead/dock; Buttercup Signal (`mast-cta`, `mast-cta-hover`) `SCAN` and `48px` shutter; QCU Chlorophyll (`brand-mark`) light marks.
- **Secondary**: Spruce Link (`link`, `focus`), Harvest Gold (`accent-gold`, `accent-gold-soft`), Sprout Band (`band-teal`), Forest Band (`band-forest`).
- **Tertiary**: Healthy (*Chlorophyll Sprout*), Fungal (*Spore Ochre*), Bacterial (*Blight Terracotta*, `error`), Viral (*Mosaic Plum*); Tomato (*Lycopene Terracotta*), Eggplant (*Botanical Aubergine*), Okra (*Malvaceae Emerald*).
- **Neutral**: Linen 1–4 (`canvas`–`canvas-warm`), `hairline`, `divider`, `field-border`, `ink`, `ink-deep`, `disabled-ink`.

**The One Action Voice Rule.** CTAs use `#2a2e2a`, never green.
**The Chromatic Containment Rule.** `#144222` and `#fef08a` stay in nav.
**The Dual-Cue Etiology Rule.** Semantic colors pair with icons and labels.

## Typography

**Display:** Georgia (`42px`, `30px`, `400`) · **Body:** Inter (`24px`, `18px`, `16px`, `14px`) · **Mono:** JetBrains Mono (`12px`, `600`).

**The Zero-Tracking Rule.** Keep `0em` tracking on headings and body; track `12px` mono eyebrows only.
**The 12px Daylight Floor Rule.** Never render UI text below `12px`.

## Layout

Bands (`48px` padding) cap at `1140px` (`1280px` workstation, `1744px` max, `72px` gutter, `32px` gap, `96px` clearance). Below `768px`, bottom dock replaces top nav; controls stay `48px+`; print uses `#000` on `#fff`.

## Elevation & Depth

Flat plates (`box-shadow: none`); depth uses neutral contrast, `1px` `hairline` rules, and hover tightening (`hairline` to `ink`, `-2px` lift).

**The Flat-Plate Law.** Shadows and glows are banned on all surfaces, pills, modals, toasts.
**The No-Nested-Borders Rule.** Never nest bordered cards; use `canvas-soft` or `canvas-tint` wells.

## Shapes

`0px` bands, footer, drawers, dividers; `4px` buttons, inputs, badges; `6px` dropzones; `8px` cards, modals, toasts; `12px` crop tiles; `15px` consoles, sheets; `9999px` nav pills, `SCAN` CTA, `48px` shutter. Use `3px` top bars, never `>1px` stripes.

## Components

- **Buttons & Inputs**: `4px` opaque buttons (`40px`, `48px`, `scale(0.98)`); `4px` inputs (`field-border`, `48px`, Spruce Link focus).
- **Chips, Cards & Dialogs**: `4px` mono tags (`12px`, `hairline`, icons); `8px` plates (`hairline`, `24px` pad, opaque captions); `0px` drawers (`divider`).
- **Navigation & Footer**: Desktop `1140px` `#144222` pill (`Home`, `History`, `Classes`, `Admin`, auth, 15% edge, `#fef08a` `SCAN`); mobile `#144222` dock (`48px` shutter + sheet); footer `105px` on `canvas-soft`.
- **Phased IPM & Motion**: Tinted headers, `3px` top bars, `2px` `divider`. Entrances `cubic-bezier(0.22, 1, 0.36, 1)` (`560–950ms`), hovers `cubic-bezier(0.2, 0.8, 0.2, 1)` (`150–180ms`), off for reduced motion.

## Do's and Don'ts

### Do:
- **Do** step hierarchy across linen neutrals (`1px` `hairline`, `48px` rhythm).
- **Do** enforce `box-shadow: none` and opaque captions and docks.
- **Do** use `#2a2e2a` (`4px`) for CTAs; keep `#144222` and `#fef08a` in nav.
- **Do** pair semantic colors with icons and labels (`12px+`, `48px` targets).

### Don't:
- **Don't** add shadows, glows, blurred captions, or nested cards.
- **Don't** put a language toggle in nav; scope `EN | FIL` to `/scan` and cards (ADR-0025).
- **Don't** use green CTAs, pastel badges, sub-12px text, or `>1px` stripes.
- **Don't** put `width="auto"` on `<svg>` or carousel ARIA on desktop grids.