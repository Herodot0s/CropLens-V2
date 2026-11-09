-- AlterTable
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "specimen_advisory" JSONB;
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "advisory_source" TEXT;
ALTER TABLE "diagnostic_scans" ADD COLUMN IF NOT EXISTS "verifier_dissent" JSONB;
