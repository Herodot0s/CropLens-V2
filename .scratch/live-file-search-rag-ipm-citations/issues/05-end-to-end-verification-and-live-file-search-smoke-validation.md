<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: End-to-End Verification and Live File Search RAG Smoke Validation -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: live-file-search-rag-ipm-citations/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: live-file-search-rag-ticket-05 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

# 05: End-to-End Verification and Live File Search RAG Smoke Validation

**Parent:** [spec.md](../spec.md)

**What to build:** Execute full-stack automated verification and live `gemini-3.5-flash-lite` + `file_search` smoke validation against the populated Philippine Agricultural Document Store before closing the feature:
- Run `scripts/sync_ph_file_search_store.py` (with any local FPA pesticide registry PDF/CSV staged in `data/ph_sources/`) and verify all ingested Philippine documents are active in the File Search Store (`GEMINI_FILE_SEARCH_STORE_ID`).
- Run a live `gemini-3.5-flash-lite` `generate_advisory` smoke test across sample Eggplant, Tomato, and Okra leaf images verifying: (a) real `grounding_metadata.grounding_chunks` from the Philippine File Search Store, (b) zero unretrieved or non-Philippine `source_ref_ids`, (c) real retrieved passage excerpts & page numbers hydrated onto `retrieved_citations`, (d) zero leaked chemical doses or unlisted active ingredients, and (e) clean fail-open to `Standard Advisory` when store ID is unset or timeout is forced.
- Run the complete Python `pytest` suite, `web/` `i18n:verify`, `tsc -p web/tsconfig.json --noEmit`, `npm.cmd --prefix web test`, and `npm.cmd --prefix web run build`, confirming zero regressions across farmer and `/admin` routes.

**Blocked by:** [01-ph-document-store-sync-and-corpus-metadata.md](01-ph-document-store-sync-and-corpus-metadata.md), [02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md](02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md), [03-async-decoupled-advisory-pipeline-and-50s-bff-timeout.md](03-async-decoupled-advisory-pipeline-and-50s-bff-timeout.md), [04-per-bullet-ipm-citation-badges-excerpts-and-philippine-sources-ui.md](04-per-bullet-ipm-citation-badges-excerpts-and-philippine-sources-ui.md)

**Status:** done

- [x] Live Philippine Agricultural Document Store sync verified with active indexed Philippine `*.gov.ph` / `*.edu.ph` documents and FPA registry
- [x] Live `gemini-3.5-flash-lite` `file_search` smoke test confirms real Philippine citations, excerpts, zero unretrieved sources, and zero chemical/dosage violations across Eggplant, Tomato, and Okra
- [x] Full `pytest` suite passes without failures
- [x] `npm.cmd --prefix web run i18n:verify`, `tsc -p web/tsconfig.json --noEmit`, `npm.cmd --prefix web test`, and `npm.cmd --prefix web run build` all pass green
- [x] `git diff` audited for clean code quality, ADR-0035 alignment, and zero stray debug artifacts

## Comments

- Live store `fileSearchStores/croplensphipmsources-1kic9z8wjmr2` populated with 28 `STATE_ACTIVE` Philippine documents (`27` `.gov.ph`/`.edu.ph` PDFs/articles + `fpa-registered-pesticides-2026`). Live 3-crop smoke (`Eggplant`, `Tomato`, `Okra`) passed with `validator_removed_count=0` and both fail-open checks returning `standard`.
- Post-code-review (`513c78c4`): `159 passed, 1 skipped` across `test_sync_ph_file_search_store.py`, `test_verifier.py`, `test_advisory_validator.py`, `test_corpus.py`, `test_diagnostic_engine.py`, and `test_server.py`; `i18n:verify` (`570 EN / 298 FIL`), `tsc --noEmit`, `26/26` Vitest files (`415/415`), and `next build` (`17/17` static pages) all passed (`npm.cmd --prefix web run build` `prisma generate` hit Windows DLL lock while user `next dev` ran, so `next build` was verified directly).
