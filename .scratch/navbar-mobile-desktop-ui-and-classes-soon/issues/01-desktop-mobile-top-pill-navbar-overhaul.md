<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-desktop-mobile-top-pill-navbar-overhaul -->
<!-- DSH-CREATED: 2026-11-09T07:03:20.000Z -->
# 01: Desktop & Mobile Top Floating Pill Navbar Overhaul (Home, History, Classes Soon, and SCAN CTA)

**What to build:** Overhaul the top floating pill navigation bar across both desktop and mobile viewports so that the primary call-to-action pill button displays `SCAN` instead of `LET'S GO`, the navigation links present `Home`, `History`, and `Classes` (with a `Soon` badge indicating the upcoming 24-class foliar disease library across supported crops) plus conditional `Admin` access, and the top pill header is visible on mobile screens with full access to the expandable mobile navigation sheet and authentication controls.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] English shell localization dictionary includes keys for the `Classes` navigation label, the `Soon` badge indicator, and the `SCAN` call-to-action button, while keeping the Filipino dictionary strictly scoped to diagnostic findings and Philippine IPM remediation under ADR-0025.
- [ ] Both the desktop right-hand buttercup-yellow pill CTA button and the mobile compact pill CTA button display `SCAN` (replacing `LET'S GO`) and route directly to the foliar scanner.
- [ ] Desktop center navigation links and mobile expandable sheet navigation items display `Home`, `History`, and `Classes` with a visible `Soon` badge (`aria-disabled="true"`), plus the conditional `Admin` link for authenticated administrators.
- [ ] Redundant `Scan Leaf` text links and the oversized `"Photography Directives for Clear Diagnosis"` (`Guidelines`) link are removed from both desktop and mobile navigation lists.
- [ ] The top floating pill header is visible on mobile viewports (`<768px`), displaying the monochrome CropLens wordmark, compact `SCAN` CTA button, and hamburger menu toggle (`Menu`/`X`) that opens and closes the mobile navigation sheet (`Home`, `History`, `Classes (Soon)`, and `Sign In` / `Sign Out` controls) with minimum 48px touch targets.
- [ ] Automated PWA/UI contract tests and bilingual dictionary verification pass for the updated navbar behavior.
