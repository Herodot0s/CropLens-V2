<!-- DSH-IDEMPOTENCY-KEY: deck-b67ac155-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:21.598Z -->
# Top-3 Differential Diagnosis Ark UI Tabs, Phased Remediation & Prescription Card

## Parent
#14

## What to build
Overhaul the diagnostic outcome presentation in `web/src/app/scan/page.tsx` using Ark UI `Tabs` for the Top-3 Differential Diagnosis Candidates with animated confidence progress indicators. Parse IPM remediation narrative into three structured phases (Cultural Sanitation, Organic Treatment, DA Chemical Control) with urgency badges and action checklists. Implement an Ark UI `Dialog` rendering an official, printable "CropLens Foliar Diagnostic Prescription Card" with high-resolution leaf image, candidate breakdown, verifier rationale, and printable styling (`@media print` clean sheet formatting).

## Acceptance criteria
- [ ] Top-3 Differential Diagnosis Candidates displayed inside accessible Ark UI `Tabs`.
- [ ] Calibrated confidence meters rendered using animated Ark UI `Progress` bars.
- [ ] Remediation directives parsed into three structured phases (Cultural Sanitation, Organic Solutions, DA Chemical Controls) with actionable checklists.
- [ ] Printable "Diagnostic Prescription Card" modal rendered using Ark UI `Dialog`.
- [ ] `window.print()` triggers a clean, single-page print stylesheet hiding navigation chrome, buttons, and footers.

## 进度

Status: ready-for-agent
Blocked by: #15, #17, #19
Labels: ready-for-agent

## Comments


## Answer

