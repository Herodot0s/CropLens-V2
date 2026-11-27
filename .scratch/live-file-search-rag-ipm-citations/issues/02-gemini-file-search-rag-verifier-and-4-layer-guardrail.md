<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Enable Gemini File Search RAG and 4-Layer Zero-Hallucination Citation Guardrail -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: live-file-search-rag-ipm-citations/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: live-file-search-rag-ticket-02 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

# 02: Enable Gemini File Search RAG and 4-Layer Zero-Hallucination Citation Guardrail

**Parent:** [spec.md](../spec.md)

**What to build:** Upgrade `verifier.py`, `advisory_validator.py`, and `corpus.py` so `gemini-3.5-flash-lite` runs live `file_search` RAG during `Specimen Advisory` generation (`generate_advisory=True`) and every Suggested IPM Action (`Remediation Protocol`) is bound strictly to API-verified Philippine sources with zero hallucinations:
- Update `verifier.py` to accept `file_search_store_name` (from `GEMINI_FILE_SEARCH_STORE_ID` env or constructor), raise `DEFAULT_ADVISORY_TIMEOUT` to `45.0s`, attach `types.Tool(file_search=types.FileSearch(file_search_store_names=[...]))` (with crop-aware `metadata_filter` when applicable) on `generate_advisory=True` calls, and preserve full Gemini reasoning (no `thinking_budget=0` shortcut).
- Update `SpecimenAdvisorySchema` in `verifier.py` so `Remediation Protocol` directives are generated as single-call paired bilingual entries (`{ en, fil, source_ref_ids }`) per tier (`cultural`, `organic`, `chemical`), keeping `EN` and `FIL` 100% citation-aligned and scoped strictly to Suggested IPM Actions (leaving `clinical_description` and `Botanical Physical Symptom Profile` on their existing curated class references).
- Parse `candidate.grounding_metadata.grounding_chunks` (`retrieved_context.text`, `page_number`, `title`, `uri`, `custom_metadata`) returned by the Gemini API into a structured retrieved-source map passed alongside `specimen_advisory`.
- Enforce the **4-layer zero-hallucination guardrail** in `advisory_validator.py`:
  1. **API-Metadata Cross-Check**: Verify every `source_ref_id` against the actual `grounding_chunks` returned by Gemini for that request, stripping any unretrieved `source_ref_id` and recording violations in `validator_removed_count`.
  2. **Philippine Institutional Lock**: Reject any source not backed by `*.gov.ph`, `*.edu.ph`, or a verified ingested Philippine document in `advisories.json`.
  3. **FPA Chemical Allowlist & Dose Stripping**: Strip all numeric dosages/rates across all tiers, validate chemical active ingredients against `chemical_allowlist` (and `allowlist_reviewed`), and enforce product-label / municipal-agriculturist guidance.
  4. **Per-Tier & Whole-Advisory Fail-Open**: Drop any directive left with zero API-verified Philippine `source_ref_ids`; if a tier ends up empty (or if `GEMINI_FILE_SEARCH_STORE_ID` is unconfigured / `file_search` fails / times out), fall back cleanly to that tier's (or class's) curated `advisories.json` directives and `remediation_references`.
- Hydrate validated `specimen_advisory` payloads with backward-compatible `en.remediation` (`string[]`), `fil.remediation` (`string[]`), aligned `remediation_references` (`{ cultural: string[][], organic: string[][], chemical: string[][] }`), and `retrieved_citations` (verified excerpt, `page_number`, `ref_id`, `title`, `publisher`, `year`, `url`, `kind`).

**Blocked by:** [01-ph-document-store-sync-and-corpus-metadata.md](01-ph-document-store-sync-and-corpus-metadata.md)

**Status:** done

- [x] `GeminiVisionVerifier` attaches `types.FileSearch` on `generate_advisory=True` when `GEMINI_FILE_SEARCH_STORE_ID` is configured, uses `DEFAULT_ADVISORY_TIMEOUT = 45.0s`, and retains full reasoning
- [x] `SpecimenAdvisorySchema` emits paired bilingual IPM directives `{ en, fil, source_ref_ids }` scoped strictly to `Remediation Protocol`
- [x] `verifier.py` extracts API-returned `grounding_metadata.grounding_chunks` (`text` excerpt, `page_number`, `custom_metadata`) without trusting freehand model URLs
- [x] `advisory_validator.py` enforces all 4 guardrail layers (API `grounding_chunks` cross-check, Philippine domain lock, FPA allowlist + dose stripping, and curated corpus fail-open)
- [x] Hydrated `specimen_advisory` includes aligned `en.remediation`, `fil.remediation`, `remediation_references`, and `retrieved_citations` excerpts/page numbers
- [x] Pytest contract suites (`tests/test_verifier.py`, `tests/test_advisory_validator.py`, `tests/test_corpus.py`) verify all pass and failure modes

## Comments

- Implemented on `feature/live-file-search-rag-ipm-citations` (`461d6c5c`, Phase 1 AIP-160 `crops:"<Crop>"` `file_search` + Phase 2 `UnifiedAssessmentSchema` synthesis in `b8ac5967`, deduplicated in `513c78c4`). Verified across `test_verifier.py`, `test_advisory_validator.py`, and `test_corpus.py`.
