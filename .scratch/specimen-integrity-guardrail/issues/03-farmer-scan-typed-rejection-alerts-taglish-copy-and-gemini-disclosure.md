<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Farmer /scan Typed Rejection Alerts, Bilingual QC Taglish Copy, and Universal Gemini Disclosure -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: specimen-integrity-guardrail/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: specimen-integrity-guardrail-ticket-03 -->
<!-- DSH-CREATED: 2026-11-30T11:52:00.000Z -->

# 03: Farmer /scan Typed Rejection Alerts, Bilingual QC Taglish Copy, and Universal Gemini Disclosure

**Parent:** [spec.md](../spec.md)

**What to build:** Upgrade the farmer-facing `/scan` experience so every **Specimen Integrity Rejection** explains clearly *why* an upload was blocked in English and everyday Metro Manila / Quezon City Taglish (`ADR-0025`, `ADR-0030`, `ADR-0031`), and ensure every visitor sees an accurate Google Gemini processing disclosure (`ADR-0036`):
- Add bilingual `EN` and `FIL` localization entries (keeping full parity across i18n dictionaries and JSON locale files, and passing all banned-term and Taglish register checks) for all five `rejection_reason` codes (`composite_or_collage`, `multi_species_frame`, `digitally_edited_or_annotated`, `indirect_or_synthetic_media`, `insufficient_leaf_quality`) covering title, explanation, and actionable recapture advice.
- Update the `/scan` rejection alert card and modal warning dialog to render the tailored copy when `rejection_reason` is present—and fall back gracefully to existing **Out-of-Distribution Rejection** copy when `rejection_reason` is null—while updating the Recapture Quality Checklist to require an original, unedited single-leaf photo (no collages, drawings/markers, or screenshots).
- Update the `/scan` header Google Gemini disclosure banner so it displays to **all** visitors (both guests and signed-in **Urban Farmers**), tailoring the guest wording to image integrity and species verification and the signed-in wording to integrity, verification, and scan-specific **Specimen Advisory** generation.
- Verify bilingual parity, TypeScript types, and rendered `/scan` component behavior with the i18n verification suite and Vitest UI tests.

**Blocked by:**
- `01: Always-On Multimodal Specimen Integrity Gate and FastAPI Contract`
- `02: ADR-0032 Database Migration, Immutability Trigger, and BFF Scan Persistence`

**Status:** done

- [x] Tailored `EN` and everyday QC Taglish (`FIL`) titles, explanations, and recapture guidance render in both the `/scan` alert card and dialog for all 5 `rejection_reason` codes
- [x] Generic **Out-of-Distribution Rejection** copy continues rendering cleanly whenever `rejection_reason` is omitted or null
- [x] Recapture Quality Checklist explicitly instructs unedited single-leaf photos without collages, drawn markers, or screenshots in both `EN` and `FIL`
- [x] Google Gemini disclosure notice is visible on `/scan` for both guests (integrity & species check) and signed-in Urban Farmers (integrity, verification & Specimen Advisory)
- [x] Bilingual i18n verification (`verify:i18n`), TypeScript check, and `/scan` Vitest UI tests pass

## Comments

- Implemented on `feature/specimen-integrity-guardrail` (`c0480880`, shared `SpecimenIntegrityNotice` / `SpecimenIntegrityDetails` deduplicated in `8b10b5b0`): `web/src/lib/i18n.ts`, `web/src/locales/{en,fil}.json`, `web/scripts/verify-i18n.js`, `web/src/app/scan/page.tsx`, `web/src/app/scan/_components/OodWarningDialog.tsx`, `web/src/app/scan/_components/DiagnosisWorkstation.tsx`, and `web/src/__tests__/specimen-integrity-scan-ui.test.tsx`. `i18n:verify` (`596 EN / 322 FIL`), `tsc --noEmit`, and Vitest (`462/462`) pass green.
