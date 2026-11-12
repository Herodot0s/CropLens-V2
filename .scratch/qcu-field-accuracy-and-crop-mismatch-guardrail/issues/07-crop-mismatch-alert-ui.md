<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-07-crop-mismatch-alert-ui -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 07: Crop Mismatch Alert with One-Tap Switch & Re-Diagnose

**What to build:** When a scan comes back as a Crop Mismatch Rejection (`crop_mismatch === true` or `verification_status === "crop_mismatch"`), the Urban Farmer sees a dedicated **Crop Mismatch Alert** instead of the generic Out-of-Distribution recapture state. It clearly states the selected vs. detected crop (e.g., *"You selected Eggplant, but this leaf appears to be Tomato"*) and offers:

- **"Switch to `<detected_crop>` & Diagnose"** (primary) — updates the Step 1 selection to the detected crop and immediately re-submits the already staged image, with no re-upload or re-capture.
- **"Retake Photo"** — returns to capture as the existing OOD flow does.

Both the OOD warning dialog and the alert card support this state. All copy (heading, explanation, both buttons, crop names) has natural English and Filipino translations. The generic OOD recapture checklist remains unchanged for non-mismatch OOD results.

**Blocked by:** 05: Taxonomic Crop Mismatch Rejection (Diagnostic Engine → FastAPI → BFF → Telemetry); 06: Mandatory Step 1 Crop Selection (Remove Auto-Detect)

**Status:** done

- [x] A mismatch response renders the Crop Mismatch Alert naming both the selected and the detected crop, in both languages.
- [x] "Switch to … & Diagnose" changes the Step 1 selection to the detected crop and re-submits the same staged image; the new result replaces the alert.
- [x] "Retake Photo" returns the farmer to capture.
- [x] Non-mismatch OOD responses still render the standard recapture checklist.
- [x] A web UI contract test covers the mismatch state and switch action; `node web/scripts/verify-i18n.js` and `npm run build` pass with zero errors.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 2bc178c1b289d143d8924d295555fb71cdafd900
- **Verification:** Verified Vitest (9 suites, 74 passed), verify-i18n (0 errors), and pytest (50 passed across `test_scan_flow_reticle.py` and `test_scoped_bilingual_localization.py`).

