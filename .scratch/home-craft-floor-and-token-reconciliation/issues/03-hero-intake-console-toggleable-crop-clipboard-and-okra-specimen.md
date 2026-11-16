<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-03-hero-intake-console-toggleable-crop-clipboard-and-okra-specimen -->
<!-- DSH-CREATED: 2026-11-13T12:48:00.000Z -->
# 03: Hero Intake Console Simplification, Toggleable Crop Scope, Clipboard Paste & Okra Specimen

**What to build:** Add authentic Okra pathology specimen (`okra-alternaria-leaf-spot`) sourced from the workspace dataset to `web/public/samples/` and `web/src/lib/demo-samples.ts`. Restructure `web/src/app/_components/HeroIntakeConsole.tsx`: restrict top header row strictly to title (`h2`) and static status badge (`bg-link` static dot, no `animate-pulse`, no `bg-brand-mark`), place subtitle and toggleable crop pills (`Tomato`, `Eggplant`, `Okra`) at full card width below, style active crop pills in Action Charcoal (`bg-primary text-on-primary border-primary`), allow clicking an active crop pill to toggle back to `null` and remove `sessionStorage` `croplens_selected_crop`, reflect active crop in dropzone prompt/CTA, remove duplicate `home.badge` and collapsible header photo-tips drawer, upgrade inline checklist pills to `text-xs px-2.5 py-1`, add `scroll-mt-24` on `#hero-intake-console`, and add `onPaste` clipboard image support.

**Blocked by:** 01

**Status:** resolved

- [x] Add authentic `okra-alternaria-leaf-spot` specimen image & JSON manifest to `web/public/samples/` and `web/src/lib/demo-samples.ts`.
- [x] Restructure `HeroIntakeConsole.tsx` header to single title + static `bg-link` status badge row and full-width subtitle + toggleable crop scope bar.
- [x] Remove duplicate QCU eyebrow (`home.badge`) and `#hero-photo-tips-drawer` from `HeroIntakeConsole.tsx`.
- [x] Support clicking active crop pill to deselect (`null` + `sessionStorage.removeItem`), `scroll-mt-24`, dynamic dropzone/CTA prompt, and `onPaste` clipboard image upload.
