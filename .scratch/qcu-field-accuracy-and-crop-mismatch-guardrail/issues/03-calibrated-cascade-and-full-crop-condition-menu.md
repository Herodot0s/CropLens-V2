<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-calibrated-cascade-and-full-crop-condition-menu -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 03: Calibrated Confidence-Gated Cascade & Complete Canonical Crop Condition Menu for the Cloud Diagnostic Verifier

**What to build:** When an Urban Farmer scans a leaf with ambiguous or early-stage lesions under outdoor lighting, the local classifier reports honest softmax confidence, so uncertain predictions reliably escalate to the Cloud Diagnostic Verifier — and the verifier can pick the true condition even if the local model ranked it outside its Top-3.

1. **Calibrated cosine logit multiplier**: the diagnostic engine's default `logit_scale` drops from `48.0` to `20.0` (close to the `16.0` ArcMargin training scale). A field-uncertain distribution (e.g., top-2 cosines `0.52` vs `0.48`) no longer inflates top-1 probability above the `0.75` Confidence-Gated Cascade threshold; escalation triggers on confidence `< 0.75` or top-2 margin `< 0.15`.
2. **Complete canonical condition grounding**: when a target crop is selected, the verifier prompt lists **all** canonical conditions and their Curated Advisory Corpus grounding entries for that crop (6 Okra, 8 Eggplant, 10 Tomato), while still highlighting the local model's Top-3 candidate priors.

See ADR-0027 (amends ADR-0010, ADR-0013, ADR-0019) and the spec's "Calibrated Logit Scaling … Complete Canonical Crop Menu".

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Default `logit_scale` is `20.0`; the server constructs the engine with the calibrated default.
- [x] A pytest with a mocked backbone/head shows a moderately uncertain cosine distribution now yields confidence `< 0.75` (or margin `< 0.15`) and invokes the verifier, whereas a clearly separated distribution stays `local_resolved`.
- [x] A pytest asserts the formatted verifier prompt for each crop contains every canonical condition name for that crop (6/8/10) plus the Top-3 priors.
- [x] A pytest shows the verifier selecting a condition ranked 4th or lower locally is accepted and mapped to its advisory.
- [x] Existing cascade, verifier and server contract tests are updated to the calibrated scale and remain green.

## Comments
- **Merged by:** @merger
- **Merge Commit:** b5d82f4788d50513bc749203a93dbc5e4fed4a92
- **Verification:** Verified pytest `tests/test_calibrated_cascade_and_crop_menu.py`, `tests/test_diagnostic_engine.py`, and `tests/test_corpus.py` (39 passed).

