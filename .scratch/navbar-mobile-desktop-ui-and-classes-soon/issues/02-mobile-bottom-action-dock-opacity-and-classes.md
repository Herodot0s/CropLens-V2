<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-mobile-bottom-action-dock-opacity-and-classes -->
<!-- DSH-CREATED: 2026-11-09T07:03:21.000Z -->
# 02: Mobile Bottom Action Dock Opacity Fix & Classes (Soon) Tab Alignment

**What to build:** Fix the transparent background bleed-through bug on the mobile sticky bottom action dock by applying a solid, opaque canvas background and top hairline border so scrolling page cards and specimen titles never show through the dock, and align the fourth dock tab with the updated navigation taxonomy by replacing `Guide` with `Classes` (`Soon`).

**Blocked by:** 01: Desktop & Mobile Top Floating Pill Navbar Overhaul (Home, History, Classes Soon, and SCAN CTA)

**Status:** resolved

- [x] The mobile bottom action dock uses a solid, opaque background surface token (`bg-canvas`) and top hairline border instead of broken alpha-variable syntax (`bg-canvas/95`), completely eliminating text and card bleed-through on mobile viewports.
- [x] The fourth tab in the mobile bottom action dock displays `Classes` with a compact `Soon` indicator and `aria-disabled="true"` (replacing the legacy `Guide` scroll link), keeping the four thumb-zone slots (`Home`, prominent 56px `Scan` camera shutter, `History`, and `Classes (Soon)`) synchronized with the top navigation bar.
- [x] All interactive targets in the mobile bottom action dock maintain minimum 48px by 48px touch dimensions (56px by 56px for the central camera shutter) and zero elevation shadows (`shadow-none`).
- [x] Automated PWA/UI contract tests, bilingual dictionary verification, and the full Next.js production build complete with zero errors.

## Comments

### Resolution Summary
- **Mobile Bottom Dock Opacity Fixed**: Replaced broken alpha-hex CSS variable class `bg-canvas/95` with solid opaque `bg-canvas` (`background-color: var(--canvas, #ffffff)`) and `border-t border-hairline`, completely eliminating text bleed-through from underlying specimen cards during scrolling.
- **Synchronized Fourth Tab**: Replaced legacy `Guide` tab with `Classes` (`Soon`) tab equipped with `BookOpen` icon, `aria-disabled="true"`, and a compact `Soon` badge indicator matching the top navbar taxonomy.
- **Two-Axis Code Review Hardening**: Fixed classes tab `aria-label` to include `nav.classes` ("Classes (Soon)") and added keyboard navigation handlers (`role="link"`, `tabIndex={0}`, Enter/Space keydown) to match ticket #01.
- **Ergonomics & Touch Targets**: Verified minimum 48px by 48px touch targets for dock tabs (56px for central shutter button) and `shadow-none` elevation styling across mobile viewports.
- **Verification**: Verified via `TestMobileBottomActionDockOpacityAndClassesContract` in `tests/test_web_pwa_arkui.py`, `node web/scripts/verify-i18n.js`, and `npm run build`.
