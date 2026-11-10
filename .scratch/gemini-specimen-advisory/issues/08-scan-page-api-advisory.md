<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scan page renders the API-driven Specimen Advisory -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 08: Scan page renders the API-driven Specimen Advisory

**Parent:** [spec.md](../spec.md)

**What to build:** The scan page's Primary Diagnosis panel, Botanical Physical Symptom Profile and Phased Remediation sections render from the API advisory payload. Confident scans show the diagnosis immediately with a loading skeleton while the advisory is fetched; borderline scans show both together. New UI shows Foliar Severity, Disease Stage, lesion distribution and the prioritised Remediation Tier; Standard Advisories are labelled; guests see a sign-in hint; a Gemini disclosure line is shown. The EN/FIL toggle switches payload blocks without refetch. The top-3 differential list is removed (ADR-0024).

**Blocked by:** 07

**Status:** resolved

- [x] Panels render from API payload, not frontend catalogues
- [x] Pending -> skeleton -> Specimen or Standard advisory
- [x] Foliar Severity, Disease Stage, lesion distribution, prioritised-tier indicator displayed
- [x] 'Standard advisory' label shown when source is standard
- [x] Guest sign-in hint shown
- [x] Disclosure: 'Leaf photos are analysed by Google Gemini to generate your advisory.'
- [x] EN/FIL toggle with no refetch; i18n script passes
- [x] Top-3 differential list no longer rendered (static contract test)
- [x] Redwood Botanical design system respected

## Comments

### Resolution Summary (Ticket 08)
- **API-Driven Advisory Flow in Scan Page (`web/src/app/scan/page.tsx`)**:
  - Extended `DiagnosisResult` / `DiagnosisResultData` with `scan_id`, `advisory_source`, `specimen_advisory`, `standard_advisory`, `verifier_dissent`, and `validator_removed_count`.
  - Added pending advisory asynchronous resolution: when `data.advisory_source === "pending"` and `data.scan_id`, the Primary Confirmed Diagnosis is displayed immediately with an `advisory-loading-skeleton` in the advisory area while asynchronously dispatching `POST /api/scan/${scan_id}/advisory`. On completion, state updates to `specimen` or fallback `standard`.
- **Primary Diagnosis & Specimen UI Elements (`DiagnosisWorkstation.tsx`)**:
  - Displays `foliar-severity` (`specimen_advisory.foliar_severity_pct% of leaf blade affected`), `disease-stage` (`specimen_advisory.disease_stage`), and `lesion-distribution` (`activeLangBlock.lesion_distribution`).
  - Displays `"Standard advisory"` badge (`standard-advisory-badge`) when advisory source is `standard`.
  - Local `[EN | FIL]` toggle switches between `.en` and `.fil` blocks of the active advisory in memory with zero network refetch.
- **Physical Symptom Profile & Phased Remediation Integration**:
  - `SymptomMatrixSection` and `SymptomContrastMatrix` render the 5-trait morphological profile (`spot_diameter`, `chlorotic_halo`, `concentric_rings`, `sporulation`, `leaf_texture`) directly from `activeLangBlock.symptom_profile`.
  - `PhasedRemediation` renders directives directly from `activeLangBlock.remediation` and marks the `prioritised_tier` matching phase with a `prioritised-tier-badge` and accent border.
- **Removal of Top-3 Differential List**:
  - Removed `<DifferentialList>` component from `scan/page.tsx` per ADR-0024. Updated workstation jump pills to point to `#foliar-triage` and `#ipm-remediation`.
- **Disclosures & Hints**:
  - Rendered exact Gemini disclosure line `"Leaf photos are analysed by Google Gemini to generate your advisory."` (`gemini-disclosure`).
  - Rendered guest sign-in hint banner (`guest-signin-hint`) with a link to `/auth/login` explaining specimen advisory unlocking.
- **Demo Specimens Updated (`demo-samples.ts`)**:
  - Populated all field demo specimens with complete bilingual `specimen_advisory` and `standard_advisory` payloads.
- **Automated Verification**:
  - Passed `node web/scripts/verify-i18n.js` with 100% scoped dictionary compliance.
  - Passed all 25 Vitest tests including new `web/tests/scan-advisory-flow.test.ts`.
  - Passed TypeScript compilation with 0 errors (`npx tsc --noEmit`).
  - Passed all 169 pytest tests across `tests/test_web_pwa_arkui.py`, `tests/test_scoped_bilingual_localization.py`, `tests/test_differential_prescription.py`, and `tests/test_scan_flow_reticle.py`.
