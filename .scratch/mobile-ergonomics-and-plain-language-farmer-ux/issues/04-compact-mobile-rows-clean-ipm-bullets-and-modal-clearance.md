<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: mobile-ergonomics-and-plain-language-farmer-ux/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: mobile-ergonomics-farmer-ux-ticket-04 -->
<!-- DSH-CREATED: 2026-11-19T08:00:00.000Z -->
# 04: Compact Mobile Rows on `/classes` & `/history`, Clean IPM Bullets, and Modal/Dock Clearance

**Parent:** `mobile-ergonomics-and-plain-language-farmer-ux/spec.md`

**What to build:**
- `web/src/app/classes/page.tsx` & `web/src/app/classes/_components/ClassesCatalogClient.tsx`:
  - Update headings and metadata to `"Leaf Disease & Pest Guide"` and localize all supporting search, filter, badge, count, empty state, card CTA, and modal action controls via `tDiagnostic("classes.*")` when `FIL` is active.
  - Render compact `<640px` horizontal touch rows (`min-h-[76px]`, `64×64px` thumbnail + title, crop & localized category pill, 1-line summary, chevron) while preserving the `sm:+` visual card grid; keep Latin binomials inside the detail modal header only.
- `web/src/app/history/page.tsx`:
  - Localize supporting filter chips, counts, empty states, and action buttons via `tDiagnostic("history.*")`; strip `"On-Device DINOv3"`, `"Cloud Verified"`, `"Specimen Advisory"` badges from photo thumbnails and strip `"Cloud Verifier Rationale"` from farmer Details modal.
  - Render compact `<640px` horizontal touch rows (`64×64px` clean thumbnail + title, crop pill, confidence band, date, `44×44px` delete button) while preserving `sm:+` cards.
- `web/src/components/prescription-card-dialog.tsx`:
  - Remove `"Cloud Verifier Rationale"` and `"Cloud Verifier Reviewed"` telemetry from farmer-facing summary dialog while keeping `"Sources & Review"` (`AdvisorySourcesSection`).
- `web/src/components/phased-remediation.tsx`:
  - Remove inline `<CitationChipList>` brackets from individual treatment bullets while preserving `AdvisorySourcesSection` directly below.
- `web/src/components/ui/dialog.tsx`:
  - Raise `DialogBackdrop` / `DialogPositioner` to `z-[60]` with `pt-4 pb-4 sm:p-6`, `max-h-[88dvh] sm:max-h-[92vh]`, and `44×44px` close controls plus `pb-24` bottom dock clearance across routes.
- Update owned Vitest and Pytest contract suites.

**Blocked by:** Ticket 01 (`i18n.ts` dictionary updates)

**Status:** done

- [x] `/classes` renders compact `<640px` horizontal rows and full `FIL` control localization.
- [x] `/history` renders compact `<640px` horizontal rows, full `FIL` control localization, and removes pipeline badges / `"Cloud Verifier Rationale"`.
- [x] `PhasedRemediation` bullets omit inline `<CitationChipList>` chips while preserving `AdvisorySourcesSection`.
- [x] Dialogs use `z-[60]` with top-masthead and bottom-dock safe clearance.
- [x] All owned Vitest and Pytest suites pass.
