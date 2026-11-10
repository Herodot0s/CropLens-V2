<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Agronomy review of per-class chemical active-ingredient allowlist -->
<!-- DSH-STATUS: ready-for-human -->
<!-- DSH-LABELS: ready-for-human -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 10: Agronomy review of per-class chemical active-ingredient allowlist

**Parent:** [spec.md](../spec.md)

**What to build:** A human agronomy reviewer verifies each Diagnostic Class's chemical allowlist against Philippine FPA registrations. Until approved, the chemical Remediation Tier ships with corpus content only. Consider /to-questionnaire to package the review.

**Blocked by:** 01

**Status:** ready-for-human

- [ ] Every class allowlist reviewed against FPA registrations
- [ ] Corrections applied to corpus
- [ ] Allowlist marked reviewed, enabling generated chemical tier
- [ ] Filipino output spot-checked by a native speaker

## Comments

- **Unblocked (2026-11-10):** Blocking ticket `01` is resolved (`acf2b295`). All 24 Diagnostic Classes in `advisories.json` now have explicit `chemical_allowlist` arrays with `"allowlist_reviewed": false`, ready for human agronomy review against Philippine FPA registrations. Until reviewed and flipped to `"allowlist_reviewed": true`, `advisory_validator.py` serves corpus chemical tier content only.

