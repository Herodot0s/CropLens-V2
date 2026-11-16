<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-07-diagnostic-summary-card -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 07: Diagnostic Summary Card and History Consistency

**What to build:** The exportable card the Urban Farmer prints or saves is renamed from "Prescription Card" to "Diagnostic Summary Card" and carries the same honest framing and sources as the screen; past scans in history render the same way. See ADR-0030 and the glossary entry Diagnostic Summary Card.

**Blocked by:** 02 (Advisory References for Tomato), 04 (Honest Suggested IPM Actions), 05 (Honest Primary Diagnosis Card)

**Status:** in-progress

- [x] All user-facing "Prescription Card" text (buttons, dialog title, print header, EN + FIL) reads "Diagnostic Summary Card"; internal renames optional.
- [x] Card shows "Most Likely Condition", confidence band with secondary percentage, provenance labels, and the decision-support disclaimer.
- [x] Card remediation is read-only numbered steps; chemical tier withheld for Healthy / low confidence with the reason line, identical to the results page (reuses the resolver view model, no duplicated rules).
- [x] Card includes the Sources & Review block (references, review status, provenance note), also in print output.
- [x] History page detail/card view inherits the same behaviour for past Diagnostic Scan Records; references are resolved at read time by class (no mutation of immutable records).
- [x] SSR render tests for the card: "Diagnostic Summary Card" present, "Prescription" absent; references and pending-review label present; chemical absent for a low-confidence fixture.
- [x] `i18n:verify`, vitest, and Next.js build green.

## Comments

### Implementation Summary
- Updated `web/src/lib/i18n.ts`:
  - Updated `"rx.printButton"` (`"Print / Save PDF Summary"` / `"I-print / I-save as PDF"`), `"rx.notes"` (`"CropLens is decision support, not a guaranteed diagnosis or cure."` / `"Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas."`), `"history.subtitle"` (removed `"differential candidates"`), and `"history.phasedIpmSummary"` (`"Suggested IPM Actions"`).
  - Added EN + FIL `rx.*` keys for summary card labels (`rx.specimenAdvisory`, `rx.cloudVerifierReviewed`, `rx.cropSpeciesLabel`, `rx.advisorySourceLabel`, `rx.clinicalDescription`, `rx.fieldPlotLabel`, `rx.foliarSampleImage`, `rx.inspectorSignOff`, `rx.signatureLine`, `rx.signatureRole`, `rx.dateSealLine`, `rx.dateSealRole`) with zero shell keys in `fil` and distinct EN/FIL translations.
- Updated `web/src/components/prescription-card-dialog.tsx`:
  - Renamed all user-facing `"Prescription Card"` / `"Prescription"` / `"Print / Save PDF Prescription"` copy (dialog header, print header, `<DialogTitle>`, buttons, `aria-label`s, footer notes) to `"Diagnostic Summary Card"` / `"Print / Save PDF Summary"`, and removed `"Prescription valid for 14 field days"`.
  - Removed all `"Confirmed"` copy (`"Primary Confirmed Diagnosis"`, `"Verifier Confirmed"`, `"Confirmed ng Verifier"`, `"confirm this diagnosis"`, `"confirmed ang diagnosis"`) in favor of `"Most Likely Condition"` / `"Primary Diagnosis"` and `"Cloud Verifier Reviewed"` / clean fallback rationale (`sanitizeVerifierRationale`).
  - Added optional `confidence` prop and called `resolveActiveAdvisory` once to drive `confidenceBand` + guidance + calibrated `Progress` bar + secondary percentage, provenance labels (`"Seen on your leaf · AI estimate"` vs `"Typical for this disease · Curated reference"`), rounded `~N% of leaf blade (visual estimate)` severity, `<SymptomContrastMatrix>` with `symptomRows` + collapsed `absentTraits` (`"Not present: …"`), and `<PhasedRemediation>` with `visibleTiers`, `chemicalWithheldReason`, `isHealthy`, and `prioritisedTier` (deleting all hard-coded remediation fallbacks including `"5ml/L"`).
  - Added a print-visible `Sources & Review` section (`data-testid="summary-sources-review"`, not wrapped in `.no-print` or collapsed `<details>`) displaying `references`, review status (`"Reviewed by … on …"` or `"Compiled by the CropLens team — pending agronomist review"`), and provenance note (`"AI-generated from the curated corpus"` + `"Reference basis"` vs `"Curated reference"` + `"Curated references"`).
- Updated `web/src/app/scan/page.tsx`:
  - Passed `confidence={result.confidence}` on `<PrescriptionCardDialog>`.
- Updated `web/src/app/history/page.tsx`:
  - Updated scan cards and inspection modal to call `resolveActiveAdvisory({ ...scan, confidence: scan.confidence }, diagnosticLanguage)` cleanly, display `ConfidenceBand` labels + guidance + secondary percentage, `"Most Likely Condition"` / `"Primary Diagnosis"`, provenance labels, null-guarded `~N% of leaf blade (visual estimate)`, `<SymptomContrastMatrix>` (`symptomRows`, `absentTraits`, `provenance`), `<PhasedRemediation>` (`visibleTiers`, `chemicalWithheldReason`, `isHealthy`, `prioritisedTier`), `<AdvisorySourcesSection>`, and renamed the summary card trigger button to `"Diagnostic Summary Card"` (passing `confidence={activeModalScan.confidence}`).
  - Added optional `initialScans` and `initialModalScan` props on `HistoryPage` (and exported `HistoryScanRecord` type) for SSR testing.
- Added `web/src/__tests__/diagnostic-summary-card.test.tsx` (8 SSR render tests covering EN/FIL Summary Card renames, absence of `"Prescription"`/`"Confirmed"`/`"5ml/L"`, collapsed absent symptom traits, read-only IPM & chemical withholding on Healthy/Low Confidence, print-visible Sources & Review, and History cards/modal consistency + null severity guard).
- Updated superseded static-grep assertions in `tests/test_differential_prescription.py` (lines 184-239) while preserving all `@media print` and `.printable-card` checks.

### Verification Commands & Results
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test -- src/__tests__/diagnostic-summary-card.test.tsx` -> **8 passed (8)** in 1 file.
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test` -> **17/18 files passed (209 passed, 5 failed)**. All 5 failures are in pre-existing `src/__tests__/scan-crop-submission.test.tsx` (`TypeError: Cannot read properties of null (reading 'useContext')`) caused by `require("react")` vs `react-dom` resolution across the worktree `mklink /J web\node_modules` junction under `--preserve-symlinks` (identical to baseline commit `adc470a5` prior to edits).
- `npm.cmd --prefix web run i18n:verify` -> **exit 0** (`en keys: 496`, `fil keys: 193`, all 24 classes + OOD verified).
- `npm.cmd --prefix web run build` -> **exit 0** (16/16 static pages generated, `/history` and `/scan` compiled cleanly).
- `.\web\node_modules\.bin\tsc.cmd --noEmit -p web/tsconfig.json` -> **0 errors** in any owned/modified files (only 2 pre-existing errors in untouched `web/src/__tests__/mandatory-crop-selection.test.tsx` lines 202-203).
- `py -m pytest tests/test_differential_prescription.py tests/test_scoped_bilingual_localization.py tests/test_web_pwa_arkui.py tests/test_i18n.py -q` -> **159 passed in 0.19s**.
