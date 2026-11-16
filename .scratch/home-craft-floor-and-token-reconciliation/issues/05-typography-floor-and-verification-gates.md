<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-typography-floor-and-verification-gates -->
<!-- DSH-CREATED: 2026-11-13T12:48:00.000Z -->
# 05: 12px Typography Floor, Anti-Nesting Cleanup, Localization Sync & Verification Gates

**What to build:** Eliminate all sub-12px (`text-[8px]`–`text-[11px]`) and letter-spacing (`tracking-wider`, `tracking-widest`, `tracking-tight`) classes across `web/src/app/page.tsx` and homepage modules; flatten nested card-in-card borders in Band 7 Research Methodology drawer into tonal wells; sync `web/src/lib/i18n.ts`, `web/src/locales/en.json`, and `web/src/locales/fil.json`; update Vitest and Pytest contract suites; and verify all test, i18n, and production build gates pass.

**Blocked by:** 01, 02, 03, 04

**Status:** resolved

- [x] Eliminate all sub-12px and `tracking-*` classes across `web/src/app/page.tsx` and all homepage modules.
- [x] Flatten Band 7 Research Methodology inner metric cards into borderless tonal wells (`bg-canvas-tint`).
- [x] Sync English i18n keys (`web/src/lib/i18n.ts` and `web/src/locales/en.json`) for Okra sample and interactive preview keys while preserving ADR-0025 English-shell `fil` exclusions.
- [x] Update and pass `npm.cmd --prefix web test`, `node web/scripts/verify-i18n.js`, `npm.cmd --prefix web run build`, and `py -m pytest tests/test_scoped_bilingual_localization.py tests/test_web_pwa_arkui.py`.
