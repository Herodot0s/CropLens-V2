<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Confidence-Gated Cascade margin gate and borderline Specimen Advisory -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 04: Confidence-Gated Cascade margin gate and borderline Specimen Advisory

**Parent:** [spec.md](../spec.md)

**What to build:** The prediction endpoint accepts generate_advisory (default false). Escalation now triggers when peak confidence < 0.75 OR top-2 margin < 0.15 (both configurable). Borderline + advisory requested: one unified override-allowed call may confirm/correct the diagnosis (crop pinning enforced) and returns a Specimen Advisory. Confident: local result is final, no Gemini call, advisory_source pending with standard_advisory included. Guests: borderline still verified, advisory_source standard. OOD unchanged.

**Blocked by:** 02, 03

**Status:** ready-for-agent

- [ ] Confidence gate and margin gate each independently escalate; neither fires for confident scans
- [ ] Thresholds configurable via backend env
- [ ] Borderline + generate_advisory: correction replaces diagnosis, advisory_source specimen
- [ ] Pinned crop enforced against verifier crop disagreement (Hierarchical Crop Gating)
- [ ] Confident: diagnosis unchanged, advisory_source pending, standard_advisory present, no verifier call
- [ ] generate_advisory false: never a specimen advisory
- [ ] Timeout/error/schema-invalid: advisory_source standard, diagnosis still returned
- [ ] Response includes specimen_advisory, verifier_dissent, validator_removed_count; top-3 candidates kept for telemetry only
- [ ] OOD: advisory_source none, verifier not invoked
- [ ] Seam 1 FastAPI TestClient tests cover all of the above

