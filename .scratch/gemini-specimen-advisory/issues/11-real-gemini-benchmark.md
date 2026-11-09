<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Real-Gemini cascade benchmark and threshold/timeout tuning -->
<!-- DSH-STATUS: ready-for-human -->
<!-- DSH-LABELS: ready-for-human -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 11: Real-Gemini cascade benchmark and threshold/timeout tuning

**Parent:** [spec.md](../spec.md)

**What to build:** Re-run the cascade benchmark on the full test split against real gemini-3.5-flash-lite with a paid-tier key, and feed results back into defaults and documentation.

**Blocked by:** 05

**Status:** ready-for-human

- [ ] Reports accuracy and Macro F1 (local vs cascade), override rate, dissent rate, validator strip rate, P50/P95 latency per path, cost per 10k scans
- [ ] Threshold (0.75 / 0.15) and timeout (8 s / 15 s) defaults updated from evidence
- [ ] benchmark report updated in reports/
- [ ] ADR-0019 cost assumptions and academic documentation updated

