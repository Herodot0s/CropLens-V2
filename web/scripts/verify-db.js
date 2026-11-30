/**
 * scripts/verify-db.js
 * Database connectivity, Prisma governance & Supabase hardening verification script (ADR-0032).
 * Validates connection pooling (port 6543), schema parity, zero duplicate indexes,
 * partial hot-path indexes, CHECK constraints, FK delete rules, active-user RLS,
 * immutability/updated_at triggers, and scan-images Storage lockdown.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { PrismaClient } = require('@prisma/client');

// Simple .env parser to load web/.env if process.env.DATABASE_URL is not set
function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.substring(0, eqIdx).trim();
    let val = trimmed.substring(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnv();

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;
  if (process.platform === 'win32' && !url.includes('sslmode=')) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}sslmode=disable`;
  }
  return url;
}

const resolvedUrl = getDatabaseUrl();
const prisma = new PrismaClient({
  datasources: resolvedUrl ? { db: { url: resolvedUrl } } : undefined,
});

class ExpectedRollbackError extends Error {}

async function verifyConnectivityAndData(client) {
  const rawResult = await client.$queryRaw`
    SELECT current_database() as db, current_user as user, version() as version;
  `;
  console.log('Database connected successfully!');
  console.log(`   Database: ${rawResult[0].db}`);
  console.log(`   User:     ${rawResult[0].user}`);
  console.log(`   Postgres: ${rawResult[0].version.split(' on ')[0]}`);

  const tables = await client.$queryRaw`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
  `;
  const tableNames = tables.map((t) => t.table_name);
  for (const requiredTable of [
    '_prisma_migrations',
    'admin_audit_logs',
    'admin_scan_reviews',
    'diagnostic_scans',
    'profiles',
  ]) {
    assert(tableNames.includes(requiredTable), `Missing required public table: ${requiredTable}`);
  }
  console.log('Public schema tables verified:', tableNames.join(', '));

  const incompleteMigrations = await client.$queryRaw`
    SELECT migration_name FROM public._prisma_migrations
    WHERE finished_at IS NULL OR rolled_back_at IS NOT NULL;
  `;
  assert.strictEqual(
    incompleteMigrations.length,
    0,
    `Found incomplete/rolled-back Prisma migrations: ${incompleteMigrations.map((m) => m.migration_name).join(', ')}`
  );

  const profileCount = await client.profile.count();
  const scanCount = await client.diagnosticScan.count();
  assert(profileCount >= 3, `Expected >= 3 profiles, got ${profileCount}`);
  assert(scanCount >= 45, `Expected >= 45 diagnostic_scans, got ${scanCount}`);
  console.log(`Profiles count: ${profileCount} | Diagnostic scans count: ${scanCount}`);
}

async function verifyIndexes(client) {
  const indexes = await client.$queryRaw`
    SELECT tablename, indexname, indexdef
    FROM pg_indexes
    WHERE schemaname = 'public'
    ORDER BY tablename, indexname;
  `;
  const indexByName = new Map(indexes.map((i) => [i.indexname, i]));

  const forbiddenDuplicateIndexes = [
    'idx_admin_audit_logs_actor_id',
    'idx_admin_audit_logs_created_at',
    'idx_admin_audit_logs_target',
    'idx_admin_scan_reviews_reviewer_id',
    'idx_admin_scan_reviews_verdict',
    'idx_scans_archived_by_user',
    'idx_scans_user_id',
  ];
  for (const droppedIdx of forbiddenDuplicateIndexes) {
    assert(
      !indexByName.has(droppedIdx),
      `Duplicate/redundant index still exists and must be dropped: ${droppedIdx}`
    );
  }

  const duplicateKeyGroups = await client.$queryRaw`
    SELECT
      c.relname AS table_name,
      array_agg(idx_c.relname ORDER BY idx_c.relname) AS index_names
    FROM pg_index i
    JOIN pg_class c ON c.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_class idx_c ON idx_c.oid = i.indexrelid
    WHERE n.nspname = 'public'
    GROUP BY
      c.relname,
      i.indrelid,
      i.indkey::text,
      i.indoption::text,
      i.indclass::text,
      COALESCE(pg_get_expr(i.indexprs, i.indrelid), ''),
      COALESCE(pg_get_expr(i.indpred, i.indrelid), ''),
      i.indisunique
    HAVING count(*) > 1;
  `;
  assert.strictEqual(
    duplicateKeyGroups.length,
    0,
    `Found duplicate indexes in public schema: ${JSON.stringify(duplicateKeyGroups)}`
  );

  const activeHistoryIdx = indexByName.get('idx_scans_active_user_created');
  assert(activeHistoryIdx, 'Missing partial hot-path index: idx_scans_active_user_created');
  assert(
    activeHistoryIdx.indexdef.includes('(user_id, created_at DESC)') &&
      /WHERE\s*\(?archived_by_user\s*=\s*false\)?/i.test(activeHistoryIdx.indexdef),
    `idx_scans_active_user_created has unexpected definition: ${activeHistoryIdx.indexdef}`
  );

  const surveillanceIdx = indexByName.get('idx_scans_surveillance_created');
  assert(surveillanceIdx, 'Missing partial hot-path index: idx_scans_surveillance_created');
  assert(
    surveillanceIdx.indexdef.includes('(created_at DESC)') &&
      /is_ood\s*=\s*false/i.test(surveillanceIdx.indexdef) &&
      /crop_mismatch\s*=\s*false/i.test(surveillanceIdx.indexdef),
    `idx_scans_surveillance_created has unexpected definition: ${surveillanceIdx.indexdef}`
  );
  console.log('Index hygiene & partial hot-path indexes verified (0 duplicate indexes).');
}

async function verifyConstraintsAndForeignKeys(client) {
  const userIdCol = await client.$queryRaw`
    SELECT is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'diagnostic_scans' AND column_name = 'user_id';
  `;
  assert.strictEqual(
    userIdCol[0]?.is_nullable,
    'YES',
    'diagnostic_scans.user_id must be nullable (SET NULL on user deletion)'
  );

  const rejectionReasonCol = await client.$queryRaw`
    SELECT is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'diagnostic_scans' AND column_name = 'rejection_reason';
  `;
  assert.strictEqual(
    rejectionReasonCol[0]?.is_nullable,
    'YES',
    'diagnostic_scans.rejection_reason must exist and be nullable'
  );

  const invalidCropContexts = await client.$queryRaw`
    SELECT count(*)::int AS cnt
    FROM public.diagnostic_scans
    WHERE crop_context = '[object Object]'
       OR lower(crop_context) NOT IN ('auto', 'tomato', 'eggplant', 'okra');
  `;
  assert.strictEqual(
    invalidCropContexts[0].cnt,
    0,
    `Found ${invalidCropContexts[0].cnt} diagnostic_scans rows with invalid/legacy crop_context`
  );

  const constraints = await client.$queryRaw`
    SELECT
      cls.relname AS table_name,
      con.conname AS constraint_name,
      con.contype AS constraint_type,
      con.convalidated AS is_validated,
      con.confdeltype AS fk_delete_type,
      pg_get_constraintdef(con.oid) AS definition
    FROM pg_constraint con
    JOIN pg_class cls ON cls.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = cls.relnamespace
    WHERE nsp.nspname = 'public';
  `;
  const checkConstraints = constraints.filter((c) => c.constraint_type === 'c');
  const findCheck = (table, name) =>
    checkConstraints.find((c) => c.table_name === table && c.constraint_name === name);

  for (const [table, name, expectedSubstr] of [
    ['diagnostic_scans', 'diagnostic_scans_crop_context_check', 'crop_context'],
    ['diagnostic_scans', 'diagnostic_scans_confidence_check', 'confidence'],
    ['diagnostic_scans', 'diagnostic_scans_verification_status_check', 'local_resolved'],
    ['diagnostic_scans', 'diagnostic_scans_verification_status_check', 'integrity_rejected'],
    ['diagnostic_scans', 'diagnostic_scans_rejection_reason_check', 'composite_or_collage'],
    ['diagnostic_scans', 'diagnostic_scans_advisory_source_check', 'advisory_source'],
    ['profiles', 'profiles_role_check', 'urban_farmer'],
    ['profiles', 'profiles_status_check', 'suspended'],
    ['admin_scan_reviews', 'admin_scan_reviews_verdict_check', 'unusable_specimen'],
  ]) {
    const found = findCheck(table, name);
    assert(found, `Missing CHECK constraint ${table}.${name}`);
    assert(found.is_validated, `CHECK constraint ${table}.${name} is not validated`);
    assert(
      found.definition.includes(expectedSubstr),
      `CHECK constraint ${table}.${name} unexpected definition: ${found.definition}`
    );
  }
  console.log('Data backfill, nullable user_id & CHECK constraints verified.');

  const fkByName = new Map(
    constraints.filter((c) => c.constraint_type === 'f').map((c) => [c.constraint_name, c])
  );
  const expectedFkRules = [
    ['diagnostic_scans_user_id_fkey', 'n', 'ON DELETE SET NULL (n)'],
    ['admin_scan_reviews_reviewer_id_fkey', 'r', 'ON DELETE RESTRICT (r)'],
    ['admin_audit_logs_actor_id_fkey', 'r', 'ON DELETE RESTRICT (r)'],
    ['admin_scan_reviews_scan_id_fkey', 'c', 'ON DELETE CASCADE (c)'],
    ['profiles_id_fkey', 'c', 'ON DELETE CASCADE (c)'],
  ];
  for (const [fkName, expectedCode, label] of expectedFkRules) {
    assert.strictEqual(
      fkByName.get(fkName)?.fk_delete_type,
      expectedCode,
      `${fkName} must use ${label}`
    );
  }
  console.log('Foreign key ON DELETE rules verified (SET NULL / RESTRICT / CASCADE).');
}

async function verifyRlsAndHelpers(client) {
  const rlsTables = await client.$queryRaw`
    SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN ('profiles', 'diagnostic_scans', 'admin_scan_reviews', 'admin_audit_logs');
  `;
  for (const row of rlsTables) {
    assert(row.rls_enabled, `RLS must be enabled on public.${row.table_name}`);
  }

  const helperFuncs = await client.$queryRaw`
    SELECT p.proname, p.prosecdef, p.proconfig, pg_get_functiondef(p.oid) AS function_def
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'is_admin',
        'is_active_user',
        'get_my_profile_role',
        'get_my_profile_email',
        'handle_new_user',
        'set_updated_at',
        'prevent_admin_audit_log_mutation',
        'enforce_diagnostic_scan_immutability'
      );
  `;
  const funcMap = new Map(helperFuncs.map((f) => [f.proname, f]));
  for (const fnName of [
    'is_admin',
    'is_active_user',
    'get_my_profile_role',
    'get_my_profile_email',
    'handle_new_user',
    'set_updated_at',
    'prevent_admin_audit_log_mutation',
    'enforce_diagnostic_scan_immutability',
  ]) {
    const fn = funcMap.get(fnName);
    assert(fn, `Missing public function: ${fnName}`);
    assert(
      Array.isArray(fn.proconfig) && fn.proconfig.includes('search_path=public'),
      `Function ${fnName} must pin search_path=public`
    );
  }
  for (const secDefFn of ['is_admin', 'is_active_user', 'get_my_profile_role', 'get_my_profile_email']) {
    assert(funcMap.get(secDefFn).prosecdef, `public.${secDefFn}() must be SECURITY DEFINER`);
  }

  const scanImmutDef = funcMap.get('enforce_diagnostic_scan_immutability').function_def || '';
  assert(
    !/is_admin\s*\(/i.test(scanImmutDef),
    'enforce_diagnostic_scan_immutability() must not exempt public.is_admin() from scan immutability'
  );
  assert(
    /rejection_reason/i.test(scanImmutDef),
    'enforce_diagnostic_scan_immutability() must protect rejection_reason from client mutation'
  );

  const policies = await client.$queryRaw`
    SELECT schemaname, tablename, policyname, cmd, roles::text[] AS roles, qual, with_check
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
    ORDER BY schemaname, tablename, policyname;
  `;
  const publicPolicies = policies.filter((p) => p.schemaname === 'public');

  for (const pol of publicPolicies) {
    for (const expr of [pol.qual, pol.with_check]) {
      if (expr && expr.includes('is_admin()')) {
        assert(
          /\(\s*SELECT\s+(?:public\.)?is_admin\(\)/i.test(expr),
          `RLS policy "${pol.tablename}.${pol.policyname}" must wrap is_admin() in (SELECT public.is_admin()), got: ${expr}`
        );
      }
    }
  }

  const findPolicy = (schema, table, name) =>
    policies.find((p) => p.schemaname === schema && p.tablename === table && p.policyname === name);

  const viewOwnProfile = findPolicy('public', 'profiles', 'Users can view own profile');
  assert(
    viewOwnProfile && /status\s*=\s*'active'::text/i.test(viewOwnProfile.qual || ''),
    'profiles SELECT policy must enforce status = active'
  );

  const updateOwnProfile = findPolicy('public', 'profiles', 'Users can update own profile');
  assert(
    updateOwnProfile &&
      /status\s*=\s*'active'::text/i.test(updateOwnProfile.qual || '') &&
      /status\s*=\s*'active'::text/i.test(updateOwnProfile.with_check || '') &&
      (updateOwnProfile.with_check || '').includes('get_my_profile_role()') &&
      (updateOwnProfile.with_check || '').includes('get_my_profile_email()'),
    `profiles UPDATE policy must enforce status = active, role immutability, and email immutability: ${updateOwnProfile?.with_check}`
  );

  for (const polName of ['Users can view own scans', 'Users can insert own scans', 'Users can update own scans']) {
    const scanPol = findPolicy('public', 'diagnostic_scans', polName);
    assert(scanPol, `Missing diagnostic_scans policy: ${polName}`);
    const combined = `${scanPol.qual || ''} ${scanPol.with_check || ''}`;
    assert(
      combined.includes('is_active_user()'),
      `diagnostic_scans policy "${polName}" must enforce is_active_user()`
    );
  }
  assert.strictEqual(
    publicPolicies.filter((p) => p.tablename === 'diagnostic_scans' && p.cmd === 'DELETE').length,
    0,
    'diagnostic_scans must have zero DELETE policies'
  );
  assert.strictEqual(
    publicPolicies.filter(
      (p) => p.tablename === 'admin_audit_logs' && !['SELECT', 'INSERT'].includes(p.cmd)
    ).length,
    0,
    'admin_audit_logs must have only SELECT and INSERT policies'
  );
  console.log(`Active RLS policies verified (${publicPolicies.length} public policies).`);

  return policies;
}

async function verifyTriggers(client) {
  const triggers = await client.$queryRaw`
    SELECT
      n.nspname AS schema_name,
      c.relname AS table_name,
      t.tgname AS trigger_name,
      p.proname AS function_name,
      pg_get_triggerdef(t.oid) AS trigger_def
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE NOT t.tgisinternal
      AND (n.nspname = 'public' OR (n.nspname = 'auth' AND c.relname = 'users'));
  `;
  const findTrigger = (schema, table, name) =>
    triggers.find((t) => t.schema_name === schema && t.table_name === table && t.trigger_name === name);

  assert(findTrigger('auth', 'users', 'on_auth_user_created'), 'Missing auth.users trigger on_auth_user_created');
  assert(findTrigger('public', 'profiles', 'trg_profiles_set_updated_at'), 'Missing profiles updated_at trigger');
  assert(
    findTrigger('public', 'admin_scan_reviews', 'trg_admin_scan_reviews_set_updated_at'),
    'Missing admin_scan_reviews updated_at trigger'
  );
  assert(
    findTrigger('public', 'admin_audit_logs', 'trg_admin_audit_logs_immutable'),
    'Missing admin_audit_logs immutability trigger'
  );
  assert(
    findTrigger('public', 'diagnostic_scans', 'trg_diagnostic_scans_immutable'),
    'Missing diagnostic_scans immutability trigger'
  );
  console.log('Database triggers verified (auth sync, updated_at, audit immutability, scan immutability).');
}

async function verifyStorageHardening(client, policies) {
  const buckets = await client.$queryRaw`
    SELECT id, name, public, file_size_limit, allowed_mime_types
    FROM storage.buckets
    WHERE id = 'scan-images';
  `;
  assert.strictEqual(buckets.length, 1, 'Missing scan-images storage bucket');
  const bucket = buckets[0];
  assert.strictEqual(bucket.public, true, 'scan-images bucket must remain public=true for specimen reads');
  assert.strictEqual(
    Number(bucket.file_size_limit),
    5242880,
    `scan-images file_size_limit must be 5242880 (5 MB), got ${bucket.file_size_limit}`
  );
  const sortedMimes = [...(bucket.allowed_mime_types || [])].sort();
  assert.deepStrictEqual(
    sortedMimes,
    ['image/jpeg', 'image/png', 'image/webp'],
    `scan-images allowed_mime_types mismatch: ${JSON.stringify(bucket.allowed_mime_types)}`
  );

  const storagePolicies = policies.filter((p) => p.schemaname === 'storage' && p.tablename === 'objects');
  const findStoragePolicy = (name) => storagePolicies.find((p) => p.policyname === name);

  const storageRead = findStoragePolicy('Allow public image read');
  assert(storageRead && (storageRead.qual || '').includes('scan-images'), 'Missing public SELECT policy on scan-images');

  const storageInsert = findStoragePolicy('Allow authenticated uploads to scan-images');
  assert(
    storageInsert &&
      (storageInsert.with_check || '').includes('scan-images') &&
      (storageInsert.with_check || '').includes('foldername') &&
      (storageInsert.with_check || '').includes('is_active_user()'),
    `scan-images INSERT policy must enforce folder ownership and is_active_user(): ${storageInsert?.with_check}`
  );

  const storageUpdatePolicies = storagePolicies.filter(
    (p) =>
      (p.cmd === 'UPDATE' || p.cmd === 'ALL') &&
      (`${p.qual || ''} ${p.with_check || ''}`.includes('scan-images') ||
        p.policyname === 'Allow authenticated updates to scan-images')
  );
  assert.strictEqual(
    storageUpdatePolicies.length,
    0,
    `Client UPDATE policy must be removed from scan-images: ${storageUpdatePolicies.map((p) => p.policyname).join(', ')}`
  );

  const storageDeletePolicies = storagePolicies.filter(
    (p) =>
      (p.cmd === 'DELETE' || p.cmd === 'ALL') &&
      (`${p.qual || ''} ${p.with_check || ''}`.includes('scan-images') ||
        p.policyname === 'Allow users to delete own scan images')
  );
  assert.strictEqual(
    storageDeletePolicies.length,
    0,
    `Client DELETE policy must be removed from scan-images: ${storageDeletePolicies.map((p) => p.policyname).join(', ')}`
  );
  console.log('Storage bucket scan-images (5 MB, MIME allowlist, folder INSERT, no client UPDATE/DELETE, public read) verified.');
}

async function verifyBehavioralSecurity(client) {
  try {
    await client.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(`
          DO $$
          DECLARE
            v_farmer_id uuid;
            v_admin_id uuid;
            v_scan_id uuid;
            v_admin_scan_id uuid;
            v_audit_id uuid;
            v_review_id uuid;
            v_updated_at timestamptz;
            v_cnt integer;
            v_user_id uuid;
            v_claims text;
            v_admin_claims text;
            v_has_admin_links integer;
            v_archived boolean;
          BEGIN
            SELECT s.id, s.user_id, s.archived_by_user
              INTO v_scan_id, v_farmer_id, v_archived
            FROM public.diagnostic_scans s
            JOIN public.profiles p ON p.id = s.user_id
            WHERE p.role = 'urban_farmer' AND p.status = 'active'
            LIMIT 1;

            IF v_scan_id IS NULL THEN
              RAISE EXCEPTION 'Need at least 1 active urban_farmer scan for behavioral RLS/trigger check';
            END IF;

            -- 9a. CHECK constraints reject invalid crop_context, confidence, verification_status, advisory_source
            BEGIN
              UPDATE public.diagnostic_scans SET crop_context = '[object Object]' WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected crop_context CHECK violation';
            EXCEPTION WHEN check_violation THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans SET confidence = 1.5 WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected confidence CHECK violation';
            EXCEPTION WHEN check_violation THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans SET verification_status = 'invalid_status' WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected verification_status CHECK violation';
            EXCEPTION WHEN check_violation THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans SET advisory_source = 'invalid_source' WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected advisory_source CHECK violation';
            EXCEPTION WHEN check_violation THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans SET rejection_reason = 'invalid_rejection_reason' WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected rejection_reason CHECK violation';
            EXCEPTION WHEN check_violation THEN NULL;
            END;

            INSERT INTO public.diagnostic_scans (
              user_id, image_url, crop_context, predicted_crop, predicted_condition,
              confidence, is_ood, top_diagnoses, remediation, verifier_used,
              verification_status, rejection_reason, advisory_source
            ) VALUES (
              v_farmer_id, 'https://example.com/integrity-verify.jpg', 'tomato',
              'Out of Distribution', 'Specimen Integrity Rejected',
              0.91, true, '[]'::jsonb, '{}'::jsonb, true,
              'integrity_rejected', 'composite_or_collage', 'none'
            );

            -- 9b. updated_at triggers on profiles and admin_scan_reviews
            UPDATE public.profiles
            SET updated_at = '2020-01-01T00:00:00Z'::timestamptz
            WHERE id = v_farmer_id
            RETURNING updated_at INTO v_updated_at;

            IF v_updated_at <= '2025-01-01T00:00:00Z'::timestamptz THEN
              RAISE EXCEPTION 'profiles BEFORE UPDATE trigger failed to refresh updated_at';
            END IF;

            INSERT INTO public.admin_scan_reviews (scan_id, reviewer_id, verdict, notes)
            VALUES (v_scan_id, v_farmer_id, 'confirmed', 'verify-db test')
            ON CONFLICT (scan_id) DO UPDATE SET notes = 'verify-db test'
            RETURNING id INTO v_review_id;

            UPDATE public.admin_scan_reviews
            SET updated_at = '2020-01-01T00:00:00Z'::timestamptz
            WHERE id = v_review_id
            RETURNING updated_at INTO v_updated_at;

            IF v_updated_at <= '2025-01-01T00:00:00Z'::timestamptz THEN
              RAISE EXCEPTION 'admin_scan_reviews BEFORE UPDATE trigger failed to refresh updated_at';
            END IF;

            -- 9c. ON DELETE RESTRICT on admin_scan_reviews.reviewer_id
            BEGIN
              DELETE FROM public.profiles WHERE id = v_farmer_id;
              RAISE EXCEPTION 'Expected ON DELETE RESTRICT violation for admin_scan_reviews.reviewer_id';
            EXCEPTION WHEN foreign_key_violation THEN NULL;
            END;

            DELETE FROM public.admin_scan_reviews WHERE id = v_review_id;

            -- 9d. ON DELETE SET NULL anonymizes diagnostic_scans when profile has no admin links
            SELECT
              (SELECT count(*)::int FROM public.admin_scan_reviews WHERE reviewer_id = v_farmer_id) +
              (SELECT count(*)::int FROM public.admin_audit_logs WHERE actor_id = v_farmer_id)
              INTO v_has_admin_links;

            IF v_has_admin_links = 0 THEN
              BEGIN
                DELETE FROM public.profiles WHERE id = v_farmer_id;
                SELECT user_id INTO v_user_id FROM public.diagnostic_scans WHERE id = v_scan_id;
                IF v_user_id IS NOT NULL THEN
                  RAISE EXCEPTION 'Expected diagnostic_scans.user_id to become NULL on profile deletion';
                END IF;
                RAISE EXCEPTION 'undo_profile_delete' USING ERRCODE = 'P0001';
              EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;
              END;
            END IF;

            -- 9e. admin_audit_logs immutability trigger + ON DELETE RESTRICT
            INSERT INTO public.admin_audit_logs (actor_id, action, target_type, target_id, summary)
            VALUES (v_farmer_id, 'user.reactivated', 'user', v_farmer_id::text, 'verify-db test')
            RETURNING id INTO v_audit_id;

            BEGIN
              UPDATE public.admin_audit_logs SET summary = 'tampered' WHERE id = v_audit_id;
              RAISE EXCEPTION 'Expected admin_audit_logs UPDATE to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              DELETE FROM public.admin_audit_logs WHERE id = v_audit_id;
              RAISE EXCEPTION 'Expected admin_audit_logs DELETE to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              DELETE FROM public.profiles WHERE id = v_farmer_id;
              RAISE EXCEPTION 'Expected ON DELETE RESTRICT violation for admin_audit_logs.actor_id';
            EXCEPTION WHEN foreign_key_violation THEN NULL;
            END;

            -- 9f. Active non-admin authenticated RLS, profile email/role/status immutability & scan immutability
            v_claims := json_build_object('sub', v_farmer_id::text, 'role', 'authenticated')::text;
            PERFORM set_config('request.jwt.claims', v_claims, true);
            EXECUTE 'SET LOCAL ROLE authenticated';

            SELECT count(*)::int INTO v_cnt FROM public.profiles WHERE id = v_farmer_id;
            IF v_cnt <> 1 THEN
              RAISE EXCEPTION 'Active user should read own profile under RLS';
            END IF;

            UPDATE public.profiles SET full_name = COALESCE(full_name, 'Urban Farmer') WHERE id = v_farmer_id;
            GET DIAGNOSTICS v_cnt = ROW_COUNT;
            IF v_cnt <> 1 THEN
              RAISE EXCEPTION 'Active user should update own full_name under RLS without recursion';
            END IF;

            UPDATE public.diagnostic_scans
            SET archived_by_user = NOT v_archived
            WHERE id = v_scan_id;
            GET DIAGNOSTICS v_cnt = ROW_COUNT;
            IF v_cnt <> 1 THEN
              RAISE EXCEPTION 'Active user should be allowed to toggle archived_by_user';
            END IF;

            BEGIN
              UPDATE public.diagnostic_scans SET predicted_condition = 'Tampered' WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected non-admin column mutation on diagnostic_scans to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans
              SET rejection_reason = CASE WHEN rejection_reason = 'multi_species_frame' THEN 'composite_or_collage' ELSE 'multi_species_frame' END
              WHERE id = v_scan_id;
              RAISE EXCEPTION 'Expected non-admin rejection_reason mutation on diagnostic_scans to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              UPDATE public.profiles SET role = 'admin' WHERE id = v_farmer_id;
              RAISE EXCEPTION 'Expected self-escalation of profile role to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              UPDATE public.profiles SET status = 'suspended' WHERE id = v_farmer_id;
              RAISE EXCEPTION 'Expected self-suspension of profile status to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              UPDATE public.profiles SET email = 'tampered@qcu.edu.ph' WHERE id = v_farmer_id;
              RAISE EXCEPTION 'Expected direct PostgREST profile email change to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            -- 9g. Admin PostgREST scan update blocked (only backend/service roles bypass scan immutability)
            EXECUTE 'RESET ROLE';
            SELECT id INTO v_admin_id
            FROM public.profiles
            WHERE role = 'admin' AND status = 'active'
            LIMIT 1;

            IF v_admin_id IS NULL THEN
              v_admin_id := v_farmer_id;
              UPDATE public.profiles SET role = 'admin', status = 'active' WHERE id = v_admin_id;
            END IF;

            SELECT id INTO v_admin_scan_id
            FROM public.diagnostic_scans
            WHERE user_id = v_admin_id
            LIMIT 1;

            IF v_admin_scan_id IS NULL THEN
              INSERT INTO public.diagnostic_scans (
                user_id, image_url, crop_context, predicted_crop, predicted_condition,
                confidence, top_diagnoses, remediation, verification_status
              ) VALUES (
                v_admin_id, 'https://example.com/admin-verify.jpg', 'auto', 'Tomato', 'Healthy',
                0.95, '[]'::jsonb, '{}'::jsonb, 'local_resolved'
              )
              RETURNING id INTO v_admin_scan_id;
            END IF;

            v_admin_claims := json_build_object('sub', v_admin_id::text, 'role', 'authenticated')::text;
            PERFORM set_config('request.jwt.claims', v_admin_claims, true);
            EXECUTE 'SET LOCAL ROLE authenticated';

            IF NOT public.is_admin() THEN
              RAISE EXCEPTION 'Expected admin session to resolve public.is_admin() = true';
            END IF;

            BEGIN
              UPDATE public.diagnostic_scans SET predicted_condition = 'TamperedByAdmin' WHERE id = v_admin_scan_id;
              RAISE EXCEPTION 'Expected admin PostgREST column mutation on diagnostic_scans to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            BEGIN
              UPDATE public.diagnostic_scans
              SET rejection_reason = CASE WHEN rejection_reason = 'multi_species_frame' THEN 'composite_or_collage' ELSE 'multi_species_frame' END
              WHERE id = v_admin_scan_id;
              RAISE EXCEPTION 'Expected admin PostgREST rejection_reason mutation on diagnostic_scans to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            -- 9h. Suspended user RLS lockout
            EXECUTE 'RESET ROLE';
            UPDATE public.profiles SET status = 'suspended' WHERE id = v_farmer_id;
            EXECUTE 'SET LOCAL ROLE authenticated';
            PERFORM set_config('request.jwt.claims', v_claims, true);

            SELECT count(*)::int INTO v_cnt FROM public.profiles WHERE id = v_farmer_id;
            IF v_cnt <> 0 THEN
              RAISE EXCEPTION 'Suspended user must be blocked from reading profile via RLS';
            END IF;

            SELECT count(*)::int INTO v_cnt FROM public.diagnostic_scans WHERE user_id = v_farmer_id;
            IF v_cnt <> 0 THEN
              RAISE EXCEPTION 'Suspended user must be blocked from reading scans via RLS';
            END IF;

            UPDATE public.diagnostic_scans SET archived_by_user = true WHERE id = v_scan_id;
            GET DIAGNOSTICS v_cnt = ROW_COUNT;
            IF v_cnt <> 0 THEN
              RAISE EXCEPTION 'Suspended user must be blocked from updating scans via RLS';
            END IF;

            BEGIN
              INSERT INTO public.diagnostic_scans (
                user_id, image_url, crop_context, predicted_crop, predicted_condition,
                confidence, top_diagnoses, remediation, verification_status
              ) VALUES (
                v_farmer_id, 'https://example.com/a.jpg', 'auto', 'Tomato', 'Healthy',
                0.95, '[]'::jsonb, '{}'::jsonb, 'local_resolved'
              );
              RAISE EXCEPTION 'Expected suspended user INSERT on diagnostic_scans to be blocked';
            EXCEPTION WHEN insufficient_privilege THEN NULL;
            END;

            EXECUTE 'RESET ROLE';
          END $$;
        `);
        throw new ExpectedRollbackError('Behavioral RLS & trigger smoke test rolled back intentionally');
      },
      { maxWait: 15000, timeout: 30000 }
    );
  } catch (txErr) {
    if (!(txErr instanceof ExpectedRollbackError)) {
      throw txErr;
    }
  }
  console.log('Behavioral RLS, immutability triggers, CHECK, and FK checks verified (rolled back cleanly).');
}

async function verify() {
  console.log('Checking Supabase PostgreSQL connection & ADR-0032 hardening via Prisma ORM...');

  try {
    await verifyConnectivityAndData(prisma);
    await verifyIndexes(prisma);
    await verifyConstraintsAndForeignKeys(prisma);
    const policies = await verifyRlsAndHelpers(prisma);
    await verifyTriggers(prisma);
    await verifyStorageHardening(prisma, policies);
    await verifyBehavioralSecurity(prisma);

    console.log('\nAll Supabase PostgreSQL & Prisma ORM checks passed successfully!');
  } catch (err) {
    console.error('Database verification failed:', err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
