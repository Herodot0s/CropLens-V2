<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-integration-testing-and-verification -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 05: Component Integration Testing, Regression Verification, and Acceptance Gates

**What to build:** Create a comprehensive component integration test suite at `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` verifying container width tokens (`max-w-[1140px]`), the 2-column asymmetric hero structure (left column stepper + right column intake), dropzone primary CTA button rendering and click trigger, navbar sign-out ghost styling, photo tips micro-checklist drawer toggle, visual Do/Avoid directives with ARIA labels, and supported crops condition categorization and smooth-scroll navigation. Update any impacted existing test files (`web/src/__tests__/herbarium-specimen-tray.test.tsx`, `web/src/__tests__/guarantee-card.test.ts`), and verify full Next.js production build (`npm.cmd --prefix web run build`) and Python backend contract tests (`py -m pytest tests/test_web_pwa_arkui.py`).

**Blocked by:** Ticket 01, Ticket 02, Ticket 03, Ticket 04

**Status:** resolved

- [x] New component integration test suite `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` tests container widths, 2-column hero, primary CTA, photo tips drawer, Do/Avoid directives, and crop card directional navigation.
- [x] Existing tests in `web/src/__tests__/herbarium-specimen-tray.test.tsx` and `guarantee-card.test.ts` pass with secondary tonal styling and 4-column layout contracts.
- [x] `npm.cmd --prefix web test` passes completely with all test files green.
- [x] `node web/scripts/verify-i18n.js` passes.
- [x] `npm.cmd --prefix web run build` succeeds without TypeScript or bundling errors.
- [x] `py -m pytest tests/test_web_pwa_arkui.py` passes cleanly.

## Comments

### Resolution Summary
- **Component Integration Tests (`web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`)**: Created 29 new tests testing all acceptance criteria across Tickets 01–04.
- **Suite Results**:
  - `npm.cmd --prefix web test`: 11 test files, 137 tests passing (100%).
  - `node web/scripts/verify-i18n.js`: 438 English keys, 140 Filipino diagnostic keys, 0 errors.
  - `npm.cmd --prefix web run build`: 11 static pages generated with 0 errors.
  - `py -m pytest tests/`: 386 tests passing (100%).
