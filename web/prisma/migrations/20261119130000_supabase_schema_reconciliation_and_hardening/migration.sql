-- Migration: 20261119130000_supabase_schema_reconciliation_and_hardening
-- Governed by ADR-0032 (Supabase Schema Governance, Immutability Hardening, and Query Optimization)
-- Non-destructive upgrade for existing live rows (45 diagnostic_scans, 3 profiles).

-- 1. Drop duplicate & redundant indexes previously introduced by schema.sql drift
DROP INDEX IF EXISTS "idx_admin_audit_logs_actor_id";
DROP INDEX IF EXISTS "idx_admin_audit_logs_created_at";
DROP INDEX IF EXISTS "idx_admin_audit_logs_target";
DROP INDEX IF EXISTS "idx_admin_scan_reviews_reviewer_id";
DROP INDEX IF EXISTS "idx_admin_scan_reviews_verdict";
DROP INDEX IF EXISTS "idx_scans_archived_by_user";
DROP INDEX IF EXISTS "idx_scans_user_id";

-- 2. Add partial hot-path indexes on diagnostic_scans
CREATE INDEX IF NOT EXISTS "idx_scans_active_user_created"
    ON "diagnostic_scans"("user_id", "created_at" DESC)
    WHERE "archived_by_user" = false;

CREATE INDEX IF NOT EXISTS "idx_scans_surveillance_created"
    ON "diagnostic_scans"("created_at" DESC)
    WHERE "is_ood" = false AND "crop_mismatch" = false;

-- 3. Backfill legacy/non-canonical crop_context values (e.g. '[object Object]') to 'auto'
UPDATE "diagnostic_scans"
SET "crop_context" = 'auto'
WHERE "crop_context" IS NULL
   OR "crop_context" = '[object Object]'
   OR lower(btrim("crop_context")) NOT IN ('auto', 'tomato', 'eggplant', 'okra');

-- 4. Enforce validated CHECK constraints on diagnostic_scans
ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_crop_context_check",
    ADD CONSTRAINT "diagnostic_scans_crop_context_check"
        CHECK (lower("crop_context") IN ('auto', 'tomato', 'eggplant', 'okra'));

ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_confidence_check",
    ADD CONSTRAINT "diagnostic_scans_confidence_check"
        CHECK ("confidence" >= 0 AND "confidence" <= 1);

ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_verification_status_check",
    ADD CONSTRAINT "diagnostic_scans_verification_status_check"
        CHECK ("verification_status" IN (
            'local_resolved',
            'local_timeout_fallback',
            'cloud_verified',
            'cloud_overridden',
            'verified',
            'crop_mismatch',
            'ood_rejected'
        ));

ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_advisory_source_check",
    ADD CONSTRAINT "diagnostic_scans_advisory_source_check"
        CHECK ("advisory_source" IS NULL OR "advisory_source" IN ('standard', 'specimen', 'pending', 'none'));

-- 5. Retention & Foreign Key Hardening (ADR-0032)
ALTER TABLE "diagnostic_scans"
    ALTER COLUMN "user_id" DROP NOT NULL;

ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_user_id_fkey",
    ADD CONSTRAINT "diagnostic_scans_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "profiles"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "admin_scan_reviews"
    DROP CONSTRAINT IF EXISTS "admin_scan_reviews_reviewer_id_fkey",
    ADD CONSTRAINT "admin_scan_reviews_reviewer_id_fkey"
        FOREIGN KEY ("reviewer_id") REFERENCES "profiles"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "admin_audit_logs"
    DROP CONSTRAINT IF EXISTS "admin_audit_logs_actor_id_fkey",
    ADD CONSTRAINT "admin_audit_logs_actor_id_fkey"
        FOREIGN KEY ("actor_id") REFERENCES "profiles"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
