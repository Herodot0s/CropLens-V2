<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-token-substrate-rgb-alpha-and-primary-remap -->
<!-- DSH-CREATED: 2026-11-13T12:48:00.000Z -->
# 01: Token Substrate RGB Alpha Support and Primary Action Charcoal Remap

**What to build:** Expose `--*-rgb` channel triplets in `web/src/app/globals.css` (`:root` and `.dark`) for all Redwood Botanical neutral ladder and semantic tokens so Tailwind v3 opacity modifiers (`text-ink/80`, `bg-canvas/95`, `border-hairline/60`) resolve natively. Remap `:root` `--primary` from emerald (`152 75% 34%`) to Action Charcoal (`120 5% 17%`), `--primary-foreground` to `0 0% 100%`, and `--ring` to Botanical Teal (`157 60% 27%`). Update `web/tailwind.config.js` color definitions to use `rgb(var(--*-rgb, ...) / <alpha-value>)`.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Add `--*-rgb` channel triplets in `web/src/app/globals.css` for `:root` and `.dark`.
- [x] Remap `:root` `--primary` to `120 5% 17%`, `--primary-foreground` to `0 0% 100%`, and `--ring` to `157 60% 27%`.
- [x] Update `web/tailwind.config.js` Redwood Botanical tokens to use `rgb(var(--*-rgb, ...) / <alpha-value>)`.
- [x] Preserve `var(--hairline)` / `var(--divider)` / `var(--field-border)` CSS variables in `globals.css`.
