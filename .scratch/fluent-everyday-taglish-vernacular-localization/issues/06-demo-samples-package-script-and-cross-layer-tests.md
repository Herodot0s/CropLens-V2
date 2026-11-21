<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Demo Specimens, Packaged Sample Assets, and Cross-Layer Contract Tests -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-06 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 06: Demo Specimens, Packaged Sample Assets, and Cross-Layer Contract Tests

**Parent:** [spec.md](../spec.md)

**Milestone:** M4 — Demo/Sample Assets & Cross-Layer Pytest Contracts

**What to build:**
- **In-App Demo Specimen Catalog (`web/src/lib/demo-samples.ts`)**:
  - Rewrite all Filipino titles, vernacular names, descriptions, symptom profiles, remediation directives, and angular-separation `tier_tagalog` labels across all 4 `FIELD_DEMO_SAMPLES` (`tomato-bacterial-spot`, `tomato-septoria-leaf-spot`, `eggplant-phytophthora-blight`, `okra-alternaria-leaf-spot`) in everyday QC Taglish matching `advisories.json` and `spec.md`.
  - Purge all legacy/archaic/jargon/parenthetical strings: `"High Separation (Malinaw)"` (use clean Taglish e.g. `"Malinaw ang Agwat"`), `"mapusyaw na abong gitna"`, `"(pycnidia)"`, `"(conidia)"`, `"(Batik sa Dahon)"`, `"(Pagkalanta ng Dahon)"`, `"Itim na Patse"`, `"basang-basa at maitim na patse"`, `"water-soaked spots"`, `"Maagang Salot"`, `"Bakteryal na Batik"`, `"Mataas na Pagkahiwalay"`, `"lunas"`. Keep English agronomic facts, Latin binomials, FPA active-ingredient allowlists, and `Advisory References` intact.
- **Packaged Public Sample Generator & Assets (`scripts/package_samples.py`, `web/public/samples/*.json`)**:
  - Update `scripts/package_samples.py` so it manages all 4 packaged samples (`tomato-bacterial-spot`, `tomato-septoria-leaf-spot`, `eggplant-phytophthora-blight`, `okra-alternaria-leaf-spot`) cleanly (preserving existing `web/public/samples/okra-alternaria-leaf-spot.jpg` and 16x16 `saliency_matrix` without requiring a deleted fixture image), rewrites all Filipino titles, vernacular names, descriptions, symptom profiles, remediation, and `delta_theta.tier_tagalog` into everyday QC Taglish, and regenerates `web/public/samples/manifest.json` + all 4 sample `.json` files.
  - Purge every legacy phrase (`"Bakteryal na Batik"`, `"Maagang Salot"`, `"Mataas na Pagkahiwalay"`, `"Batik sa Dahon"`, `"Lanta ng Dahon"`, `"Kuping Amag"`, `"Cercospora Patse"`) across `scripts/package_samples.py` and `web/public/samples/*.json`.
- **Cross-Layer Pytest Contract & Denylist Suites (`tests/test_i18n.py`, `tests/test_scoped_bilingual_localization.py`, `tests/test_web_pwa_arkui.py`)**:
  - `tests/test_i18n.py`: Align `test_i18n_required_navigation_keys` (lines 94–96) with committed `"Classes"` label from `62029b42`, and add `en !== fil` distinctness + banned-term denylist assertions for checked diagnostic keys.
  - `tests/test_scoped_bilingual_localization.py`: Add comprehensive automated denylist assertions blocking archaic/textbook phrasing (`Maagang Salot`, `Bakteryal na Batik`, `Pagkahiwalay`, `Nag-iinit`, `Salain`, `Kumpiyansa`, `maalinsangan`, `mahalumigmig`, `mapusyaw`, `tsokolateng batik`, `sisidlan ng binhi`, `kapaki-pakinabang na mikrobyo`, `pungusin`, `salot`, `magsagawa`, `Pakisuri`, `Lagda`), specialist jargon (`pycnidia`, `chlorotic halo`, `water-soaked lesions`), and cure-implying `"lunas"` outside the explicit disclaimer across `web/src/lib/i18n.ts`, `web/src/locales/fil.json`, `advisories.json`, `web/src/generated/corpus-advisories.json`, `web/src/lib/demo-samples.ts`, and `web/public/samples/*.json`.
  - `tests/test_web_pwa_arkui.py`: Align `test_demo_samples_descriptions_purge_latin_binomials` (`description_fil` expectations) with the updated QC Taglish `demo-samples.ts` copy, and reconcile the 6 pre-existing contract drift assertions (from `62029b42` & `c32f629f` at lines 1340, 1362, 1837, 1846, 1995, 2166) so `pytest tests/test_web_pwa_arkui.py` passes cleanly in the acceptance gate.

**Blocked by:** #01, #02

**Status:** ready-for-agent

- [ ] `web/src/lib/demo-samples.ts` rewritten in everyday QC Taglish with zero archaic/jargon/redundant-parenthetical strings or `"lunas"`
- [ ] `scripts/package_samples.py` updated to handle all 4 samples (preserving `okra-alternaria-leaf-spot.jpg` and `saliency_matrix`) and regenerated `web/public/samples/{manifest,tomato-bacterial-spot,tomato-septoria-leaf-spot,eggplant-phytophthora-blight,okra-alternaria-leaf-spot}.json`
- [ ] `tests/test_i18n.py` and `tests/test_scoped_bilingual_localization.py` enforce `en !== fil` distinctness and cross-layer denylist (blocking archaic terms, jargon, and `"lunas"` outside disclaimer) across dictionary, corpus, and sample assets
- [ ] `tests/test_web_pwa_arkui.py` aligned and `pytest tests/test_i18n.py tests/test_scoped_bilingual_localization.py tests/test_corpus.py tests/test_corpus_web_sync.py tests/test_web_pwa_arkui.py` passes cleanly
