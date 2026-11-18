<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-03 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 03: `/history` Guest Sign-In Gate & Abort-Safe Filter Fetching

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Normalize `predictedCrop` on read in `web/src/app/api/scans/route.ts` so legacy `"[object object]"` rows fall back to canonical `cropContext` or `"Unknown"`.
- Update `web/src/app/history/page.tsx` to track explicit authentication state, show a clear guest sign-in callout (`data-testid="history-guest-callout"`) explaining ephemeral guest scans vs account-saved `Diagnostic Scan Records` with **`Sign In`** (`/auth/login?next=/history`) and **`Scan a Leaf`** (`/scan`) CTAs instead of `"You haven't scanned any crop foliage yet"`.
- Guard `fetchScans()` in `web/src/app/history/page.tsx` with `AbortController` and a monotonic request sequence counter so rapid crop-filter switches ignore aborted/stale responses.
- Sanitize `predictedCrop` display/filter, suppress duplicate `vernacularName` in `FIL` mode, localize specimen modal labels in `FIL`, and eliminate `<Link><Button>` nesting.
- Add tests in `web/src/__tests__/history-guest-and-concurrency.test.tsx`.

**Blocked by:** None

**Status:** in-progress

- [ ] Unauthenticated `/history` displays explicit guest explanation with `Sign In` and `Scan a Leaf` links.
- [ ] Rapid crop-filter switching cancels/ignores superseded requests cleanly.
- [ ] Legacy `[object object]` labels and `<Link><Button>` nesting removed on `/history`.
