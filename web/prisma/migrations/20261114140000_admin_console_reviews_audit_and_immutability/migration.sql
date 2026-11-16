-- AlterTable: Profiles account status
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'active';

-- AlterTable: DiagnosticScan latency, soft-archive, and crop mismatch columns
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "inference_latency_ms" INTEGER;
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "archived_by_user" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "crop_mismatch" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "detected_crop" TEXT;

CREATE INDEX IF NOT EXISTS "diagnostic_scans_archived_by_user_idx" ON "diagnostic_scans"("archived_by_user");

-- CreateTable: Non-destructive AdminScanReview (ADR-0028)
CREATE TABLE IF NOT EXISTS "admin_scan_reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "scan_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "verdict" TEXT NOT NULL,
    "corrected_crop" TEXT,
    "corrected_condition" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_scan_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "admin_scan_reviews_scan_id_key" UNIQUE ("scan_id"),
    CONSTRAINT "admin_scan_reviews_verdict_check" CHECK ("verdict" IN ('confirmed', 'disputed', 'unusable_specimen')),
    CONSTRAINT "admin_scan_reviews_scan_id_fkey" FOREIGN KEY ("scan_id") REFERENCES "diagnostic_scans"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "admin_scan_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "admin_scan_reviews_verdict_idx" ON "admin_scan_reviews"("verdict");
CREATE INDEX IF NOT EXISTS "admin_scan_reviews_reviewer_id_idx" ON "admin_scan_reviews"("reviewer_id");

-- CreateTable: Append-only AdminAuditLog (ADR-0028)
CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "admin_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "admin_audit_logs_created_at_idx" ON "admin_audit_logs"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "admin_audit_logs_actor_id_idx" ON "admin_audit_logs"("actor_id");
CREATE INDEX IF NOT EXISTS "admin_audit_logs_target_type_target_id_idx" ON "admin_audit_logs"("target_type", "target_id");
