<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-borderline-ood-rescue-and-verifier-is-ood -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 04: Verifier-Assisted Borderline Out-of-Distribution Rescue & Verifier `is_ood` Rejection

**What to build:** A genuine QCU Tomato, Eggplant, or Okra leaf photographed against cluttered farm backgrounds (local peak cosine in the `0.25–0.49` band) is escalated to the Cloud Diagnostic Verifier and rescued instead of being falsely rejected — while non-leaf objects, soil beds, fruits/stems alone, weeds, or unsupported species are still cleanly rejected with the recapture quality checklist.

- **Two-tier guardrail**: the engine gains `hard_ood_threshold = 0.25` alongside `ood_threshold = 0.50`.
  - `peak_cosine < 0.25` → immediate Out-of-Distribution rejection (`is_ood = true`, `verification_status = "local_resolved"`), verifier **not** called.
  - `0.25 <= peak_cosine < 0.50` → borderline candidate: escalate to the verifier when configured; reject as OOD when no verifier is configured or the verifier times out / errors.
- **Verifier schema**: the verifier's structured output and result types gain `is_ood: bool = False`. The prompt instructs the verifier to set `is_ood = true` (and no specimen advisory) whenever the image does not depict vegetative leaf tissue of Tomato, Eggplant, or Okra.
- **Resolution**: verifier `is_ood = true` → standard OOD recapture response (`is_ood = true`, `verifier_used = true`, `verification_status = "cloud_verified"`); verifier `is_ood = false` with a valid condition → rescued diagnosis (`is_ood = false`, `verification_status = "cloud_verified"`).

See Out-of-Distribution Rejection and Cloud Diagnostic Verifier in `GLOSSARY.md`; ADR-0027 (amends ADR-0008, ADR-0020).

**Blocked by:** 03: Calibrated Confidence-Gated Cascade & Complete Canonical Crop Condition Menu (shares the cascade and verifier-prompt code paths)

**Status:** done

- [x] A pytest: `peak_cosine < 0.25` returns `is_ood = true` and the mocked verifier is never called.
- [x] A pytest: borderline `peak_cosine` with verifier returning a valid condition (`is_ood = false`) returns a rescued `cloud_verified` diagnosis.
- [x] A pytest: borderline `peak_cosine` with verifier returning `is_ood = true` returns the OOD recapture response with `verifier_used = true`.
- [x] A pytest: borderline `peak_cosine` with no verifier, and with verifier timeout/error, returns `is_ood = true`.
- [x] Verifier schema parsing accepts `is_ood` and defaults it to `false` when absent; existing verifier tests remain green.

## Comments
- **Merged by:** @merger
- **Merge Commit:** a0747576ec7adbfd3db8c19d82d906b81793d363
- **Verification:** Verified pytest `tests/test_borderline_ood_rescue.py` and `tests/test_verifier.py` (45 passed).

