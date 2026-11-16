<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scan Results Information Reliability, Advisory References, and Results UX Cleanup -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-scan-results-reliability-20261116 -->
<!-- DSH-CREATED: 2026-11-16T15:06:00.000Z -->

## Maintainer's words

Source: grilling session (2026-11-16)
> Lets Improve the Information deliverance and reliability in the scan page where the users receive information about the disease, physical symptom profile, Suggestion Remediation (Not making sure it cure but our system only recommends not track them.). … when comes for reliability, we should put sources? like reliable sources and reference something like that … I just want to improve the Information It gives makes sure it was reliable and overall scan UI/UX improvements.

Governing decisions: ADR-0030 (new), amending ADR-0011, ADR-0024, ADR-0026. Glossary terms updated: Remediation Protocol, Advisory Reference (new), Curated Advisory Corpus, Primary Diagnosis (renamed from Primary Confirmed Diagnosis), Diagnostic Summary Card (renamed from Diagnostic Prescription Card).

## Problem Statement

After a successful scan, an Urban Farmer sees a Primary Diagnosis, a Botanical Physical Symptom Profile, and a Remediation Protocol, but cannot judge how far to trust any of it:

1. No content is backed by a source. Specific claims (chemical active ingredients, pest thresholds such as "> 10 aphids per leaf", fertilizer ratios) cannot be verified by the farmer, an agriculturist, or a thesis panel.
2. The page overclaims: "Authoritative Linnaean diagnosis • Calibrated against QCU botanical catalog", a "Confirmed Diagnosis" badge, "Authoritative physical morphological markers", and "All Verified" — while the result is a model prediction.
3. The farmer cannot tell which content was observed on *their* leaf (AI-generated Specimen Advisory) versus what is *typical* for the disease (curated Standard Advisory). Foliar Severity, an AI visual estimate, reads like a measurement.
4. A bare confidence percentage gives no guidance; a 55% result looks as actionable as a 98% one, and chemical controls are suggested regardless.
5. Remediation is presented as a tracked to-do list (checkboxes, "x / y completed", Reset, persisted state) and uses cure language ("Gamutan", "Prescription Card"), implying the system guarantees a cure and tracks execution — neither is intended.
6. Hard-coded frontend fallback directives (including a dose, "neem oil 5ml/L") appear when a tier is empty, violating ADR-0026.
7. Healthy leaves still show a Chemical tier with an FPA "Restricted Last Resort" badge and PPE warning; fixed urgency badges ("Medium Urgency") appear on every diagnosis regardless of condition.
8. There is no decision-support disclaimer and no escalation path (municipal agriculturist, DA Regional Field Office) before chemical use.
9. The layout repeats itself: the disease identity block appears three times, the mobile bottom sheet duplicates content already rendered on mobile, there are three "Scan Another Leaf" buttons, two language toggles, a two-item jump bar, and a footer card with stale copy ("differential candidates"). The demo banner still shows ArcMargin/Δθ telemetry purged by ADR-0024. The Gemini disclosure is shown to guests whose photos are never sent to Gemini.
10. For pest and viral classes the symptom profile shows rows like "Concentric rings: Absent" and "Sporulation: N/A" as full rows, adding noise.

## Solution

The results page becomes an honest, sourced, read-only advisory:

- Every Diagnostic Class in the Curated Advisory Corpus carries human-curated **Advisory References** and review metadata. The results page shows a collapsible **"Sources & Review"** section listing them, the review status ("Reviewed by … on …" or "Compiled by the CropLens team — pending agronomist review"), and a one-line provenance note. Specimen Advisories show their class's references as "Reference basis"; Gemini never produces citations.
- The diagnosis is framed as **"Most Likely Condition"** with a **confidence band** (High / Moderate / Low) and plain-language guidance, the exact percentage secondary.
- Each content block carries a **provenance label**: "Seen on your leaf · AI estimate" or "Typical for this disease · Curated reference". Severity reads "~N% (visual estimate)".
- The Remediation Protocol is presented as **"Suggested IPM Actions" / "Mga Mungkahing Hakbang"**: read-only numbered steps (Step 1 Cultural → Step 2 Organic → Step 3 Chemical, last resort) with a one-line ladder instruction, a persistent decision-support disclaimer, and a chemical-tier escalation note. No checkboxes, counters, or persisted progress.
- The Chemical tier is **withheld** on Low confidence and on Healthy classes. Empty tiers are hidden; no frontend fallback text exists.
- Healthy results show a calm "No disease detected — keep routine monitoring" layout with only cultural and organic upkeep.
- Duplicated and stale UI is removed; the page has one identity block, one language toggle, one "Scan Another Leaf" action.
- The Prescription Card is renamed **Diagnostic Summary Card** and includes the references section.

## User Stories

1. As an Urban Farmer, I want to see which published sources back the advice for my diagnosed condition, so that I can trust it or verify it myself.
2. As an Urban Farmer, I want each source to show title, publisher, and year with a working link, so that I can open and read it.
3. As an Urban Farmer, I want to see who reviewed the advisory content and when, so that I know whether an agronomist checked it.
4. As an Urban Farmer, I want an honest "pending agronomist review" label when no reviewer has signed off, so that I am not misled about review status.
5. As an Urban Farmer viewing an AI-generated Specimen Advisory, I want to see the reference basis it was grounded in, so that I know the AI did not invent the facts.
6. As an Urban Farmer, I want the sources section collapsed by default, so that it does not crowd the main result.
7. As an Urban Farmer, I want the diagnosis labelled "Most Likely Condition", so that I understand it is a prediction, not a certainty.
8. As an Urban Farmer, I want a High / Moderate / Low confidence band with a short explanation, so that I can interpret the confidence without understanding percentages.
9. As an Urban Farmer with a Moderate-confidence result, I want a suggestion to retake the photo in better light, so that I can get a more reliable result.
10. As an Urban Farmer with a Low-confidence result, I want chemical suggestions withheld and a prompt to retake or consult my agriculturist, so that I do not spray pesticides on an uncertain diagnosis.
11. As an Urban Farmer, I want the exact confidence percentage still available as secondary text, so that I can record it if needed.
12. As an Urban Farmer, I want content observed on my leaf labelled "Seen on your leaf · AI estimate", so that I know it is specific to my photo and is an estimate.
13. As an Urban Farmer, I want content describing the disease in general labelled "Typical for this disease · Curated reference", so that I can compare it with what I see.
14. As an Urban Farmer, I want Foliar Severity shown as an approximate visual estimate, so that I do not mistake it for a measurement.
15. As an Urban Farmer, I want the remediation section titled "Suggested IPM Actions", so that I understand these are recommendations, not a guaranteed cure.
16. As a Filipino-speaking Urban Farmer, I want the section titled "Mga Mungkahing Hakbang" without the word "Gamutan", so that the Taglish copy does not promise a cure.
17. As an Urban Farmer, I want the remediation steps shown as a plain read-only list, so that the app does not pretend to track my field work.
18. As an Urban Farmer, I want the tiers numbered Step 1 Cultural, Step 2 Organic, Step 3 Chemical (last resort), so that I know which to try first.
19. As an Urban Farmer, I want a one-line instruction to start with Step 1 and move on only if symptoms keep spreading, so that I follow the IPM ladder.
20. As an Urban Farmer with a signed-in Specimen Advisory, I want the AI-prioritised tier still highlighted, so that I know where to focus for this leaf.
21. As an Urban Farmer, I want a visible note that CropLens is decision support and not a guaranteed diagnosis or cure, so that I keep appropriate caution.
22. As an Urban Farmer, I want the Chemical tier to tell me to confirm with my municipal agriculturist or DA Regional Field Office and to check FPA registration before use, so that I use pesticides legally and safely.
23. As an Urban Farmer, I want the PPE safety caution kept inside the Chemical tier, so that I protect myself when chemicals are used.
24. As an Urban Farmer with a healthy leaf, I want a "No disease detected — keep routine monitoring" message with only upkeep tips, so that I am not shown irrelevant pesticide warnings.
25. As an Urban Farmer, I want tiers with no curated content to be hidden rather than filled with generic text, so that everything I see is grounded in the corpus.
26. As an Urban Farmer viewing a pest or viral diagnosis, I want absent symptom traits collapsed into one "Not present: …" line, so that the profile is shorter while still helping me rule out look-alike diseases.
27. As an Urban Farmer, I want the disease name, scientific name, and vernacular name shown once, so that the page is not repetitive.
28. As an Urban Farmer on a phone, I want all results visible directly on the page without opening a separate sheet, so that I need fewer taps.
29. As an Urban Farmer, I want a single "Scan Another Leaf" action, so that the next step is obvious.
30. As an Urban Farmer, I want a single language toggle for diagnostic content, so that switching EN/FIL is predictable.
31. As an Urban Farmer, I want no ML telemetry (ArcMargin, Δθ) on the results page, including in demo mode, so that the page stays farmer-centric.
32. As a guest, I want the Gemini processing notice hidden because my photo is not sent to Gemini, so that the disclosure is accurate.
33. As a guest, I want a plain explanation that I am viewing the curated reference and can sign in for an AI assessment of my specific leaf, so that I understand the difference without a sales pitch.
34. As a signed-in Urban Farmer, I want the Gemini processing notice shown, so that I know my photo leaves the device.
35. As an Urban Farmer, I want the exported Diagnostic Summary Card to include the sources and review status, so that my printed record is as trustworthy as the screen.
36. As an Urban Farmer, I want the exported card renamed from "Prescription Card" to "Diagnostic Summary Card", so that it does not read like a medical prescription.
37. As an Urban Farmer, I want the Diagnostic Summary Card to show the confidence band and the decision-support disclaimer, so that the printed record carries the same caution.
38. As an Urban Farmer viewing history, I want past scans rendered with the same honest framing and references, so that older records are consistent.
39. As a corpus maintainer, I want every Diagnostic Class to require at least one admissible reference, so that no class ships unsourced.
40. As a corpus maintainer, I want every chemical active ingredient on a class allowlist to cite an FPA or BPI source, so that pesticide suggestions are regulatorily grounded.
41. As a corpus maintainer, I want every numeric threshold in remediation text to cite a specific reference, so that numbers are never invented.
42. As a corpus maintainer, I want inadmissible source types (blogs, vendor pages, Wikipedia, AI output) rejected by the corpus integrity check, so that quality does not erode.
43. As a corpus maintainer, I want review metadata (`reviewed_by`, `reviewed_at`) per class, so that review status is auditable.
44. As a thesis panel member, I want the advisory sources visible and traceable, so that I can evaluate the system's agronomic validity.
45. As an Admin, I want the corpus to be the single source of references for both scan results and the Diagnostic Class Catalog, so that references never diverge.
46. As a Diagnostic Class Catalog visitor, I want to see the same Advisory References on each class page, so that the reference library is consistently sourced.

## Implementation Decisions

**Curated Advisory Corpus schema (amends ADR-0026)**
- Each class entry gains `references`: an ordered list of `{ id, title, publisher, year, url, tier: 1 | 2, kind }` where `kind` ∈ government, academic, extension, journal, compendium.
- Each class entry gains `reviewed_by` (string or null) and `reviewed_at` (ISO date or null). Null renders as "Compiled by the CropLens team — pending agronomist review". No named reviewer exists yet; the default is pending.
- Each `chemical_allowlist` item gains `reference_ids` (non-empty; at least one must resolve to an FPA or BPI reference).
- Remediation claims containing numeric thresholds must be traceable to a reference id. Implementation: a per-class `claim_references` map from a short claim key to reference ids, or inline reference ids per tier — choose the simplest form the corpus integrity check can verify; claims that cannot be sourced are deleted from the corpus.
- The `ood_recapture` entry is exempt (it is capture guidance, not agronomy).
- A one-time sourcing pass populates references for all 24 classes using only Tier 1 (DA-BPI, FPA, DOST-PCAARRD, ATI, UPLB) and Tier 2 (CABI Compendium, APS, World Vegetable Center, university extension IPM, peer-reviewed journals) sources.

**Standard Advisory builder**
- The server-side Standard Advisory builder passes `references`, `reviewed_by`, `reviewed_at` through onto the Standard Advisory shape (class-level, language-independent). Reference titles are not translated.
- The advisory route and scan route already return `standard_advisory` alongside any `specimen_advisory`; Specimen Advisory views read references from the accompanying Standard Advisory. The Gemini generation prompt and output schema are **not** changed and must not request citations.
- Diagnostic Class Catalog entries expose the same references (they already embed the Standard Advisory).

**Results presentation resolver (deepened existing seam)**
- The existing client-safe advisory resolver is extended (or wrapped by one new function in the same module) to return a complete results view model, so components contain no business rules. New derived fields:
  - `confidenceBand`: `"high"` (≥ 0.75), `"moderate"` (≥ 0.50 and < 0.75), `"low"` (< 0.50).
  - `isHealthy`: from the existing etiology category resolver.
  - `provenance`: `"specimen"` → "Seen on your leaf · AI estimate"; `"standard"` → "Typical for this disease · Curated reference".
  - `visibleTiers`: ordered subset of cultural / organic / chemical; excludes chemical when `isHealthy` or `confidenceBand === "low"`; excludes any tier with no corpus/advisory content.
  - `chemicalWithheldReason`: `"healthy" | "low_confidence" | null`, driving the replacement message.
  - `symptomRows` and `absentTraits`: symptom traits whose value normalises to absent/none/N/A (EN and FIL: "Absent", "None…", "N/A", "Wala", "Hindi applicable") are moved into `absentTraits` for the single "Not present: …" line.
  - `references`, `review`: passed from the Standard Advisory.
  - `prioritisedTier`: unchanged (specimen only).

**Remediation component (amends ADR-0011)**
- Remove checkboxes, progress summary, Reset, "All Verified", and all localStorage persistence.
- Remove hard-coded per-tier fallback directives entirely.
- Replace urgency badges with step labels: "Step 1 · Cultural", "Step 2 · Organic", "Step 3 · Chemical (last resort)", plus the ladder line ("Start with Step 1; move to the next step only if symptoms keep spreading.").
- Heading "Suggested IPM Actions" / "Mga Mungkahing Hakbang"; persistent disclaimer: "CropLens is decision support, not a guaranteed diagnosis or cure."
- Chemical tier keeps the PPE caution and adds: "Confirm with your municipal agriculturist or DA Regional Field Office and check the product's FPA registration before use." The "FPA Registered" badge is reworded so it does not assert registration status for the user.
- When the chemical tier is withheld, render a single line explaining why (healthy → none needed; low confidence → retake or consult agriculturist).
- Remove the component's own language toggle.

**Primary diagnosis card**
- Label "Most Likely Condition" (FIL equivalent via i18n). Remove "Authoritative Linnaean diagnosis • Calibrated against QCU botanical catalog".
- Confidence block shows band label + one-line guidance; percentage as secondary text.
- Severity rendered as "~N% of leaf blade (visual estimate)"; stage and lesion distribution grouped under the "Seen on your leaf · AI estimate" label.
- Keeps the single diagnostic language toggle.
- Button renamed "Diagnostic Summary Card".

**Symptom profile (amends ADR-0024)**
- Remove the repeated identity header (condition, binomial, vernacular, etiology badge, "Confirmed Diagnosis" badge, confidence) and the "Authoritative…" subtitle.
- Show provenance label; render `symptomRows` as rows and `absentTraits` as one "Not present: …" line.

**Scan page layout**
- Remove the mobile outcomes sheet component and its trigger.
- Remove the "Jump to" bar, the footer "Field Inspection Completed" card, and duplicate "Scan Another Leaf" buttons; keep one.
- Demo banner: remove ArcMargin copy and Δθ badge; keep a plain "Demo specimen" indicator.
- Gemini disclosure rendered only for signed-in users.
- Guest hint copy: "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf."
- Add the collapsible "Sources & Review" section after the remediation section.

**Diagnostic Summary Card (renamed from Prescription Card)**
- User-facing rename; includes confidence band, disclaimer, provenance, withheld-chemical behaviour, and the Sources & Review block. Internal component/file renames are permitted but not required.
- History page uses the same card and inherits the changes.

**i18n**
- All new user-facing strings added to EN and FIL dictionaries and pass the existing bilingual verification script. Shell strings remain English per ADR-0025; diagnostic strings follow the diagnostic language.

## Testing Decisions

Good tests here assert externally observable behaviour — the shape of data returned across a module boundary and what a rendered results view contains — never internal state, CSS classes, or hook usage.

Seams (highest available, existing preferred):
1. **Corpus integrity (existing Python completeness test, extended)** — every non-OOD class has ≥ 1 reference with required fields, `tier` in {1, 2}, an `https` URL, and a `kind` from the allowed set; no URL host from a denylist (wikipedia, blogspot, medium, etc.); every chemical allowlist item has `reference_ids` resolving to an existing reference, at least one with an FPA/BPI publisher; `reviewed_by`/`reviewed_at` keys present; every numeric threshold claim is mapped to a reference. Prior art: the existing advisories completeness test in the Python test suite.
2. **Standard Advisory builder (existing vitest advisory tests)** — built Standard Advisories carry `references`, `reviewed_by`, `reviewed_at`; Catalog entries expose the same references. Prior art: existing `buildStandardAdvisory` tests.
3. **Results presentation resolver (existing vitest advisory tests)** — the primary seam. Table-driven cases: confidence band boundaries (0.4999, 0.50, 0.7499, 0.75); chemical withheld for healthy and low-confidence with correct reason; empty tiers excluded; provenance for specimen vs standard; absent-trait collapsing in EN and FIL; references/review passed through for both specimen and standard records; prioritised tier only for specimen.
4. **Rendered results (existing SSR render tests with the language provider)** — render the results components for representative fixtures and assert: no checkbox inputs or "completed" counter; no hard-coded fallback text (e.g. "5ml/L"); "Most Likely Condition" present and "Authoritative"/"Confirmed Diagnosis"/"All Verified" absent; disclaimer present; chemical escalation note present when chemical tier shown; chemical tier absent for a healthy fixture and a low-confidence fixture; Sources & Review lists reference titles; "Pending agronomist review" when `reviewed_by` is null; no Δθ/ArcMargin text in demo mode; Gemini disclosure absent for guests; single "Scan Another Leaf". Prior art: the crop-mismatch alert render tests.
5. **Advisory route contract (existing route tests)** — specimen and fallback responses include `standard_advisory.references`. Prior art: existing advisory route tests.
6. **i18n verification script** — passes with new keys in both languages.

## Out of Scope

- Changing the Gemini generation prompt, output schema, or asking Gemini for citations; Google Search grounding.
- Per-etiology symptom trait sets (different rows for pests/viruses) — deferred; only collapsing absent traits is in scope.
- Showing verifier dissent or validator-removed counts to farmers (remain silent per ADR-0026).
- Out-of-distribution and crop-mismatch flows (unchanged).
- Capture/viewfinder UI, crop selector, and pre-result page.
- Recruiting or naming an agronomist reviewer (data defaults to pending review).
- Model, threshold, or cascade changes; confidence band thresholds reuse existing cascade values.
- Backfilling or mutating existing immutable Diagnostic Scan Records; references are resolved at read time from the corpus by class.

## Further Notes

- Suggested ticket slicing: (1) corpus schema + integrity test; (2) sourcing pass for 24 classes (research-heavy, may delete unsourced claims); (3) Standard Advisory builder + route pass-through; (4) resolver view model; (5) remediation component rewrite; (6) diagnosis card + symptom profile; (7) scan page layout cleanup + guest/Gemini copy; (8) Diagnostic Summary Card + history; (9) i18n + render tests.
- The sourcing pass is the critical path; tickets 3–9 can proceed against a schema-valid placeholder reference set but must not ship with placeholders.
- Assessment and decision log: conversation artifact "scan-results-assessment.md".
