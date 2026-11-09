<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: FastAPI advisory endpoint for confident scans (no override, silent dissent) -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 05: FastAPI advisory endpoint for confident scans (no override, silent dissent)

**Parent:** [spec.md](../spec.md)

**What to build:** A new advisory endpoint accepts the image, confirmed crop/condition, and ranked candidates, runs the unified call with override disallowed, and returns advisory_source (specimen or standard), the advisory payload, verifier_dissent and validator_removed_count. It never changes the diagnosis; Gemini disagreement is returned only as dissent for retraining harvest.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Endpoint never alters crop/condition
- [ ] Dissent returned, not applied
- [ ] Validator applied to generated advisory
- [ ] Uses advisory-generation timeout budget
- [ ] Failure modes return advisory_source standard with Standard Advisory payload
- [ ] Seam 1 tests

