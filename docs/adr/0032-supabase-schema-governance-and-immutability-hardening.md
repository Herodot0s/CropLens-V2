---
status: accepted
---

# Supabase Schema Governance, Immutability Hardening, and Query Optimization

An inspection of the live Supabase PostgreSQL database (`profiles`, `diagnostic_scans`, `admin_scan_reviews`, `admin_audit_logs`) and `scan-images` storage bucket uncovered schema drift between `web/prisma/` and `web/supabase/schema.sql`—producing six duplicate/redundant indexes, missing partial hot-path indexes, `ON DELETE CASCADE` chains capable of erasing campus surveillance and audit logs, unrestricted client `UPDATE`/`DELETE` policies on immutable scan records and leaf imagery, missing `CHECK` constraints (masked by `10` legacy `crop_context = '[object Object]'` rows), and `14`-query fan-out in `/api/admin/telemetry`.

We decided to establish strict schema ownership and non-destructive database hardening across all four layers:
1. **Single-Owner DDL & Idempotent Supabase Overlay**: Prisma migrations (`web/prisma/migrations/`) own all PostgreSQL tables, columns, foreign keys, `CHECK` constraints, and indexes (dropping the six redundant/duplicate indexes and adding partial indexes for non-archived farmer history and rolling non-OOD surveillance). `web/supabase/schema.sql` acts strictly as an idempotent overlay for Supabase-specific RLS policies, `SECURITY DEFINER` helpers, `updated_at`/immutability triggers, and Storage configuration, verified against the live database by `npm run db:verify`.
2. **Self-Contained Historical Scans with Slim Projections**: Keep `remediation` and `top_diagnoses` JSONB stored per `diagnostic_scans` row so past scan records stay faithful to the advisory issued at scan time, while optimizing bandwidth and latency by projecting only summary fields in list and `/api/admin/telemetry` queries.
3. **Retention & Immutability Guardrails**: Backfill legacy `crop_context = '[object Object]'` rows to `'auto'` and enforce `CHECK` constraints on `crop_context`, `confidence` (`0..1`), `verification_status`, and `advisory_source`. Make `diagnostic_scans.user_id` nullable with `ON DELETE SET NULL` (anonymizing scans if an auth account is deleted without losing epidemiology), protect `admin_scan_reviews.reviewer_id` and `admin_audit_logs.actor_id` with `ON DELETE RESTRICT`, enforce append-only immutability on `admin_audit_logs` via `BEFORE UPDATE OR DELETE` trigger, restrict non-admin scan updates strictly to `archived_by_user`, and block `status = 'suspended'` accounts at the RLS layer.
4. **Non-Breaking `scan-images` Bucket Hardening**: Retain `public = true` reads on `scan-images` so existing stored `image_url` references continue rendering without signed-URL rewrites, while capping uploads at `5 MB`, restricting MIME types (`image/jpeg`, `image/png`, `image/webp`), scoping `INSERT` to active users' own `auth.uid()` folder prefix, and removing client `DELETE` policies.

## Considered Options

- **Pure SQL migrations without Prisma migration ownership**: rejected to preserve Prisma Migrate type/schema workflow while still isolating Postgres-only RLS, triggers, and `storage` policies in `web/supabase/schema.sql`.
- **Strip standard `remediation` JSONB from `diagnostic_scans`**: rejected because future updates to the Curated Advisory Corpus would silently alter historical scan advisories.
- **`ON DELETE RESTRICT` on `diagnostic_scans.user_id` or keep `ON DELETE CASCADE`**: `CASCADE` was rejected for violating ADR-0028 immutability; `RESTRICT` on farmer scans was rejected because it blocks removing test or graduated auth accounts in Supabase Auth without manual cleanup.
- **Private `scan-images` bucket with signed URLs**: rejected for now to avoid breaking stored public `image_url` links across existing scan records and exports.

## Consequences

- Admin UI tables, detail drawers, and CSV exports must handle `DiagnosticScan.userId === null` / `user === null` gracefully (rendering an anonymized farmer label).
- Reconciling existing databases requires applying the Prisma migration (`ON DELETE` changes, `crop_context` backfill, constraints, and index cleanup/additions) together with the idempotent `web/supabase/schema.sql` overlay.
- `GLOSSARY.md` remains unchanged because the companion `/profile` feature adds standard account identity (`fullName`, password change) and read-only scan counts rather than new domain terms, while `Navbar` fallback copy aligns to `Urban Farmer`.
