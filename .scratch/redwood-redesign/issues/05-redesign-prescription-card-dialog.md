<!-- DSH-ISSUE-KIND: map-ticket -->
<!-- DSH-ASSIGNEES: lead -->
<!-- parentKey: 00 -->
# Redesign Prescription Card Dialog and Foliar Inspection Modals

Type: task
Status: resolved
Blocked by: 01
Labels: wayfinder:task

## Question
How should field prescription cards and foliar inspection dialogs be styled to match Linnaean herbarium folio cards and clean print output?

Related note: `DESIGN.md` (authoritative specification for `ex-modal-card` on `canvas` with 1px `hairline` border, 8px radius, `field-border` / `canvas-soft` wells, Action Charcoal `#2a2e2a` actions, Georgia display typography, zero shadows, and print-ready high-contrast rules).
Reskin `web/src/components/prescription-card-dialog.tsx` and inspection modal components using `ex-modal-card`: 1px hairline border, zero drop shadows, Georgia serif title, clean 3-tier IPM layout, and print-ready styles.

## Comments

### local — 2026-11-02T15:57:57.566Z
Completed redesign of web/src/components/prescription-card-dialog.tsx and web/src/components/leaf-specimen-preview.tsx:
- Implemented ex-modal-card specifications: 1px hairline border (border-hairline), canvas background, ink typography, 8px radius (rounded-md), and zero drop shadows (shadow-none).
- Redesigned prescription card header with Linnaean typography: Georgia display serif for QCU title, condition, and Latin binomial taxonomy; Inter/monospace for clinical telemetry and scan ID.
- Aligned 3-tier IPM remediation action cards (Cultural Sanitation, Organic Solutions, DA Chemical Controls) with quiet warm neutral rungs and crisp botanical status badges.
- Calibrated confidence progress bar with Action Charcoal fill (#2a2e2a) on canvas-warm track.
- Standardized interactive buttons with Action Charcoal (bg-primary / text-on-primary / hover:bg-primary-pressed) and 48px minimum touch envelopes.
- Maintained clean @media print compatibility: print:border-black, print:bg-white, print:text-black, print:shadow-none, and print:rounded-none with page-break-inside avoid.
- Reskinned LeafSpecimenPreview lightbox inspection modal and specimen thumbnail card to match ex-modal-card with zero shadows and Georgia serif titles.
- Verified TypeScript compilation (npx tsc --noEmit), Next.js production build (11/11 routes), and full pytest suite passing 242/242 tests.

## Answer

Completed Redwood Botanical System redesign of PrescriptionCardDialog and LeafSpecimenPreview with ex-modal-card styling, 1px hairline borders, zero shadows, Georgia display typography, Action Charcoal buttons, and print-ready styles.
