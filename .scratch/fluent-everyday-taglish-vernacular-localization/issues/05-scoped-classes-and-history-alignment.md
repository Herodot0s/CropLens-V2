<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Scoped /classes Catalog and /history Inspection QC Taglish Alignment -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: fluent-everyday-taglish-vernacular-localization/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: fluent-taglish-localization-ticket-05 -->
<!-- DSH-CREATED: 2026-11-21T02:10:00.000Z -->

# 05: Scoped `/classes` Catalog and `/history` Inspection QC Taglish Alignment

**Parent:** [spec.md](../spec.md)

**Milestone:** M3 — Scoped `/scan`, `/classes`, `/history` & Summary Card

**What to build:**
- **Diagnostic Class Catalog (`web/src/app/classes/_components/ClassesCatalogClient.tsx`)**:
  - Replace all hardcoded inline Filipino ternary strings (`"Tagalog"`, `"Spot / Sintomas: "`, `"Texture: "`, `"English o Tagalog"`, `"2x Zoom"`/`"1x Fit"`, `"Tungkol sa Sakit / Peste"`, `"Pinapayagang Active Ingredients (DA / FPA)"`, `"FPA Reviewed"`, inline chemical-free messages, etc.) with centralized `tDiagnostic(...)` calls backed by `web/src/lib/i18n.ts`.
  - Verify canonical QC Taglish copy under `FIL`: `"Piliin ang Tanim"`, `"Lahat ng Tanim"`, `"Lahat ng Uri"`, `"Fungal (Amag)"`, `"Bacteria"`, `"Virus at Peste"`, `"Healthy na Dahon"`, `"{shown} sa {total} na kondisyon"`, `"Tingnan ang Sintomas at Pag-aalaga"`, `"Bumalik"`, `"Susunod"`, and `"Filipino"` (zero `"Tagalog"` / `"Taglish"` / `"lunas"`).
- **Diagnostic Scan Record History (`web/src/app/history/page.tsx` & `web/src/app/history/_components/*`)**:
  - Wire `history/page.tsx` and extracted components (`HistoryHeroTrio.tsx`, `HistoryInspectionDialog.tsx`, `HistoryRecordCard.tsx`, `types.ts`) to centralized `tDiagnostic(...)` keys in `web/src/lib/i18n.ts`.
  - Replace the hardcoded `diagnosticLanguage === "fil"` guest callout block in `history/page.tsx` with `history.guestCalloutTitle`, `history.guestCalloutBody`, `history.guestSignInCta`, and `history.guestScanCta` in warm conversational QC Taglish (`mo`/`ka`).
  - Replace inline strings in `HistoryInspectionDialog.tsx` (`"Out-of-Distribution"`, `"Lala ng Sakit sa Dahon"`, `"Stage ng Sakit"`, `"Kalat ng mga Batik"`, `"2x Zoom"`/`"1x Fit"`, etc.) with `i18n.ts` keys (`"Lala ng Damage sa Dahon"`, `"Stage ng Sakit"`, `"Kalat ng Spots"`, `"Profile Ko"`, `"Piliin ang Tanim"`, `"Lahat ng Tanim"`, etc.) and ensure zero `"lunas"` outside the disclaimer.
- **Vitest Suites (`web/src/__tests__/classes-catalog-page.test.tsx`, `web/src/__tests__/history-guest-and-concurrency.test.tsx`)**:
  - Update legacy assertions (e.g., `"Nagpapakita ng 24 sa 24 Kondisyon"`, `"Salain sa Pananim"`) to verify canonical QC Taglish strings (`"{shown} sa {total} na kondisyon"`, `"Tingnan ang Sintomas at Pag-aalaga"`, `"Piliin ang Tanim"`, `"Profile Ko"`, conversational guest callout, `"Kalat ng Spots"`, `"Filipino"` naming, and zero `"lunas"`).

**Blocked by:** #01, #02

**Status:** ready-for-agent

- [ ] `ClassesCatalogClient.tsx` reads all scoped Filipino labels, category chips, counts, CTA (`"Tingnan ang Sintomas at Pag-aalaga"`), and modal headings from `i18n.ts` with zero `"Tagalog"` or `"lunas"`
- [ ] `history/page.tsx` and `history/_components/*` read filters (`"Piliin ang Tanim"`, `"Lahat ng Tanim"`), `"Profile Ko"`, conversational guest callout, and inspection dialog labels from `i18n.ts` with zero hardcoded archaic strings or `"lunas"` outside the disclaimer
- [ ] `classes-catalog-page.test.tsx` and `history-guest-and-concurrency.test.tsx` updated and passing under `npm.cmd --prefix web test`, and `tsc --noEmit` exits 0
