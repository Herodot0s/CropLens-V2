<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-desktop-mobile-top-pill-navbar-overhaul -->
<!-- DSH-CREATED: 2026-11-09T07:03:20.000Z -->
# 01: Desktop & Mobile Top Floating Pill Navbar Overhaul (Home, History, Classes Soon, and SCAN CTA)

**What to build:** Overhaul the top floating pill navigation bar across both desktop and mobile viewports so that the primary call-to-action pill button displays `SCAN` instead of `LET'S GO`, the navigation links present `Home`, `History`, and `Classes` (with a `Soon` badge indicating the upcoming 24-class foliar disease library across supported crops) plus conditional `Admin` access, and the top pill header is visible on mobile screens with full access to the expandable mobile navigation sheet and authentication controls.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] English shell localization dictionary includes keys for the `Classes` navigation label, the `Soon` badge indicator, and the `SCAN` call-to-action button, while keeping the Filipino dictionary strictly scoped to diagnostic findings and Philippine IPM remediation under ADR-0025.
- [x] Both the desktop right-hand buttercup-yellow pill CTA button and the mobile compact pill CTA button display `SCAN` (replacing `LET'S GO`) and route directly to the foliar scanner.
- [x] Desktop center navigation links and mobile expandable sheet navigation items display `Home`, `History`, and `Classes` with a visible `Soon` badge (`aria-disabled="true"`), plus the conditional `Admin` link for authenticated administrators.
- [x] Redundant `Scan Leaf` text links and the oversized `"Photography Directives for Clear Diagnosis"` (`Guidelines`) link are removed from both desktop and mobile navigation lists.
- [x] The top floating pill header is visible on mobile viewports (`<768px`), displaying the monochrome CropLens wordmark, compact `SCAN` CTA button, and hamburger menu toggle (`Menu`/`X`) that opens and closes the mobile navigation sheet (`Home`, `History`, `Classes (Soon)`, and `Sign In` / `Sign Out` controls) with minimum 48px touch targets.
- [x] Automated PWA/UI contract tests and bilingual dictionary verification pass for the updated navbar behavior.

## Comments

### Resolution Summary
- **Primary CTA Updated**: Replaced "LET'S GO" with "SCAN" (`nav.scanCta`) in both desktop and mobile floating pill CTA buttons routing to `/scan`.
- **Streamlined Navigation Taxonomy**: Streamlined desktop links and mobile expandable sheet to display `Home`, `History`, and `Classes` (with an accessible `Soon` badge indicator and `aria-disabled="true"`), plus conditional `Admin` access for authenticated admin users. Removed redundant `Scan Leaf` link and oversized `"Photography Directives for Clear Diagnosis"` link.
- **Restored Mobile Top Header Visibility**: Switched top `<header>` container from `hidden md:flex` to `flex flex-col items-center`, restoring visibility of the floating forest green pill header, CropLens wordmark, compact `SCAN` CTA, and mobile hamburger menu toggle on mobile viewports (`<768px`).
- **Two-Axis Code Review Hardening**: Applied spec and standards review fixes in `2fd2dd47`: added keyboard access (`role="link"`, `tabIndex={0}`, Enter/Space keydown handlers) for non-routed `Classes (Soon)` items, fixed mobile active link styling to deep emerald (`#144222`) instead of dark-mode zinc, aligned mobile sheet backdrop to `bg-ink/40` and container background to `bg-canvas`, and added responsive UI contract tests in `tests/test_web_pwa_arkui.py`.
- **Localization Compliance (ADR-0025)**: Defined shell navigation keys (`nav.classes`, `nav.soon`, `nav.scanCta`) strictly in the English dictionary (`en`), leaving `fil` scoped to diagnostic findings and IPM remediation.
