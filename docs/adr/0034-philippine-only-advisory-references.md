---
status: accepted
---

# Philippine-Only Advisory References

ADR-0030 originally permitted both Tier 1 Philippine authorities and Tier 2 international sources (US university extensions, *Frontiers* journals, World Vegetable Center) across the Curated Advisory Corpus, leaving 60 of 109 reference entries pointing to foreign institutions and inheriting non-local thresholds (`85%` high-tunnel relative humidity, temperate `2-year` crop rotations, `50-mesh` netting specs, and skim-milk or trisodium phosphate tool washes). We decided to restrict every Advisory Reference in the Curated Advisory Corpus strictly to sources published by Philippine institutions—DA and its attached agencies (BPI, FPA, ATI, BAR, BAFS, PhilRice, and DA Regional Field Offices), DOST-PCAARRD, Philippine state universities (UPLB, VSU, BSU, CLSU), and Philippine peer-reviewed journals and national plant pathology compendia (`*.gov.ph` and `*.edu.ph` institutional URLs). Consequently, we removed all 60 international reference entries, dropped the two-tier `tier` field from corpus reference objects in favor of displaying each source's institutional `kind` (`government`, `extension`, `academic`, `journal`, `compendium`), and rewrote foreign-only remediation micro-claims and numeric thresholds to match Philippine extension guidance.

## Considered Options

- **Keep Tier 2 international sources for Okra and foliar symptom traits**: rejected because retaining case-by-case foreign exceptions diluted local Philippine agronomic alignment and kept non-Philippine extension labels on farmer-facing screens.
- **Keep `tier: 1` as a constant field or re-rank Philippine agencies by tier**: rejected because ranking DA bureaus, DOST, and state universities into tiers adds no value for Urban Farmers, whereas `kind` communicates whether a source is a government agency, extension guide, state university, peer-reviewed journal, or national compendium.
- **Drop `symptom_references` and `clinical_references` for classes without full-text online PDFs**: rejected because maintaining full per-class reference grounding across all 24 Diagnostic Classes is preserved cleanly by combining verified online Philippine sources (such as VSU *Annals of Tropical Research*, DOST-PCAARRD, DA-ATI, DA-RFO, DA-BAFS, BSU, and UPLB UKDR) with the canonical DA-BAR/UPLB and DA-PhilRice national pathology compendia.

## Consequences

- Amends ADR-0030: `advisories.json` and `web/src/generated/corpus-advisories.json` contain exclusively Philippine-published references without `tier`, and `tests/test_corpus.py` enforces Philippine institutional domains (`*.gov.ph`, `*.edu.ph`) and the absence of `tier` on corpus references.
- Rewrites foreign-only remediation directives on Classes 7, 18, 19, 20, and 23 to match Philippine extension recommendations and removes unsupported foreign `claim_references` thresholds (`85%`, `2 years`, `50-mesh`).
- Immutable historical `DiagnosticScan` rows persisted in Supabase prior to this change (ADR-0032) are left untouched; `AdvisoryReference.tier` remains optional in `web/src/lib/advisory.ts` and `AdvisorySourcesSection` badges references by `kind` (falling back to `"Philippine Authority"` if `kind` is absent on legacy data).
