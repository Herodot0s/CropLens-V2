/**
 * scripts/cleanup-legacy-crops.js
 * Idempotent cleanup script to repair DiagnosticScan rows where predictedCrop
 * equals "[object object]" (case-insensitive) by mapping to canonical cropContext
 * ("Tomato", "Eggplant", "Okra") or "Unknown".
 */
const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const corpusTaxonomy = require("../src/generated/corpus-taxonomy.json");

const AUTO_CROP_SET = new Set(
  (corpusTaxonomy.autoCropAliases || []).map((alias) => String(alias).trim().toLowerCase())
);
const CROP_ALIASES = corpusTaxonomy.cropAliases || {};

/**
 * Simple .env parser modeled after web/scripts/verify-db.js.
 */
function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.substring(0, eqIdx).trim();
        let val = trimmed.substring(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;
  if (process.platform === "win32" && !url.includes("sslmode=")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}sslmode=disable`;
  }
  return url;
}

/**
 * Resolves canonical crop from cropContext ("Tomato", "Eggplant", "Okra") or "Unknown".
 */
function resolveRepairCrop(cropContext) {
  if (typeof cropContext !== "string") {
    return "Unknown";
  }
  const cleaned = cropContext.trim().toLowerCase();
  if (!cleaned || AUTO_CROP_SET.has(cleaned)) {
    return "Unknown";
  }
  return CROP_ALIASES[cleaned] || "Unknown";
}

/**
 * Finds and repairs DiagnosticScan rows where predictedCrop is "[object object]" (case-insensitive).
 */
async function cleanupLegacyCrops(prismaClient, options = {}) {
  const dryRun = Boolean(options.dryRun);
  const legacyRows = await prismaClient.diagnosticScan.findMany({
    where: {
      predictedCrop: {
        equals: "[object object]",
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      predictedCrop: true,
      cropContext: true,
    },
  });

  const repairs = legacyRows.map((row) => ({
    id: row.id,
    from: row.predictedCrop,
    cropContext: row.cropContext,
    to: resolveRepairCrop(row.cropContext),
  }));

  if (!dryRun && repairs.length > 0) {
    await prismaClient.$transaction(
      repairs.map((item) =>
        prismaClient.diagnosticScan.update({
          where: { id: item.id },
          data: { predictedCrop: item.to },
        })
      )
    );
  }

  return {
    matched: repairs.length,
    updated: dryRun ? 0 : repairs.length,
    dryRun,
    repairs,
  };
}

async function main() {
  loadEnv();
  const dryRun = process.argv.includes("--dry-run");
  const resolvedUrl = getDatabaseUrl();
  const prisma = new PrismaClient({
    datasources: resolvedUrl ? { db: { url: resolvedUrl } } : undefined,
  });

  try {
    const result = await cleanupLegacyCrops(prisma, { dryRun });
    console.log(
      `[cleanup-legacy-crops] matched=${result.matched} updated=${result.updated} dryRun=${result.dryRun}`
    );
    for (const repair of result.repairs) {
      console.log(
        `  - ${repair.id}: "${repair.from}" (cropContext="${repair.cropContext}") -> "${repair.to}"`
      );
    }
  } catch (err) {
    console.error("[cleanup-legacy-crops] Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  loadEnv,
  getDatabaseUrl,
  resolveRepairCrop,
  cleanupLegacyCrops,
};
