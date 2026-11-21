<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scoped /scan Diagnostic Outcomes and Diagnostic Summary Card QC Taglish Alignment -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-04 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 04: Scoped `/scan` Diagnostic Outcomes and `Diagnostic Summary Card` QC Taglish Alignment

**Parent:** [spec.md](../spec.md)

**Milestone:** M3 — Scoped `/scan`, `/classes`, `/history` & Summary Card

**What to build:**
- **Eliminate Duplicated Trait Tables & Wire Central Dictionary (`web/src/lib/advisory.ts`, `web/src/components/symptom-contrast-matrix.tsx`, `web/src/components/arcmargin-meter.tsx`)**:
  - Remove duplicated `labelFil` / `descFil` tables in `advisory.ts` (`CANONICAL_SYMPTOM_TRAITS`) and `symptom-contrast-matrix.tsx` (`SYMPTOM_DEFINITIONS`); source all 5 trait labels (`Laki at Hugis ng Spots`, `Dilaw na Gilid`, `Parang Target na Guhit`, `Amag o Itim na Tuldok`, `Texture ng Dahon`) and descriptions/fallbacks from `translate("matrix.*", lang)` in `web/src/lib/i18n.ts`.
  - Update `advisory.ts` confidence band, severity, disease stage (`Maaga pa`, `Katamtaman`, `Malala na`), and distribution resolvers to use the consolidated `i18n.ts` QC Taglish keys.
  - Update `arcmargin-meter.tsx` to read separation tier labels from `i18n.ts` (purging `"Mataas na Pagkahiwalay"`, `"Katamtamang Pagkahiwalay"`, `"Alanganing Pagkahiwalay"`) and replace `"Tagalog:"` subtitle label with `"Filipino:"` (or suppressed duplicate per ADR-0030/0031 parity).
- **Scoped `/scan` Outcome Components & `Diagnostic Summary Card`**:
  - `web/src/components/diagnostic-language-toggle.tsx`: Replace `"lunas"` in `aria-label` (e.g., `"Lumipat sa wikang Filipino para sa resulta at gabay sa pag-aalaga"`) and ensure consistent `"Filipino"` naming while keeping compact `[EN | FIL]` toggle codes.
  - `web/src/app/scan/_components/DiagnosisWorkstation.tsx`, `web/src/components/phased-remediation.tsx`, `web/src/components/advisory-sources-section.tsx`, `web/src/components/prescription-card-dialog.tsx`: Wire all labels, tier badges (`Step 1 · Kalinisan`, `Step 2 · Organic`, `Step 3 · Chemical (Huling Opsyon)`), tier titles, source drawer headings (`Sources at Review`, `Mga Pinagbatayang Source`), and printable `Diagnostic Summary Card` fields (`Pirma ng Agronomist / Field Inspector`, `Petsa at Selyo`, `Pinagmulan ng Guide`, `Detalye ng Kondisyon`) to `i18n.ts`. Replace `"Tagalog:"` (`rx.filipinoNameLabel`), `"Leaf Specimen"` (`rx.leafSpecimenLabel`), and `"lunas"` (preserving `"lunas"` ONLY inside the non-guarantee disclaimer `"hindi garantisadong diagnosis o lunas"`).
  - `web/src/app/scan/_components/OodWarningDialog.tsx` (including `CropMismatchAlertCard` exported from `OodWarningDialog.tsx`): Wire missing OOD and mismatch keys (`ood.matchQuality`, `ood.summaryAdvice`, `ood.inspectChecklist`, `ood.confidenceTemplate`, `ood.lowConfidence`, `mismatch.matchPct`, `mismatch.taxonomicConflict`) and replace hardcoded `"Inspect Recapture Checklist"`, `"% match"`, `"Confidence:"`, `"Taxonomic Conflict"`, `"Low Confidence"`, and mismatch prompt strings with centralized `tDiagnostic(...)` keys in everyday Taglish.
  - `web/src/app/scan/page.tsx` (results view only — leave pre-scan intake strictly English per Ticket #01): Wire results-view controls/banners (`Demo specimen` via `rx.demoSpecimen`, guest sign-in prompt via `rx.guestHintBody` / `rx.guestSignInCta`, `Scan Another Leaf` via `rx.scanAnotherLeaf`, `Generating Specimen Advisory...` via `rx.generatingSpecimenAdvisory`) cleanly to `tDiagnostic` / `i18n.ts`.
- **Scoped `/scan` & `advisory` Vitest Suites**:
  - Update and expand `web/src/__tests__/diagnosis-and-symptom-profile.test.tsx`, `web/src/__tests__/diagnostic-summary-card.test.tsx`, `web/src/__tests__/phased-remediation.test.tsx`, `web/src/__tests__/sources-review.test.tsx`, `web/src/__tests__/crop-mismatch-alert.test.tsx`, `web/src/__tests__/arcmargin-meter.test.tsx` (if present, or add coverage), `web/tests/advisory.test.ts`, `web/tests/advisory-route.test.ts`, `web/tests/scan-advisory-flow.test.ts`, `web/tests/scan-route.test.ts`, and `web/tests/taxonomy.test.ts` to assert canonical everyday Taglish strings, `"Filipino"` naming, localized OOD/modal strings, zero redundant parentheticals, and zero `"lunas"` outside the disclaimer.

**Blocked by:** #01, #02

**Status:** ready-for-agent

- [ ] `advisory.ts`, `symptom-contrast-matrix.tsx`, and `arcmargin-meter.tsx` read all Filipino labels from `i18n.ts` with zero duplicated `labelFil` tables and zero `"Pagkahiwalay"` / `"Tagalog:"` labels
- [ ] `diagnostic-language-toggle.tsx` `aria-label` uses `"Filipino"` and contains zero `"lunas"`
- [ ] `DiagnosisWorkstation.tsx`, `OodWarningDialog.tsx` (including `CropMismatchAlertCard`), `phased-remediation.tsx`, `advisory-sources-section.tsx`, `prescription-card-dialog.tsx`, and `scan/page.tsx` results controls render canonical QC Taglish via `tDiagnostic()` with zero untranslated OOD/modal fallbacks and `"lunas"` present ONLY inside the disclaimer
- [ ] All scoped `/scan` and `web/tests/*` Vitest suites pass (`npm.cmd --prefix web test`) and `tsc --noEmit` exits 0
