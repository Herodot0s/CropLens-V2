<!-- DSH-IDEMPOTENCY-KEY: deck-0021a7d6-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:15.528Z -->
# Smart Foliar Viewfinder Reticle, Optical Guidance & Ark UI Scan Flow Overhaul

## Parent
#14

## What to build
Overhaul the foliar scanning interface in `web/src/app/scan/page.tsx` with an accessible Ark UI `SegmentGroup` for target crop selection (`Auto-Detect`, `Tomato`, `Eggplant`, `Okra`) with touch-friendly 48px hit targets. Build an interactive `Foliar Alignment Reticle` overlay component rendered directly over the camera preview featuring an elliptical boundary and four corner framing brackets. Add an Ark UI `Accordion` providing collapsible photography guidelines (excluding fruits/soil, lesion centering, outdoor daylight). Wire capture submission to the offline staging engine so that connectivity drops automatically stage the capture into IndexedDB with an inline user notice. Redesign the Out-of-Distribution rejection screen with an Ark UI warning dialog and recapture suggestions in the active language.

## Acceptance criteria
- [x] Target crop selector rebuilt using Ark UI `SegmentGroup` with 48px minimum touch targets and clear focus rings.
- [x] Optical `Foliar Alignment Reticle` overlay renders over camera view with corner brackets and centering guidance.
- [x] Ark UI `Accordion` renders collapsible foliar photography guidance (lighting, lesion framing, non-foliar organ avoidance).
- [x] Network failures or offline state automatically divert scan capture into IndexedDB pending queue without data loss.
- [x] Out-of-Distribution rejection screen presents structured error reasoning and recapture checklist in the active language.

## 进度

- 进度：100%（2026-10-31T02:27:10+08:00）：Completed FoliarReticle overlay, PhotographyGuidelines accordion, SegmentGroup crop selector, OOD dialog modal, and offline queue diversion

Status: resolved
Blocked by: #15, #16, #17, #18
Labels: ready-for-agent

## Comments


## Answer

