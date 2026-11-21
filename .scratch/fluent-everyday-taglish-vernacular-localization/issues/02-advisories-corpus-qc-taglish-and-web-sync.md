<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Curated Advisory Corpus QC Taglish Overhaul, Fallbacks, and Web Sync -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-02 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 02: Curated Advisory Corpus QC Taglish Overhaul, Fallbacks, and Web Sync

**Parent:** [spec.md](../spec.md)

**Milestone:** M2 — Curated Corpus, Sync & Cloud Verifier

**What to build:**
- **Authoritative Corpus Rewrite (`advisories.json`)**:
  - Rewrite Filipino fields across all 24 `Diagnostic Classes` (`"0"`..`"23"`) and `"ood_recapture"`: `condition_fil`, `vernacular_name`, `clinical_description_fil`, all 5 `symptoms_fil` traits (`spot_diameter`, `chlorotic_halo`, `concentric_rings`, `sporulation`, `leaf_texture`), and all 3 `remediation_fil` tiers (`cultural`, `organic`, `chemical`).
  - Match the `spec.md` tone anchors in warm, direct everyday Metro Manila / Quezon City Taglish (`mo`/`ka` register, no `po` bloat, natural `i-`/`mag-` verbs, everyday terms like `spots`, `brown`, `gray`, `yellow`, `humid`, `airflow`, `drainage`, `crop rotation`, `tanim` instead of `pananim`).
  - Purge all banned archaic/textbook terms and jargon (`maalinsangan`, `mahalumigmig`, `mapusyaw`, `tsokolateng batik`, `sisidlan ng binhi`, `kapaki-pakinabang na mikrobyo`, `pungusin`, `salot`, `magsagawa`, `Maagang Salot`, `Bakteryal na Batik`, `pycnidia`, `chlorotic halo`, `water-soaked lesions`, `bacterial ooze`, `"lunas"`).
  - Drop redundant filler parentheticals on condition titles (e.g., drop `"(Batik sa Dahon)"` on Cercospora), retain short local parentheticals only when they genuinely aid recognition (`Aphids sa Talong (Kuto sa Halaman)`, `Powdery Mildew sa Talong (Puting Amag)`, `Leaf Curl Virus sa Okra (Kulot na Dahon)`), keep canonical titles compatible with `test_scoped_bilingual_localization.py` (`Aphids sa Talong`, `Flea Beetles sa Talong`, `Early Blight sa Kamatis`, `Late Blight sa Kamatis`, `Spider Mites sa Kamatis`, `Yellow Leaf Curl Virus sa Kamatis`), and simplify `ood_recapture` title (`condition_fil` / `vernacular_name`) to `"Hindi Ma-recognize ang Dahon"`.
  - **Strict Preservation Invariants**: Do NOT modify any English fields (`crop`, `condition`, `condition_en`, `scientific_name`, `clinical_description_en`, `symptoms_en`, `remediation`), `allowlist_reviewed`, `chemical_allowlist` (exact FPA active-ingredient names), `references`, `remediation_references`, `symptom_references`, `clinical_references`, `claim_references`, `reviewed_by`, or `reviewed_at`. Preserve exact semicolon-directive counts per tier (`len(en_dirs) == len(fil_dirs) == len(remediation_references[tier])`), capitalized segment starts, `NEGATIVE_GUIDANCE_TERMS` substrings (`"walang chemical..."`) on chemical-free classes, `SAFETY_REMINDER_TERMS` (`"label ng produkto"`, `"magtanong sa"`, `"tamang sukat"`) on chemical-bearing classes, and zero unreferenced numbers.
- **Python Fallbacks (`corpus.py`, `diagnostic_engine.py`)**:
  - Update `corpus.py` (`get_ood_taxonomy` fallback title `"Hindi Ma-recognize ang Dahon"`, plus audit `build_ood_fallback_advisory` / `get_grounding_payload` defaults).
  - Update `diagnostic_engine.py` cloud OOD fallback (`"Hindi Ma-recognize ang Dahon"`, replacing `"Hindi Makilalang Dahon o Bagay"`) and `Crop Mismatch Rejection` fallback (`"Hindi Tugma ang Tanim"`, replacing `"Hindi Tugmang Pananim (Crop Mismatch)"`).
- **Web Corpus Synchronization (`scripts/sync_web_corpus.py`)**:
  - Run `python scripts/sync_web_corpus.py` to deterministically regenerate `web/src/generated/corpus-taxonomy.json` and `web/src/generated/corpus-advisories.json`, and verify `python scripts/sync_web_corpus.py --check` passes bit-for-bit.
- **Corpus & Sync Tests (`tests/test_corpus.py`, `tests/test_corpus_web_sync.py`)**:
  - Replace `tests/test_corpus.py:697-706` (`test_advisories_fil_natural_conversational_and_explained_pathology`, which previously required `"water-soaked lesions"`, `"pycnidia"`, `"sisidlan ng binhi ng amag"`) with automated denylist assertions across all 24 classes + `ood_recapture` blocking all banned archaic/textbook terms, jargon, and `"lunas"`.
  - Confirm `tests/test_corpus.py` and `tests/test_corpus_web_sync.py` pass completely.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] All 24 classes + `ood_recapture` in `advisories.json` rewritten in everyday QC Taglish with zero banned terms, zero specialist jargon, zero `"lunas"`, and `"Hindi Ma-recognize ang Dahon"` for OOD
- [ ] All English fields, Latin binomials, FPA chemical allowlists, `Advisory References`, `claim_references`, `SAFETY_REMINDER_TERMS`, `NEGATIVE_GUIDANCE_TERMS`, and exact semicolon directive counts preserved 1:1
- [ ] `corpus.py` and `diagnostic_engine.py` OOD / Crop Mismatch Filipino fallbacks updated (`"Hindi Ma-recognize ang Dahon"`, `"Hindi Tugma ang Tanim"`)
- [ ] `python scripts/sync_web_corpus.py` executed to regenerate `web/src/generated/corpus-taxonomy.json` and `corpus-advisories.json`; `python scripts/sync_web_corpus.py --check` exits 0
- [ ] `tests/test_corpus.py` updated to enforce denylist instead of legacy jargon and `pytest tests/test_corpus.py tests/test_corpus_web_sync.py tests/test_advisory_validator.py tests/test_crop_mismatch_rejection.py` passes
