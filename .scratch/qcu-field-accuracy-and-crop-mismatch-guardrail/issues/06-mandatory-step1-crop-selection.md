<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-06-mandatory-step1-crop-selection -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 06: Mandatory Step 1 Crop Selection (Remove Auto-Detect)

**What to build:** On the scan workstation, an Urban Farmer must choose **Tomato**, **Eggplant**, or **Okra** in Step 1 before capturing or analyzing a leaf, so every diagnosis is narrowed from 24 classes to the selected crop's 6/8/10 conditions and nobody accidentally scans under a default crop.

- The Step 1 crop selector drops the `"auto"` (Auto-Detect / All Supported Crops) option and renders a balanced 3-column grid of the canonical crops with localized labels and italicized Linnaean binomials (*Solanum lycopersicum*, *Solanum melongena*, *Abelmoschus esculentus*).
- On direct navigation to `/scan` the selected crop starts unselected (`null`). It is pre-populated only by a `?crop=tomato|eggplant|okra` query parameter, a staged session, or a demonstration specimen (`?demo=...` / specimen voucher click), so one-click academic demo evaluation keeps working.
- While no crop is selected, Step 1/Step 2 show a clear inline prompt to select a crop first, and camera capture / upload / analyze triggers are disabled.
- The client always sends an explicit target crop to the scan API.
- All new prompt copy has natural English and Filipino translations.

See Hierarchical Crop Gating in `GLOSSARY.md`; ADR-0027.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The crop selector renders exactly `tomato`, `eggplant`, `okra` — no `"auto"` option anywhere on the scan workstation.
- [x] `/scan` without query/demo/session state initializes with no crop selected, shows the select-a-crop prompt, and capture/upload triggers are disabled.
- [x] `/scan?crop=okra` and demo specimen links pre-select the specimen's crop and allow immediate analysis.
- [x] Scan submissions always include an explicit crop context.
- [x] A web UI contract test covers the above; `node web/scripts/verify-i18n.js` and `npm run build` pass with zero errors.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 2c201fe1af6abfd57ce0d3888c844ae5a511acfb
- **Verification:** Verified 8 web test suites (58 tests passed) including `mandatory-crop-selection.test.tsx` and confirmed `node web/scripts/verify-i18n.js` passes with 0 errors.

