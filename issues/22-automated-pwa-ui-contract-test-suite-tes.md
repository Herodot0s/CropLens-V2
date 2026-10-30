<!-- DSH-IDEMPOTENCY-KEY: deck-f01049db-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:59.481Z -->
# Automated PWA & UI Contract Test Suite (`tests/test_web_pwa_arkui.py`)

## Parent
#14

## What to build
Build an automated contract test suite in `tests/test_web_pwa_arkui.py` validating the high-level system boundaries and behavioral contracts for the PWA assets, bilingual localization dictionary, offline staging queue, and phased remediation parsing without coupling tests to internal component state. Verify that Next.js static and dynamic routes compile cleanly with zero TypeScript errors under `npm run build`.

## Acceptance criteria
- [ ] Contract test verifies `web/public/manifest.json` schema, display mode `standalone`, theme color `#15803d`, and icon asset presence.
- [ ] Contract test verifies 100% key parity between `en` and `fil` in `web/src/lib/i18n.ts` with zero missing keys.
- [ ] Contract test verifies IndexedDB queue record validation and state transitions (`pending` -> `syncing` -> `completed`/`failed`).
- [ ] Contract test verifies phased remediation parsing extracts all three distinct treatment phases (Sanitation, Organic, Chemical) with non-empty directives.
- [ ] Contract test verifies `@media print` rules exist and suppress interactive UI elements.
- [ ] `npm run build` in `web/` completes successfully without TypeScript errors or missing imports.

## 进度

Status: ready-for-agent
Blocked by: #16, #17, #18, #19, #20, #21
Labels: ready-for-agent

## Comments


## Answer

