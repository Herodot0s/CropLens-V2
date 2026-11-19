<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: urban-farmer-profile-and-supabase-optimization/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: urban-farmer-profile-supabase-ticket-03 -->
<!-- DSH-CREATED: 2026-11-19T20:24:00.000Z -->
# 03: Urban Farmer `/profile` Page, Navigation Entry Points, Anonymized Admin UI, and Test Suite

**Parent:** `urban-farmer-profile-and-supabase-optimization/spec.md`

**What to build:**
- Build `/profile` (`web/src/app/profile/page.tsx`) in Redwood Botanical plain-language English shell (`min-h-[48px]` touch targets, `pb-24 md:pb-10` bottom dock clearance, no language preference selector):
  - Auth guard redirecting guests to `/auth/login?next=/profile` and respecting suspension lockout.
  - Botanical initials monogram badge, inline `fullName` edit form calling `PATCH /api/auth/profile` and `refreshProfile()`, read-only `email`, `role`, `status`, `createdAt`, `Open Admin Console` button for `Admins`, and coordinator-contact notice (no self-delete/self-suspend).
  - Read-only **Personal Scan Summary** card (total saved scans, Tomato/Eggplant/Okra breakdown, last scan date, `View Saved Scans` link to `/history`).
  - **Password Change** form requiring `Current Password`, `New Password`, and `Confirm New Password` with `48px` show/hide toggles, verifying current password via `signInWithPassword` before `supabase.auth.updateUser({ password })`.
- Update `Navbar` (`web/src/components/navbar.tsx`): make desktop user identity block a clickable link to `/profile`, add `My Profile` link in mobile sheet, replace `"Campus User"` fallback with `"Urban Farmer"` (`"Admin"` for admins), and preserve 4-tab `BottomActionDock`. Add a `My Profile` shortcut in `/history` header when signed in.
- Update Admin UI (`web/src/app/admin/page.tsx`, `web/src/app/admin/scans/page.tsx`, `web/src/components/admin/scan-detail-drawer.tsx`) to render anonymized scan rows (`scan.user === null`) safely.
- Add comprehensive tests across the 3 confirmed seams (`auth-and-admin-guardrails.test.tsx`, `scan-detail-drawer.test.tsx` / API tests, `verify-db.js`) and run `npm.cmd --prefix web test`, `npm.cmd --prefix web run i18n:verify`, `npm.cmd --prefix web run build`, `npm.cmd --prefix web run db:verify`, and `pytest`.

**Blocked by:** `02-profile-api-auth-sync-and-telemetry-query-optimization.md`

**Status:** done

- [x] `/profile` route implemented with initials badge, name editor, Personal Scan Summary, and current-password-verified password change.
- [x] Desktop/mobile `Navbar` and `/history` linked to `/profile` with `"Urban Farmer"` fallback and 4-tab `BottomActionDock` untouched.
- [x] Admin scan tables & `ScanDetailDrawer` handle anonymized (`user === null`) scans cleanly.
- [x] All Vitest, `i18n:verify`, `db:verify`, Next.js build, and Pytest gates passing.
