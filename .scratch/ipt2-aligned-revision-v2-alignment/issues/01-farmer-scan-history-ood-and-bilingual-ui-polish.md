<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Farmer Scan, History, OOD, and Bilingual UI Polish -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: ipt2-aligned-revision-v2-alignment/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: ipt2-alignment-ticket-01 -->
<!-- DSH-CREATED: 2026-11-26T03:32:00.000Z -->

# 01: Farmer Scan, History, OOD, and Bilingual UI Polish

**Parent:** [spec.md](../spec.md)

**What to build:** Fix the live farmer-facing UI/UX defects across Home, `/scan`, `/history`, Password Reset, and localization metadata so the application behaves cleanly and matches documented guarantees prior to visual re-capture:
- **Home-to-Scan Crop Handoff**: Keep crop selection pills optional on Home (`/`), store any chosen crop in session storage, and update `/scan` mount initialization to read and pre-populate that crop while continuing to enforce mandatory crop selection at scan submission (preserving backward-compatible `'auto'` API fallback).
- **Non-Destructive Archival Copy (`/history`)**: Update the Saved History record card action button and confirmation prompt in both English (`EN`) and Filipino (`FIL`) from destructive deletion / photo-removal wording (`"Delete Scan"`, warning that the leaf image will be removed) to clear non-destructive soft-archival copy consistent with `Diagnostic Scan Record` immutability.
- **History Inspection Image Layout**: Fix the History Inspection modal preview container layout so the full leaf photograph renders visibly at natural aspect without collapsing to a ~15px sliver over whitespace.
- **OOD & Crop Mismatch Dialog**: Fix button text wrapping and sizing so the `Crop Mismatch Rejection` switch-crop CTA never truncates (`"Switch to Eggplant & Diagnos"`), and relabel the Tier-2 `Cloud Diagnostic Verifier` `Out-of-Distribution Rejection` confidence badge (`"Confidence: 100.0%"`) across `EN` and `FIL` to explicit non-leaf confirmation wording so reviewers never mistake it for disease certainty.
- **Specimen Preview `Vernacular Localization`**: Wire the Leaf Specimen Preview module to resolve its headers and frame labels through the scoped diagnostic translator (`FIL`) rather than English-only shell translation.
- **Copy & Manifest Hygiene**: Remove `"campus email"` from the Password Reset form and `"(Soon) Public Access"` from Home Guarantee Card #2; update the PWA web manifest theme and background colors from legacy dark values to Canopy Forest / Redwood Botanical tones; and remove the dead offline-queue localization key while preserving 100% `EN`/`FIL` dictionary parity.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Selecting an optional crop on Home pre-populates `/scan` on mount while keeping Home selection optional and `/scan` submission crop-gated
- [ ] Saved History archival button and confirmation modal read accurately as non-destructive soft archival in both `EN` and `FIL` without claiming leaf photo deletion
- [ ] History Inspection modal renders the full leaf specimen image cleanly with zero ~15px collapsed sliver
- [ ] Out-of-Distribution & Crop Mismatch dialog displays unclipped crop-switch CTA text and an unambiguous non-leaf confirmation badge on Tier-2 OOD rejections in both `EN` and `FIL`
- [ ] Leaf Specimen Preview switches to everyday Quezon City Taglish (`FIL`) alongside the diagnosis panel when `Vernacular Localization` is active
- [ ] Password Reset removes `"campus email"`, Home Guarantee Card #2 removes `"(Soon) Public Access"`, PWA manifest uses active brand colors, and the dead offline-queue localization key is removed
- [ ] Web Vitest suite, localization parity verification, TypeScript check, and Next.js production build all pass cleanly
