<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-06 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 06: Semantic HTML Landmark & Interactive Nesting Remediation

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Replace nested `<main>` tags inside `web/src/app/classes/_components/ClassesCatalogClient.tsx` and `web/src/components/admin/admin-shell.tsx` with `<section>` / `<div>` so `web/src/app/layout.tsx` remains the sole top-level `<main>` landmark.
- Eliminate `<button>` nested inside `<div role="button">` in `web/src/app/_components/HeroIntakeConsole.tsx`.
- Replace `<Link><Button>` pairs with `buttonVariants` styled `<Link>` elements in `web/src/app/history/page.tsx`, `web/src/app/admin/page.tsx`, and `web/src/components/admin/admin-shell.tsx`.
- Add structural render tests confirming single `<main>` landmarks and zero nested interactive `<button>`/`<a>`/`[role="button"]` elements.

**Blocked by:** None

**Status:** in-progress

- [ ] Zero nested `<main>` landmarks across `/classes` and `/admin*`.
- [ ] Zero `<button>` inside `[role="button"]` in `HeroIntakeConsole.tsx`.
- [ ] Zero `<Link><Button>` pairs in `/history` and `/admin*`.
