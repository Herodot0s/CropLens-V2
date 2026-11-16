<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-references-all-classes -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 03: Source Eggplant and Okra Classes and Enforce References for All 24 Classes

**What to build:** Every Diagnostic Class scan result and catalog entry — not only Tomato — shows sourced, reviewable Advisory References, and the corpus can no longer ship an unsourced class, chemical, or numeric threshold. See ADR-0030.

**Blocked by:** 02 (Advisory References End-to-End for Tomato)

**Status:** ready-for-agent

- [ ] All Eggplant and Okra classes sourced under the same admissibility rules as ticket 02 (Tier 1 / Tier 2 only; links reachable; no AI-generated citations).
- [ ] Every chemical allowlist item across all classes cites at least one FPA or BPI reference; any active ingredient that cannot be so sourced is removed from the allowlist and the remediation text (EN and FIL).
- [ ] Every numeric threshold across all classes is sourced or deleted (e.g. the aphid "> 10 per leaf" threshold).
- [ ] Integrity test made mandatory: every non-OOD class must have ≥ 1 valid reference and the review keys present.
- [ ] Existing advisory validator / allowlist tests still pass after any allowlist removals.
- [ ] A short sourcing note in the ticket comments lists any claims deleted for lack of a source.
- [ ] Full pytest and vitest suites green.
