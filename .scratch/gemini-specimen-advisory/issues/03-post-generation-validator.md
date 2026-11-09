<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Post-generation advisory validator (allowlist + dose stripping) -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 03: Post-generation advisory validator (allowlist + dose stripping)

**Parent:** [spec.md](../spec.md)

**What to build:** Every successfully generated Specimen Advisory is sanitised before reaching the farmer: chemical items naming non-allowlisted active ingredients are removed, dose expressions (numeric quantities with units/rates) are stripped, and an emptied chemical tier is replaced by the corpus chemical tier. The advisory directs farmers to the product label / municipal agriculturist for dosage. A validator_removed_count is reported.

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] Non-allowlisted chemicals removed in both EN and FIL blocks
- [ ] Dose expressions stripped
- [ ] Empty chemical tier falls back to corpus chemical tier for the diagnosed class
- [ ] validator_removed_count returned for telemetry
- [ ] Until allowlist review (10) is approved, chemical tier uses corpus content only
- [ ] Tests via mock verifier non-allowlisted-chemical + dose mode

