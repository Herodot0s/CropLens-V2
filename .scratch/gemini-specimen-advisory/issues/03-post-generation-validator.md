<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Post-generation advisory validator (allowlist + dose stripping) -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 03: Post-generation advisory validator (allowlist + dose stripping)

**Parent:** [spec.md](../spec.md)

**What to build:** Every successfully generated Specimen Advisory is sanitised before reaching the farmer: chemical items naming non-allowlisted active ingredients are removed, dose expressions (numeric quantities with units/rates) are stripped, and an emptied chemical tier is replaced by the corpus chemical tier. The advisory directs farmers to the product label / municipal agriculturist for dosage. A validator_removed_count is reported.

**Blocked by:** 01, 02

**Status:** resolved

- [x] Non-allowlisted chemicals removed in both EN and FIL blocks
- [x] Dose expressions stripped
- [x] Empty chemical tier falls back to corpus chemical tier for the diagnosed class
- [x] validator_removed_count returned for telemetry
- [x] Until allowlist review (10) is approved, chemical tier uses corpus content only
- [x] Tests via mock verifier non-allowlisted-chemical + dose mode

## Comments

### Implementation & Verification Summary
1. **Module `advisory_validator.py`**:
   - Exposes `validate_specimen_advisory(specimen_advisory, corpus_entry, corpus=None) -> Tuple[Dict[str, Any], int]` and `AdvisoryValidator` class.
   - Operates on a `copy.deepcopy` of `specimen_advisory` ensuring caller input immutability.
2. **Dose Expression Stripping**:
   - Compiles comprehensive regex patterns matching parenthesized, slash-separated, and metric/imperial volume/weight rates (`5ml/L`, `10 g/L`, `2.5 mL per liter`, `2 tbsp/gal`, `500 ppm`, `2 L/ha`, `500 g/ha`, `10 ml / 16L knapsack`, `5 ml bawat litro`).
   - Cleans orphaned parentheses `()`, duplicate punctuation, and spacing artifacts while incrementing `validator_removed_count` for telemetry.
3. **Chemical Active-Ingredient Allowlist Enforcement (EN & FIL)**:
   - Builds normalized allowed active-ingredient terms from `corpus_entry.get("chemical_allowlist", [])`.
   - Maintains comprehensive database of 27 registered active ingredients and prohibited/unlisted agrochemicals (`paraquat`, `chlorpyrifos`, `carbofuran`, `endosulfan`, `methomyl`, `monocrotophos`, etc.).
   - Disallows chemical prescriptions on zero-allowlist classes (e.g. Tomato Leaf Wilt, Tomato Mosaic Virus, Fresh Foliage) while preserving negative guidance (e.g. "No chemical application required").
   - Retains pure safety and label reminders without unlisted active ingredients.
4. **Empty Chemical Tier Fallback & Unreviewed Allowlist Rule**:
   - When `allowlist_reviewed == False` (provisional state until Ticket 10), replaces Gemini's chemical tier with curated corpus chemical content while accurately tallying Gemini's non-allowlisted chemicals and stripped doses in `validator_removed_count`.
   - When `allowlist_reviewed == True`, retains allowlisted active ingredients (with dose stripped) and falls back to corpus chemical tier only when all chemical directives are removed.
   - Ensures bilingual dosage guidance directing farmers to follow product labels or consult municipal agriculturists (`Follow the product label or consult your municipal agriculturist for dosage.` / `Sundin ang label ng produkto o kumonsulta sa inyong municipal agriculturist para sa tamang sukat.`).
5. **Comprehensive Test Suite**:
   - Verified across 11 test cases in `tests/test_advisory_validator.py` including `MockVisionVerifier(mode="non_allowlisted_chemical_and_dose")`, zero-allowlist classes, unreviewed fallbacks, and dose stripping across cultural, organic, and chemical tiers.
