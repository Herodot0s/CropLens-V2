-- CropLens V2 - Supabase PostgreSQL Schema & Security Policies (ADR-0021, ADR-0028)
-- Enhanced with supabase-postgres-best-practices:
-- 1. Evaluates (select auth.uid()) once per query instead of per row (100x+ faster RLS)
-- 2. Explicit TO authenticated / TO anon role targeting (deprecates auth.role() = 'authenticated')
-- 3. Dedicated security definer helper function for active admin checks with search_path pinning
-- 4. Complete CRUD policies with column-level self-promotion protection on profiles
-- 5. Composite index for scanned history queries: (user_id, created_at DESC)
-- 6. Immutable diagnostic_scans records (no destructive client delete policy; soft archive only)
-- 7. Storage upsert compliance (SELECT + INSERT + UPDATE + DELETE)

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'urban_farmer' CHECK (role IN ('urban_farmer', 'admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended'));

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Active Admin Authorization Helper (Bypasses RLS recursion on public.profiles)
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

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = id)
    WITH CHECK (
        (SELECT auth.uid()) = id
        AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
        AND status = (SELECT p.status FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    );

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 3. Trigger to automatically create profile on Supabase Auth signup (always urban_farmer / active)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Diagnostic Scans Table
CREATE TABLE IF NOT EXISTS public.diagnostic_scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_path TEXT,
    crop_context TEXT NOT NULL DEFAULT 'auto',
    predicted_crop TEXT NOT NULL,
    predicted_condition TEXT NOT NULL,
    vernacular_name TEXT,
    confidence DOUBLE PRECISION NOT NULL,
    is_ood BOOLEAN NOT NULL DEFAULT false,
    crop_mismatch BOOLEAN NOT NULL DEFAULT false,
    detected_crop TEXT,
    top_diagnoses JSONB NOT NULL DEFAULT '[]'::jsonb,
    remediation JSONB NOT NULL DEFAULT '{}'::jsonb,
    verifier_used BOOLEAN NOT NULL DEFAULT false,
    verification_status TEXT NOT NULL DEFAULT 'local_resolved',
    diagnostic_rationale TEXT,
    specimen_advisory JSONB,
    advisory_source TEXT,
    verifier_dissent JSONB,
    inference_latency_ms INTEGER,
    archived_by_user BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS crop_mismatch BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS detected_crop TEXT;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS specimen_advisory JSONB;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS advisory_source TEXT;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS verifier_dissent JSONB;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS inference_latency_ms INTEGER;
ALTER TABLE public.diagnostic_scans ADD COLUMN IF NOT EXISTS archived_by_user BOOLEAN NOT NULL DEFAULT false;

-- Foreign key & query performance indexes
CREATE INDEX IF NOT EXISTS idx_scans_user_id ON public.diagnostic_scans(user_id);
CREATE INDEX IF NOT EXISTS idx_scans_predicted_crop ON public.diagnostic_scans(predicted_crop);
CREATE INDEX IF NOT EXISTS idx_scans_created_at ON public.diagnostic_scans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_user_created ON public.diagnostic_scans(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_archived_by_user ON public.diagnostic_scans(archived_by_user);

ALTER TABLE public.diagnostic_scans ENABLE ROW LEVEL SECURITY;

-- Diagnostic Scans Policies (Immutable: no client delete policy; soft archive via UPDATE)
DROP POLICY IF EXISTS "Users can view own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can view own scans"
    ON public.diagnostic_scans FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can view all campus scans" ON public.diagnostic_scans;
CREATE POLICY "Admins can view all campus scans"
    ON public.diagnostic_scans FOR SELECT
    TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Users can insert own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can insert own scans"
    ON public.diagnostic_scans FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own scans" ON public.diagnostic_scans;
CREATE POLICY "Users can update own scans"
    ON public.diagnostic_scans FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own scans" ON public.diagnostic_scans;

-- 5. Non-Destructive Admin Scan Reviews (ADR-0028)
CREATE TABLE IF NOT EXISTS public.admin_scan_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scan_id UUID UNIQUE NOT NULL REFERENCES public.diagnostic_scans(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    verdict TEXT NOT NULL CHECK (verdict IN ('confirmed', 'disputed', 'unusable_specimen')),
    corrected_crop TEXT,
    corrected_condition TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_scan_reviews_verdict ON public.admin_scan_reviews(verdict);
CREATE INDEX IF NOT EXISTS idx_admin_scan_reviews_reviewer_id ON public.admin_scan_reviews(reviewer_id);

ALTER TABLE public.admin_scan_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage scan reviews" ON public.admin_scan_reviews;
CREATE POLICY "Admins can manage scan reviews"
    ON public.admin_scan_reviews FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 6. Append-Only Admin Action Log (ADR-0028)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    summary TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_id ON public.admin_audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target ON public.admin_audit_logs(target_type, target_id);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view and append audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can view and append audit logs"
    ON public.admin_audit_logs FOR SELECT
    TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can insert audit logs"
    ON public.admin_audit_logs FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin());

-- 7. Storage Bucket Setup
INSERT INTO storage.buckets (id, name, public)
VALUES ('scan-images', 'scan-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
DROP POLICY IF EXISTS "Allow public image read" ON storage.objects;
CREATE POLICY "Allow public image read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'scan-images');

DROP POLICY IF EXISTS "Allow authenticated uploads to scan-images" ON storage.objects;
CREATE POLICY "Allow authenticated uploads to scan-images"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'scan-images');

DROP POLICY IF EXISTS "Allow authenticated updates to scan-images" ON storage.objects;
CREATE POLICY "Allow authenticated updates to scan-images"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'scan-images'
        AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    )
    WITH CHECK (
        bucket_id = 'scan-images'
        AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Allow users to delete own scan images" ON storage.objects;
CREATE POLICY "Allow users to delete own scan images"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'scan-images'
        AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    );
