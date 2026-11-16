<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-07-diagnostic-summary-card -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 07: Diagnostic Summary Card and History Consistency

**What to build:** The exportable card the Urban Farmer prints or saves is renamed from "Prescription Card" to "Diagnostic Summary Card" and carries the same honest framing and sources as the screen; past scans in history render the same way. See ADR-0030 and the glossary entry Diagnostic Summary Card.

**Blocked by:** 02 (Advisory References for Tomato), 04 (Honest Suggested IPM Actions), 05 (Honest Primary Diagnosis Card)

**Status:** ready-for-agent

- [ ] All user-facing "Prescription Card" text (buttons, dialog title, print header, EN + FIL) reads "Diagnostic Summary Card"; internal renames optional.
- [ ] Card shows "Most Likely Condition", confidence band with secondary percentage, provenance labels, and the decision-support disclaimer.
- [ ] Card remediation is read-only numbered steps; chemical tier withheld for Healthy / low confidence with the reason line, identical to the results page (reuses the resolver view model, no duplicated rules).
- [ ] Card includes the Sources & Review block (references, review status, provenance note), also in print output.
- [ ] History page detail/card view inherits the same behaviour for past Diagnostic Scan Records; references are resolved at read time by class (no mutation of immutable records).
- [ ] SSR render tests for the card: "Diagnostic Summary Card" present, "Prescription" absent; references and pending-review label present; chemical absent for a low-confidence fixture.
- [ ] `i18n:verify`, vitest, and Next.js build green.
