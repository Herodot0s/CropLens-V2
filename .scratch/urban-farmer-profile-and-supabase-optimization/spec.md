<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Urban Farmer Profile and Supabase Database Hardening & Optimization -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-urban-farmer-profile-and-supabase-optimization-20261119 -->
<!-- DSH-CREATED: 2026-11-19T20:24:00.000Z -->

## Origin

Grilling & Domain-Modeling session (`ADR-0032`), aligned with `GLOSSARY.md` (`Urban Farmer`, `Admin`, `Diagnostic Scan Record`, `Admin Review`, `Admin Action Log`, `Admin Console`, `Outbreak Signal`, `Curated Advisory Corpus`, `Vernacular Localization`) and existing ADRs (`ADR-0025`, `ADR-0028`, `ADR-0031`).

## Problem Statement

1. **No Account Profile Surface for Urban Farmers**: Authenticated `Urban Farmers` (and `Admins`) see only their name/role and a Sign Out button in the navigation bar. There is no dedicated `/profile` page to view account details, update their display name, see a quick summary of their saved `Diagnostic Scan Records`, or change their password securely while signed in (particularly important on shared QCU campus tablets and lab PCs). In addition, fallback navigation labels display `"Campus User"` instead of the canonical `"Urban Farmer"` role terminology.
2. **Supabase Schema Drift & Duplicate Indexes**: Live database tables were originally provisioned via manual SQL while later changes arrived via Prisma migrations, leaving six duplicate or redundant indexes across `diagnostic_scans`, `admin_scan_reviews`, and `admin_audit_logs`, no partial hot-path index for non-archived personal scan history or rolling surveillance windows, and missing `CHECK` constraints (masked by legacy `"[object Object]"` values in `crop_context`).
3. **Database & Storage Immutability and Security Gaps**: Suspended users (`status = 'suspended'`) are blocked in Next.js API routes but not at the Supabase Row-Level Security (RLS) layer. Client-facing `UPDATE` policies on `diagnostic_scans` do not restrict non-admin updates strictly to `archived_by_user`, `admin_audit_logs` has no database-level append-only immutability trigger, `ON DELETE CASCADE` foreign keys allow deleting a user to silently erase campus surveillance scans, `Admin Reviews`, and `Admin Action Logs`, and the `scan-images` Storage bucket lacks file-size/MIME limits, user-folder upload ownership checks, and protection against client deletes.
4. **Heavy Admin Telemetry & List Query Fan-Out**: The admin telemetry endpoint executes 14 separate ORM queries on every request and pulls full JSONB diagnostic payloads (`remediation`, `topDiagnoses`, `specimenAdvisory`) for summary rows, while personal history list queries also transfer full JSONB payloads upfront.

## Solution

1. **Minimal, Plain-Language `/profile` Workspace & Seamless Navigation**:
   - Add a dedicated `/profile` page accessible from a clickable user chip in the desktop navigation bar, a `My Profile` entry in the mobile navigation sheet, and a quick link in the `/history` header—keeping the 4-tab mobile bottom action dock focused on field scanning (`Home`, `Scan`, `History`, `Guide`).
   - Provide a botanical initials monogram badge (no photo upload), editable display name (`fullName`), read-only account metadata (`email`, `role`, `status`, join date, plus an `Admin Console` shortcut for `Admins` and a coordinator-contact note in place of self-deletion), a compact read-only **Personal Scan Summary** linking to `/history`, and a **Password Change** form requiring current-password verification.
   - Standardize `"Campus User"` fallback labels to `"Urban Farmer"` (`"Admin"` for admins) and keep `Vernacular Localization` scoped to diagnostic pages rather than adding a language toggle on `/profile`.
2. **Cohesive Four-Layer Supabase Hardening & Optimization (`ADR-0032`)**:
   - **Schema & Index Hygiene**: Reconcile Prisma as the single owner of tables, columns, foreign keys, `CHECK` constraints, and indexes while reserving the Supabase SQL script strictly as an idempotent overlay for RLS, helper functions, triggers, and Storage; drop the six duplicate/redundant indexes, backfill legacy `crop_context = '[object Object]'` rows to `'auto'`, enforce `CHECK` constraints, and add partial hot-path indexes for `/history` and surveillance queries.
   - **Retention & Immutability**: Make `DiagnosticScan.userId` nullable with `ON DELETE SET NULL` (anonymizing scans on user removal while keeping epidemiology intact, handled gracefully in `Admin Console` UI and exports), enforce `ON DELETE RESTRICT` on `AdminScanReview.reviewerId` and `AdminAuditLog.actorId`, add `updated_at` auto-update triggers, block `UPDATE`/`DELETE` on `admin_audit_logs` via trigger, restrict non-admin scan updates solely to `archived_by_user`, and block `status = 'suspended'` at the RLS layer.
   - **Storage Hardening**: Keep `scan-images` public-read for existing scan URLs while capping uploads at `5 MB`, restricting MIME types (`image/jpeg`, `image/png`, `image/webp`), enforcing active-user folder ownership on `INSERT`, and removing client `DELETE` permissions.
   - **Query Optimization**: Keep `DiagnosticScan` JSONB payloads self-contained for point-in-time auditability while consolidating `/api/admin/telemetry` queries and slimming `SELECT` projections on list/telemetry paths.

## User Stories

1. As an `Urban Farmer`, I want to click my name in the navigation bar or mobile menu to open `/profile`, so that I can view and manage my account without hunting through settings.
2. As an `Urban Farmer` on a smartphone, I want the mobile bottom dock to stay focused on my 4 core field actions (`Home`, `Scan`, `History`, `Guide`) while accessing `My Profile` from the mobile menu or `/history`, so that the center camera shutter stays uncluttered.
3. As an `Urban Farmer`, I want to see a clean botanical initials monogram badge alongside my name and role on `/profile`, so that my account feels personalized without needing to upload or crop profile photos on mobile data.
4. As an `Urban Farmer`, I want to update my full name on `/profile` and immediately see the updated name reflected across the navigation bar, so that my account identity stays accurate everywhere.
5. As an `Urban Farmer` whose display name was left blank, I want fallback labels to identify me as `"Urban Farmer"` instead of `"Campus User"`, so that barangay and community growers are welcomed with consistent terminology.
6. As an `Urban Farmer`, I want to see my read-only email address, account role (`Urban Farmer`), account status (`Active`), and join date on `/profile`, so that I can confirm which account is currently signed in.
7. As an `Urban Farmer`, I want a compact Personal Scan Summary on `/profile` showing my total saved `Diagnostic Scan Records`, counts by crop (`Tomato`, `Eggplant`, `Okra`), and last scan date with a quick link to `/history`, so that I can gauge my scanning activity at a glance.
8. As an `Urban Farmer` using a shared QCU campus tablet or lab computer, I want changing my password on `/profile` to require my current password first (with accessible show/hide toggles and password confirmation), so that someone walking up to an unlocked browser cannot hijack my account.
9. As an `Urban Farmer`, I want clear plain-language feedback when updating my name or password fails validation (e.g., short name, wrong current password, mismatched new password), so that I know how to correct the input immediately.
10. As an `Urban Farmer`, I want `/profile` to explain how to contact a QCU coordinator for account deactivation or role changes rather than offering a destructive self-delete button, so that I cannot accidentally erase my saved scans or lock myself out.
11. As a signed-out guest visiting `/profile`, I want to be redirected cleanly to `/auth/login?next=/profile` and returned to `/profile` after signing in, so that protected account pages never render broken empty states.
12. As a suspended user attempting to open `/profile` or call profile endpoints, I want access blocked consistently and my session signed out with a suspension notice, so that suspended accounts cannot bypass governance controls.
13. As an `Admin`, I want `/profile` to also let me update my own display name and password and give me a quick shortcut back to the `Admin Console`, while keeping my `role` and `status` read-only on `/profile`, so that personal account management works uniformly for every active user.
14. As an `Admin`, I want `Admin Console` scan tables, `ScanDetailDrawer`, and CSV exports to handle anonymized scans (`userId = null`) gracefully if an `Urban Farmer` account is ever removed from Supabase Auth, so that campus surveillance data never crashes the console or vanishes silently.
15. As an `Admin`, I want `Admin Review` and `Admin Action Log` tables protected by `ON DELETE RESTRICT` and an append-only database trigger, so that administrative accountability and audit history cannot be altered or cascade-deleted.
16. As an `Admin`, I want `/api/admin/telemetry` to consolidate its queries and avoid transferring unused large JSONB blobs for summary cards, so that the `Admin Console` loads faster with lower database load.
17. As an `Urban Farmer`, I want `/history` to query a partial index on my active non-archived scans without pulling unnecessary JSONB bloat upfront, so that my scan history loads smoothly on mobile connections.
18. As a system operator, I want suspended users and client-side column tampering on `diagnostic_scans` blocked directly by PostgreSQL RLS and triggers (not only Next.js API middleware), so that direct Supabase API calls cannot alter `Diagnostic Scan Records`.
19. As a system operator, I want the `scan-images` Storage bucket to enforce a `5 MB` file-size limit, allow only `image/jpeg`, `image/png`, and `image/webp` uploads, scope uploads to the caller's user folder, and block client deletions while preserving existing public specimen URLs, so that storage cannot be abused or wiped.
20. As a maintainer, I want Prisma migrations and the Supabase SQL overlay cleanly separated with zero duplicate indexes, backfilled `crop_context` values, strict `CHECK` constraints, and an automated `db:verify` script checking live DB parity, so that schema drift cannot recur.

## Implementation Decisions

- **Urban Farmer & Admin Profile Route (`/profile`)**:
  - Create an English-shell `/profile` page using the Redwood Botanical flat aesthetic and `48px` minimum mobile touch targets (no diagnostic language preference selector on `/profile`, preserving ADR-0025 and ADR-0031).
  - Restrict `/profile` to active authenticated users (`urban_farmer` and `admin`); redirect unauthenticated visitors to `/auth/login?next=/profile` and honor `AuthProfileProvider` suspension lockouts.
  - Display a botanical initials monogram derived from `fullName` or `email` (no custom image upload), an inline/card form to edit `fullName` (`2–100` characters trimmed), read-only `email`, `role` badge, `status` badge, and `createdAt`, a coordinator-contact notice in place of self-delete/self-suspend, and an `Open Admin Console` link when `role === 'admin'`.
  - Include a read-only Personal Scan Summary card displaying non-archived scan count, breakdown across `Tomato`, `Eggplant`, and `Okra`, latest scan timestamp, and a `View Saved Scans` link to `/history`.
  - Include a Password Change form requiring `Current Password`, `New Password` (minimum 6 characters), and `Confirm New Password` with `48px` visibility toggles, verifying the current password via `supabase.auth.signInWithPassword` before invoking `supabase.auth.updateUser`.
- **Navigation Integration (`Navbar` & `/history`)**:
  - Turn the desktop `Navbar` signed-in identity block into a clickable link to `/profile` with active state styling, add a `My Profile` item to the mobile top menu sheet, and add a `My Profile` link in the `/history` page header when signed in.
  - Keep `BottomActionDock` strictly at its 4 field tabs (`Home`, `Scan`, `History`, `Guide`).
  - Replace `"Campus User"` fallback copy in `Navbar` with `"Urban Farmer"` (or `"Admin"` when `role === 'admin'`).
- **Profile API Contract (`GET /api/auth/profile`, `PATCH /api/auth/profile`) & Auth Context**:
  - Extend `AuthProfile` and `GET /api/auth/profile` to include `createdAt` while preserving the default single-query `Profile` lookup (`{ profile }`) for `Navbar` and `AdminShell` hydration; only compute and attach `scanSummary` (`totalScans`, `lastScanAt`, `byCrop`) when `?include=summary` is requested by `/profile`. Continue blocking `status === 'suspended'` (`403 ACCOUNT_SUSPENDED`) and ignoring client-mutable `user_metadata.role`.
  - Add `PATCH /api/auth/profile` gated by `requireActiveUser`: allow updating only trimmed `fullName` (`2–100` chars), reject forbidden/empty payloads (`400`), persist to `Profile`, best-effort sync `user_metadata.full_name` in Supabase Auth, and return `{ profile }`.
  - Ensure `AuthProfileProvider` refreshes state after `PATCH` so `Navbar` and `AdminShell` reflect the updated `fullName` immediately.
- **Database Schema Governance & Migration Strategy (`ADR-0032`)**:
  - Reconcile Prisma as the authoritative owner of PostgreSQL tables, columns, foreign keys, `CHECK` constraints, and indexes, while keeping the Supabase SQL script solely as an idempotent security/runtime overlay for RLS, helper functions, triggers, and Storage configuration (removing all duplicate index creation from the SQL overlay).
  - Drop the 6 duplicate/redundant indexes (`admin_audit_logs` actor/created_at/target duplicates, `admin_scan_reviews` reviewer/verdict duplicates, `diagnostic_scans` duplicate `archived_by_user` index and redundant `user_id` index shadowed by `(user_id, created_at DESC)`).
  - Add partial hot-path indexes: `(user_id, created_at DESC) WHERE archived_by_user = false` on `diagnostic_scans` for `/history` and Personal Scan Summary, and `(created_at DESC) WHERE is_ood = false AND crop_mismatch = false` on `diagnostic_scans` for rolling `Outbreak Signal` and surveillance telemetry.
  - Backfill legacy `crop_context = '[object Object]'` rows (`10` rows) to `'auto'`, then enforce `CHECK` constraints on `diagnostic_scans`: `crop_context IN ('auto', 'tomato', 'eggplant', 'okra')`, `confidence >= 0 AND confidence <= 1`, `verification_status IN ('local_resolved', 'local_timeout_fallback', 'cloud_verified', 'cloud_overridden', 'verified', 'crop_mismatch', 'ood_rejected')`, and `advisory_source IS NULL OR advisory_source IN ('standard', 'specimen', 'pending', 'none')`.
  - Change `DiagnosticScan.userId` to nullable with `ON DELETE SET NULL`, and change `AdminScanReview.reviewerId` and `AdminAuditLog.actorId` to `ON DELETE RESTRICT`. Update Admin UI (`AdminOverview`, `AdminScans`, `ScanDetailDrawer`) and telemetry/history APIs to handle `userId === null` / `user === null` gracefully (rendering an anonymized farmer label).
- **PostgreSQL RLS, Triggers & `scan-images` Storage Hardening**:
  - Wrap `public.is_admin()` calls in `(SELECT public.is_admin())` in RLS policies and enforce `status = 'active'` checks in authenticated `SELECT`/`UPDATE`/`INSERT` policies for `profiles` and `diagnostic_scans` so suspended users are blocked directly at the database layer.
  - Add `BEFORE UPDATE` `updated_at` triggers on `profiles` and `admin_scan_reviews`, add a `BEFORE UPDATE OR DELETE` trigger preventing mutation of `admin_audit_logs`, and enforce column immutability on `diagnostic_scans` so non-admin authenticated users may only change `archived_by_user`.
  - Keep `scan-images` `public = true` for reading existing `image_url` records while setting `file_size_limit = 5242880` (5 MB) and `allowed_mime_types = ['image/jpeg', 'image/png', 'image/webp']`, scoping `INSERT` policy to active users' own `auth.uid()` folder prefix, and dropping the client `DELETE` policy.
- **Query Consolidation & Slim Projections**:
  - Retain `remediation` and `topDiagnoses` JSONB on stored `diagnostic_scans` rows for point-in-time historical fidelity, while consolidating `/api/admin/telemetry`'s 14 separate Prisma queries into fewer aggregate SQL/Prisma queries and omitting large unused JSONB blobs (`remediation`, `topDiagnoses`, `specimenAdvisory`) from telemetry summary lists.
  - Apply slim column projections on list payloads in `/api/scans` and `/api/admin/scans` without breaking modal inspection contracts or existing response shapes.
  - Apply all verified non-destructive Prisma and Supabase SQL upgrades directly to the connected Supabase PostgreSQL instance (`45` scans, `3` profiles) and extend `db:verify` to validate zero duplicate indexes, partial indexes, active RLS, triggers, `CHECK` constraints, FK delete rules, and Storage bucket settings.

## Testing Decisions

- **Good Test Principles**: Verify externally observable HTTP contracts, rendered UI behavior, accessibility semantics, and live PostgreSQL catalog/RLS/trigger state rather than internal helper implementation details.
- **Confirmed Testing Seams**:
  1. **Auth, Profile & Navigation Seam**: Test `GET`/`PATCH /api/auth/profile` (default vs `?include=summary`, `fullName` validation, forbidden field rejection, `403 ACCOUNT_SUSPENDED` enforcement) and mounted `/profile` + `Navbar` + `/history` inside `AuthProfileProvider` (guest redirect to `/auth/login?next=/profile`, suspended lockout, botanical initials monogram, inline `fullName` update syncing to `Navbar` with `"Urban Farmer"` fallback, Personal Scan Summary counts, current-password verification before password update, `Admin Console` shortcut, and preserved 4-tab `BottomActionDock`).
  2. **Admin Telemetry, Scans & Anonymized Farmer Seam**: Test `GET /api/admin/telemetry`, `GET /api/admin/scans`, `GET /api/scans`, and `ScanDetailDrawer` for response contract parity after query consolidation and slim projections, plus graceful rendering when `DiagnosticScan.userId` and `user` are `null`.
  3. **Live Supabase Verification Seam (`db:verify`) + Full Repo Gates**: Extend the live `db:verify` database check to assert zero duplicate indexes, presence of new partial indexes, zero legacy `crop_context = '[object Object]'` rows, enforced `CHECK` constraints, `ON DELETE SET NULL`/`RESTRICT` foreign keys, active RLS blocking suspended users and scan column mutation, active triggers (`on_auth_user_created`, `updated_at`, `admin_audit_logs` immutability, `diagnostic_scans` immutability), and `scan-images` bucket size/MIME/folder/delete policies—alongside `i18n:verify`, full Vitest suite, Next.js production build, and Pytest contract suite.
- **Prior Art**: Existing Vitest auth/guardrail tests, history guest/concurrency tests, scan detail drawer tests, `db:verify` PostgreSQL inspection script, and Pytest web contract tests.

## Out of Scope

- Farm/plot/barangay/crop-preference fields or multi-plot child tables on `Profile`.
- Custom profile avatar photo uploads or storage buckets.
- Diagnostic language preference (`EN`/`FIL`) storage in PostgreSQL or toggles on `/profile`.
- Self-service account deletion, self-suspension, or email address changes on `/profile`.
- Switching `scan-images` to a private bucket with signed URLs.
- Stripping standard `remediation` JSONB out of `diagnostic_scans` rows.
- Modifying DINOv3 weights, FastAPI endpoints, or `Curated Advisory Corpus` content.

## Further Notes

- Governed by `ADR-0025`, `ADR-0028`, `ADR-0031`, and `ADR-0032` (`Supabase Schema Governance, Immutability Hardening, and Query Optimization`).
