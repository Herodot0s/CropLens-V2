const fs = require("fs");
const path = require("path");

const i18nPath = path.join(__dirname, "../src/lib/i18n.ts");
const source = fs.readFileSync(i18nPath, "utf-8");

const advisoriesPath = path.join(__dirname, "../../advisories.json");
const advisories = JSON.parse(fs.readFileSync(advisoriesPath, "utf-8"));

const corpusTaxonomyPath = path.join(__dirname, "../src/generated/corpus-taxonomy.json");
const corpusAdvisoriesPath = path.join(__dirname, "../src/generated/corpus-advisories.json");

function parseTsObject(tsText, objectName) {
  const regex = new RegExp(`export const ${objectName}\\s*(?::\\s*[^=]+)?\\s*=\\s*\\{([^}]+)\\}`, "s");
  const match = tsText.match(regex);
  if (!match) {
    throw new Error(`Could not find ${objectName} in ${i18nPath}`);
  }
  const body = match[1];
  const result = {};
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/,$/, "");
    const m = line.match(/^"([^"]+)"\s*:\s*"(.*)"$/);
    if (m) {
      result[m[1]] = m[2].replace(/\\u007D/gi, "}").replace(/\\u0027/gi, "'");
    }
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
function isProhibitedShellKey(k) {
  return (
    k.startsWith("nav.") ||
    k.startsWith("auth.") ||
    k.startsWith("admin.") ||
    k.startsWith("guidelines.") ||
    k.startsWith("home.") ||
    k.startsWith("reticle.") ||
    (k.startsWith("scan.") && !k.startsWith("scan.subnav"))
  );
}

const prohibitedInFil = filKeys.filter(isProhibitedShellKey);
if (prohibitedInFil.length > 0) {
  console.error("Non-diagnostic shell keys found in fil dictionary (must be pruned under ADR 0025):", prohibitedInFil);
  process.exit(1);
}

// Check mandatory diagnostic sections that must exist in both en and fil
const requiredDiagnosticKeys = [
  "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
  "ood.title", "ood.subtitle", "ood.reason", "ood.recapture", "ood.tips",
  "ood.checkUnedited",
  "ood.matchQuality", "ood.summaryAdvice", "ood.inspectChecklist", "ood.confidenceTemplate", "ood.nonLeafConfirmedTemplate", "ood.lowConfidence",
  "integrity.badge", "integrity.subtitle", "integrity.statusLabel",
  "integrity.composite_or_collage.badge", "integrity.composite_or_collage.title", "integrity.composite_or_collage.reason", "integrity.composite_or_collage.advice",
  "integrity.multi_species_frame.badge", "integrity.multi_species_frame.title", "integrity.multi_species_frame.reason", "integrity.multi_species_frame.advice",
  "integrity.digitally_edited_or_annotated.badge", "integrity.digitally_edited_or_annotated.title", "integrity.digitally_edited_or_annotated.reason", "integrity.digitally_edited_or_annotated.advice",
  "integrity.indirect_or_synthetic_media.badge", "integrity.indirect_or_synthetic_media.title", "integrity.indirect_or_synthetic_media.reason", "integrity.indirect_or_synthetic_media.advice",
  "integrity.insufficient_leaf_quality.badge", "integrity.insufficient_leaf_quality.title", "integrity.insufficient_leaf_quality.reason", "integrity.insufficient_leaf_quality.advice",
  "specimen.title", "specimen.verified", "specimen.inspectAria", "specimen.inspectAffordance", "specimen.foliarSpecimen",
  "specimen.fieldSpecimen", "specimen.lightboxTitle", "specimen.lightboxDesc", "specimen.zoomLevel", "specimen.zoomOut",
  "specimen.reset", "specimen.resetZoom", "specimen.zoomIn",
  "mismatch.matchPct", "mismatch.taxonomicConflict",
  "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle", "ipm.urgencyImmediate", "ipm.urgencyMedium", "ipm.urgencyControlled",
  "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore", "rx.modelVerifier", "rx.notes",
  "rx.standardAdvisory", "rx.advisoryGenerating", "rx.severityLabel", "rx.leafBladeAffected", "rx.stageLabel", "rx.lesionDistributionLabel",
  "rx.demoSpecimen", "rx.guestHintBody", "rx.guestSignInCta", "rx.scanAnotherLeaf", "rx.generatingSpecimenAdvisory",
  "rx.leafSpecimenLabel", "rx.filipinoNameLabel",
  "matrix.title", "matrix.spotDiameter", "matrix.chloroticHalo", "matrix.concentricRings", "matrix.sporulation", "matrix.leafTexture",
  "telemetry.arcmarginTitle", "telemetry.tierHigh", "telemetry.tierModerate", "telemetry.tierBorderline",
  "history.title", "history.allCrops", "history.recordsCount",
  "history.guestCalloutTitle", "history.guestCalloutBody", "history.guestSignInCta", "history.guestScanCta",
  "history.oodBadge", "history.zoomBadge2x", "history.zoomBadge1x",
  "classes.title", "classes.allCrops", "classes.allCategories", "classes.inspectCta",
  "classes.overviewHeading", "classes.allowlistHeading", "classes.noChemicalAllowlist", "classes.fpaReviewed",
  "classes.toggleHint", "classes.spotSizeLabel", "classes.leafTextureLabel", "classes.zoomStatus2x", "classes.zoomStatus1x",
];

for (const key of requiredDiagnosticKeys) {
  if (!en[key] || !fil[key]) {
    console.error(`Required diagnostic key "${key}" missing or empty in en or fil!`);
    process.exit(1);
  }
}

// Enforce non-empty values across all en and fil entries
for (const key of enKeys) {
  if (typeof en[key] !== "string" || en[key].trim().length === 0) {
    console.error(`Empty value in en dictionary for "${key}"`);
    process.exit(1);
  }
}
for (const key of filKeys) {
  if (typeof fil[key] !== "string" || fil[key].trim().length === 0) {
    console.error(`Empty value in fil dictionary for "${key}"`);
    process.exit(1);
  }
}

// Verify locales/en.json and locales/fil.json parse as valid JSON and match i18n.ts strictly (bidirectional parity)
const enJsonPath = path.join(__dirname, "../src/locales/en.json");
const filJsonPath = path.join(__dirname, "../src/locales/fil.json");
const enJson = JSON.parse(fs.readFileSync(enJsonPath, "utf-8"));
const filJson = JSON.parse(fs.readFileSync(filJsonPath, "utf-8"));

const extraInEnJson = Object.keys(enJson).filter((k) => !(k in en));
if (extraInEnJson.length > 0) {
  console.error("Extra keys in locales/en.json not present in i18n.ts en:", extraInEnJson);
  process.exit(1);
}
const extraInFilJson = Object.keys(filJson).filter((k) => !(k in fil));
if (extraInFilJson.length > 0) {
  console.error("Extra keys in locales/fil.json not present in i18n.ts fil:", extraInFilJson);
  process.exit(1);
}
const prohibitedInFilJson = Object.keys(filJson).filter(isProhibitedShellKey);
if (prohibitedInFilJson.length > 0) {
  console.error("Prohibited shell keys found in locales/fil.json (ADR 0025):", prohibitedInFilJson);
  process.exit(1);
}

for (const key of enKeys) {
  if (enJson[key] !== en[key]) {
    console.error(`locales/en.json mismatch for "${key}": expected ${JSON.stringify(en[key])}, got ${JSON.stringify(enJson[key])}`);
    process.exit(1);
  }
}
for (const key of filKeys) {
  if (filJson[key] !== fil[key]) {
    console.error(`locales/fil.json mismatch for "${key}": expected ${JSON.stringify(fil[key])}, got ${JSON.stringify(filJson[key])}`);
    process.exit(1);
  }
}

// Enforce en !== fil distinctness across diagnostic fil keys (4-token allowlist)
const ALLOWED_IDENTICAL_FIL_KEYS = new Set([
  "crop.okra",
  "history.okra",
  "common.filipino",
  "common.online",
]);
const identicalCollisions = filKeys.filter(
  (k) => !ALLOWED_IDENTICAL_FIL_KEYS.has(k) && fil[k].trim() === en[k].trim()
);
if (identicalCollisions.length > 0) {
  console.error("Diagnostic fil entries identical to en (must be localized):", identicalCollisions);
  process.exit(1);
}

// Automated QC Taglish denylist & ADR-0030 "lunas" guard on i18n.ts & locales/fil.json
const BANNED_FIL_PATTERNS = [
  /\bsalain\b/i,
  /\bkumpiyansa\b/i,
  /\bnag-iinit\b/i,
  /\bpinagbatayang\s+sanggunian\b/i,
  /\baking\s+profile\b/i,
  /\bmaalinsangan\b/i,
  /\bmahalumigmig\b/i,
  /\bmapusyaw\b/i,
  /\btsokolateng\s+batik\b/i,
  /\bsisidlan\s+ng\s+binhi\b/i,
  /\bkapaki-pakinabang\s+na\s+mikrobyo\b/i,
  /\bmaagang\s+salot\b/i,
  /\bbakteryal\s+na\s+batik\b/i,
  /\bpagkahiwalay\b/i,
  /\bpakisuri\b/i,
  /\blagda\b/i,
  /\bpungusin\b/i,
  /\bsalot\b/i,
  /\bmagsagawa\b/i,
  /\bgamutan\b/i,
  /\bpycnidia\b/i,
  /\bchlorotic\s+halo\b/i,
  /\bwater-soaked\s+lesions?\b/i,
  /\btagalog\b/i,
  /\btaglish\b/i,
  /\((?:High|Moderate|Low|Language|English|Sources|Reference basis|Spot Diameter|Kusa)\)/i,
  /\((?:Batik sa Dahon|Pagkalanta ng Dahon|Walang Sakit)\)/i,
  /\b(?:Amag \(Fungal\)|Bakterya \(Bacterial\))\b/i,
];

function checkFilDictionaryEntry(sourceLabel, key, val) {
  for (const pattern of BANNED_FIL_PATTERNS) {
    if (pattern.test(val)) {
      console.error(`Banned term/pattern (${pattern}) in ${sourceLabel} key "${key}": ${JSON.stringify(val)}`);
      process.exit(1);
    }
  }
  if (/\bsanggunian\b/i.test(val)) {
    if (key !== "sources.title" || val.trim() !== "Mga Sanggunian") {
      console.error(`Prohibited "sanggunian" outside sources.title ("Mga Sanggunian") in ${sourceLabel} key "${key}": ${JSON.stringify(val)}`);
      process.exit(1);
    }
  }
  if (/\blunas\b/i.test(val)) {
    const isDisclaimerKey = key === "ipm.disclaimer" || key === "rx.notes";
    const lunasCount = (val.match(/\blunas\b/gi) || []).length;
    if (!isDisclaimerKey || !val.toLowerCase().includes("hindi garantisadong diagnosis o lunas") || lunasCount !== 1) {
      console.error(`Prohibited "lunas" outside explicit non-guarantee disclaimer in ${sourceLabel} key "${key}": ${JSON.stringify(val)}`);
      process.exit(1);
    }
  }
}

for (const key of filKeys) {
  checkFilDictionaryEntry("i18n.ts fil", key, fil[key]);
  checkFilDictionaryEntry("locales/fil.json", key, filJson[key]);
}

for (const enLangNameKey of ["classes.searchPlaceholder", "telemetry.differentialSubtitle"]) {
  if (/\b(?:tagalog|taglish)\b/i.test(en[enLangNameKey] || "")) {
    console.error(`Legacy "Tagalog"/"Taglish" wording in en key "${enLangNameKey}": ${JSON.stringify(en[enLangNameKey])}`);
    process.exit(1);
  }
}
console.log("✔ Scoped diagnostic key contracts confirmed (English shell, Filipino Taglish diagnosis, strict parity & denylist passed)!");

// -------------------------------------------------------------
// 2. Verify Single Source of Truth & Removal of Frontend Catalogues
// -------------------------------------------------------------
console.log("\n=== Checking Single Source of Truth & Frontend Catalogue Removal ===");

const remediationPath = path.join(__dirname, "../src/lib/remediation-bilingual.ts");
if (fs.existsSync(remediationPath)) {
  console.error("remediation-bilingual.ts must be deleted; backend advisories.json is the single source of truth!");
  process.exit(1);
}
console.log("✔ Confirmed web/src/lib/remediation-bilingual.ts is removed.");

const matrixPath = path.join(__dirname, "../src/components/symptom-contrast-matrix.tsx");
const matrixCode = fs.readFileSync(matrixPath, "utf-8");
if (matrixCode.includes("BOTANICAL_SYMPTOM_CATALOG") || matrixCode.includes("getBotanicalSymptoms")) {
  console.error("BOTANICAL_SYMPTOM_CATALOG and getBotanicalSymptoms must be deleted from symptom-contrast-matrix.tsx!");
  process.exit(1);
}
console.log("✔ Confirmed BOTANICAL_SYMPTOM_CATALOG and getBotanicalSymptoms removed from symptom-contrast-matrix.tsx.");

if (source.includes("BOTANICAL_TAXONOMY")) {
  console.error("BOTANICAL_TAXONOMY must be deleted from web/src/lib/i18n.ts; corpus-taxonomy.json via taxonomy.ts is the single source of truth!");
  process.exit(1);
}
if (!source.includes("export function getVernacularTitle") || !source.includes("export function getScientificName")) {
  console.error("web/src/lib/i18n.ts must export getVernacularTitle and getScientificName.");
  process.exit(1);
}
console.log("✔ Confirmed BOTANICAL_TAXONOMY removed from i18n.ts and taxonomy helpers remain exported.");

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

// -------------------------------------------------------------
// 4. Verify Generated Web Corpus Artifacts Parity
// -------------------------------------------------------------
console.log("\n=== Checking Generated Web Taxonomy & Advisory Artifacts ===");

if (!fs.existsSync(corpusTaxonomyPath)) {
  console.error(`Missing generated taxonomy artifact: ${corpusTaxonomyPath}`);
  process.exit(1);
}
if (!fs.existsSync(corpusAdvisoriesPath)) {
  console.error(`Missing generated advisories artifact: ${corpusAdvisoriesPath}`);
  process.exit(1);
}

const corpusTaxonomy = JSON.parse(fs.readFileSync(corpusTaxonomyPath, "utf-8"));
const corpusAdvisories = JSON.parse(fs.readFileSync(corpusAdvisoriesPath, "utf-8"));

const expectedCropAliases = {
  tomato: "Tomato",
  kamatis: "Tomato",
  eggplant: "Eggplant",
  talong: "Eggplant",
  okra: "Okra",
};
if (JSON.stringify(corpusTaxonomy.canonicalCrops) !== JSON.stringify(["Tomato", "Eggplant", "Okra"])) {
  console.error("corpus-taxonomy.json canonicalCrops mismatch:", corpusTaxonomy.canonicalCrops);
  process.exit(1);
}
for (const [alias, canonical] of Object.entries(expectedCropAliases)) {
  if (corpusTaxonomy.cropAliases?.[alias] !== canonical) {
    console.error(`corpus-taxonomy.json missing or invalid cropAlias '${alias}' -> '${canonical}'`);
    process.exit(1);
  }
}
for (const autoAlias of ["", "auto", "none", "awtomatiko"]) {
  if (!Array.isArray(corpusTaxonomy.autoCropAliases) || !corpusTaxonomy.autoCropAliases.includes(autoAlias)) {
    console.error(`corpus-taxonomy.json missing autoCropAlias '${autoAlias}'`);
    process.exit(1);
  }
}
for (const legacyHealthy of ["Fresh Healthy Leaf", "Fresh Tomato Leaf"]) {
  if (!Array.isArray(corpusTaxonomy.legacyHealthyAliases) || !corpusTaxonomy.legacyHealthyAliases.includes(legacyHealthy)) {
    console.error(`corpus-taxonomy.json missing legacyHealthyAlias '${legacyHealthy}'`);
    process.exit(1);
  }
}

const taxClasses = corpusTaxonomy.classes || {};
const taxClassKeys = Object.keys(taxClasses);
if (taxClassKeys.length !== 24) {
  console.error(`Expected 24 keyed classes in corpus-taxonomy.json, found ${taxClassKeys.length}`);
  process.exit(1);
}

const advCatalogClasses = corpusAdvisories.classes || [];
if (!Array.isArray(advCatalogClasses) || advCatalogClasses.length !== 24) {
  console.error(`Expected 24 catalog entries in corpus-advisories.json, found ${advCatalogClasses.length}`);
  process.exit(1);
}

for (let i = 0; i < 24; i++) {
  const sourceEntry = classes[String(i)];
  const compositeKey = `${sourceEntry.crop}::${sourceEntry.condition}`;
  const taxEntry = taxClasses[compositeKey];
  if (!taxEntry) {
    console.error(`corpus-taxonomy.json missing composite key '${compositeKey}'`);
    process.exit(1);
  }
  for (const field of ["crop", "crop_fil", "condition", "condition_en", "condition_fil", "vernacular_name", "scientific_name"]) {
    if (taxEntry[field] !== sourceEntry[field]) {
      console.error(`corpus-taxonomy.json field '${field}' mismatch for '${compositeKey}'`);
      process.exit(1);
    }
  }
  if (taxEntry.classId !== i || typeof taxEntry.isHealthy !== "boolean" || !taxEntry.category) {
    console.error(`corpus-taxonomy.json invalid classId/isHealthy/category for '${compositeKey}'`);
    process.exit(1);
  }

  const catalogEntry = advCatalogClasses[i];
  if (!catalogEntry || catalogEntry.classId !== i || catalogEntry.crop !== sourceEntry.crop || catalogEntry.condition !== sourceEntry.condition) {
    console.error(`corpus-advisories.json class ${i} identity mismatch`);
    process.exit(1);
  }
  for (const lang of ["en", "fil"]) {
    const block = catalogEntry.standardAdvisory?.[lang];
    if (!block || !block.title || !block.clinical_description) {
      console.error(`corpus-advisories.json class ${i} missing standardAdvisory.${lang} title or clinical_description`);
      process.exit(1);
    }
    for (const sKey of requiredSymptomKeys) {
      if (!block.symptom_profile?.[sKey]) {
        console.error(`corpus-advisories.json class ${i} missing standardAdvisory.${lang}.symptom_profile.${sKey}`);
        process.exit(1);
      }
    }
    for (const tier of requiredTiers) {
      const directives = block.remediation?.[tier];
      if (!Array.isArray(directives) || directives.length < 1) {
        console.error(`corpus-advisories.json class ${i} missing standardAdvisory.${lang}.remediation.${tier} array`);
        process.exit(1);
      }
    }
  }
}

const allScientificNames = Object.values(taxClasses).map((t) => t.scientific_name).join(" ");
for (const binomial of ["Solanum melongena", "Abelmoschus esculentus", "Solanum lycopersicum"]) {
  if (!allScientificNames.includes(binomial)) {
    console.error(`corpus-taxonomy.json missing host binomial '${binomial}'`);
    process.exit(1);
  }
}
if (
  taxClasses["Eggplant::Cercospora Leaf Spot"].scientific_name ===
  taxClasses["Okra::Cercospora Leaf Spot"].scientific_name
) {
  console.error("Eggplant and Okra Cercospora Leaf Spot must be disambiguated in corpus-taxonomy.json");
  process.exit(1);
}

const taxOod = corpusTaxonomy.oodRecapture;
for (const field of ["crop", "crop_fil", "condition", "condition_en", "condition_fil", "vernacular_name", "scientific_name"]) {
  if (!taxOod || taxOod[field] !== ood[field]) {
    console.error(`corpus-taxonomy.json oodRecapture.${field} mismatch`);
    process.exit(1);
  }
}
if (taxOod.isHealthy !== false) {
  console.error("corpus-taxonomy.json oodRecapture.isHealthy must be false");
  process.exit(1);
}

const advOod = corpusAdvisories.oodRecapture;
for (const lang of ["en", "fil"]) {
  for (const tier of requiredTiers) {
    if (!Array.isArray(advOod?.[lang]?.remediation?.[tier]) || advOod[lang].remediation[tier].length < 1) {
      console.error(`corpus-advisories.json oodRecapture.${lang}.remediation.${tier} missing`);
      process.exit(1);
    }
  }
}

console.log("✔ Generated corpus-taxonomy.json and corpus-advisories.json verified (24 keyed classes, aliases, disambiguation, OOD)!");
console.log("\n=======================================================");
console.log("ALL I18N AND REMEDIATION CONTRACT VERIFICATIONS PASSED!");
console.log("=======================================================");
