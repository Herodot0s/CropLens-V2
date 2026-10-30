-- CropLens V2 - Supabase PostgreSQL Schema & Security Policies (ADR-0021)
-- Enhanced with supabase-postgres-best-practices:
-- 1. Evaluates (select auth.uid()) once per query instead of per row (100x+ faster RLS)
-- 2. Explicit TO authenticated / TO anon role targeting (deprecates auth.role() = 'authenticated')
-- 3. Dedicated security definer helper function for admin checks with search_path pinning
-- 4. Complete CRUD policies (including UPDATE with both USING and WITH CHECK)
-- 5. Composite index for scanned history queries: (user_id, created_at DESC)
-- 6. Storage upsert compliance (SELECT + INSERT + UPDATE + DELETE)

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'urban_farmer' CHECK (role IN ('urban_farmer', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Admin Authorization Helper (Bypasses RLS recursion on public.profiles)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = (SELECT auth.uid()) AND role = 'admin'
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
    WITH CHECK ((SELECT auth.uid()) = id);

-- 3. Trigger to automatically create profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', ''),
        'urban_farmer'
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
    top_diagnoses JSONB NOT NULL DEFAULT '[]'::jsonb,
    remediation JSONB NOT NULL DEFAULT '{}'::jsonb,
    verifier_used BOOLEAN NOT NULL DEFAULT false,
    verification_status TEXT NOT NULL DEFAULT 'local_resolved',
    diagnostic_rationale TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Foreign key & query performance indexes
CREATE INDEX IF NOT EXISTS idx_scans_user_id ON public.diagnostic_scans(user_id);
CREATE INDEX IF NOT EXISTS idx_scans_predicted_crop ON public.diagnostic_scans(predicted_crop);
CREATE INDEX IF NOT EXISTS idx_scans_created_at ON public.diagnostic_scans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_user_created ON public.diagnostic_scans(user_id, created_at DESC);

ALTER TABLE public.diagnostic_scans ENABLE ROW LEVEL SECURITY;

-- Diagnostic Scans Policies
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
CREATE POLICY "Users can delete own scans"
    ON public.diagnostic_scans FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

-- 5. Storage Bucket Setup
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
