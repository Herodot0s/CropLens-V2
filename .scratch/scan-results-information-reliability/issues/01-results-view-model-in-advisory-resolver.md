<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-scan-results-view-model -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 01: Results View Model in the Advisory Resolver (prefactor)

**What to build:** Deepen the existing client-safe advisory resolver so a single call returns everything the scan results page needs to make content decisions, so that later tickets contain no business rules in components. No user-visible change in this ticket. See spec "Results presentation resolver" and ADR-0030.

Derived fields to add (alongside the existing ones):
- `confidenceBand`: `high` (≥ 0.75, aligned with the Confidence-Gated Cascade), `moderate` (≥ 0.50 and < 0.75), `low` (< 0.50).
- `isHealthy`: via the existing Etiology Category resolver.
- `provenance`: `specimen` (Specimen Advisory, "Seen on your leaf · AI estimate") or `standard` (Standard Advisory, "Typical for this disease · Curated reference").
- `visibleTiers`: ordered subset of cultural / organic / chemical; excludes chemical when healthy or low confidence; excludes any tier with no advisory or corpus content.
- `chemicalWithheldReason`: `healthy` | `low_confidence` | null.
- `symptomRows` and `absentTraits`: traits whose value normalises to absent (EN: Absent, None…, N/A; FIL: Wala, Hindi applicable) go to `absentTraits`.
- `references` and `review` (`reviewedBy`, `reviewedAt`): read from the accompanying Standard Advisory when present; empty list / nulls otherwise (data lands in ticket 02).

**Blocked by:** None (can start immediately)

**Status:** in-progress

- [x] Resolver returns all fields above for specimen, standard, pending, and null records without breaking existing callers.
- [x] Table-driven unit tests cover band boundaries (0.4999, 0.50, 0.7499, 0.75).
- [x] Tests cover chemical withheld for a Healthy class and for low confidence, with the correct reason, and chemical visible otherwise.
- [x] Tests cover empty-tier exclusion, provenance for specimen vs standard, and absent-trait collapsing in EN and FIL.
- [x] Tests cover `references` / `review` pass-through when present on the Standard Advisory and safe defaults when absent.
- [x] `prioritisedTier` remains specimen-only.
- [x] Existing vitest suite and Next.js build green.

## Comments

- **Implementation summary**:
  - Extended `web/src/lib/advisory.ts` (client-safe, 0 Node imports) with `AdvisoryReference`, `AdvisoryReferenceTier`, `AdvisoryReferenceKind`, `AdvisoryReviewMetadata`, `ConfidenceBand`, `ProvenanceKind`, `RemediationTierKey`, `ChemicalWithheldReason`, `CanonicalSymptomKey`, and `SymptomTraitEntry` types, and added optional `references`, `reviewed_by`, `reviewed_at` (`reviewedBy`, `reviewedAt`) to `StandardAdvisory` and `reference_ids` to `ChemicalAllowlistItem`.
  - Exported pure helpers `resolveConfidenceBand`, `parseDirectives`, `CANONICAL_SYMPTOM_TRAITS`, `isAbsentSymptomValue`, and `parseSymptomProfile`.
  - Extended `resolveActiveAdvisory(record, lang)` and `ActiveAdvisoryResolution` with `confidenceBand`, `isHealthy`, `provenance`, `visibleTiers`, `chemicalWithheldReason`, `symptomRows`, `absentTraits`, `references`, and `review` while preserving all existing fields and specimen-only `prioritisedTier`.
  - Added table-driven unit tests in `web/tests/advisory.test.ts` following red-green-refactor slices, including full 24-class EN/FIL consistency verification via `getAllDiagnosticClasses()`.
- **Commands & Results**:
  - `npm.cmd --prefix web run build` -> exit 0 (`Compiled successfully`, 16/16 static pages generated, routes `/`, `/scan`, `/history`, `/classes`, `/admin/*`, `/api/*` built cleanly).
  - `npm.cmd --prefix web test` -> exit 0 (`13 passed (13)` test files, `167 passed (167)` tests including `tests/advisory.test.ts` `44 passed (44)`).
  - `.\web\node_modules\.bin\tsc.cmd --noEmit -p web/tsconfig.json` -> 0 errors in `web/src/lib/advisory.ts`, `web/tests/advisory.test.ts`, and all application files (2 pre-existing errors in untouched `web/src/__tests__/mandatory-crop-selection.test.tsx`).
