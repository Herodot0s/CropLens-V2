<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Navbar Mobile & Desktop UI Overhaul, SCAN CTA, and Classes (Soon) Library Navigation -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-navbar-mobile-desktop-classes-soon-20261109 -->
<!-- DSH-CREATED: 2026-11-09T06:53:00.000Z -->

## 维护者原话

出处：本会话（2026-11-09）
> /to-spec in @[web/src/components/navbar.tsx] fix the UI in mobile and in desktop instead of lets go, make it SCAN button and the content of the navbar should be, Home, History, Classes. The classes page (Soon) is the list diseases every crop of our system can detect and its like a library (Were going to develop that later).

## Problem Statement

Urban Farmers, QCU students, and field evaluators navigating the CropLens V2 web application experience broken mobile UI rendering, cluttered desktop navigation links, and ambiguous call-to-action labeling across viewports:
1. **Cluttered Desktop Navbar & Overlong Link Labels**: In the desktop floating pill navigation bar, the center navigation links include a redundant `Scan Leaf` item alongside `Home` and `History`, plus a fourth link bound to `home.photography.title` that renders the full six-word section heading `"Photography Directives for Clear Diagnosis"` directly inside the pill bar. This stretches the navigation container and creates visual clutter.
2. **Vague Primary Call-to-Action Copy**: Both the desktop and mobile buttercup-yellow pill CTA buttons display `"LET'S GO"`, which fails to communicate the primary action of launching the foliar scanner (`"SCAN"`).
3. **Missing Diagnostic Class Library Entry (`Classes` - Soon)**: The navigation bar lacks an entry for `Classes` (`Soon`), which will serve as the system's foliar pathology reference library cataloging all 24 Diagnostic Classes across Kamatis (Tomato), Talong (Eggplant), and Okra.
4. **Hidden Mobile Top Navbar & Inaccessible Auth Controls**: The outer `<header>` element in the top navigation component is hidden on viewports below `768px` (`hidden md:flex`), completely suppressing the mobile floating pill header, the CropLens brand wordmark, the compact mobile CTA button, the hamburger menu toggle, and mobile `Sign In` / `Sign Out` / `Admin` session controls—even though the mobile menu sheet and backdrop scrim exist inside the component.
5. **Transparent Mobile Bottom Dock Bleeding Over Page Content**: On mobile viewports (`<768px`), the sticky bottom action dock applies an opacity modifier (`bg-canvas/95`) to a hexadecimal CSS variable (`--canvas: #ffffff`), which fails to generate a background fill in Tailwind CSS v3. As a result, the bottom navigation bar renders completely transparent over scrolling page cards and specimen titles, creating severe text overlap and visual corruption, while still displaying the legacy `Guide` tab instead of aligning with the `Home`, `Scan`, `History`, and `Classes (Soon)` navigation structure.

## Solution

Overhaul the desktop and mobile navigation UI to establish a clean, high-contrast, consistent navigation hierarchy across all screen sizes:
1. **Focused Navigation Content (`Home`, `History`, `Classes` (Soon))**:
   - Streamline the navigation items in both the desktop center navigation bar and the mobile expandable navigation sheet to strictly present:
     - `Home` (routing to `/`)
     - `History` (routing to `/history` to inspect Diagnostic Scan Records)
     - `Classes` accompanied by a distinct `Soon` pill badge (representing the upcoming Diagnostic Class library of detectable Foliar Conditions across supported crops)
     - Conditional `Admin` link (routing to `/admin` when an authenticated Admin user is signed in)
   - Remove the redundant `Scan Leaf` link and the oversized `"Photography Directives for Clear Diagnosis"` (`Guidelines`) link from the navigation bar.
2. **Direct `SCAN` Primary Call-to-Action Button**:
   - Replace `"LET'S GO"` with `"SCAN"` on both the desktop right-hand buttercup-yellow pill button and the mobile compact pill button in the top navigation bar, routing directly to `/scan`.
3. **Restored Mobile Floating Pill Header & Expandable Menu**:
   - Restore mobile visibility on the top `<header>` container (`flex` instead of `hidden md:flex`) so mobile viewports display the floating forest-green pill bar (`#144222`) with the crisp white CropLens wordmark on the left, and the compact `"SCAN"` pill CTA + accessible hamburger menu button (`Menu`/`X`) on the right.
   - Ensure the mobile expandable sheet (`#mobile-nav-menu`) cleanly lists `Home`, `History`, `Classes` (`Soon`), conditional `Admin`, and the `Sign In` / `Sign Out` account controls with minimum 48px touch targets.
4. **Opaque, Synchronized Mobile Bottom Action Dock**:
   - Fix the transparent background overlap bug on the mobile bottom dock by applying a solid, opaque surface token (`bg-canvas`) with a crisp top hairline border (`border-t border-hairline`) so scrolling content never bleeds through the dock.
   - Synchronize the fourth dock slot with the updated navigation taxonomy by replacing `Guide` with `Classes` (`Soon`), maintaining `Home`, the prominent 56px `Scan` camera shutter button, `History`, and `Classes` (`Soon`).

## User Stories

1. As an Urban Farmer on desktop, I want the primary call-to-action button on the right side of the navbar to read `SCAN` instead of `LET'S GO`, so that I immediately know clicking it launches the foliar diagnostic scanner.
2. As an Urban Farmer on mobile, I want the compact call-to-action button in the top pill navbar to read `SCAN` instead of `LET'S GO`, so that the primary action label is concise, clear, and fits comfortably on narrow screens.
3. As an Urban Farmer, I want the main navigation bar to display `Home`, `History`, and `Classes`, so that the navigation bar is clean, balanced, and free of redundant or overflowing text links.
4. As an Urban Farmer, I want the oversized `"Photography Directives for Clear Diagnosis"` text link removed from the navbar, so that the floating pill header maintains a compact, scannable width on desktop screens.
5. As an Urban Farmer, I want the redundant `Scan Leaf` text link removed from the center navbar links, so that it does not duplicate the dedicated yellow `SCAN` CTA button.
6. As an Urban Farmer or Agriculture Student, I want to see a `Classes` item with a visible `Soon` badge in the navbar, so that I know a comprehensive library of detectable Foliar Conditions across all supported crops is coming soon.
7. As an Urban Farmer interacting with the `Classes (Soon)` item in the desktop or mobile navigation, I want it to clearly indicate its upcoming status (via a `Soon` badge, descriptive `title` / `aria-label`, and non-breaking interaction), so that I am not routed to a broken 404 page before the library is built.
8. As an Urban Farmer on a mobile phone (`<768px`), I want the top floating pill navbar to be visible with the CropLens wordmark, `SCAN` button, and menu toggle, so that I have consistent brand context and access to account sign-in/sign-out on mobile.
9. As an Urban Farmer on mobile, I want tapping the hamburger menu button in the top pill navbar to open the expandable mobile navigation card showing `Home`, `History`, `Classes (Soon)`, and my authentication status (`Sign In` or profile + `Sign Out`), so that all top-level navigation and account actions are reachable in one tap.
10. As an Urban Farmer on mobile, I want the expandable mobile menu to close automatically when I tap the backdrop scrim, press `Escape`, or navigate to a new route, so that the menu never gets stuck open over the viewport.
11. As an Urban Farmer scrolling through the landing page on mobile, I want the bottom action dock to have a solid, opaque background (`bg-canvas`), so that underlying specimen cards and text never bleed through the dock icons and labels.
12. As an Urban Farmer using the mobile bottom action dock, I want the four dock items to be `Home`, `Scan` (56px camera shutter), `History`, and `Classes` (`Soon`), so that the bottom thumb-zone dock mirrors the top-level navigation taxonomy.
13. As an Admin user, I want the `Admin` navigation link to remain accessible in both the desktop navbar and the mobile expandable menu when I am signed in with the `Admin` role, so that I can still inspect campus-wide diagnostic telemetry.
14. As an Urban Farmer, I want all interactive navigation links and buttons on mobile to meet the minimum 48px touch target requirement (`min-h-[48px]` in the mobile menu and bottom dock), so that field operation remains accurate and ergonomic.
15. As a Screen Reader User, I want the `Classes (Soon)` navigation item to expose clear accessibility attributes (`aria-disabled="true"` and descriptive `aria-label`), so that assistive technologies announce both the Diagnostic Class library name and its upcoming status.
16. As a Developer maintaining Vernacular Localization (ADR-0025), I want all navigation shell keys (`nav.home`, `nav.history`, `nav.classes`, `nav.soon`, `nav.scanCta`, `dock.classes`) defined in the authoritative English shell dictionary while keeping the Filipino dictionary strictly scoped to diagnostic findings and IPM remediation, so that `verify-i18n.js` passes with 100% compliance.

## Implementation Decisions

- **Navigation Taxonomy & Content (`Home`, `History`, `Classes (Soon)`)**:
  - In the top navigation component (`Navbar`), replace the center desktop link list and the mobile expandable sheet link list with three core items:
    1. `Home` (`/`)
    2. `History` (`/history`)
    3. `Classes` rendered with an inline `Soon` pill badge (`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#fef08a]/20 text-[#fef08a] border border-[#fef08a]/40` in the dark green pill navbar) and `aria-disabled="true"` (preventing navigation to an unbuilt route while communicating that the Diagnostic Class library for all supported crops is coming soon).
  - Preserve the conditional `Admin` link (`/admin`) for users whose resolved profile role is `"admin"`.
  - Remove the `Scan Leaf` text link and the `Guidelines` / `"Photography Directives for Clear Diagnosis"` anchor link from both desktop and mobile menus.
- **Primary `SCAN` CTA Button**:
  - Update the desktop right-side CTA pill Link (`/scan`) and the mobile top-bar compact CTA pill Link (`/scan`) from `"LET'S GO"` to `"SCAN"` (`t("nav.scanCta", "SCAN")`).
- **Mobile Top Pill Navbar Visibility & Ergonomics**:
  - Change the `<header>` wrapper in `Navbar` from `hidden md:flex` back to `flex` (`sticky top-0 z-50 w-full py-2.5 sm:py-4 px-3 sm:px-6 flex flex-col items-center pointer-events-none select-none`), ensuring the floating `#144222` pill header renders cleanly across both mobile (`<768px`) and desktop (`>=768px`) viewports without colliding with page content.
  - Ensure the mobile menu toggle button and mobile sheet items provide accessible, high-contrast touch targets (`min-h-[48px]` for sheet links) and clean visual spacing.
- **Mobile Bottom Action Dock Opacity & Alignment**:
  - In `BottomActionDock`, replace `bg-canvas/95` (which fails to resolve alpha on CSS hex variables in Tailwind v3 and renders transparent) with solid `bg-canvas` (`background-color: var(--canvas, #ffffff)`), ensuring 100% opaque coverage over scrolling page content.
  - Update the fourth item in `BottomActionDock` from `Guide` (`/#photography-directives`) to `Classes` (`Soon`) with a compact `Soon` badge indicator and `BookOpen` / library icon, keeping `Home`, `Scan` (56px camera shutter button), `History`, and `Classes (Soon)` consistent between the top navbar and bottom dock.
- **English Shell Localization Keys (ADR-0025)**:
  - Add `"nav.classes": "Classes"`, `"nav.soon": "Soon"`, `"nav.scanCta": "SCAN"`, and `"dock.classes": "Classes"` to the English (`en`) dictionary in `i18n.ts`. Per ADR-0025, `nav.*` and `dock.*` shell keys remain English-only and are not added to the scoped `fil` diagnostic dictionary.

## Testing Decisions

- A good test validates user-visible navigation structure, accessible attributes, CTA labels, mobile/desktop responsive classes, and localization invariants rather than internal React state implementation details.
- **Primary Testing Seam — Automated PWA & UI Contract Suite (`tests/test_web_pwa_arkui.py`) + Bilingual Verifier (`web/scripts/verify-i18n.js`) + Next.js Production Build (`npm run build`)**:
  1. **Navbar Content & CTA Contract**: Verify `Navbar` renders `Home`, `History`, and `Classes` with the `Soon` badge, renders `SCAN` as the primary CTA button (and no longer contains `LET'S GO` or `home.photography.title`), and remains visible on mobile (`flex` instead of `hidden md:flex`).
  2. **Mobile Bottom Dock Opacity & Tab Contract**: Verify `BottomActionDock` uses solid `bg-canvas` (not transparent `bg-canvas/95`) and renders the four tabs (`Home`, `Scan`, `History`, `Classes` / `Soon`).
  3. **Localization & Production Compilation Seam**: Verify `node web/scripts/verify-i18n.js`, `pytest tests/test_web_pwa_arkui.py`, and `npm run build` in `web/` pass with zero errors.
- Prior art: `TestFieldReadyDiagnosticIntakeContract`, `TestDualModeSplitPlaneAndSunlightModeContract`, and `TestI18nKeyParityContract` in `tests/test_web_pwa_arkui.py`.

## Out of Scope

- Building the full `/classes` library page and disease encyclopedia detail views (explicitly marked `Soon` for future development).
- Modifying the DINOv3 PyTorch model, FastAPI inference endpoints, or the 24 canonical Diagnostic Classes in `advisories.json`.
- Changing authentication backend routes or Supabase database schemas.

## Further Notes

- The floating pill navbar retains its signature deep forest green (`#144222`) surface and buttercup yellow (`#fef08a`) `SCAN` button while the mobile bottom dock uses the solid `bg-canvas` surface token from the Redwood Botanical neutral ladder.
