<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-honest-diagnosis-and-symptom-profile -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 05: Honest Primary Diagnosis Card and Botanical Physical Symptom Profile

**What to build:** The Urban Farmer sees the Primary Diagnosis framed as a prediction ("Most Likely Condition") with an understandable confidence band, clearly labelled provenance for every block, and a shorter symptom profile without repeated identity information. See ADR-0030 (amends ADR-0024) and spec "Primary diagnosis card" / "Symptom profile".

**Blocked by:** 01 (Results View Model)

**Status:** in-progress

**Swarm coordination:** this ticket owns the diagnosis card and symptom profile components. Keep edits to the scan page itself to minimal prop wiring; ticket 06 owns scan page layout.

- [x] Diagnosis card labelled "Most Likely Condition" (FIL via i18n); "Primary Diagnosis" (not "Confirmed") used in any user-facing label.
- [x] "Authoritative Linnaean diagnosis • Calibrated against QCU botanical catalog" removed.
- [x] Confidence block shows band label (High / Moderate / Low) with one-line guidance (moderate → consider retaking in better light; low → retake or consult agriculturist); exact percentage shown as secondary text.
- [x] Foliar Severity rendered as "~N% of leaf blade (visual estimate)"; severity, Disease Stage, and lesion distribution grouped under "Seen on your leaf · AI estimate".
- [x] Standard Advisory content labelled "Typical for this disease · Curated reference".
- [x] Symptom profile: repeated identity header (condition, binomial, vernacular, etiology badge, "Confirmed Diagnosis" badge, confidence) and "Authoritative physical morphological markers…" subtitle removed; provenance label shown.
- [x] Symptom rows render `symptomRows`; `absentTraits` render as one "Not present: …" line (EN + FIL).
- [x] Diagnosis card retains the single diagnostic language toggle.
- [x] SSR render tests: "Most Likely Condition" present; "Authoritative", "Confirmed Diagnosis" absent; band label per fixture; "(visual estimate)" for specimen fixture; "Not present:" line for a pest fixture; condition name appears once in the results region.
- [x] `i18n:verify` and vitest green.

## Comments

### Implementation Summary
- **`web/src/lib/i18n.ts`** (scoped strictly to `rx.*` and `matrix.*` sections in `en` and `fil`):
  - Updated `rx.title` to `"Diagnostic Summary Card"` / `"Diagnostic Summary Card ng CropLens"` and `rx.leafBladeAffected` to `"% of leaf blade (visual estimate)"` / `"% ng dahon (visual estimate)"`.
  - Added bilingual `rx.*` keys for `"Most Likely Condition"` (`rx.mostLikelyCondition`), `"Primary Diagnosis"` (`rx.primaryDiagnosis`), confidence bands and one-line guidance (`rx.confidenceBandHigh` / `Moderate` / `Low`, `rx.confidenceGuidanceHigh` / `Moderate` / `Low`), and provenance labels (`rx.provenanceSpecimen`, `rx.provenanceStandard`).
  - Updated `matrix.subtitle` to remove `"Authoritative"` / `"confirmed"`, and added bilingual `matrix.observationHeader`, `matrix.provenanceSpecimen`, `matrix.provenanceStandard`, `matrix.notPresentPrefix` (`"Not present:"` / `"Wala sa dahong ito:"`), and `matrix.noObservedTraits`.
- **`web/src/app/scan/_components/DiagnosisWorkstation.tsx`**:
  - Consumes `confidenceBand`, `provenance`, `displayTitle`, `foliarSeverityPct`, and `diseaseStage` from `resolveActiveAdvisory({ ...result, isAdvisoryLoading }, diagnosticLanguage)`.
  - Labels diagnosis `"Most Likely Condition"` alongside `"Primary Diagnosis"` (never `"Confirmed"`), removes `"Authoritative Linnaean diagnosis • Calibrated against QCU botanical catalog"`, and renames the action button to `"Diagnostic Summary Card"`.
  - Displays the confidence band label (`High Confidence` / `Moderate Confidence` / `Low Confidence`) with plain-language guidance and the exact percentage (`formatPercent(result.confidence)`) as secondary text.
  - Groups Foliar Severity (`~{Math.round(foliarSeverityPct)}% of leaf blade (visual estimate)`), Disease Stage, and lesion distribution under `"Seen on your leaf · AI estimate"` for specimen advisories, and displays `"Typical for this disease · Curated reference"` for standard advisories, while retaining the single `<DiagnosticLanguageToggle size="sm" />`.
- **`web/src/components/symptom-contrast-matrix.tsx` & `web/src/app/scan/_components/SymptomMatrixSection.tsx`**:
  - Switched `SymptomContrastMatrix` to `tDiagnostic` and `diagnosticLanguage` from `useLanguage()` so toggling EN/FIL translates symptom headings, traits, provenance badge, and collapsed absent-trait line cleanly.
  - Removed the repeated identity header (`<Badge>{activeCondition}</Badge>`, condition title, scientific binomial, vernacular name, `"Confirmed Diagnosis"` badge, and confidence percentage inside `<thead>`) and removed the `"Authoritative…"` subtitle.
  - Shows provenance in `<thead>`: `"Seen on your leaf · AI estimate"` (`data-testid="symptom-matrix-specimen-badge"`) vs `"Typical for this disease · Curated reference"` (`data-testid="symptom-matrix-reference-badge"`).
  - Accepts optional pre-resolved `symptomRows`, `absentTraits`, and `provenance` props or delegates to `parseSymptomProfile(rawProfile, diagnosticLanguage)` from `@/lib/advisory`, rendering `symptomRows` in `<tbody>` and collapsing `absentTraits` into one `"Not present: …"` (`"Wala sa dahong ito: …"`) line (`data-testid="symptom-absent-traits"`).
- **`web/src/__tests__/classes-catalog-page.test.tsx`**:
  - Updated lines 282-290 to assert `"Typical for this disease · Curated reference"` alongside `data-testid="symptom-matrix-reference-badge"` and `not.toContain("Confirmed Diagnosis")`.
- **`web/src/__tests__/diagnosis-and-symptom-profile.test.tsx`** (new):
  - Added 11 SSR render tests covering EN/FIL honest framing, all 3 confidence bands + guidance + secondary percentage, specimen severity rounding + `(visual estimate)`, standard provenance, collapsed `Not present:` pest traits, `"Absent or very faint ring"` preservation, single condition/binomial rendering across diagnosis card + symptom profile + `ScanPage`, and empty-profile fallback.

### Verification Commands & Results
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test -- src/__tests__/diagnosis-and-symptom-profile.test.tsx src/__tests__/classes-catalog-page.test.tsx src/__tests__/scan-results-layout.test.tsx` -> **33 passed (33)** across 3 files (`diagnosis-and-symptom-profile.test.tsx`: 11/11, `scan-results-layout.test.tsx`: 6/6, `classes-catalog-page.test.tsx`: 16/16).
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test` -> **14/15 files passed (179 passed, 5 failed)**. All 5 failures are pre-existing in untouched `src/__tests__/scan-crop-submission.test.tsx` (`TypeError: Cannot read properties of null (reading 'useContext')`) caused by `require("react")` vs `react-dom` across the worktree `mklink /J web\node_modules` junction under `--preserve-symlinks` (identical to baseline `5dab8feb`).
- `npm.cmd --prefix web run i18n:verify` -> **exited 0** (`en keys: 458`, `fil keys: 155`).
- `npm.cmd --prefix web run build` -> **exited 0** (`next build` compiled successfully, 16/16 static pages).
- `.\web\node_modules\.bin\tsc.cmd --noEmit -p web/tsconfig.json` -> **0 errors** in all modified/new files (2 pre-existing errors in untouched `web/src/__tests__/mandatory-crop-selection.test.tsx` lines 202-203).
- `py -m pytest tests/test_scoped_bilingual_localization.py tests/test_web_pwa_arkui.py tests/test_i18n.py -q` -> **140 passed in 0.19s**.
