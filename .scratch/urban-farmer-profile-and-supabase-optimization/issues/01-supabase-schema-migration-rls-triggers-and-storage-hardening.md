<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: urban-farmer-profile-and-supabase-optimization/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: urban-farmer-profile-supabase-ticket-01 -->
<!-- DSH-CREATED: 2026-11-19T20:24:00.000Z -->
# 01: Supabase Schema Reconciliation, Hardening, Storage Lockdown, and Live Migration (`ADR-0032`)

**Parent:** `urban-farmer-profile-and-supabase-optimization/spec.md`

**What to build:**
- Reconcile Prisma (`web/prisma/schema.prisma` + reconciled `web/prisma/migrations/`) as single DDL owner for tables, columns, foreign keys, `CHECK` constraints, and indexes, and turn `web/supabase/schema.sql` into an idempotent security/runtime overlay (RLS, functions, triggers, Storage) without duplicating Prisma-managed indexes.
- Update `DiagnosticScan.userId` to nullable (`String?`) with `ON DELETE SET NULL`, and enforce `ON DELETE RESTRICT` on `AdminScanReview.reviewerId` and `AdminAuditLog.actorId`.
- Drop the 6 duplicate/redundant indexes (`idx_admin_audit_logs_*`, `idx_admin_scan_reviews_*`, `idx_scans_archived_by_user`, `idx_scans_user_id`), backfill legacy `crop_context = '[object Object]'` rows (`10` rows) to `'auto'`, add `CHECK` constraints (`crop_context`, `confidence`, `verification_status`, `advisory_source`), and add partial hot-path indexes for `/history` (`(user_id, created_at DESC) WHERE archived_by_user = false`) and rolling surveillance (`(created_at DESC) WHERE is_ood = false AND crop_mismatch = false`).
- Harden `web/supabase/schema.sql`: wrap `is_admin()` with `(SELECT public.is_admin())`, enforce `status = 'active'` in authenticated RLS policies for `profiles` and `diagnostic_scans`, add `updated_at` triggers (`profiles`, `admin_scan_reviews`), add `admin_audit_logs` `BEFORE UPDATE OR DELETE` immutability trigger, restrict non-admin client updates on `diagnostic_scans` strictly to `archived_by_user`, and harden `scan-images` bucket (`5 MB` cap, `image/jpeg | image/png | image/webp` MIME allowlist, active-user folder-scoped `INSERT`, client `DELETE` removed) while preserving `public = true` reads.
- Extend `web/scripts/verify-db.js` (`npm run db:verify`) to verify zero duplicate indexes, partial indexes, zero legacy `crop_context`, `CHECK` constraints, FK delete actions, active RLS, triggers, and `scan-images` bucket config, then apply non-destructive migrations + overlay safely to the connected live Supabase database and run `db:verify`.

**Blocked by:** None

**Status:** done

- [x] `web/prisma/schema.prisma` and reconciled migration history updated cleanly (non-destructive on existing `45` scans / `3` profiles).
- [x] Duplicate indexes dropped, partial indexes added, legacy `crop_context` backfilled, and `CHECK` constraints + FK `ON DELETE` rules enforced.
- [x] `web/supabase/schema.sql` updated with active-user RLS, `updated_at` triggers, `admin_audit_logs` & `diagnostic_scans` immutability triggers, and `scan-images` bucket hardening.
- [x] Live Supabase database upgraded and `npm.cmd --prefix web run db:verify` passing all assertions.
