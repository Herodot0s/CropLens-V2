-- Migration: 20261130120000_add_specimen_integrity_rejection
-- Governed by ADR-0032 (Supabase Schema Governance) & ADR-0036 (Specimen Integrity Gate)
-- Non-destructive additive upgrade for diagnostic_scans.

-- 1. Add nullable rejection_reason column
ALTER TABLE "diagnostic_scans"
    ADD COLUMN IF NOT EXISTS "rejection_reason" TEXT;

-- 2. Enforce canonical 5-value CHECK constraint on rejection_reason (nullable)
ALTER TABLE "diagnostic_scans"
    DROP CONSTRAINT IF EXISTS "diagnostic_scans_rejection_reason_check",
    ADD CONSTRAINT "diagnostic_scans_rejection_reason_check"
        CHECK (
            "rejection_reason" IS NULL OR "rejection_reason" IN (
                'composite_or_collage',
                'multi_species_frame',
                'digitally_edited_or_annotated',
                'indirect_or_synthetic_media',
                'insufficient_leaf_quality'
            )
        );

-- 3. Expand verification_status CHECK constraint to allow 'integrity_rejected'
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
            'ood_rejected',
            'integrity_rejected'
        ));
