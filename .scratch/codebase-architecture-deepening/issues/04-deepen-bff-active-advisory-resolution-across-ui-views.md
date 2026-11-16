<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Deepen Next.js BFF Active Advisory View-Model Resolution Across Scan, Prescription, and History Views -->
<!-- DSH-STATUS: closed -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: codebase-architecture-deepening/spec.md -->
<!-- DSH-CREATED: 2026-11-13T14:00:00.000Z -->

# 04: Deepen Next.js BFF Active Advisory View-Model Resolution Across Scan, Prescription, and History Views

**Parent:** [spec.md](../spec.md)

**What to build:** The Next.js BFF active advisory resolver returns the complete localized view-model (`scientificName`, `clinicalDescription`, `lesionDistribution`, `symptomProfile`, and `remediation`) alongside existing status and severity fields for both English and Tagalog. The Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal consume these pre-resolved fields directly instead of duplicating specimen-vs-standard language block extraction.

**Blocked by:** None (can start immediately)

**Status:** resolved (`feature/codebase-architecture-deepening` @ `698bf37d`, refined @ `cbfdb67f`)

- [x] `resolveActiveAdvisory(record, lang)` and `ActiveAdvisoryResolution` resolve `scientificName`, `clinicalDescription`, `lesionDistribution`, `symptomProfile`, and `remediation` for English and Tagalog while preserving all existing fields
- [x] Scan workstation, Mobile Outcomes Sheet, Prescription Card dialog, and History modal consume the resolved fields from `resolveActiveAdvisory`
- [x] Vitest unit tests verify the extended `resolveActiveAdvisory` fields across Specimen Advisory, Standard Advisory, pending, and legacy records in both `en` and `fil`
- [x] All Next.js Vitest suites, bilingual i18n verification, Next.js production build, and PWA UI contract tests pass
