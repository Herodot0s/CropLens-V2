<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: mobile-ergonomics-and-plain-language-farmer-ux/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: mobile-ergonomics-farmer-ux-ticket-02 -->
<!-- DSH-CREATED: 2026-11-19T08:00:00.000Z -->
# 02: Mobile Navigation Deduplication, ≥44px Touch Targets, and Home (`/`) Fold Compression

**Parent:** `mobile-ergonomics-and-plain-language-farmer-ux/spec.md`

**What to build:**
- `web/src/components/navbar.tsx`:
  - Rename `/classes` nav label fallback to `"Guide"`.
  - Hide the duplicate top-bar yellow `"SCAN"` pill on mobile viewports (`hidden md:inline-flex`) where `BottomActionDock` provides the center `Scan` shutter.
  - Enlarge the mobile hamburger menu button and brand logo link to `min-h-[44px] min-w-[44px]`.
- `web/src/components/bottom-action-dock.tsx`:
  - Update Tab 4 (`dock-classes-button`) to display `t("dock.classes", "Guide")` for `title`, `aria-label`, and label text while preserving `href="/classes"`.
- `web/src/app/page.tsx`:
  - Tighten mobile hero spacing (`py-5 sm:py-10 lg:py-14`, `text-2xl sm:text-4xl`).
  - Collapse the 3-step pipeline on `<640px` into a compact 1-line summary strip (`"1. Snap Leaf → 2. Get Diagnosis → 3. Follow Care Steps"`), keeping the 3-card stack on `sm:+`.
  - Remove the `"Research & ML Architecture Methodology"` accordion section and unused `RESEARCH_CARDS` from `/`.
- `web/src/app/_components/HeroIntakeConsole.tsx`:
  - Remove the `"COOPERATIVE DIAGNOSTIC ENGINE: READY"` banner (`statusOnline`).
  - Render the 3 crop scope pills (`Tomato`, `Eggplant`, `Okra`) in a single-row `grid-cols-3` bar with `min-h-[44px]` touch targets.
  - Compact mobile dropzone padding (`py-5 sm:py-10`) and remove scientific Latin binomials from sample leaf buttons.
- `web/src/app/_components/SupportedCropsRoster.tsx`:
  - Upgrade all condition links and `"+N more conditions"` toggle buttons to `min-h-[44px]`.
- Update `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` and `web/src/__tests__/guarantee-card.test.ts` to match ADR-0031 contracts.

**Blocked by:** Ticket 01 (`i18n.ts` dictionary updates)

**Status:** done

- [x] Navbar & BottomActionDock label `/classes` as `"Guide"`, hide mobile top `"SCAN"` pill, and enforce `≥44px` touch targets.
- [x] Home `/` compresses mobile hero fold, collapses pipeline on `<640px`, removes `"Research & ML Architecture Methodology"` and `"ENGINE: READY"`, and removes Latin binomials from sample buttons.
- [x] `SupportedCropsRoster` condition links and expand buttons meet `min-h-[44px]`.
- [x] `home-page-layout-and-hierarchy.test.tsx` and `guarantee-card.test.ts` pass.
