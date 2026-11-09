<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-mobile-bottom-action-dock-opacity-and-classes -->
<!-- DSH-CREATED: 2026-11-09T07:03:21.000Z -->
# 02: Mobile Bottom Action Dock Opacity Fix & Classes (Soon) Tab Alignment

**What to build:** Fix the transparent background bleed-through bug on the mobile sticky bottom action dock by applying a solid, opaque canvas background and top hairline border so scrolling page cards and specimen titles never show through the dock, and align the fourth dock tab with the updated navigation taxonomy by replacing `Guide` with `Classes` (`Soon`).

**Blocked by:** 01: Desktop & Mobile Top Floating Pill Navbar Overhaul (Home, History, Classes Soon, and SCAN CTA)

**Status:** ready-for-agent

- [ ] The mobile bottom action dock uses a solid, opaque background surface token (`bg-canvas`) and top hairline border instead of broken alpha-variable syntax (`bg-canvas/95`), completely eliminating text and card bleed-through on mobile viewports.
- [ ] The fourth tab in the mobile bottom action dock displays `Classes` with a compact `Soon` indicator and `aria-disabled="true"` (replacing the legacy `Guide` scroll link), keeping the four thumb-zone slots (`Home`, prominent 56px `Scan` camera shutter, `History`, and `Classes (Soon)`) synchronized with the top navigation bar.
- [ ] All interactive targets in the mobile bottom action dock maintain minimum 48px by 48px touch dimensions (56px by 56px for the central camera shutter) and zero elevation shadows (`shadow-none`).
- [ ] Automated PWA/UI contract tests, bilingual dictionary verification, and the full Next.js production build complete with zero errors.
