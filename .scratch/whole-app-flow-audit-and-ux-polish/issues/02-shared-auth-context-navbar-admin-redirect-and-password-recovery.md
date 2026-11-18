<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-02 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 02: Shared Auth Context, Navbar Flash/Truncation Fix, `/admin*` Redirect & Password Recovery

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Create `web/src/components/auth-provider.tsx` (`AuthProfileProvider` & `useAuthProfile`) initializing `loading: true` and deduplicating `getSession()` + `GET /api/auth/profile`.
- Mount `AuthProfileProvider` in `web/src/app/layout.tsx`, add mobile bottom dock footer clearance (`pb-28 md:pb-6` on `<footer>`) and `overflow-x-hidden` on `<body>`.
- Refactor `web/src/components/navbar.tsx` to consume `useAuthProfile()` (preserving isolated test fallback when `initialProfile` is passed or outside provider) and widen admin name display so `"QCU Campus Administrator"` does not clip at `140px`.
- Refactor `web/src/components/admin/admin-shell.tsx` to consume `useAuthProfile()`, redirect unauthenticated visitors to `/auth/login?next=...` via `router.replace`, reserve `"Access Denied"` strictly for signed-in non-admin `Urban Farmer` accounts, remove nested `<main>`, and replace `<Link><Button>` pairs.
- Enhance `/auth/login` (`web/src/app/auth/login/page.tsx`) with show/hide password toggle, safe `?next=...` redirect handling, and `"Forgot Password?"` link.
- Enhance `/auth/register` (`web/src/app/auth/register/page.tsx`) with show/hide password toggles and confirm-password validation.
- Create `/auth/reset-password` (`web/src/app/auth/reset-password/page.tsx`) for `Urban Farmer` password recovery with campus-coordinator fallback guidance.
- Add tests in `web/src/__tests__/auth-and-admin-guardrails.test.tsx`.

**Blocked by:** None

**Status:** in-progress

- [ ] `AuthProfileProvider` deduplicates `/api/auth/profile` fetches and avoids `Sign In` flash on hydration.
- [ ] `Navbar` displays full `"QCU Campus Administrator"` label without premature truncation.
- [ ] Unauthenticated `/admin*` redirects to `/auth/login?next=...`; signed-in `Urban Farmer` sees `"Access Denied"`.
- [ ] Login/Register/Reset-Password forms include accessible password visibility toggles, confirm-password check, `?next=...`, and recovery flow.
