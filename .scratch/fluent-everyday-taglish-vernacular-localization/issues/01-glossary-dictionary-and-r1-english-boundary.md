<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Glossary Update, Central Dictionary Consolidation, and R1 English-Only Boundary Purge -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-01 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 01: Glossary Update, Central Dictionary Consolidation, and R1 English-Only Boundary Purge

**Parent:** [spec.md](../spec.md)

**Milestone:** M1 — Dictionary, `GLOSSARY.md` & R1 English Boundary

**What to build:**
- **Domain Glossary (`GLOSSARY.md`)**: Update the `Vernacular Localization` entry (keeping ADR-0025, ADR-0030, and ADR-0031 intact; no new ADR) so it defines plain everyday Metro Manila / Quezon City Taglish (`mo`/`ka` register) describing symptoms directly without redundant pathology parentheticals (retaining Linnaean Latin binomials in secondary subtitles and exact FPA chemical active-ingredient names), explicitly excludes `/scan` pre-scan intake (`CropSelectorCard`, `ViewfinderConsole`, `/scan` header), and scopes `[EN | FIL]` on `/scan` strictly to diagnostic outcomes (`Primary Diagnosis`, `Out-of-Distribution Rejection`, `Crop Mismatch Rejection`, `Botanical Physical Symptom Profile`, `Remediation Protocol`, `Advisory References`, `Diagnostic Summary Card`) plus `/classes` and `/history`. Update `_Avoid_:` to also exclude redundant English-in-parentheses UI labels and cure-implying `"lunas"` outside the non-guarantee disclaimer.
- **Central Web Localization Dictionary & JSON Parity (`web/src/lib/i18n.ts`, `web/src/locales/en.json`, `web/src/locales/fil.json`)**:
  - Rewrite all scoped `fil` entries (`rx.*`, `ipm.*`, `matrix.*`, `sources.*`, `history.*`, `classes.*`, `ood.*`, `common.*`, `error.backend*`, `condition.*`, `telemetry.*`) into warm, direct everyday QC Taglish (`mo`/`ka` voice, no `po` bloat, zero conyo filler, zero archaic/textbook Tagalog) matching `spec.md` §2 canonical vocabulary:
    - `rx.*`: `"Posibleng Resulta"`, `"Pangunahing Diagnosis"`, `"Antas ng Confidence"`, `"Mataas ang Confidence"`, `"Katamtaman ang Confidence"`, `"Mababa ang Confidence"`, `"Lala ng Damage sa Dahon"`, `"Stage ng Sakit"` (`"Maaga pa"`, `"Katamtaman"`, `"Malala na"`), `"Kalat ng Spots"`, `"Pirma ng Agronomist / Field Inspector"`, `"Petsa at Selyo"`, `"Pinagmulan ng Guide"`, `"Detalye ng Kondisyon"`.
    - `ipm.*`: `"Mga Pwedeng Gawin"`, `"Step 1 · Kalinisan"`, `"Step 2 · Organic"`, `"Step 3 · Chemical (Huling Opsyon)"`, `"Paglilinis at Pag-aalaga ng Tanim"`, `"Organic at Natural na Paraan"`, `"Chemical Spray (Huling Opsyon)"`.
    - `matrix.*`: `"Mga Sintomas sa Dahon"`, `"Laki at Hugis ng Spots"`, `"Dilaw na Gilid"`, `"Parang Target na Guhit"`, `"Amag o Itim na Tuldok"`, `"Texture ng Dahon"`.
    - `sources.*`: `"Sources at Review"`, `"Mga Pinagbatayang Source"`.
    - `classes.*` & `history.*`: `"Piliin ang Tanim"`, `"Lahat ng Tanim"`, `"Lahat ng Uri"`, `"Fungal (Amag)"`, `"Bacteria"`, `"Virus at Peste"`, `"Healthy na Dahon"`, `"{shown} sa {total} na kondisyon"`, `"Tingnan ang Sintomas at Pag-aalaga"`, `"Profile Ko"`, `"Bumalik"`, `"Susunod"`.
    - `ood.*`, `error.*`, `common.*`, `telemetry.*`, `condition.*`: `"Hindi Ma-recognize ang Dahon"`, `"Nagbu-boot up pa ang Scanner"`, replace all `"Tagalog"`/`"Taglish"` user-facing helper wording with `"Filipino"`, remove redundant English-in-parentheses labels (`(High)`, `(Language)`, `(Sources)`, `(Spot Diameter)`) and filler condition parentheticals (`"(Batik sa Dahon)"`, `"(Pagkalanta ng Dahon)"`, etc.), keeping short local hints only where helpful (`Aphids sa Talong (Kuto sa Halaman)`, `Powdery Mildew sa Talong (Puting Amag)`, `Leaf Curl Virus sa Okra (Kulot na Dahon)`).
    - Eliminate `"lunas"` everywhere in `fil` except inside the explicit non-guarantee disclaimer (`"hindi garantisadong diagnosis o lunas"`).
  - Add ALL missing/hardcoded keys needed by scoped components (`#04` and `#05`) to BOTH `en` (`en.json`) and `fil` (`fil.json`) upfront so Wave 2 (`#04` vs `#05`) never collides on `web/src/lib/i18n.ts`, `web/src/locales/en.json`, or `web/src/locales/fil.json`, ensuring `en !== fil` distinctness on checked diagnostic keys:
    - OOD & Crop Mismatch (`OodWarningDialog.tsx`, including `CropMismatchAlertCard`): `ood.matchQuality`, `ood.summaryAdvice`, `ood.inspectChecklist` (`"Inspect Recapture Checklist"`), `ood.confidenceTemplate` (`"Confidence: {pct}%"` / `"Antas ng Confidence: {pct}%"`), `ood.lowConfidence` (`"Low Confidence"` / `"Mababa ang Confidence"`), `mismatch.matchPct` (`"{pct}% match"` / `"{pct}% tugma"`), `mismatch.taxonomicConflict` (`"Taxonomic Conflict"` / `"Magkaibang Uri ng Tanim"`).
    - `/scan` Results View (`scan/page.tsx` lines 536–630; scoped under `rx.*` so `verify-i18n.js` `scan.*` shell prohibition remains intact): `rx.demoSpecimen` (`"Demo specimen"` / `"Halimbawang Dahon"`), `rx.guestHintBody` (guest sign-in prompt: `"You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf."`), `rx.guestSignInCta` (`"Sign in"` / `"Mag-sign in"`), `rx.scanAnotherLeaf` (`"Scan Another Leaf"` / `"Mag-scan ng Ibang Dahon"`), `rx.generatingSpecimenAdvisory` (`"Generating Specimen Advisory..."` / `"Gine-generate ang Specimen Advisory..."`).
    - `Diagnostic Summary Card` & Diagnosis Subtitle (`prescription-card-dialog.tsx`, `DiagnosisWorkstation.tsx`, `arcmargin-meter.tsx`): `rx.leafSpecimenLabel` (`"Leaf Specimen"` / `"Sample ng Dahon"`), `rx.filipinoNameLabel` (`"Filipino:"` / `"Pangalang Filipino:"` — replacing `"Tagalog:"`).
    - `/classes` Catalog (`ClassesCatalogClient.tsx`): `classes.overviewHeading`, `classes.allowlistHeading`, `classes.noChemicalAllowlist`, `classes.fpaReviewed` (`"FPA Reviewed"` / `"Na-review ng FPA"`), `classes.toggleHint` (`"Switch condition details and care steps between English and Filipino"` / Taglish equivalent — replacing `"Tagalog"`), `classes.spotSizeLabel`, `classes.leafTextureLabel`, `classes.zoomStatus2x` (`"2x Zoom"` / `"2x na Zoom"`), `classes.zoomStatus1x` (`"1x Fit"` / `"1x na Fit"`).
    - `/history` & Inspection Modal (`history/page.tsx`, `HistoryInspectionDialog.tsx`): `history.guestCalloutTitle`, `history.guestCalloutBody`, `history.guestSignInCta`, `history.guestScanCta`, `history.oodBadge` (`"Out-of-Distribution"` / `"Hindi Ma-recognize (OOD)"`), `history.zoomBadge2x` (`"2x Zoom"` / `"2x na Zoom"`), `history.zoomBadge1x` (`"1x Fit"` / `"1x na Fit"`). (Note: `HistoryInspectionDialog.tsx` severity/stage/distribution headings reuse existing `rx.foliarSeverityLabel`, `rx.diseaseStageLabel`, and `rx.lesionDistributionHeading`.)
  - Purge the 24 prohibited `home.*` keys currently lingering in `web/src/locales/fil.json` so `en.json` matches `i18n.ts` `en` 1:1 and `fil.json` matches `i18n.ts` `fil` 1:1.
- **Harden `web/scripts/verify-i18n.js`**:
  - Enforce bidirectional JSON parity (reject extra keys in `en.json` or `fil.json` not present in `i18n.ts`, as well as missing/mismatched keys).
  - Enforce `en[k] !== fil[k]` distinctness across diagnostic `fil` keys (with explicit minimal allowlist if any short shared proper noun/token exists).
  - Enforce automated denylist checks blocking banned archaic/textbook terms (`Salain`, `Kumpiyansa`, `Nag-iinit`, `Pinagbatayang sanggunian`, `Aking Profile`, `maalinsangan`, `mahalumigmig`, `mapusyaw`, `tsokolateng batik`, `sisidlan ng binhi`, `kapaki-pakinabang na mikrobyo`, `Maagang Salot`, `Bakteryal na Batik`, `Pagkahiwalay`, `Pakisuri`, `Lagda`, `pungusin`, `salot`, `magsagawa`), specialist jargon (`pycnidia`, `chlorotic halo`, `water-soaked lesions`), and `"lunas"` outside the disclaimer.
- **R1 English-Only Boundary Purge on Non-Scoped Surfaces**:
  - `web/src/app/page.tsx`, `web/src/app/_components/HeroIntakeConsole.tsx` (including quick-sample cards — remove `sample.crop_fil` / `sample.title_fil` branches), `web/src/app/_components/PhotographyDirectives.tsx`, `web/src/app/_components/SupportedCropsRoster.tsx`: bind strictly to `t()` (never `tDiagnostic` or `diagnosticLanguage === "fil"`).
  - `web/src/app/auth/login/page.tsx`, `web/src/app/auth/register/page.tsx`, `web/src/app/auth/reset-password/page.tsx`: remove `isFil` / `diagnosticLanguage === "fil"` branches so all validation, network, and status errors render strictly in English via `t()`.
  - `web/src/app/scan/_components/CropSelectorCard.tsx`, `web/src/app/scan/_components/ViewfinderConsole.tsx`, and `/scan` pre-scan intake header/notices in `web/src/app/scan/page.tsx`: bind strictly to `t()`, removing `tDiagnostic` and `diagnosticLanguage === "fil"` branches from pre-scan intake.
  - Audit and confirm root `Navbar`, `BottomActionDock`, footer, `/profile`, and `/admin/*` remain strictly English via `t()`.
- **Non-Scoped Vitest Suites**:
  - Update `web/src/__tests__/auth-and-admin-guardrails.test.tsx`, `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`, `web/src/__tests__/mandatory-crop-selection.test.tsx`, `web/src/__tests__/scan-crop-submission.test.tsx`, and `web/src/__tests__/guarantee-card.test.ts` to assert that Home (`/`), Auth (`/auth/*`), and `/scan` pre-scan intake render strictly in English with zero Filipino leakage when `<LanguageProvider initialLanguage="fil">` is active.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `GLOSSARY.md` `Vernacular Localization` definition updated for plain everyday QC Taglish (`mo`/`ka`), no redundant pathology parentheticals, preserved Latin binomials & FPA active ingredients, and explicit exclusion of `/scan` pre-scan intake
- [ ] `web/src/lib/i18n.ts`, `web/src/locales/en.json`, and `web/src/locales/fil.json` rewritten to everyday QC Taglish with all enumerated `#04`/`#05` scoped keys added, 24 prohibited `home.*` keys purged from `fil.json`, `"Filipino"` standardized, and zero `"lunas"` outside the disclaimer
- [ ] `web/scripts/verify-i18n.js` hardened for strict bidirectional JSON parity, `en !== fil` distinctness, and banned-term denylist checks; `npm.cmd --prefix web run i18n:verify` exits 0
- [ ] `tDiagnostic` / `diagnosticLanguage === "fil"` removed from `/`, `HeroIntakeConsole`, `PhotographyDirectives`, `SupportedCropsRoster`, `/auth/*`, `CropSelectorCard`, `ViewfinderConsole`, and `/scan` pre-scan header
- [ ] Non-scoped Vitest suites (`auth-and-admin-guardrails`, `home-page-layout-and-hierarchy`, `mandatory-crop-selection`, `scan-crop-submission`, `guarantee-card`) verify zero Filipino leakage under `initialLanguage="fil"` and `npm.cmd --prefix web test` + `tsc --noEmit` pass
