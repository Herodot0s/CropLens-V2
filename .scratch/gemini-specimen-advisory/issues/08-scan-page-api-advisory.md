<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scan page renders the API-driven Specimen Advisory -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 08: Scan page renders the API-driven Specimen Advisory

**Parent:** [spec.md](../spec.md)

**What to build:** The scan page's Primary Diagnosis panel, Botanical Physical Symptom Profile and Phased Remediation sections render from the API advisory payload. Confident scans show the diagnosis immediately with a loading skeleton while the advisory is fetched; borderline scans show both together. New UI shows Foliar Severity, Disease Stage, lesion distribution and the prioritised Remediation Tier; Standard Advisories are labelled; guests see a sign-in hint; a Gemini disclosure line is shown. The EN/FIL toggle switches payload blocks without refetch. The top-3 differential list is removed (ADR-0024).

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] Panels render from API payload, not frontend catalogues
- [ ] Pending -> skeleton -> Specimen or Standard advisory
- [ ] Foliar Severity, Disease Stage, lesion distribution, prioritised-tier indicator displayed
- [ ] 'Standard advisory' label shown when source is standard
- [ ] Guest sign-in hint shown
- [ ] Disclosure: 'Leaf photos are analysed by Google Gemini to generate your advisory.'
- [ ] EN/FIL toggle with no refetch; i18n script passes
- [ ] Top-3 differential list no longer rendered (static contract test)
- [ ] Redwood Botanical design system respected

