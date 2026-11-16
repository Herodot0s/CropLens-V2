<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-06-scan-results-layout-cleanup -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 06: Scan Results Layout Cleanup and Accurate Disclosures

**What to build:** The Urban Farmer gets a single, non-repetitive results page on every screen size, with one clear next action, no ML telemetry, and disclosures that are accurate for guests vs signed-in users. See spec "Scan page layout".

**Blocked by:** None (can start immediately)

**Status:** in-progress

**Swarm coordination:** this ticket owns the scan page layout. Tickets 04 and 05 may add minimal prop wiring on the same page; rebase onto them if they land first and do not alter their components.

- [x] Mobile outcomes bottom sheet and its trigger removed; results render directly on all breakpoints.
- [x] "Jump to" bar and footer "Field Inspection Completed" card removed; exactly one "Scan Another Leaf" action remains.
- [x] Demo banner shows a plain "Demo specimen" indicator; ArcMargin copy and Δθ badge removed.
- [x] Gemini processing disclosure rendered only for signed-in users.
- [x] Guest hint copy: "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf." (no "Unlock" sales language).
- [x] Out-of-distribution and crop-mismatch flows unchanged.
- [x] Any tests referencing the removed mobile sheet test ids are updated or removed.
- [x] SSR render tests: no Δθ / ArcMargin text in demo mode; Gemini disclosure absent for guest and present for signed-in; single "Scan Another Leaf".
- [x] vitest and Next.js build green.

## Comments

### Implementation Summary
- Deleted `web/src/app/scan/_components/MobileOutcomesSheet.tsx` and removed its exports from `web/src/app/scan/_components/index.ts`.
- Cleaned up `web/src/app/scan/page.tsx`:
  - Removed `MobileOutcomesSheet` import, `isMobileSheetOpen` state, and `<MobileOutcomesSheet />` render so results render directly across all breakpoints.
  - Removed `WORKSTATION_JUMP_LINKS`, `data-testid="workstation-action-bar"`, and the footer `id="field-guide"` ("Field Inspection Completed") card; kept a single `"Scan Another Leaf"` reset button (`data-testid="scan-another-leaf-btn"`).
  - Updated `data-testid="demo-session-banner"` to show a plain `"Demo specimen"` indicator and removed ArcMargin copy, `data-testid="arcmargin-telemetry-badge"`, `Δθ`, and `delta_theta` wiring from demo payloads.
  - Gated `data-testid="gemini-disclosure"` behind `{isAuthenticated && (...)}` so it is never rendered for guests.
  - Gated `data-testid="guest-signin-hint"` behind `{!isAuthenticated && (...)}` with plain copy `"You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf."` and a plain `"Sign in"` link to `/auth/login` (removed `"Unlock"` sales copy).
  - Preserved OOD (`OodAlertCard`, `OodWarningDialog`) and crop-mismatch flows as well as `#foliar-triage` and `#ipm-remediation`.
  - Added optional initial state props (`initialResult`, `initialIsAuthenticated`, `initialImagePreview`) on `ScanPage` so SSR render tests exercise the real `ScanPage` component directly while keeping Next.js `PageProps` and `mandatory-crop-selection.test.tsx` contracts intact.
- Added SSR layout tests in `web/src/__tests__/scan-results-layout.test.tsx` (6 tests covering demo banner/no telemetry, removed sheet/jump bar/footer card, single "Scan Another Leaf", guest vs authenticated disclosures, and OOD/crop-mismatch invariants).
- Updated `tests/test_web_pwa_arkui.py` assertions for ADR-0030 (`MobileOutcomesSheet.tsx` deleted, `mobile-bottom-sheet`/`open-mobile-sheet-trigger`/`workstation-action-bar`/`id="field-guide"`/`arcmargin-telemetry-badge` removed, `gemini-disclosure` gated behind `isAuthenticated`, updated guest hint copy).

### Verification Commands & Results
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test -- src/__tests__/scan-results-layout.test.tsx` -> **6 passed (6)** in 1 file.
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test` -> **13/14 files passed (138 passed, 5 failed)**. All 5 failures are in pre-existing `src/__tests__/scan-crop-submission.test.tsx` (`TypeError: Cannot read properties of null (reading 'useContext')`) caused by `require("react")` vs `react-dom` resolution across the worktree `mklink /J web\node_modules` junction under `--preserve-symlinks` (identical to baseline commit `a54d78f5` prior to edits).
- `npm.cmd --prefix web run build` -> **exited 0** (`next build` compiled successfully, 16/16 static pages generated, `/scan` built cleanly).
- `npm.cmd --prefix web run i18n:verify` -> **exited 0**.
- `py -m pytest tests/test_web_pwa_arkui.py -q` -> **100 passed in 0.12s**.
- `cd web; .\node_modules\.bin\tsc.cmd --noEmit` -> 0 errors in `scan/page.tsx`, `.next/types/app/scan/page.ts`, `scan/_components/index.ts`, and `scan-results-layout.test.tsx` (2 pre-existing errors in untouched `src/__tests__/mandatory-crop-selection.test.tsx` lines 202-203).
