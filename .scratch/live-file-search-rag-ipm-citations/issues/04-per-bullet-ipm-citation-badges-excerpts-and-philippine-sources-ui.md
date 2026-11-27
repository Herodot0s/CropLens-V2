<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Render Per-Bullet IPM Citations, Excerpts, and Philippine Sources UI -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: live-file-search-rag-ipm-citations/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: live-file-search-rag-ticket-04 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

# 04: Render Per-Bullet IPM Citations, Excerpts, and Philippine Sources UI

**Parent:** [spec.md](../spec.md)

**What to build:** Update the frontend advisory resolver, `PhasedRemediation`, `AdvisorySourcesSection`, and bilingual `i18n` dictionaries (`EN`/`FIL`) across all four `PhasedRemediation` surfaces (`/scan`, `/history`, `Diagnostic Summary Card`, `/classes`) to surface exact per-action Philippine citations, retrieved passage excerpts, and clean `"Philippine Sources"` attribution without `"Pending review"`:
- Update `web/src/lib/advisory.ts`:
  - Merge/resolve `specimenAdvisory.remediation_references` and `specimenAdvisory.retrieved_citations` alongside the class `Standard Advisory` `references` so every retrieved/cited Philippine source gets a deterministic 1-based index and carries its verified `excerpt` and `pageNumber` (when present).
  - For **new** `Specimen Advisories` (with per-directive `specimenAdvisory.remediation_references`) and all `Standard Advisories`, populate exact per-bullet `directiveCitations`. For **legacy persisted** Supabase `Specimen Advisory` rows lacking per-directive `remediation_references` (ADR-0032), return empty `directiveCitations` arrays so no false tier-union `[1]` badges are shown on old free-written bullets.
- Update `web/src/components/phased-remediation.tsx`:
  - Render compact clickable **`[1]` `[2]`** footnote badges at the end of each cited IPM action bullet across all 4 surfaces (`/scan`, `/history` inspection modal, `Diagnostic Summary Card` modal/print, and `/classes` `Diagnostic Class Catalog`), with accessible `aria-label` and `title` tooltips.
  - On tap/click, locate the matching `AdvisorySourcesSection` inside the same active view/dialog container, expand its `<details>` if collapsed, smoothly scroll to the `#source-item-<id>` row, and briefly highlight it (while in print/static `Diagnostic Summary Card`, `[1]` cleanly cross-references `1.` directly below).
- Update `web/src/components/advisory-sources-section.tsx` and `web/src/lib/i18n.ts` / `en.json` / `fil.json`:
  - Rename `"Sources & Review"` → **`"Philippine Sources"`** (`"Mga Sanggunian"` in `FIL`).
  - Remove the `"Pending review"` / `"Reviewed"` badge and `"Compiled by the CropLens team — pending agronomist review"` status line, replacing them with an honest Philippine institutional attribution line (e.g., grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications, never implying human agronomist or AI sign-off). Keep optional `reviewed_by` / `reviewed_at` corpus fields untouched and leave `/admin` `Admin Review` workflows completely untouched.
  - Render each source's verified retrieved passage excerpt and page number (when supplied by `file_search` on live `Specimen Advisories`) cleanly in both collapsible mobile drawers and static/print `Diagnostic Summary Cards`.
  - Maintain strict `EN`/`FIL` dictionary parity (`verify-i18n.js`) and everyday Quezon City Taglish compliance.

**Blocked by:** [02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md](02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md), [03-async-decoupled-advisory-pipeline-and-50s-bff-timeout.md](03-async-decoupled-advisory-pipeline-and-50s-bff-timeout.md)

**Status:** done

- [x] `advisory.ts` resolves per-bullet `directiveCitations` and retrieved excerpts/page numbers on new `Specimen Advisories` and `Standard Advisories`, while omitting per-bullet badges on legacy un-bound `Specimen Advisories`
- [x] `PhasedRemediation` renders compact clickable `[1]` `[2]` footnote badges across `/scan`, `/history`, `Diagnostic Summary Card`, and `/classes` that expand, scroll to, and highlight the matching source in `"Philippine Sources"`
- [x] `AdvisorySourcesSection` is renamed to `"Philippine Sources"` / `"Mga Sanggunian"`, removes `"Pending review"` / `"Reviewed"` UI badges and review-status copy, shows honest Philippine institutional attribution, and renders retrieved passage excerpts + page numbers cleanly
- [x] `en.json`, `fil.json`, and `i18n.ts` pass `npm.cmd --prefix web run i18n:verify` in natural QC Taglish with zero `/admin` `Admin Review` regressions
- [x] Vitest tests (`phased-remediation.test.tsx`, `sources-review.test.tsx`, `diagnostic-summary-card.test.tsx`, `scan-results-layout.test.tsx`, `classes-catalog.test.tsx`, `history-*.test.tsx`) updated and passing

## Comments

- Implemented on `feature/live-file-search-rag-ipm-citations` (`256a4bfb`, `DESIGN.md` 12px/48px/flat-plate polish and `#source-item-<id>` anchors in `513c78c4`). Verified across all 26 Vitest files (`415/415`), `i18n:verify` (`570 EN / 298 FIL`), `tsc --noEmit`, and `next build` (`17/17` static pages).
