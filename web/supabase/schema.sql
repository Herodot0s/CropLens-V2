-- CropLens V2 - Supabase Security & Runtime Overlay (ADR-0021, ADR-0028, ADR-0032)
--
-- DDL OWNERSHIP:
--   Prisma Migrate (`web/prisma/schema.prisma` + `web/prisma/migrations/`) is the
--   sole authoritative owner of all public tables, columns, foreign keys, CHECK
--   constraints, and indexes. Run `npx prisma migrate deploy` before applying this
--   overlay on a new database.
--
-- THIS FILE IS AN IDEMPOTENT OVERLAY ONLY:
--   1. Row-Level Security (RLS) enablement & active-user / admin policies
--   2. SECURITY DEFINER authorization helpers (`public.is_admin()`, `public.is_active_user()`,
--      `public.get_my_profile_role()`, `public.get_my_profile_email()`)
--   3. Triggers (`on_auth_user_created`, `updated_at` maintenance, append-only audit log
--      immutability, and client `diagnostic_scans` column immutability)
--   4. Storage bucket `scan-images` hardening (`5 MB` limit, MIME allowlist, folder-scoped
--      active-user INSERT, public read, no client UPDATE overwrite or DELETE)

-- =============================================================================
-- 1. Enable Row-Level Security on All Application Tables
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_scan_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
        ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- =============================================================================
-- 2. SECURITY DEFINER Authorization Helpers (search_path pinned to public)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND role = 'admin'
          AND status = 'active'
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND status = 'active'
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_profile_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT role FROM public.profiles
    WHERE id = (SELECT auth.uid())
    LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_profile_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_profile_email()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT email FROM public.profiles
    WHERE id = (SELECT auth.uid())
    LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_profile_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_email() TO authenticated;

-- =============================================================================
-- 3. Row-Level Security Policies
-- =============================================================================

-- 3a. public.profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        (SELECT auth.uid()) = id
        AND status = 'active'
    );

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
        (SELECT auth.uid()) = id
        AND status = 'active'
    )
    WITH CHECK (
        (SELECT auth.uid()) = id
        AND status = 'active'
        AND role = (SELECT public.get_my_profile_role())
        AND email = (SELECT public.get_my_profile_email())
    );

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

-- 3b. public.diagnostic_scans (Immutable records; non-admins may only soft-archive)
DROP POLICY IF EXISTS "Users can view own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can view own scans"
    ON public.diagnostic_scans FOR SELECT
    TO authenticated
    USING (
        (SELECT auth.uid()) = user_id
        AND (SELECT public.is_active_user())
    );

DROP POLICY IF EXISTS "Admins can view all campus scans" ON public.diagnostic_scans;
CREATE POLICY "Admins can view all campus scans"
    ON public.diagnostic_scans FOR SELECT
    TO authenticated
    USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Users can insert own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can insert own scans"
    ON public.diagnostic_scans FOR INSERT
    TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND (SELECT public.is_active_user())
    );

DROP POLICY IF EXISTS "Users can update own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can update own scans"
    ON public.diagnostic_scans FOR UPDATE
    TO authenticated
    USING (
        (SELECT auth.uid()) = user_id
        AND (SELECT public.is_active_user())
    )
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND (SELECT public.is_active_user())
    );

DROP POLICY IF EXISTS "Users can delete own scans" ON public.diagnostic_scans;
DROP POLICY IF EXISTS "Admins can delete scans" ON public.diagnostic_scans;

-- 3c. public.admin_scan_reviews
DROP POLICY IF EXISTS "Admins can manage scan reviews" ON public.admin_scan_reviews;
CREATE POLICY "Admins can manage scan reviews"
    ON public.admin_scan_reviews FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

-- 3d. public.admin_audit_logs (Append-only: SELECT + INSERT for active admins only)
DROP POLICY IF EXISTS "Admins can view and append audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can view and append audit logs"
    ON public.admin_audit_logs FOR SELECT
    TO authenticated
    USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can insert audit logs"
    ON public.admin_audit_logs FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT public.is_admin()));

-- =============================================================================
-- 4. Runtime & Immutability Triggers
-- =============================================================================

-- 4a. Auto-create Urban Farmer profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', ''),
        'urban_farmer',
        'active'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN new;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4b. Automatic UTC updated_at maintenance on profiles and admin_scan_reviews
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_set_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_admin_scan_reviews_set_updated_at ON public.admin_scan_reviews;
CREATE TRIGGER trg_admin_scan_reviews_set_updated_at
    BEFORE UPDATE ON public.admin_scan_reviews
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4c. Append-only immutability on admin_audit_logs (blocks UPDATE and DELETE for all roles)
CREATE OR REPLACE FUNCTION public.prevent_admin_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    RAISE EXCEPTION 'admin_audit_logs is append-only: % operations are forbidden', TG_OP
        USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_logs_immutable ON public.admin_audit_logs;
CREATE TRIGGER trg_admin_audit_logs_immutable
    BEFORE UPDATE OR DELETE ON public.admin_audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_audit_log_mutation();

-- 4d. Client column immutability on diagnostic_scans (only archived_by_user may change)
CREATE OR REPLACE FUNCTION public.enforce_diagnostic_scan_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    -- Allow privileged backend/system execution (Prisma postgres, service_role, auth cascade SET NULL)
    -- only; even admin JWTs via PostgREST cannot alter immutable scan records.
    IF current_user IN ('postgres', 'service_role', 'supabase_admin', 'supabase_auth_admin')
       OR COALESCE(auth.role(), '') = 'service_role' THEN
        RETURN NEW;
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.image_url IS DISTINCT FROM OLD.image_url
       OR NEW.storage_path IS DISTINCT FROM OLD.storage_path
       OR NEW.crop_context IS DISTINCT FROM OLD.crop_context
       OR NEW.predicted_crop IS DISTINCT FROM OLD.predicted_crop
       OR NEW.predicted_condition IS DISTINCT FROM OLD.predicted_condition
       OR NEW.vernacular_name IS DISTINCT FROM OLD.vernacular_name
       OR NEW.confidence IS DISTINCT FROM OLD.confidence
       OR NEW.is_ood IS DISTINCT FROM OLD.is_ood
       OR NEW.crop_mismatch IS DISTINCT FROM OLD.crop_mismatch
       OR NEW.detected_crop IS DISTINCT FROM OLD.detected_crop
       OR NEW.top_diagnoses IS DISTINCT FROM OLD.top_diagnoses
       OR NEW.remediation IS DISTINCT FROM OLD.remediation
       OR NEW.verifier_used IS DISTINCT FROM OLD.verifier_used
       OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
       OR NEW.diagnostic_rationale IS DISTINCT FROM OLD.diagnostic_rationale
       OR NEW.specimen_advisory IS DISTINCT FROM OLD.specimen_advisory
       OR NEW.advisory_source IS DISTINCT FROM OLD.advisory_source
       OR NEW.verifier_dissent IS DISTINCT FROM OLD.verifier_dissent
       OR NEW.inference_latency_ms IS DISTINCT FROM OLD.inference_latency_ms
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Direct client updates to diagnostic_scans may only modify archived_by_user'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_diagnostic_scans_immutable ON public.diagnostic_scans;
CREATE TRIGGER trg_diagnostic_scans_immutable
    BEFORE UPDATE ON public.diagnostic_scans
    FOR EACH ROW EXECUTE FUNCTION public.enforce_diagnostic_scan_immutability();

-- =============================================================================
-- 5. Storage Bucket & Policy Hardening (`scan-images`)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'scan-images',
    'scan-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Allow public image read" ON storage.objects;
CREATE POLICY "Allow public image read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'scan-images');

DROP POLICY IF EXISTS "Allow authenticated uploads to scan-images" ON storage.objects;
CREATE POLICY "Allow authenticated uploads to scan-images"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'scan-images'
        AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
        AND (SELECT public.is_active_user())
    );

DROP POLICY IF EXISTS "Allow authenticated updates to scan-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete own scan images" ON storage.objects;
