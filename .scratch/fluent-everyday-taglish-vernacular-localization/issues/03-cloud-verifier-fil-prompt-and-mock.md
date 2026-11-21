<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Cloud Diagnostic Verifier fil Prompt and Mock Specimen Advisory Overhaul -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-03 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 03: Cloud Diagnostic Verifier `fil` Prompt and Mock Specimen Advisory Overhaul

**Parent:** [spec.md](../spec.md)

**Milestone:** M2 — Curated Corpus, Sync & Cloud Verifier

**What to build:**
- **Unified Gemini Vision Prompt (`verifier.py` -> `GeminiVisionVerifier._format_unified_prompt`)**:
  - Update the `LANGUAGE & TONE FOR 'fil' BLOCK` instruction block so live `Specimen Advisory` outputs match the `Curated Advisory Corpus` voice seamlessly:
    - Mandate warm, direct everyday Metro Manila / Quezon City Taglish (`mo`/`ka` register, no `po` clutter, zero conyo filler, natural `i-`/`mag-` verbs like `i-check`, `i-prune`, `mag-spray`, everyday nouns like `spots`, `brown`, `gray`, `yellow`, `humid`, `airflow`, `drainage`, `damage`).
    - Explicitly prohibit all cataloged archaic/textbook/legacy terms (`maalinsangan`, `mahalumigmig`, `mapusyaw`, `tsokolateng batik`, `sisidlan ng binhi`, `kapaki-pakinabang na mikrobyo`, `pananim`, `pungusin`, `salot`, `magsagawa`, `Salain`, `Kumpiyansa`, `Nag-iinit`, `Pakisuri`, `Lagda`, `Maagang Salot`, `Bakteryal na Batik`, `Pagkahiwalay`).
    - Explicitly prohibit specialist pathology jargon (`pycnidia`, `chlorotic halo`, `water-soaked lesions`), cure-implying `"lunas"` (non-guarantee disclaimer is handled outside the model's prose; model text must frame advice as care steps like `"pag-aalaga"` / `"mga pwedeng gawin"`), and redundant English-in-parentheses labels or filler condition parentheticals.
    - Include concise everyday QC Taglish example phrases (aligned with `spec.md` §110–112 tone anchors) illustrating clean symptom descriptions and practical IPM directives.
- **Deterministic Mock Specimen Advisory Helper (`verifier.py` -> `_generate_mock_specimen_advisory`)**:
  - Audit and polish the `fil` block so its symptom observations, descriptions, and remediation steps strictly follow the same everyday QC Taglish rules (e.g., natural phrasing without archaic words, jargon, `"lunas"`, or redundant parentheticals), while preserving the `unlisted_chemical_and_dose=True` test branch (`paraquat 5ml/L` / `chlorpyrifos 10 g/L`) required by `test_verifier.py` and `test_advisory_validator.py`.
- **Deterministic Prompt & Mock Verification (`tests/test_verifier.py`)**:
  - Add deterministic unit test(s) (calling zero live Gemini endpoints) verifying `_format_unified_prompt(..., generate_advisory=True)`:
    - Mandates everyday QC Taglish (`mo`/`ka` register) without `po` clutter.
    - Explicitly lists banned archaic/textbook/jargon terms, `"lunas"`, and redundant parentheticals in its negative instructions.
    - Provides concrete everyday Taglish examples.
  - Verify `_generate_mock_specimen_advisory` `fil` output satisfies the same banned-term and `"lunas"` checks.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `verifier.py` `_format_unified_prompt` updated with everyday QC Taglish (`mo`/`ka`), explicit banned-term & jargon exclusions, `"lunas"` prohibition, no redundant parentheticals rule, and concrete Taglish examples
- [ ] `verifier.py` `_generate_mock_specimen_advisory` `fil` block audited/polished to QC Taglish while keeping `unlisted_chemical_and_dose=True` contract intact
- [ ] `tests/test_verifier.py` extended with deterministic prompt & mock assertions (no live Gemini API calls)
- [ ] `pytest tests/test_verifier.py` passes cleanly
