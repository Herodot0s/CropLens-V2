<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-crop-mismatch-rejection-backend -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 05: Taxonomic Crop Mismatch Rejection (Diagnostic Engine → FastAPI → BFF → Telemetry)

**What to build:** When an Urban Farmer selects Eggplant but photographs a Tomato leaf, the system withholds a fake Eggplant diagnosis and returns a **Crop Mismatch Rejection** naming the detected crop, end-to-end through the FastAPI prediction endpoint and the Next.js BFF, with the outcome recorded in diagnostic telemetry. Blind cross-crop logit masking (`-1e9`) and the overwrite of the verifier's `verified_crop` back to the selected crop are removed.

- **Payload contract**: engine result and `DiagnosticResponse` gain `crop_mismatch: bool = False` and `detected_crop: Optional[str] = None`. A mismatch returns `is_ood = true`, `crop_mismatch = true`, `crop = <target_crop>`, `detected_crop = <other crop>`, `condition = "Crop Mismatch"`, `verification_status = "crop_mismatch"`, and a `diagnostic_rationale` explaining the selected vs. observed foliar morphology.
- **Local unmasked taxonomic check** (calibrated unmasked 24-class distribution): compute aggregate probability mass per crop and in-crop vs. global peak cosine. A `local_crop_conflict` exists when another crop's mass exceeds the target's by `>= 0.20`, or the global peak cosine belongs to another crop with margin `>= 0.05`.
- **With verifier**: a conflict (or existing low confidence/margin/borderline cosine triggers) escalates; the verifier receives the target crop plus full 24-class top candidates and is instructed to report the actually visible species in `verified_crop`. Verifier `is_ood = false` with a supported `verified_crop` ≠ target → Crop Mismatch Rejection (`verifier_used = true`). Matching crop → normal diagnosis restricted to the target crop's conditions.
- **Without verifier / verifier fail-open**: only a severe conflict (other crop mass `>= 0.65` and lead `>= 0.35`) yields a Crop Mismatch Rejection using the locally predicted crop as `detected_crop`; otherwise diagnose within the target crop.
- **Backward compatibility**: omitted `crop_context` or `"auto"` (legacy scripts) still performs unmasked 24-class inference; Tagalog aliases (`kamatis`, `talong`, `okra`) still normalize.
- **BFF & telemetry**: the scan API route passes `crop_mismatch` / `detected_crop` through to the client and persists `verification_status = "crop_mismatch"` so Admin audit logs show how the scan resolved.

See Crop Mismatch Rejection and Hierarchical Crop Gating in `GLOSSARY.md`; ADR-0027 (amends ADR-0022).

**Blocked by:** 03: Calibrated Confidence-Gated Cascade & Complete Canonical Crop Condition Menu; 04: Verifier-Assisted Borderline Out-of-Distribution Rescue & Verifier `is_ood` Rejection

**Status:** done

- [x] A pytest: `crop_context = "Eggplant"`, verifier returns `verified_crop = "Tomato"` (`is_ood = false`) → `is_ood = true`, `crop_mismatch = true`, `detected_crop = "Tomato"`, `verification_status = "crop_mismatch"`.
- [x] A pytest: `crop_context = "Tomato"`, verifier confirms Tomato → normal Tomato diagnosis with `crop_mismatch = false`, `is_ood = false`.
- [x] A pytest: no verifier and a severe local conflict → Crop Mismatch Rejection with the locally predicted `detected_crop`; a mild conflict without verifier → in-crop diagnosis.
- [x] A pytest: omitted / `"auto"` `crop_context` still returns unmasked 24-class inference.
- [x] A server contract test asserts `DiagnosticResponse` serializes `crop_mismatch` and `detected_crop`.
- [x] The BFF scan route forwards both fields and stores `verification_status = "crop_mismatch"`; `npm run build` passes.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 4aa93464e272a6b448f31642a1b850d715a0016c
- **Verification:** Verified pytest `tests/test_crop_mismatch_rejection.py` (7 passed), vitest (8 test files, 59 passed), and `node web/scripts/verify-i18n.js` passed.

