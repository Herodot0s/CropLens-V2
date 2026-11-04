<!-- DSH-ISSUE-KIND: map-ticket -->
<!-- DSH-ASSIGNEES: lead -->
<!-- parentKey: 00 -->
# Redesign History and Agronomic Scan Logs (/history)

Type: task
Status: resolved
Blocked by: 01
Labels: wayfinder:task

## Question
How should `/history` be redesigned to embody the Linnaean herbarium archive aesthetic while maintaining zero shadows and 48px touch targets?

Related note: `DESIGN.md` (authoritative specification for the 6-rung warm neutral ladder, Action Charcoal `#2a2e2a`, Georgia display typography, zero box-shadow baseline, and 48px touch targets).

## What to build
Redesign `web/src/app/history/page.tsx` using Redwood Botanical System tokens: replace emerald card borders and drop-shadows with `canvas-soft`/`canvas-tint` rungs, 1px `hairline` borders, Action Charcoal button actions, Georgia serif section titles, Ark UI SegmentGroup crop filter, and bilingual localization parity.

## Comments

### local — 2026-11-02T15:05:59.837Z
Completed redesign of web/src/app/history/page.tsx:
- Embody Linnaean herbarium archive layout with warm neutral ladder (canvas, canvas-soft, canvas-tint, canvas-warm) and hairline borders.
- Enforced zero box shadow baseline across all elements (shadow-none).
- Action Charcoal (#2a2e2a) for primary actions and buttons.
- Georgia serif display typography for page title, Linnaean headers, diagnosis condition names, and Latin binomial taxonomy.
- Ark UI SegmentGroup crop filter with 48px minimum touch target envelopes.
- High-resolution leaf inspection modal with 1x/2x zoom, calibrated confidence meter, cloud verifier rationale, phased IPM remediation, and PrescriptionCardDialog access.
- Bilingual localization parity in web/src/lib/i18n.ts and updated legacy SqueezeNet label to DINOv3.
- Verified TypeScript compilation with `npx tsc --noEmit` and pytest suite passes 100%.

## Answer

Completed Linnaean herbarium archive redesign of /history with zero shadows, 48px touch targets, Action Charcoal buttons, Ark UI SegmentGroup crop filter, and full bilingual parity.
