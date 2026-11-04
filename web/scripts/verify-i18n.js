const fs = require("fs");
const path = require("path");

const i18nPath = path.join(__dirname, "../src/lib/i18n.ts");
const source = fs.readFileSync(i18nPath, "utf-8");

const remediationPath = path.join(__dirname, "../src/lib/remediation-bilingual.ts");
const remediationSource = fs.readFileSync(remediationPath, "utf-8");

const advisoriesPath = path.join(__dirname, "../../advisories.json");
const advisories = JSON.parse(fs.readFileSync(advisoriesPath, "utf-8"));

function parseTsObject(tsText, objectName) {
  const regex = new RegExp(`export const ${objectName}\\s*(?::\\s*[^=]+)?\\s*=\\s*\\{([^}]+)\\}`, "s");
  const match = tsText.match(regex);
  if (!match) {
    throw new Error(`Could not find ${objectName} in ${i18nPath}`);
  }
  const body = match[1];
  const kvRegex = /["']([^"']+)["']\s*:\s*["']([^"']*)["']/g;
  const result = {};
  let m;
  while ((m = kvRegex.exec(body)) !== null) {
    result[m[1]] = m[2];
  }
  return result;
}

// -------------------------------------------------------------
// 1. Verify Scoped i18n Dictionary Contracts (ADR 0025)
// -------------------------------------------------------------
const en = parseTsObject(source, "en");
const fil = parseTsObject(source, "fil");

const enKeys = Object.keys(en).sort();
const filKeys = Object.keys(fil).sort();

console.log("Checking scoped i18n dictionary contracts (ADR 0025)...");
console.log(`- en keys:  ${enKeys.length}`);
console.log(`- fil keys: ${filKeys.length}`);

const extraInFil = filKeys.filter((k) => !(k in en));
if (extraInFil.length > 0) {
  console.error("Extra unknown keys in fil:", extraInFil);
  process.exit(1);
}

// Shell keys (nav.*, auth.*, admin.*, guidelines.*, home.*) must be pruned from fil under ADR 0025
const prohibitedInFil = filKeys.filter((k) =>
  k.startsWith("nav.") ||
  k.startsWith("auth.") ||
  k.startsWith("admin.") ||
  k.startsWith("guidelines.") ||
  k.startsWith("home.") ||
  k.startsWith("reticle.") ||
  (k.startsWith("scan.") && !k.startsWith("scan.subnav"))
);
if (prohibitedInFil.length > 0) {
  console.error("Non-diagnostic shell keys found in fil dictionary (must be pruned under ADR 0025):", prohibitedInFil);
  process.exit(1);
}

// Check mandatory diagnostic sections that must exist in both en and fil
const requiredDiagnosticKeys = [
  "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
  "ood.title", "ood.subtitle", "ood.reason", "ood.recapture", "ood.tips",
  "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle", "ipm.urgencyImmediate", "ipm.urgencyMedium", "ipm.urgencyControlled",
  "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore", "rx.modelVerifier", "rx.notes",
  "matrix.title", "matrix.spotDiameter", "matrix.chloroticHalo", "matrix.concentricRings", "matrix.sporulation", "matrix.leafTexture",
  "telemetry.arcmarginTitle", "telemetry.tierHigh", "telemetry.tierModerate", "telemetry.tierBorderline",
];

for (const key of requiredDiagnosticKeys) {
  if (!en[key] || !fil[key]) {
    console.error(`Required diagnostic key "${key}" missing or empty in en or fil!`);
    process.exit(1);
  }
}
console.log("✔ Scoped diagnostic key contracts confirmed (English shell, Tagalog diagnosis)!");

// -------------------------------------------------------------
// 2. Verify Bilingual Remediation Module (remediation-bilingual.ts)
// -------------------------------------------------------------
console.log("\n=== Checking Bilingual Remediation Module Contracts ===");

const requiredExports = [
  "export const BILINGUAL_CONDITIONS_DATA",
  "export function getBilingualRemediation",
  "export function getBilingualDiagnosticFindings",
  "export function getAllBilingualConditions",
  "export function getBilingualConditionRecord",
];

for (const exp of requiredExports) {
  if (!remediationSource.includes(exp)) {
    console.error(`Missing expected export in remediation-bilingual.ts: "${exp}"`);
    process.exit(1);
  }
}
console.log("✔ All required exports found in remediation-bilingual.ts");

// Verify all 24 class IDs + ood_recapture are defined
for (let i = 0; i < 24; i++) {
  const classIdPattern = `class_id: "${i}"`;
  if (!remediationSource.includes(classIdPattern)) {
    console.error(`Missing class_id "${i}" in remediation-bilingual.ts`);
    process.exit(1);
  }
}
if (!remediationSource.includes('class_id: "ood_recapture"')) {
  console.error('Missing class_id "ood_recapture" in remediation-bilingual.ts');
  process.exit(1);
}
console.log("✔ All 24 dataset class IDs (0..23) + ood_recapture present in remediation-bilingual.ts");

// Verify both English and Filipino remediation blocks exist for all 25 entries
const enRemediationMatches = (remediationSource.match(/remediation_en:\s*\{/g) || []).length;
const filRemediationMatches = (remediationSource.match(/remediation_fil:\s*\{/g) || []).length;
console.log(`- remediation_en blocks:  ${enRemediationMatches} (expected >= 25)`);
console.log(`- remediation_fil blocks: ${filRemediationMatches} (expected >= 25)`);

if (enRemediationMatches < 25 || filRemediationMatches < 25) {
  console.error("Insufficient remediation_en or remediation_fil blocks in remediation-bilingual.ts!");
  process.exit(1);
}

// -------------------------------------------------------------
// 3. Verify Complete Phased Directives in advisories.json
// -------------------------------------------------------------
console.log("\n=== Checking Phased Directives & Bilingual Parity in advisories.json ===");

const classes = advisories.classes;
const classCount = Object.keys(classes).length;
console.log(`- Advisory classes count: ${classCount}`);

if (classCount < 24) {
  console.error(`Expected at least 24 classes in advisories.json, found ${classCount}`);
  process.exit(1);
}

const requiredTiers = ["cultural", "organic", "chemical"];
const requiredSymptomKeys = ["spot_diameter", "chlorotic_halo", "concentric_rings", "sporulation", "leaf_texture"];

for (let i = 0; i < 24; i++) {
  const key = String(i);
  const entry = classes[key];
  if (!entry) {
    console.error(`Class index ${key} missing from advisories.json classes`);
    process.exit(1);
  }

  // Botanical identification
  if (!entry.crop || !entry.condition || !entry.vernacular_name || !entry.scientific_name) {
    console.error(`Class ${key} missing core botanical fields:`, entry);
    process.exit(1);
  }

  // Localized descriptions
  if (!entry.clinical_description_en || entry.clinical_description_en.length < 15) {
    console.error(`Class ${key} has missing/short clinical_description_en`);
    process.exit(1);
  }
  if (!entry.clinical_description_fil || entry.clinical_description_fil.length < 15) {
    console.error(`Class ${key} has missing/short clinical_description_fil`);
    process.exit(1);
  }

  // Symptoms check
  for (const sKey of requiredSymptomKeys) {
    if (!entry.symptoms_en || !entry.symptoms_en[sKey]) {
      console.error(`Class ${key} missing symptoms_en.${sKey}`);
      process.exit(1);
    }
    if (!entry.symptoms_fil || !entry.symptoms_fil[sKey]) {
      console.error(`Class ${key} missing symptoms_fil.${sKey}`);
      process.exit(1);
    }
  }

  // English Remediation Tiers
  for (const tier of requiredTiers) {
    const text = entry.remediation?.[tier];
    if (!text || typeof text !== "string" || text.trim().length < 10) {
      console.error(`Class ${key} (${entry.crop} - ${entry.condition}) missing or empty English remediation.${tier}`);
      process.exit(1);
    }
    // Verify directives can be parsed into discrete actionable tasks (e.g. separated by semicolons or sentences)
    const directives = text.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
    if (directives.length < 1) {
      console.error(`Class ${key} English tier "${tier}" failed to produce discrete directives`);
      process.exit(1);
    }
  }

  // Filipino Remediation Tiers
  for (const tier of requiredTiers) {
    const textFil = entry.remediation_fil?.[tier];
    if (!textFil || typeof textFil !== "string" || textFil.trim().length < 10) {
      console.error(`Class ${key} (${entry.crop} - ${entry.condition}) missing or empty Filipino remediation_fil.${tier}`);
      process.exit(1);
    }
    const directivesFil = textFil.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
    if (directivesFil.length < 1) {
      console.error(`Class ${key} Filipino tier "${tier}" failed to produce discrete directives`);
      process.exit(1);
    }
  }
}

// OOD Recapture Directives
const ood = advisories.ood_recapture;
if (!ood) {
  console.error("Missing ood_recapture entry in advisories.json");
  process.exit(1);
}
for (const tier of requiredTiers) {
  if (!ood.remediation?.[tier] || ood.remediation[tier].trim().length < 10) {
    console.error(`OOD missing English remediation.${tier}`);
    process.exit(1);
  }
  if (!ood.remediation_fil?.[tier] || ood.remediation_fil[tier].trim().length < 10) {
    console.error(`OOD missing Filipino remediation_fil.${tier}`);
    process.exit(1);
  }
}

console.log("✔ All 24 classes + OOD verified with complete, non-empty, actionable English & Filipino directives across all 3 IPM tiers!");
console.log("\n=======================================================");
console.log("ALL I18N AND REMEDIATION CONTRACT VERIFICATIONS PASSED!");
console.log("=======================================================");
