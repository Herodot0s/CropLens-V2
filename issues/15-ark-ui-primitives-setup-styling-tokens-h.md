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

Status: ready-for-agent
Blocked by:
Labels: ready-for-agent

## Comments


## Answer

