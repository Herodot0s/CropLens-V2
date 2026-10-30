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
- [x] Top-3 Differential Diagnosis Candidates displayed inside accessible Ark UI `Tabs`.
- [x] Calibrated confidence meters rendered using animated Ark UI `Progress` bars.
- [x] Remediation directives parsed into three structured phases (Cultural Sanitation, Organic Solutions, DA Chemical Controls) with actionable checklists.
- [x] Printable "Diagnostic Prescription Card" modal rendered using Ark UI `Dialog`.
- [x] `window.print()` triggers a clean, single-page print stylesheet hiding navigation chrome, buttons, and footers.

## 进度

- 进度：100%（2026-10-31T02:40:07+08:00）：All 5 acceptance criteria implemented and verified (18/18 tests passing, Next.js build clean)

Status: resolved
Blocked by: #15, #17, #19
Labels: ready-for-agent

## Comments


### local — 2026-10-30T18:40:07.726Z
Completed all acceptance criteria for Ticket #20:
- Created `web/src/components/ui/checkbox.tsx` wrapping Ark UI Checkbox primitives.
- Created `web/src/components/phased-remediation.tsx` with directive parser into 3 structured IPM phases (Cultural Sanitation with Urgent/Immediate badge, Organic Solutions with Medium urgency badge, and DA Chemical Controls with Controlled/Licensed badge) and interactive farmer checklists.
- Created `web/src/components/prescription-card-dialog.tsx` featuring the QCU Urban Farming header, scan ID, timestamp, crop specimen, thumbnail, Top-3 differential candidates with Ark Progress confidence bars, cloud verifier rationale, phased IPM protocol, field inspector sign-off line, and window.print() trigger.
- Overhauled `web/src/app/scan/page.tsx` with Ark UI Tabs for differential candidates, animated Progress meters, PhasedRemediation, and Prescription Card modal trigger.
- Refined print media stylesheet in `web/src/app/globals.css` ensuring `.printable-card` displays cleanly with avoided page breaks and hidden chrome.
- Created 18 contract tests in `tests/test_differential_prescription.py` (all 18 passing; full test suite 143/143 passing, Next.js build succeeding with exit code 0).


## Answer
