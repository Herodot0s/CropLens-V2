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
- [x] Contract test verifies `web/public/manifest.json` schema, display mode `standalone`, theme color `#15803d`, and icon asset presence.
- [x] Contract test verifies 100% key parity between `en` and `fil` in `web/src/lib/i18n.ts` with zero missing keys.
- [x] Contract test verifies IndexedDB queue record validation and state transitions (`pending` -> `syncing` -> `completed`/`failed`).
- [x] Contract test verifies phased remediation parsing extracts all three distinct treatment phases (Sanitation, Organic, Chemical) with non-empty directives.
- [x] Contract test verifies `@media print` rules exist and suppress interactive UI elements.
- [x] `npm run build` in `web/` completes successfully without TypeScript errors or missing imports.

## 进度

- 进度：100%（2026-10-31T03:08:15+08:00）：Completed automated PWA and UI contract test suite with 100% acceptance criteria verified.

Status: resolved
Blocked by: #16, #17, #18, #19, #20, #21
Labels: completed

## Comments

Automated PWA & UI contract test suite implemented in `tests/test_web_pwa_arkui.py` with 30 comprehensive contract tests passing:
- Manifest schema & PWA brand assets contract (`TestManifestSchemaContract`): validated `manifest.json` schema (name, short_name: 'CropLens', display: 'standalone', theme_color: '#15803d', background_color: '#f8faf9', icons list with existing icon-192.png, icon-512.png, apple-touch-icon.png, favicon.ico, favicon.svg).
- i18n localization key parity (`TestI18nKeyParityContract`): confirmed exact 100% key parity across 209 keys between English and Filipino dictionaries in `web/src/lib/i18n.ts`, with zero missing, zero untranslated/empty values, and mandatory domain namespaces.
- IndexedDB offline queue contract (`TestIndexedDBQueueContract`): verified `QueuedScan` record schema, queue state transitions (`pending` -> `syncing` -> `completed`/`failed` -> `retry`), and SSR safety guards in `web/src/lib/offline-queue.ts`.
- Phased remediation contract (`TestPhasedRemediationContract`): verified `parseDirectives` algorithm, tested full advisory coverage across all 24 classes in `advisories.json` extracting Sanitation, Organic, and Chemical directives, and verified `PhasedRemediation` component urgency badge tiers.
- Print stylesheet contract (`TestPrintStylesheetContract`): verified `@media print` rules in `web/src/app/globals.css` suppressing interactive chrome (`nav`, `header`, `footer`, `button`, `.no-print`, `[role="tablist"]`) and formatting printable prescription cards.
- Routing & build contract (`TestRoutingAndBuildContract`): verified all 13 core web routes compile cleanly under Next.js production build (`npm run build`) with zero TypeScript errors.

Full pytest suite verified: 195/195 tests passing.

## Answer

Automated contract test suite implemented and verified in `tests/test_web_pwa_arkui.py`. All acceptance criteria satisfied.
