<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-visual-photography-directives-and-sample-output-preview -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 03: Visual "Show, Don't Tell" Photography Directives

**What to build:** In `PhotographyDirectives.tsx`, replace verbose text-only green/red boxes with side-by-side visual comparison thumbnails featuring clear `✓ Good` (green) and `✕ Avoid` (red) badges and descriptive ARIA labels across Directive 1 (Single Leaf vs Canopy), Directive 2 (Natural Daylight vs Glare/Shadow), and Directive 3 (70–80% Frame vs Far/Blurry).

**Blocked by:** Ticket 01 (container & layout foundation)

**Status:** resolved

- [x] `PhotographyDirectives.tsx` renders 3 directive cards with side-by-side visual comparison pairs with `✓ Good` and `✕ Avoid` badge overlays, descriptive `alt` text, and accessible ARIA attributes.

## Comments

### Resolution Summary
- **Visual Photography Directives (`web/src/app/_components/PhotographyDirectives.tsx`)**: Replaced text-heavy green/red boxes with side-by-side visual thumbnails (`✓ Good` emerald badge vs `✕ Avoid` rose badge) with descriptive `alt` text and ARIA attributes across all 3 directives. Expanded container to `max-w-[1140px] px-6 sm:px-8`.
- **Verification**: Verified via `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx`.
