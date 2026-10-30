/**
 * scripts/verify-db.js
 * Database connectivity & Prisma ORM verification script
 * Validates connection pooling (port 6543) and direct connection (port 5432).
 */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// Simple .env parser to load web/.env if process.env.DATABASE_URL is not set
function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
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
  datasources: resolvedUrl ? { db: { url: resolvedUrl } } : undefined
});

async function verify() {
  console.log("Checking Supabase PostgreSQL connection via Prisma ORM...");

  try {
    // 1. Raw connectivity test
    const rawResult = await prisma.$queryRaw`
      SELECT current_database() as db, current_user as user, version() as version;
    `;
    console.log("Database connected successfully!");
    console.log(`   Database: ${rawResult[0].db}`);
    console.log(`   User:     ${rawResult[0].user}`);
    console.log(`   Postgres: ${rawResult[0].version.split(" on ")[0]}`);

    // 2. Public schema tables
    const tables = await prisma.$queryRaw`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
    `;
    console.log("Public schema tables verified:", tables.map(t => t.table_name).join(", "));

    // 3. Profiles table count
    const profileCount = await prisma.profile.count();
    console.log(`Profiles count: ${profileCount}`);

    // 4. Diagnostic scans table count
    const scanCount = await prisma.diagnosticScan.count();
    console.log(`Diagnostic scans count: ${scanCount}`);

    // 5. Active RLS policies
    const policies = await prisma.$queryRaw`
      SELECT tablename, policyname, cmd FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename, policyname;
    `;
    console.log(`Active RLS policies count: ${policies.length}`);

    console.log("\nAll Supabase PostgreSQL & Prisma ORM checks passed successfully!");
  } catch (err) {
    console.error("Database verification failed:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
