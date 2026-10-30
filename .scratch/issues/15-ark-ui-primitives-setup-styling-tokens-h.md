<!-- DSH-IDEMPOTENCY-KEY: deck-e972bc3f-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:53:35.759Z -->
# Ark UI Primitives Setup, Styling Tokens & High-Contrast Sunlight Theme

## Parent
#14

## What to build
Install `@ark-ui/react` in the Next.js web application, configure Tailwind CSS to target Zag.js state-machine data attributes, and create typed accessible UI component wrappers in `web/src/components/ui/` (`tabs.tsx`, `dialog.tsx`, `accordion.tsx`, `segment-group.tsx`, `progress.tsx`, `toast.tsx`, `tooltip.tsx`). Configure design tokens in `web/src/app/globals.css` optimized for high-glare outdoor sunlight conditions and include print layout media queries.

## Acceptance criteria
- [ ] `@ark-ui/react` is added to `web/package.json` dependencies and installs cleanly.
- [ ] `web/tailwind.config.js` is updated with data-attribute variant matching (`data-state`, `data-selected`, `data-orientation`, `data-disabled`).
- [ ] Accessible, typed Ark UI component wrappers created under `web/src/components/ui/`: `tabs.tsx`, `dialog.tsx`, `accordion.tsx`, `segment-group.tsx`, `progress.tsx`, `toast.tsx`, `tooltip.tsx`.
- [ ] `web/src/app/globals.css` updated with high-contrast botanical tokens, dark mode palette, and `@media print` rules.
- [ ] `npm run build` in `web/` completes successfully without TypeScript or JSX errors.

## 进度

- 进度：100%（2026-10-31T01:34:36+08:00）：Completed Ark UI primitives setup, botanical tokens, sunlight theme, and verified npm run build cleanly.

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-30T17:34:43.201Z
Ticket #15 completed successfully:
1. `web/tailwind.config.js`: Added custom Tailwind plugin for Zag.js state-machine data attributes (data-selected, data-disabled, data-state, data-orientation, group/peer variants) along with botanical colors, sunlight high-contrast tokens, popover, and keyframe animations.
2. `web/src/app/globals.css`: Configured botanical design tokens (--botanical-chlorophyll, --botanical-foliar, --botanical-sprout, --botanical-canopy, --botanical-amber, --botanical-soil), dark mode palette, high-contrast sunlight mode (.sunlight / [data-theme="sunlight"]), field touch targets, and comprehensive @media print media queries.
3. `web/src/components/ui/`: Created typed, accessible Ark UI component wrappers:
   - tabs.tsx (Ark UI Tabs with styled List, Trigger, Content, Indicator)
   - dialog.tsx (Ark UI Dialog with Backdrop, Positioner, Content, Title, Description, CloseTrigger)
   - accordion.tsx (Ark UI Accordion with Item, ItemTrigger, ItemContent, ItemIndicator)
   - segment-group.tsx (Ark UI SegmentGroup with Item, ItemText, ItemControl, Indicator)
   - progress.tsx (Ark UI Progress with Track, Range, Label, ValueText, backwards-compatible with existing scan page usage)
   - toast.tsx (Ark UI Toast with createToaster and Toaster exported)
   - tooltip.tsx (Ark UI Tooltip with Trigger, Positioner, Content, Arrow)
4. Build verification: `npm run build` and `npx tsc --noEmit` succeed cleanly without any TypeScript or JSX errors.


## Answer

