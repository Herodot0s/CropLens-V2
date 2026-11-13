<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-viewport-container-and-navbar-rebalance -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 01: Viewport Container Expansion (1140px), Navbar Profile Rebalance, and Guarantees Grid

**What to build:** Expand the home page layout container and floating pill navbar to `max-w-[1140px]` with `24px–32px` horizontal padding (`px-6 sm:px-8`), eliminating the "skinny column" desktop bottleneck. Rebalance the top navbar profile controls so `Log Out` is styled as a subtle ghost/outline button next to `Lhar Sabinorio`, reserving high-contrast buttercup yellow pill styling exclusively for the `SCAN` CTA. Expand the *Four Field-Tested Guarantees* section to the full 1140px container (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6`) so card headings fit comfortably on 1–2 lines without awkward 3-line wrapping.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Main layout containers across the Home page (`web/src/app/page.tsx`), guarantees section, and footer expand to `max-w-[1140px]` with responsive horizontal gutters (`px-6 sm:px-8`).
- [x] Floating pill navbar in `web/src/components/navbar.tsx` expands to `max-w-[1140px]` on desktop.
- [x] User profile in `navbar.tsx` displays the user name (`Lhar Sabinorio`) and role badge with a subtle ghost/outline `Log Out` button (`variant="ghost" text-white/80 hover:text-white hover:bg-white/10 border border-white/20`), reserving high-contrast bright yellow styling strictly for `SCAN`.
- [x] *Four Field-Tested Guarantees* grid spans the widened container on desktop without 3-line heading wrapping collisions.
- [x] Existing guarantee and navbar tests pass with updated container assertions.

## Comments

### Resolution Summary
- **Floating Navbar (`web/src/components/navbar.tsx`)**: Widened floating pill container to `max-w-[1140px]`. Displayed user profile `Lhar Sabinorio` with Urban Farmer / Admin role badge. Restyled the sign-out action as a ghost/outline button (`variant="ghost" text-white/80 hover:text-white hover:bg-white/10 border border-white/20`), preserving the bright buttercup yellow pill strictly for `SCAN`.
- **Page Layout & Guarantees (`web/src/app/page.tsx`)**: Replaced `max-w-5xl px-4` containers with `max-w-[1140px] px-6 sm:px-8`. Widened the *Four Field-Tested Guarantees* grid to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6`, preventing 3-line heading wraps.
- **Verification**: Verified via `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` and `web/src/__tests__/guarantee-card.test.ts`.
