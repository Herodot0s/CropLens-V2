<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Generate Checked-In Client Taxonomy and Server Standard Advisory Web Artifacts with Drift Gate -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: unify-curated-advisory-corpus-and-sanitizer/spec.md -->
<!-- DSH-CREATED: 2026-11-17T16:38:00.000Z -->

# 02: Generate Checked-In Client Taxonomy and Server Standard Advisory Web Artifacts with Drift Gate

**Parent:** [spec.md](../spec.md)

**What to build:** Introduce a deterministic Python synchronization script (`scripts/sync_web_corpus.py`) that compiles `advisories.json` through `AdvisoryCorpus` (`corpus.py`) into two checked-in JSON artifacts under `web/src/generated/`: a lightweight client-safe taxonomy artifact (`corpus-taxonomy.json`) and a server-only pre-built `Standard Advisory` + `Diagnostic Class Catalog` artifact (`corpus-advisories.json`), plus an automated Pytest drift check ensuring checked-in artifacts always match the corpus.

**Blocked by:** 01: Unify Python Corpus Lookup, Crop Normalization, and Four-Pattern Dose Sanitization

**Status:** resolved (`feature/unify-curated-advisory-corpus-and-sanitizer` @ `5d30b31a`)

- [x] `scripts/sync_web_corpus.py` deterministically emits `web/src/generated/corpus-taxonomy.json` and `web/src/generated/corpus-advisories.json` from `advisories.json` via `corpus.py`
- [x] Client-safe taxonomy artifact contains canonical crops and bilingual `cropAliases` (including `auto`/`awtomatiko` handling), all 24 `Diagnostic Class` descriptors keyed by `(crop, condition)` (`classId`, `slug`, `crop`, `crop_fil`, `condition`, `condition_en`, `condition_fil`, `vernacular_name`, `scientific_name`, `category`, `isHealthy`), `legacyHealthyAliases` (`"Fresh Healthy Leaf"`, `"Fresh Tomato Leaf"`), and `oodRecapture` taxonomy metadata without bundling remediation or reference arrays
- [x] Server-only advisory artifact contains pre-built bilingual `Standard Advisory` payloads (four-pattern dose-stripped and directive-split by Python), full `Diagnostic Class Catalog` entries (`chemical_allowlist`, `allowlist_reviewed`, `references`, `remediation_references`, `symptom_references`, `clinical_references`, `claim_references`, review metadata), and the pre-built `ood_recapture` fallback advisory
- [x] Checked-in JSON artifacts under `web/src/generated/` are committed and reproducible
- [x] Pytest drift test verifies re-running the generator produces identical output to the checked-in client taxonomy and server advisory JSON files
