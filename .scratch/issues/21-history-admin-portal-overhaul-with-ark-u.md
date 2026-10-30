<!-- DSH-IDEMPOTENCY-KEY: deck-3cb825ca-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:32.075Z -->
# History & Admin Portal Overhaul with Ark UI Tabs, Zoom Dialog & CSV Export

## Parent
#14

## What to build
Overhaul the historical diagnostic records browsing page (`web/src/app/history/page.tsx`) with crop filter segment group, responsive card grid, and an accessible Ark UI `Dialog` for high-resolution leaf image zoom and full verifier explanation. Overhaul the campus administrative telemetry dashboard (`web/src/app/admin/page.tsx`) with Ark UI `Tabs` (Overview, Disease Distribution, Recent Diagnostic Records). Implement a client-side RFC 4180 CSV telemetry export allowing agricultural researchers to download campus outbreak records with one click.

## Acceptance criteria
- [ ] History page provides responsive thumbnail cards and crop filtering via Ark UI `SegmentGroup`.
- [ ] Clicking any historical scan opens a high-resolution zoom and diagnostic inspection modal using Ark UI `Dialog`.
- [ ] Admin telemetry dashboard organized into accessible Ark UI `Tabs` with disease frequency charts.
- [ ] One-click telemetry export generates a structured RFC 4180 CSV file containing scan IDs, timestamps, crop types, diagnosed conditions, and confidence scores.
- [ ] All components adhere to the active language (English or Tagalog) via `LanguageProvider`.

## 进度

Status: ready-for-agent
Blocked by: #15, #17, #20
Labels: ready-for-agent

## Comments


## Answer

