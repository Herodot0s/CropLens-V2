<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Aligned Revision V2 Surgical Prose Alignment, Plain-Language De-Jargon Pass, and Heading/Appendix Numbering -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: ipt2-aligned-revision-v2-alignment/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: ipt2-alignment-ticket-05 -->
<!-- DSH-CREATED: 2026-11-26T03:32:00.000Z -->

# 05: Aligned Revision V2 Surgical Prose Alignment, Plain-Language De-Jargon Pass & Heading/Appendix Numbering

**Parent:** [spec.md](../spec.md)

**What to build:** Perform direct surgical text, table, and heading updates inside the live Google Doc tab **Aligned Revision V2** — strictly preserving the existing cover page, margins, typography, section structure, and existing architecture/ERD/Relational diagram graphics — under academic-overview plain-language tolerance:
- **Metrics, Captions & Guardrail Parity**:
  - Update Section 5.1 cascade & `Specimen Advisory` telemetry to match Ticket `03`'s live `gemini-3.5-flash-lite` run on the `99.21%` Colab L4 `Inference Artifact`.
  - Align all Section 4 and Section 5 figure captions (including Desktop + Mobile composite descriptions for `4.1`, `4.3`, `4.4`, `4.5`, `4.9` and exact observed scores) to Ticket `04`'s verified capture manifest.
  - Standardize `Out-of-Distribution Rejection` documentation consistently on Tier-2 `Cloud Diagnostic Verifier` confirmation across TC-01, Section 5 walkthrough, Body Fig 11, and Appendix B.10 (explaining Tier-1 `< 0.25` fast local reject vs Tier-2 `0.25–0.50` cloud confirmation plainly).
- **Factual Fixes & Plain-Language De-Jargon Pass**:
  - Clarify accompanying explanations around the preserved architecture, Physical ERD, and Relational Model diagrams without touching the diagram images themselves.
  - Fix every verified discrepancy concisely without adding low-level engineering trivia: clarify Module 3 (`POST /api/scan/[id]/advisory` uses `30s` BFF / `15s` Gemini timeout without cascade override authority, whereas borderline overrides run during initial scan prediction); state database-level scan immutability accurately (protecting records against edits while allowing user soft-archiving); explain cleanly that Supabase PostgreSQL 17 originated from the SQL schema bootstrap script with incremental Prisma updates; update TC-07 blocklist count (`78`), TC-10 (`fullName` profile edit vs read-only crop summary), TC-12 (remove misplaced `409` and document `Outbreak Signal` rules accurately), `/history` crop-only filtering, UI-enforced crop selection with `'auto'` API compatibility, exact rendered 5-trait `Botanical Physical Symptom Profile` labels, single-view held-out evaluation vs serving-time 3-view `Diagnostic Views`, GPU-accelerated PyTorch inference vs CPU compiled execution, single-sample offline fallback, clean major/minor stack labels (`Next.js 14`, `TypeScript 5`, `Prisma 5`, `PostgreSQL 17`, `Node.js 22`), full `Cercospora malayensis` spelling, and removal of Section 1's contradictory offline critique.
  - Lightly simplify dense technical prose across Overview, Proposed System, Database Deployment, Detailed Design, and ML Results so a non-technical IT professor can read every concept effortlessly.
- **Heading Styles, TOC & 1:1 Sequential Appendix Numbering**:
  - Strip `HEADING_1` from cover authors and date; restore proper heading styles on `1.1–1.3`, `3.2–3.4`, and `4. Prototype`; remove reset `1.` section prefixes and leading tabs/spaces so the Table of Contents updates cleanly.
  - Number all 12 body tables sequentially (`Table 1`–`Table 12`), restore full titles on Tables 6–8, and reorder Appendix A (`A.1`–`A.12`) 1:1 with `[Body Table X]` tags.
  - Number all body figures sequentially (including Body Fig 1, Section 4.7–4.10 screenshots, and the confusion matrix figure slot) and reorder Appendix B (`B.1`–`B.N`) 1:1 with `[Body Figure X]` tags.

**Blocked by:** `03: Live Gemini 3.5 Flash-Lite Cascade Benchmark Refresh & Model ID Cleanup`, `04: Refreshed Desktop, Mobile Composite, and Guardrail Screenshot Suite`

**Status:** ready-for-agent

- [ ] Section 5.1 cascade & `Specimen Advisory` numbers match Ticket `03`'s live benchmark output, and all figure captions match Ticket `04`'s verified capture manifest
- [ ] Tier-2 `Cloud Diagnostic Verifier` `Out-of-Distribution Rejection` is documented consistently across TC-01, Section 5, Body Fig 11, and Appendix B
- [ ] All verified factual discrepancies are fixed in clear, professor-friendly plain language without unnecessary low-level patch/SQL/internal-route jargon
- [ ] Cover page, typography, margins, section structure, and existing architecture/ERD/Relational diagram graphics remain untouched
- [ ] Google Docs outline/TOC shows zero polluted cover headings, zero reset `1.` numbers, and clean heading hierarchy
- [ ] All 12 body tables map 1:1 sequentially to Appendix A (`A.1`–`A.12`), and all body figures map 1:1 sequentially to Appendix B (`B.1`–`B.N`) with explicit cross-reference tags
