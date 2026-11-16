---
status: accepted
---

# Curated Advisory References and Honest Result Framing

Urban Farmers had no way to check where scan-result content came from, and the results page overclaimed ("Authoritative", "Confirmed", "All Verified"), tracked remediation as a checklist, and implied cures ("Prescription", "Gamutan"). We decided that reliability comes from **human-curated Advisory References attached per Diagnostic Class in the Curated Advisory Corpus**, never from Gemini: Specimen Advisories inherit their class's references as a "reference basis" and are never asked to cite. Sources must be Tier 1 Philippine authorities (DA-BPI, FPA, DOST-PCAARRD, ATI, UPLB) or Tier 2 international references (CABI Compendium, APS, World Vegetable Center, university extension IPM, peer-reviewed literature); blogs, vendor pages, Wikipedia and AI output are inadmissible. Every chemical active ingredient (FPA/BPI source required) and every numeric threshold must point at a specific reference, and unsourced claims are removed from the corpus. Each class records `reviewed_by` / `reviewed_at`, shown honestly as "pending agronomist review" until a named reviewer signs off.

The results page frames the diagnosis as a prediction (Primary Diagnosis, "Most Likely Condition") with a confidence band (High ≥ 0.75, aligned with the Confidence-Gated Cascade; Moderate 0.50–0.75; Low < 0.50), labels each block by provenance ("Seen on your leaf · AI estimate" vs "Typical for this disease · Curated reference"), presents the Remediation Protocol as read-only suggested IPM steps with a decision-support disclaimer, and **withholds the Chemical tier entirely on Low confidence** and on Healthy classes.

## Considered Options

- **Gemini Google Search grounding with generated citations**: rejected (again, see ADR-0026); fabricated or unverifiable citations would make the page look more reliable while being less so.
- **One generic page-level bibliography**: rejected; cannot back class-specific chemical and threshold claims.
- **Always show the Chemical tier with warnings**: rejected; suggesting pesticides on an uncertain diagnosis is the highest-harm failure mode.

## Consequences

Amends ADR-0011 (remediation is suggested, untracked, and step-ordered rather than urgency-badged), ADR-0024 (symptom profile collapses absent traits; Diagnostic Prescription Card renamed Diagnostic Summary Card; mobile outcomes sheet removed as redundant), and ADR-0026 (corpus schema gains references and review metadata; the frontend hard-coded fallback directives are deleted). The corpus requires a one-time sourcing pass, which may delete currently unsourced remediation claims.
