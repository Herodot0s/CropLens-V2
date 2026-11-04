<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-06-contract-verification -->
<!-- DSH-CREATED: 2026-11-04T13:57:32.729Z -->
# 06: End-to-End Field UI Contract Verification, Bilingual Parity, and Build Verification

**What to build:** Integrate comprehensive automated regression assertions across all field-ready landing and intake changes: extend the UI contract test suite in `tests/test_web_pwa_arkui.py` to assert unified dropzone behavior, crop scope badge presence, instant sample triggers, visual Do/Don't directives, 24 condition pills, 4-tab mobile bottom dock, and high-contrast outdoor tokens; verify 100% bilingual parity between English and Filipino in `web/src/lib/i18n.ts`; and pass a clean production `pnpm --filter web build` / `next build` static export.

**Blocked by:** 05 (Thumb-Zone Sticky Bottom Dock and Camera-First Mobile Shutter Fold)

**Status:** ready-for-agent

- [ ] Automated UI contract suite covers unified dropzone, crop scope badges, checklist tags, and instant sample bar.
- [ ] Contract tests verify Do/Don't visual directives and all 24 individual condition pills in the Crop Roster.
- [ ] Contract tests verify 4-tab sticky bottom dock, 56px camera button dimensions, and responsive carousel contracts on mobile.
- [ ] Bilingual dictionary validation asserts 100% key parity between English and Filipino in `i18n.ts`.
- [ ] Full production build (`next build`) compiles cleanly without type, lint, or export warnings.

# 06: End-to-End Field UI Contract Verification, Bilingual Parity, and Build Verification





## 进度
