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
- [x] History page provides responsive thumbnail cards and crop filtering via Ark UI `SegmentGroup`.
- [x] Clicking any historical scan opens a high-resolution zoom and diagnostic inspection modal using Ark UI `Dialog`.
- [x] Admin telemetry dashboard organized into accessible Ark UI `Tabs` with disease frequency charts.
- [x] One-click telemetry export generates a structured RFC 4180 CSV file containing scan IDs, timestamps, crop types, diagnosed conditions, and confidence scores.
- [x] All components adhere to the active language (English or Tagalog) via `LanguageProvider`.

## 进度

- 进度：100%（2026-10-31T02:54:07+08:00）：Overhauled History & Admin portals with Ark UI Tabs, Zoom Dialog, RFC 4180 CSV Export, and bilingual localization. All 22 contract tests pass and Next.js build succeeded.

Status: resolved
Blocked by: #15, #17, #20
Labels: ready-for-agent

## Comments


### local — 2026-10-30T18:54:07.925Z
Completed Ticket #21 overhaul:
1. Implemented `web/src/lib/telemetry-export.ts` with strict RFC 4180 quotation and comma escaping, header formatting, and standard filename generation (`croplens-telemetry-YYYY-MM-DD.csv`).
2. Added complete bilingual localization keys for history and admin views in both `en` and `fil` in `web/src/lib/i18n.ts` (100% key parity).
3. Overhauled `web/src/app/history/page.tsx`:
   - Ark UI `SegmentGroup` crop filter (all, tomato, eggplant, okra) with 48px hit areas (`field-touch-target min-h-[48px]`).
   - Responsive thumbnail card grid with timestamp, condition, confidence meter, and verifier badges.
   - Ark UI `Dialog` modal for high-resolution leaf image zoom (1x / 2x toggle), calibrated confidence meter, cloud verifier rationale, and phased IPM remediation protocol.
4. Overhauled `web/src/app/admin/page.tsx`:
   - Ark UI `Tabs` (Overview, Disease Distribution, Diagnostic Records).
   - 4 key metrics: total scans, verifier escalation rate, outbreak alerts, and average latency.
   - Foliar disease frequency charts / visual bars by crop using `Progress`.
   - Filterable diagnostic records table with search input and crop filter.
   - One-click RFC 4180 CSV export button downloading `croplens-telemetry-<date>.csv`.
5. Created unit & contract test suite `tests/test_history_admin_portal.py` (22/22 tests passing).
6. Verified full test suite (165 passing tests) and Next.js build (`npm run build` completed cleanly).

## Answer
