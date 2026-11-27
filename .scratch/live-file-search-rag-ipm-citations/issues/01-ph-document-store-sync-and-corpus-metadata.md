<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Build Philippine Agricultural Document Store Sync Script and Metadata Registry -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: live-file-search-rag-ipm-citations/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: live-file-search-rag-ticket-01 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

# 01: Build Philippine Agricultural Document Store Sync Script and Metadata Registry

**Parent:** [spec.md](../spec.md)

**What to build:** Create a repeatable ingestion pipeline (`scripts/sync_ph_file_search_store.py`) and local drop-in staging convention (`data/ph_sources/`) that populates and maintains the persistent Gemini **Philippine Agricultural Document Store** (`GEMINI_FILE_SEARCH_STORE_ID`) from verified Philippine institutional sources in `advisories.json`:
- Parse all 30 unique `Advisory Reference` entries from `advisories.json` and classify them deterministically into: (a) the 27 direct `*.gov.ph` / `*.edu.ph` PDFs and articles for automated download/extraction, (b) `fpa-registered-pesticides-2026` plus any local official PDFs/CSVs dropped into `data/ph_sources/` (with clear operator instructions if the FPA list file is not yet downloaded locally), and (c) non-downloadable print compendia (`da-bar-uplb-pests-diseases-2015`, `philrice-tangonan-host-index-1999`) skipped cleanly without scraping generic homepages unless a local PDF is supplied in `data/ph_sources/`.
- Convert/normalize HTML articles into clean text/markdown documents and preserve direct PDFs, ensuring every uploaded document embeds a canonical header and Gemini `custom_metadata` (`ref_id`, `url`, `publisher`, `year`, `kind`, `crops`) so `file_search` retrieval returns traceable `ref_id` provenance and supports crop-level `metadata_filter`.
- Support `--dry-run`, `--store-name`, `--force-reupload`, and idempotent store lookup/creation, printing `GEMINI_FILE_SEARCH_STORE_ID=<store_name>` for `.env` configuration.
- Keep raw downloaded `.pdf` / `.html` cache files gitignored (e.g., under `data/ph_sources/` or `.cache/`) while documenting the drop-in workflow clearly and adding thorough Pytest unit tests with mocked HTTP and `google.genai` File Search Store clients.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `scripts/sync_ph_file_search_store.py` extracts all unique Philippine sources from `advisories.json` with their associated crop tags (`Eggplant`, `Okra`, `Tomato`)
- [x] Automated downloader fetches direct `*.gov.ph` / `*.edu.ph` PDFs and extracts clean readable text from HTML articles while cleanly skipping generic print compendium homepages (`DA-BAR/UPLB 2015`, `PhilRice 1999`)
- [x] `data/ph_sources/` drop-in folder supports FPA Registered Pesticides files and optional local official Philippine PDFs mapped to `ref_id` metadata
- [x] Every uploaded File Search Store file carries `custom_metadata` (`ref_id`, `url`, `publisher`, `year`, `kind`, `crops`) and polls indexing completion cleanly
- [x] Dry-run mode, idempotent re-sync behavior, and `.gitignore` coverage prevent duplicate uploads or committing large binary PDFs
- [x] Unit tests with mocked HTTP and `google.genai` File Search clients pass cleanly

## Comments

- Implemented on `feature/live-file-search-rag-ipm-citations` (`e463ace7`, refactored in `513c78c4`). Live sync populated `fileSearchStores/croplensphipmsources-1kic9z8wjmr2` with 28 `STATE_ACTIVE` documents (27 direct `.gov.ph`/`.edu.ph` PDFs/articles + FPA Registered Pesticides `.xlsx` registry); 15/15 unit tests pass in `tests/test_sync_ph_file_search_store.py`.
