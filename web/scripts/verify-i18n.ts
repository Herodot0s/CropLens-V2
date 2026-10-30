/**
 * Verification script for bilingual i18n dictionaries:
 * Validates 100% key parity between 'en' and 'fil' and confirms all required keys are present.
 */
import { en, fil, BOTANICAL_TAXONOMY, Language } from "../src/lib/i18n";

const enKeys = Object.keys(en).sort();
const filKeys = Object.keys(fil).sort();

console.log(`\n======================================================`);
console.log(`🌾 CropLens V2 - i18n Bilingual Parity Verification`);
console.log(`======================================================`);
console.log(`Total 'en' dictionary keys:  ${enKeys.length}`);
console.log(`Total 'fil' dictionary keys: ${filKeys.length}`);

// 1. Check for missing keys in Filipino
const missingInFil = enKeys.filter((k) => !(k in fil));
// 2. Check for extra keys in Filipino
const extraInFil = filKeys.filter((k) => !(k in en));

if (missingInFil.length > 0) {
  console.error(`❌ Keys missing in 'fil':`, missingInFil);
  process.exit(1);
}

if (extraInFil.length > 0) {
  console.error(`❌ Extra keys in 'fil' not present in 'en':`, extraInFil);
  process.exit(1);
}

console.log(`✔ 100% key parity confirmed between 'en' and 'fil' (0 missing, 0 extra).`);

// 3. Verify all required domain key groups
const requiredKeyGroups: Record<string, string[]> = {
  "Navigation copy": [
    "nav.home",
    "nav.scan",
    "nav.history",
    "nav.admin",
    "nav.login",
    "nav.logout",
    "nav.tagline",
  ],
  "Crop species": [
    "crop.auto",
    "crop.tomato",
    "crop.eggplant",
    "crop.okra",
  ],
  "Scan viewfinder copy & instructions": [
    "scan.title",
    "scan.subtitle",
    "scan.cameraInstruction",
    "scan.frameLeaf",
    "scan.avoidFruit",
    "scan.lighting",
    "scan.shutter",
    "scan.upload",
  ],
  "Photography guidelines": [
    "guidelines.title",
    "guidelines.centering",
    "guidelines.lighting",
    "guidelines.distance",
    "guidelines.singleLeaf",
  ],
  "Out-of-Distribution & error handling": [
    "ood.title",
    "ood.subtitle",
    "ood.reason",
    "ood.recapture",
    "ood.tips",
  ],
  "Phased IPM Remediation headers & status": [
    "ipm.sanitationTitle",
    "ipm.organicTitle",
    "ipm.chemicalTitle",
    "ipm.urgencyImmediate",
    "ipm.urgencyMedium",
    "ipm.urgencyControlled",
  ],
  "Prescription Card modal copy": [
    "rx.title",
    "rx.subtitle",
    "rx.printButton",
    "rx.confidenceScore",
    "rx.modelVerifier",
    "rx.notes",
  ],
};

let allGroupsPassed = true;
for (const [groupName, keys] of Object.entries(requiredKeyGroups)) {
  const missing = keys.filter((k) => !(k in en) || !(k in fil));
  if (missing.length > 0) {
    console.error(`❌ Group "${groupName}" missing keys:`, missing);
    allGroupsPassed = false;
  } else {
    console.log(`✔ Group "${groupName}" passed (${keys.length} keys verified).`);
  }
}

if (!allGroupsPassed) {
  process.exit(1);
}

// 4. Verify botanical condition dictionary coverage
const botanicalCount = Object.keys(BOTANICAL_TAXONOMY).length;
console.log(`✔ Botanical taxonomy contains ${botanicalCount} entries with scientific binomials and Tagalog vernaculars.`);

for (const [key, taxon] of Object.entries(BOTANICAL_TAXONOMY)) {
  if (!taxon.scientificName || !taxon.tagalogVernacular || !taxon.englishTitle) {
    console.error(`❌ Incomplete taxon entry for ${key}:`, taxon);
    process.exit(1);
  }
}

console.log(`\n🎉 Verification Passed: 100% Bilingual Parity & Domain Taxonomy Validated!\n`);
