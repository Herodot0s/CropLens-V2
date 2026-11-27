<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Live File Search RAG and Grounded Per-Directive Philippine IPM Citations -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-live-file-search-rag-ipm-citations-20261127 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

## Problem Statement

CropLens V2 currently prohibits `gemini-3.5-flash-lite` from retrieving or citing live Philippine agricultural documents at scan time (`verifier.py` enforces `NO GENERATED CITATIONS` per ADR-0026 and ADR-0030). Instead, `Specimen Advisories` inherit class-level `Advisory References` from `advisories.json`, `PhasedRemediation` suppresses per-bullet citation markers (`directiveCitations: _directiveCitations` per ADR-0031), and `AdvisorySourcesSection` displays a permanent `"Pending review"` badge across all 24 `Diagnostic Classes` (`reviewed_by: null`). Because the model cannot consult the full text of official Philippine Department of Agriculture (DA), Fertilizer and Pesticide Authority (FPA), DOST-PCAARRD, and Philippine state university publications during advisory generation, Urban Farmers receive neither Perplexity-style live passage grounding nor per-action Philippine citations on Suggested IPM Actions (`Remediation Protocol`).

## Solution

Enable live full-text document retrieval via Gemini's built-in `file_search` tool (`google-genai 2.33.0`) on `gemini-3.5-flash-lite` against a persistent **Philippine Agricultural Document Store** (`GEMINI_FILE_SEARCH_STORE_ID`), paired with a strict 4-layer zero-hallucination guardrail, a reliability-first async advisory timeout budget inside Vercel Hobby's `60s` limit, and Perplexity-style per-action `[1]` `[2]` citation jumps with retrieved passage excerpts in `"Philippine Sources"`:

- **Philippine Document Ingestion (`scripts/sync_ph_file_search_store.py`)**: Download the 27 direct Philippine `*.gov.ph` / `*.edu.ph` PDFs and extension articles from `advisories.json` plus ingest the official FPA Registered Pesticides registry and any local official PDFs placed in a `data/ph_sources/` drop-in folder into a persistent Gemini File Search Store, tagging every document with `custom_metadata` (`ref_id`, `url`, `publisher`, `year`, `kind`, `crops`) while cleanly skipping non-downloadable print compendia (`DA-BAR/UPLB 2015`, `PhilRice 1999`).
- **Live `file_search` RAG & 4-Layer Zero-Hallucination Guardrail**: Update `verifier.py` (`SpecimenAdvisorySchema` with single-call paired bilingual directives `{ en, fil, source_ref_ids }`) and `advisory_validator.py` to execute live `file_search` retrieval with full reasoning retained (`DEFAULT_ADVISORY_TIMEOUT = 45.0s`), extract verified `grounding_metadata.grounding_chunks` (`text`, `page_number`, `custom_metadata`), and enforce:
  1. API-metadata cross-check (strip any `source_ref_id` not present in actual `grounding_chunks` returned by Gemini for that request).
  2. Strict Philippine institutional authority lock (`*.gov.ph` / `*.edu.ph` / verified ingested Philippine documents).
  3. Mandatory FPA chemical active-ingredient allowlist, numeric dose stripping, and product-label / municipal-agriculturist guidance.
  4. Safe per-tier or whole-advisory fail-open to `Curated Advisory Corpus` (`advisories.json`) directives and references whenever the store is unconfigured, retrieval times out, or 0 API-verified citations remain.
- **Reliability-First Decoupled Async Pipeline**: Keep `/api/scan` visual diagnosis and borderline `Confidence-Gated Cascade` verification fast and tool-free (`15s` borderline budget), persist `advisorySource = "pending"` for all signed-in non-OOD scans (including borderline scans), and run live `file_search` RAG exclusively in `POST /api/scan/[id]/advisory` with `AbortSignal.timeout(50000)` (`50s` inside Vercel Hobby's `maxDuration = 60` per ADR-0033).
- **Perplexity-Style Farmer UX & Retiring `"Pending review"`**: Across all four `PhasedRemediation` surfaces (`/scan`, `/history`, `Diagnostic Summary Card`, `/classes`), render compact clickable **`[1]` `[2]`** badges on each cited IPM action bullet that expand, scroll to, and briefly highlight entry `#1` inside the renamed **`"Philippine Sources"`** (`"Mga Sanggunian"` in FIL) section. Render verified retrieved passage excerpts and page numbers on live `Specimen Advisories`, remove the `"Pending review"` / `"Reviewed"` UI badge and review-status copy in favor of an honest Philippine institutional attribution line (never implying human or AI sign-off), keep optional nullable `reviewed_by` / `reviewed_at` metadata untouched in `advisories.json`, leave `/admin` `Admin Review` workflows untouched, and omit per-bullet `[1]` badges on legacy persisted Supabase `Specimen Advisory` rows lacking per-directive `remediation_references` (ADR-0032).

## User Stories

1. As an `Urban Farmer`, I want every Suggested IPM Action generated for my scanned leaf to cite the specific official Philippine source (`[1]`, `[2]`) retrieved from real DA, FPA, DOST-PCAARRD, and state university documents, so that I can trust where each recommendation comes from without AI-invented links.
2. As an `Urban Farmer` on mobile or desktop, I want tapping a compact `[1]` badge on an IPM action across `/scan`, `/history`, `Diagnostic Summary Card`, or `/classes` to open and highlight source `#1` in `"Philippine Sources"` (showing the retrieved passage excerpt and page number on live scans), so that I can verify the exact Philippine guidance before opening a large PDF.
3. As an `Urban Farmer` viewing `"Philippine Sources"`, I want clear institutional attribution without a confusing `"Pending review"` badge across every condition, while never falsely claiming human agronomist sign-off.
4. As an `Urban Farmer` inspecting older saved scans in `/history`, I want legacy persisted `Specimen Advisories` without per-directive citations to keep displaying cleanly without misleading per-bullet numbers.
5. As a system maintainer, I want an automated sync script and a 4-layer validator so that unretrieved citations, foreign sources, unlisted agrochemicals, and numeric doses are deterministically blocked and fail open safely to the `Curated Advisory Corpus`.

## Implementation Decisions

- **Governing Architecture Decision**: Recorded in [ADR-0035](../../docs/adr/0035-live-file-search-rag-ipm-citations.md) (amending ADRs `0026`, `0030`, `0031`, and `0033`, while preserving ADRs `0032` and `0034`) and `GLOSSARY.md` (`Remediation Protocol`, `Curated Advisory Corpus`, `Advisory Reference`, `Philippine Agricultural Document Store`, `Specimen Advisory`).
- **Scope Boundary**: Live `file_search` citation binding applies strictly to Suggested IPM Actions (`Remediation Protocol`). `clinical_description` and `Botanical Physical Symptom Profile` continue using their existing curated class references.
- **Document Store Ingestion**: `scripts/sync_ph_file_search_store.py` downloads the 27 direct Philippine URLs (`*.gov.ph` / `*.edu.ph`) and reads `data/ph_sources/` (for the FPA Registered Pesticides PDF/CSV and optional local official documents), tagging each uploaded document with `custom_metadata` (`ref_id`, `url`, `publisher`, `year`, `kind`, `crops`), skipping `da-bar-uplb-pests-diseases-2015` and `philrice-tangonan-host-index-1999`, and printing `GEMINI_FILE_SEARCH_STORE_ID`.
- **Single-Call Paired Bilingual Schema**: `SpecimenAdvisorySchema` uses paired remediation directive objects (`{ en, fil, source_ref_ids }`) per tier (`cultural`, `organic`, `chemical`) so `EN` and `FIL` stay 100% citation-aligned; `advisory_validator.py` hydrates backward-compatible `en.remediation`, `fil.remediation`, `remediation_references`, and `retrieved_citations` (`ref_id`, `excerpt`, `page_number`, `title`, `publisher`, `year`, `url`, `kind`).
- **4-Layer Zero-Hallucination Guardrail**: Every `source_ref_id` must match an actual retrieved `grounding_chunk` from `candidate.grounding_metadata` and pass the Philippine institutional domain lock (`*.gov.ph` / `*.edu.ph` / verified ingested PH document). Directives left with zero verified `source_ref_ids` are dropped, and any tier emptied (or failing FPA allowlist / unreviewed chemical checks) falls back cleanly to that tier's curated `advisories.json` directives and `remediation_references`.
- **Reliability-First Timeout & Pipeline Decoupling**: Visual diagnosis/verification remains tool-free in `/api/scan` (`15s` borderline budget). Signed-in non-OOD scans (including borderline scans) resolve `advisory_source = "pending"` during `/api/scan` and invoke `POST /api/scan/[id]/advisory`, which enforces `AbortSignal.timeout(50000)` inside `maxDuration = 60` and calls FastAPI with `DEFAULT_ADVISORY_TIMEOUT = 45.0s` (full Gemini reasoning enabled).
- **UI & Legacy Compatibility**: `PhasedRemediation` renders compact `[1]` `[2]` buttons/superscripts that jump to `"Philippine Sources"` (`"Mga Sanggunian"` in FIL) scoped to the active container (live panel, history dialog, summary card dialog, or class detail modal). `AdvisorySourcesSection` drops `"Pending review"` / `"Reviewed"` badges and review-status lines while leaving `reviewed_by` / `reviewed_at` nullable in `advisories.json` and leaving `/admin` `Admin Review` untouched.

## Testing Decisions

- **Document Ingestion Seam**: Mock `google.genai` File Search store APIs and HTTP downloads to test `scripts/sync_ph_file_search_store.py` (27 direct URL handling, `data/ph_sources/` FPA/local ingestion, `custom_metadata` attachment, print compendium skipping, idempotent store sync).
- **Verifier & 4-Layer Validator Seam**: Test `verifier.py` and `advisory_validator.py` with mocked `google-genai` responses containing `grounding_metadata.grounding_chunks`, asserting stripping of unretrieved `source_ref_ids`, stripping of non-Philippine domains, mandatory FPA chemical allowlist and dose stripping, per-tier corpus fallback when citations are stripped, `45.0s` advisory timeout configuration, and `retrieved_citations` excerpt/page hydration.
- **Async Pipeline & BFF Seam**: Test `diagnostic_engine.py`, `server.py`, and `web/src/app/api/scan/**/route.ts` to verify borderline signed-in scans return `advisory_source = "pending"` without running `file_search` synchronously, and `/api/scan/[id]/advisory` uses the `50s` timeout and persists `specimen_advisory` with per-directive `remediation_references` and `retrieved_citations`.
- **Rendered UI & i18n Seam**: Vitest SSR/component tests verifying `[1]` `[2]` badges across all 4 `PhasedRemediation` surfaces, jump-target IDs and `"Philippine Sources"` / `"Mga Sanggunian"` rendering, absence of `"Pending review"` / `"Reviewed"` badges, retrieved passage excerpt & page display, omission of per-bullet badges on legacy un-bound `Specimen Advisories`, `i18n:verify` parity (`en.json`/`fil.json`), `tsc --noEmit`, and `next build`.
- **Live End-to-End Smoke Verification**: Execute a live `gemini-3.5-flash-lite` + `file_search` evaluation against the populated Philippine File Search Store verifying real retrieved Philippine citations, excerpts, and zero hallucinated sources.

## Out of Scope

- Replacing or altering `/admin` scan `Admin Review` workflows (`AdminScanReview`, `/admin/scans`, `/admin/surveillance`, `/admin/audit`).
- Running `google_search` open-web grounding or per-scan `url_context` HTTP fetches against live `.gov.ph` pages.
- Retroactively migrating or mutating legacy immutable `DiagnosticScan` rows already persisted in Supabase (ADR-0032).
- Asking `gemini-3.5-flash-lite` to cite sources for `clinical_description` or `Botanical Physical Symptom Profile`.

## Further Notes

- Governing ADRs: `docs/adr/0035-live-file-search-rag-ipm-citations.md`, amending ADRs `0026`, `0030`, `0031`, and `0033`, and preserving ADRs `0032` and `0034`.
- Installed SDK verified in repo environment: `google-genai 2.33.0` (`types.FileSearch`, `types.GroundingChunkRetrievedContext` with `text`, `page_number`, `title`, `uri`, `custom_metadata`).
- Curated reference inventory in `advisories.json`: 30 unique Philippine sources (`27` direct `.gov.ph`/`.edu.ph` PDFs or articles, `1` FPA reports index page, `2` print compendia).
