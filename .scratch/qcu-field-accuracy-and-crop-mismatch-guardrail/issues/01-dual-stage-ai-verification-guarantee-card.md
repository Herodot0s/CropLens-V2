<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-dual-stage-ai-verification-guarantee-card -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 01: Strictly Online Positioning — Replace Offline Mode Guarantee with Dual-Stage AI Verification

**What to build:** An Urban Farmer visiting the CropLens V2 home page sees four field guarantee cards that reflect the real, strictly online web application. The fourth card no longer advertises *"Zero Data Consumption in Offline Mode"* with a `WifiOff` icon; it presents **Dual-Stage AI Verification** (fine-tuned DINOv3 metric classification paired with multimodal Cloud Diagnostic Verifier inspection), with a fitting icon. The matching telemetry summary line is updated the same way. Both English and Filipino copy are natural and complete. Existing dictionary keys (`home.guarantees.offlineTitle` / `offlineDesc`, `home.telemetry.controlsTitle` / `controlsVal`) are retained so no i18n parity lookups break — only their rendered text and the icon change. See ADR-0027 and the spec's "Removal of Remaining Offline Mode UI Claims".

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The home page no longer renders the `WifiOff` icon or any "Offline Mode" / "Zero Data Consumption" copy in either language.
- [x] The fourth guarantee card and its telemetry summary render Dual-Stage AI Verification copy in English and Filipino.
- [x] Dictionary keys are retained (text updated only); no other component referencing them breaks.
- [x] A web UI contract test asserts the offline claim is absent and Dual-Stage AI Verification is present.
- [x] `node web/scripts/verify-i18n.js` and `npm run build` pass with zero errors.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 683e9b9b9d870be810b1790f4e0cb6c0992f4dd7
- **Verification:** Verified all 7 web test suites (44 tests passed) including `src/__tests__/guarantee-card.test.ts` and confirmed `node web/scripts/verify-i18n.js` passes with 0 errors.

