<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-06-contract-verification -->
<!-- DSH-CREATED: 2026-11-04T13:57:32.729Z -->
# 06: End-to-End Field UI Contract Verification, Bilingual Parity, and Build Verification

**What to build:** Integrate comprehensive automated regression assertions across all field-ready landing and intake changes: extend the UI contract test suite in `tests/test_web_pwa_arkui.py` to assert unified dropzone behavior, crop scope badge presence, instant sample triggers, visual Do/Don't directives, 24 condition pills, 4-tab mobile bottom dock, and high-contrast outdoor tokens; verify 100% bilingual parity between English and Filipino in `web/src/lib/i18n.ts`; and pass a clean production `pnpm --filter web build` / `next build` static export.

**Blocked by:** 05 (Thumb-Zone Sticky Bottom Dock and Camera-First Mobile Shutter Fold)

**Status:** resolved

- [x] Automated UI contract suite covers unified dropzone, crop scope badges, checklist tags, and instant sample bar.
- [x] Contract tests verify Do/Don't visual directives and all 24 individual condition pills in the Crop Roster.
- [x] Contract tests verify 4-tab sticky bottom dock, 56px camera button dimensions, and responsive carousel contracts on mobile.
- [x] Bilingual dictionary validation asserts 100% key parity between English and Filipino in `i18n.ts`.
- [x] Full production build (`next build`) compiles cleanly without type, lint, or export warnings.

## Comments

### local — 2026-11-04T15:44:12.109Z
All UI contract regression tests passing (83/83 in test_web_pwa_arkui.py, 269/269 total), 100% bilingual parity verified, and Next.js production build cleanly exported.







## 进度

- 进度：100%（2026-11-04T23:44:12+08:00）：Verified automated contract assertions, 100% bilingual parity, full pytest suite (269/269 passing), and Next.js clean production static export.
