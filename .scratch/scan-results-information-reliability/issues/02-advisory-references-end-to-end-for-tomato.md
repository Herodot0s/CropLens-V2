<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-advisory-references-tomato -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 02: Advisory References End-to-End for Tomato Classes

**What to build:** An Urban Farmer who scans a Tomato leaf sees a collapsible "Sources & Review" section listing the human-curated Advisory References behind the advice, the review status, and a one-line provenance note; the Diagnostic Class Catalog shows the same references for Tomato classes. Establishes the Curated Advisory Corpus schema and integrity check that ticket 03 extends to all crops. See ADR-0030 and spec "Curated Advisory Corpus schema".

**Blocked by:** 01 (Results View Model)

**Status:** ready-for-agent

- [ ] Corpus class entries support `references` (`id`, `title`, `publisher`, `year`, `url`, `tier` 1|2, `kind` ∈ government/academic/extension/journal/compendium), `reviewed_by`, `reviewed_at`; chemical allowlist items support `reference_ids`; numeric threshold claims are traceable to reference ids (simplest verifiable form).
- [ ] All Tomato classes are sourced with real, reachable Tier 1 (DA-BPI, FPA, DOST-PCAARRD, ATI, UPLB) or Tier 2 (CABI, APS, World Vegetable Center, university extension IPM, peer-reviewed) references; no blogs, vendor pages, Wikipedia, or AI output. Gemini is not used to find or generate citations.
- [ ] Every Tomato chemical allowlist item cites at least one FPA or BPI reference; every Tomato numeric threshold is sourced or deleted from the corpus (EN and FIL kept in sync).
- [ ] `reviewed_by` / `reviewed_at` are null (no named reviewer yet).
- [ ] Python corpus integrity test validates reference structure, tier, https URL, allowed kind, URL host denylist, chemical `reference_ids` resolution with an FPA/BPI publisher, and threshold mapping — enforced for every class that has references (mandatory-for-all is ticket 03). `ood_recapture` exempt.
- [ ] Server Standard Advisory builder passes `references`, `reviewed_by`, `reviewed_at` through; scan and advisory routes return them inside `standard_advisory` for specimen and standard responses. Gemini prompt/output schema unchanged.
- [ ] Scan results render a collapsed-by-default "Sources & Review" section after the remediation section: reference title, publisher, year, link; "Reviewed by … on …" or "Compiled by the CropLens team — pending agronomist review"; provenance note ("AI-generated from the curated corpus" vs "Curated reference"). Specimen Advisories label the list "Reference basis".
- [ ] Diagnostic Class Catalog class view shows the same references.
- [ ] New strings in EN and FIL; `i18n:verify` passes.
- [ ] Tests: builder pass-through, route contract includes references, SSR render shows reference titles and the pending-review label.
