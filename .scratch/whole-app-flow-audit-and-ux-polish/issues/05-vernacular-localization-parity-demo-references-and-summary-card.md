<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-05 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 05: `Vernacular Localization` Parity, Demo `Advisory References`, & Summary Card Polish

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Add `rx.cloudVerified`, `rx.foliarSeverityLabel`, `rx.diseaseStageLabel`, and `rx.lesionDistributionHeading` keys in `web/src/lib/i18n.ts` (`en` and `fil`).
- Enrich `FIELD_DEMO_SAMPLES` in `web/src/lib/demo-samples.ts` via `enrichStandardAdvisory` from `./advisory-server` so all demo specimens expose real curated `Advisory References`, citation mappings, and review attribution from `corpus-advisories.json`.
- Suppress duplicate `Tagalog: ...` / `({vernacularTitle})` subtitles when `diagnosticLanguage === "fil"` (or matching `conditionTitle`) in `web/src/app/scan/_components/DiagnosisWorkstation.tsx` and `web/src/components/prescription-card-dialog.tsx`.
- Localize `Cloud Verified`, `Foliar Severity`, `Disease Stage`, and `Lesion Distribution` labels in `DiagnosisWorkstation.tsx` and `PrescriptionCardDialog`, remove `line-clamp-2` on `lesionDistribution`, handle `FIL` rationale cleanly, and remove the redundant footer Print button in `PrescriptionCardDialog`.
- Update `web/src/__tests__/diagnostic-summary-card.test.tsx`.

**Blocked by:** None

**Status:** in-progress

- [ ] Duplicate `Tagalog:` line suppressed in `FIL` across `DiagnosisWorkstation` and `PrescriptionCardDialog`.
- [ ] All diagnostic finding labels localized in `FIL` without `Lesion Distribution` truncation.
- [ ] `PrescriptionCardDialog` renders exactly one `Print / Save PDF Summary` button.
- [ ] `FIELD_DEMO_SAMPLES` expose canonical `Advisory References` from `corpus-advisories.json`.
