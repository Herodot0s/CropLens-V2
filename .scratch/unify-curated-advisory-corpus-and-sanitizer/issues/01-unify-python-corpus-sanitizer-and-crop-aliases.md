<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Unify Python Corpus Lookup, Crop Normalization, and Four-Pattern Dose Sanitization -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: unify-curated-advisory-corpus-and-sanitizer/spec.md -->
<!-- DSH-CREATED: 2026-11-17T16:38:00.000Z -->

# 01: Unify Python Corpus Lookup, Crop Normalization, and Four-Pattern Dose Sanitization

**Parent:** [spec.md](../spec.md)

**What to build:** Consolidate the four-pattern bilingual dose stripper (`DOSE_PATTERNS`, `strip_dose_from_text`), canonical crop-alias dictionary (`CROP_ALIASES` and `normalize_crop_name(crop, strict=False)`), and canonical etiology/healthy helpers inside the Python `Curated Advisory Corpus` module (`corpus.py`). Preserve compatibility re-exports (`DOSE_PATTERNS`, `strip_dose_from_text`) in the post-generation advisory validator (`advisory_validator.py`), delete `FoliarDiagnosticEngine._find_advisory` in `diagnostic_engine.py` in favor of `AdvisoryCorpus.find_entry`, and update FastAPI intake validation (`server.py`) to call `normalize_crop_name(..., strict=True)`.

**Blocked by:** None (can start immediately)

**Status:** resolved (`feature/unify-curated-advisory-corpus-and-sanitizer` @ `f7ece02c`, refined @ `8883ca02`)

- [x] Four-pattern bilingual `DOSE_PATTERNS` and `strip_dose_from_text` live in `corpus.py`; `split_remediation_directives` uses `strip_dose_from_text` instead of the legacy single-pattern `DOSE_PATTERN` / `strip_dose_expressions`, enforcing identical sanitization across `Standard Advisory` and `Specimen Advisory` paths
- [x] `advisory_validator.py` imports and re-exports `DOSE_PATTERNS` and `strip_dose_from_text` from `corpus.py` without breaking existing validator callers or tests
- [x] `corpus.py` defines canonical `CROP_ALIASES` (`tomato`/`kamatis`, `eggplant`/`talong`, `okra`), auto aliases (`""`, `"auto"`, `"none"`, `"awtomatiko"`), and `normalize_crop_name(crop, strict=False)` raising `ValueError` on unsupported non-empty non-auto crops when `strict=True`
- [x] `corpus.py` provides canonical `Etiology Category` resolution and `LEGACY_HEALTHY_ALIASES` (`"Fresh Healthy Leaf"`, `"Fresh Tomato Leaf"`) alongside `is_healthy_condition`
- [x] `diagnostic_engine.py` deletes `_find_advisory`, delegates `(crop, condition)` advisory lookup to `AdvisoryCorpus.find_entry` (preserving safe fallback for unknown entries), and delegates `FoliarDiagnosticEngine.normalize_crop_name` to `corpus.normalize_crop_name`
- [x] `server.py` uses `normalize_crop_name(raw_crop, strict=True)` so invalid crops still return HTTP 422 without duplicating alias maps
- [x] Pytest suites (`test_corpus.py`, `test_advisory_validator.py`, `test_diagnostic_engine.py`, `test_crop_mismatch_rejection.py`, `test_server.py`) pass
