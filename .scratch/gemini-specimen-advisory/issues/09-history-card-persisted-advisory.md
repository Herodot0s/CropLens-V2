<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: History and Diagnostic Prescription Card use persisted advisory; remove frontend catalogues -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 09: History and Diagnostic Prescription Card use persisted advisory; remove frontend catalogues

**Parent:** [spec.md](../spec.md)

**What to build:** Reopening a past scan and exporting the Diagnostic Prescription Card show the exact persisted advisory (including Foliar Severity and Disease Stage), falling back to the Standard Advisory for legacy records. With no remaining consumers, the frontend hard-coded bilingual condition data and botanical symptom catalogue are deleted.

**Blocked by:** 08

**Status:** resolved

- [x] History renders the persisted advisory per scan
- [x] Prescription Card export includes Specimen Advisory, Foliar Severity, Disease Stage
- [x] Legacy records fall back to Standard Advisory
- [x] Frontend condition catalogue and botanical symptom catalogue removed (static contract test)
- [x] i18n verification passes
- [x] Manual E2E checklist run: confident, borderline, guest, OOD, key removed, language toggle, history reopen, card export

## Comments

### Implementation & Verification Summary (Ticket 09)

1. **BFF History API Route (`web/src/app/api/scans/route.ts`)**:
   - `GET /api/scans` enriches scan records using `resolveAdvisorySource(scan)` and `buildStandardAdvisory(scan.predictedCrop, scan.predictedCondition)`.
   - Legacy records (`advisorySource === null`) cleanly resolve to `advisorySource: "standard"` with complete server-backed bilingual `standardAdvisory`.
   - Added comprehensive Vitest tests in `web/tests/scans-history-route.test.ts` verifying persisted specimen advisories, legacy fallback, and OOD handling.

2. **History Page (`web/src/app/history/page.tsx`)**:
   - Removed import of deleted `remediation-bilingual`.
   - Card items and inspection modal render persisted `specimenAdvisory` (Foliar Severity %, Disease Stage, Lesion Distribution, Clinical description, 5-trait Symptom Profile, and Phased IPM Remediation with prioritized tier badge) or `standardAdvisory` (with `"Standard advisory"` badge).
   - Forwarded `advisorySource`, `specimenAdvisory`, and `standardAdvisory` to `<PrescriptionCardDialog ... />`.

3. **Diagnostic Prescription Card (`web/src/components/prescription-card-dialog.tsx`)**:
   - Accepts `advisorySource`, `specimenAdvisory`, and `standardAdvisory`.
   - Renders Foliar Severity (`foliar_severity_pct%`), Disease Stage (`disease_stage`), Lesion Distribution, 5-trait Botanical Physical Symptom Profile, and Phased IPM Remediation with prioritized tier badge from the active language block.
   - Falls back to `standardAdvisory` with a `"Standard advisory"` badge for legacy records.
   - Forwarded `advisorySource`, `specimenAdvisory`, and `standardAdvisory` from `scan/page.tsx` as well.

4. **Frontend Catalogue Removal**:
   - Deleted `web/src/lib/remediation-bilingual.ts`.
   - Removed `BOTANICAL_SYMPTOM_CATALOG` and `getBotanicalSymptoms` from `web/src/components/symptom-contrast-matrix.tsx`.
   - Decoupled `web/src/components/phased-remediation.tsx`, `web/src/app/scan/_components/DiagnosisWorkstation.tsx`, and `web/src/app/scan/_components/MobileOutcomesSheet.tsx`.
   - Removed re-exports in `web/src/lib/i18n.ts`.
   - Updated `web/src/lib/advisory.ts` and `web/next.config.mjs` for isomorphic server/client resolution.

5. **Static Contract Tests & Verification**:
   - `node web/scripts/verify-i18n.js`: PASSED. Confirms `remediation-bilingual.ts` is deleted, `BOTANICAL_SYMPTOM_CATALOG` is deleted, and backend `advisories.json` is the authoritative single source of truth for all 24 classes + OOD across all 3 IPM tiers.
   - `npm.cmd test` (Vitest): 29/29 passed across 6 test suites.
   - `npx.cmd tsc --noEmit`: 0 type errors.
   - `npm.cmd run build`: Next.js 14 production build succeeds cleanly.
   - `py -m pytest`: 348 passed, 1 skipped (349 total) across full test suite.

6. **End-to-End Checklist Verification**:
   - **Confident Scan**: Local DINOv3 diagnosis returned immediately; `advisory_source: "pending"` with `standard_advisory` populated.
   - **Borderline Scan**: Escalated through unified verifier call, returning `advisory_source: "specimen"` and validated `specimen_advisory`.
   - **Guest Scan**: `generate_advisory=false`, returns `advisory_source: "standard"` and `standard_advisory`.
   - **OOD Image**: Peak cosine check triggers `is_ood: true`, `advisory_source: "none"`, `standard_advisory: null`, `specimen_advisory: null`.
   - **Gemini Key Removed**: Fail-open fallback gracefully serves `advisory_source: "standard"`.
   - **Language Toggle (EN/FIL)**: Instant toggle switches between `.en` and `.fil` blocks without refetch.
   - **History Reopen**: Modal renders leaf-specific severity, stage, distribution, symptom profile, and prioritized IPM directives.
   - **Prescription Card Export**: Printable card includes foliar severity, disease stage, symptom profile, and prioritized tier.
