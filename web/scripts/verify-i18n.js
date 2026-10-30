const fs = require("fs");
const path = require("path");

const i18nPath = path.join(__dirname, "../src/lib/i18n.ts");
const source = fs.readFileSync(i18nPath, "utf-8");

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

const en = parseTsObject(source, "en");
const fil = parseTsObject(source, "fil");

const enKeys = Object.keys(en).sort();
const filKeys = Object.keys(fil).sort();

console.log("Checking i18n key parity...");
console.log(`- en keys:  ${enKeys.length}`);
console.log(`- fil keys: ${filKeys.length}`);

const missingInFil = enKeys.filter((k) => !(k in fil));
const extraInFil = filKeys.filter((k) => !(k in en));

if (missingInFil.length > 0) {
  console.error("Missing keys in fil:", missingInFil);
  process.exit(1);
}

if (extraInFil.length > 0) {
  console.error("Extra keys in fil:", extraInFil);
  process.exit(1);
}

// Check mandatory sections
const requiredKeys = [
  "nav.home", "nav.scan", "nav.history", "nav.admin", "nav.login", "nav.logout", "nav.tagline",
  "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
  "scan.title", "scan.subtitle", "scan.cameraInstruction", "scan.frameLeaf", "scan.avoidFruit", "scan.lighting", "scan.shutter", "scan.upload",
  "guidelines.title", "guidelines.centering", "guidelines.lighting", "guidelines.distance", "guidelines.singleLeaf",
  "ood.title", "ood.subtitle", "ood.reason", "ood.recapture", "ood.tips",
  "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle", "ipm.urgencyImmediate", "ipm.urgencyMedium", "ipm.urgencyControlled",
  "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore", "rx.modelVerifier", "rx.notes",
];

for (const key of requiredKeys) {
  if (!en[key] || !fil[key]) {
    console.error(`Required key "${key}" missing or empty!`);
    process.exit(1);
  }
}

console.log("100% key parity confirmed between English and Filipino dictionaries!");
