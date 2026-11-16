<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-honest-diagnosis-and-symptom-profile -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 05: Honest Primary Diagnosis Card and Botanical Physical Symptom Profile

**What to build:** The Urban Farmer sees the Primary Diagnosis framed as a prediction ("Most Likely Condition") with an understandable confidence band, clearly labelled provenance for every block, and a shorter symptom profile without repeated identity information. See ADR-0030 (amends ADR-0024) and spec "Primary diagnosis card" / "Symptom profile".

**Blocked by:** 01 (Results View Model)

**Status:** ready-for-agent

**Swarm coordination:** this ticket owns the diagnosis card and symptom profile components. Keep edits to the scan page itself to minimal prop wiring; ticket 06 owns scan page layout.

- [ ] Diagnosis card labelled "Most Likely Condition" (FIL via i18n); "Primary Diagnosis" (not "Confirmed") used in any user-facing label.
- [ ] "Authoritative Linnaean diagnosis • Calibrated against QCU botanical catalog" removed.
- [ ] Confidence block shows band label (High / Moderate / Low) with one-line guidance (moderate → consider retaking in better light; low → retake or consult agriculturist); exact percentage shown as secondary text.
- [ ] Foliar Severity rendered as "~N% of leaf blade (visual estimate)"; severity, Disease Stage, and lesion distribution grouped under "Seen on your leaf · AI estimate".
- [ ] Standard Advisory content labelled "Typical for this disease · Curated reference".
- [ ] Symptom profile: repeated identity header (condition, binomial, vernacular, etiology badge, "Confirmed Diagnosis" badge, confidence) and "Authoritative physical morphological markers…" subtitle removed; provenance label shown.
- [ ] Symptom rows render `symptomRows`; `absentTraits` render as one "Not present: …" line (EN + FIL).
- [ ] Diagnosis card retains the single diagnostic language toggle.
- [ ] SSR render tests: "Most Likely Condition" present; "Authoritative", "Confirmed Diagnosis" absent; band label per fixture; "(visual estimate)" for specimen fixture; "Not present:" line for a pest fixture; condition name appears once in the results region.
- [ ] `i18n:verify` and vitest green.
