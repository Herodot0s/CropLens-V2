import corpusAdvisories from "../generated/corpus-advisories.json";
import type {
  StandardAdvisory,
  DiagnosticClassCatalogEntry,
} from "./advisory";
import { filterDiagnosticClasses } from "./advisory";
import {
  CROP_FIL_NAMES,
  getScientificName,
  getTaxon,
  isOodCondition,
  normalizeCropName,
} from "./taxonomy";

export { filterDiagnosticClasses };

const PREBUILT_CLASSES = corpusAdvisories.classes as unknown as DiagnosticClassCatalogEntry[];
const PREBUILT_CLASSES_BY_ID = new Map<number, DiagnosticClassCatalogEntry>(
  PREBUILT_CLASSES.map((entry) => [entry.classId, entry])
);
const PREBUILT_OOD_RECAPTURE = corpusAdvisories.oodRecapture as unknown as StandardAdvisory;

function resolvePrebuiltClassEntry(
  crop: string,
  condition: string
): DiagnosticClassCatalogEntry | null {
  const directTaxon = getTaxon(crop, condition);
  if (directTaxon) {
    return PREBUILT_CLASSES_BY_ID.get(directTaxon.classId) ?? null;
  }

  // Within-crop healthy/fresh synonym fallback only when crop is canonical
  const canonicalCrop = normalizeCropName(crop);
  const condClean = (condition || "").trim().toLowerCase();
  if (canonicalCrop && (condClean.includes("healthy") || condClean.includes("fresh"))) {
    const healthyTaxon = getTaxon(canonicalCrop, "Healthy");
    if (healthyTaxon) {
      return PREBUILT_CLASSES_BY_ID.get(healthyTaxon.classId) ?? null;
    }
  }

  return null;
}

function buildFallbackAdvisory(crop: string, condition: string): StandardAdvisory {
  const ood = PREBUILT_OOD_RECAPTURE;
  const rawCrop = (crop || "").trim();
  const rawCond = (condition || "").trim();
  const canonicalCrop = normalizeCropName(rawCrop);
  const resolvedCrop = canonicalCrop ?? (rawCrop || ood.crop);
  const resolvedCropFil = canonicalCrop
    ? CROP_FIL_NAMES[canonicalCrop]
    : rawCrop || ood.crop_fil;

  if (!rawCond || isOodCondition(rawCond)) {
    return {
      ...ood,
      crop: resolvedCrop,
      crop_fil: resolvedCropFil,
    };
  }

  const taxSci = getScientificName(rawCond, resolvedCrop);
  const scientificName = taxSci !== "Taxon unverified" ? taxSci : `${resolvedCrop} sp.`;

  return {
    crop: resolvedCrop,
    crop_fil: resolvedCropFil,
    condition: rawCond,
    condition_en: rawCond,
    condition_fil: rawCond,
    vernacular_name: `${resolvedCrop} - ${rawCond}`,
    scientific_name: scientificName,
    en: {
      ...ood.en,
      title: rawCond,
      scientific_name: scientificName,
    },
    fil: {
      ...ood.fil,
      title: rawCond,
      scientific_name: scientificName,
    },
    references: [],
    remediation_references: { cultural: [], organic: [], chemical: [] },
    symptom_references: {},
    clinical_references: [],
    claim_references: {},
    reviewed_by: null,
    reviewed_at: null,
  };
}

/**
 * Builds the canonical Standard Advisory for any in-distribution crop and condition
 * from the pre-built generated corpus artifact, falling back safely to OOD recapture copy.
 */
export function buildStandardAdvisory(crop: string, condition: string): StandardAdvisory {
  const entry = resolvePrebuiltClassEntry(crop, condition);
  if (!entry) {
    return buildFallbackAdvisory(crop, condition);
  }
  return entry.standardAdvisory;
}

/**
 * Ensures a Standard Advisory carries corpus-curated Advisory References,
 * per-directive/symptom/clinical citation metadata, and review attribution
 * when an upstream service omits standard_advisory or returns an older stub.
 */
export function enrichStandardAdvisory(
  existing: Partial<StandardAdvisory> | null | undefined,
  crop?: string | null,
  condition?: string | null
): StandardAdvisory | null {
  if (!crop || !condition) {
    return (existing as StandardAdvisory | null | undefined) ?? null;
  }
  if (
    existing &&
    Array.isArray(existing.references) &&
    existing.remediation_references !== undefined &&
    existing.symptom_references !== undefined &&
    existing.clinical_references !== undefined
  ) {
    return existing as StandardAdvisory;
  }
  const built = buildStandardAdvisory(crop, condition);
  if (!existing) {
    return built;
  }
  return {
    ...built,
    ...existing,
    references:
      Array.isArray(existing.references) && existing.references.length > 0
        ? existing.references
        : built.references ?? [],
    remediation_references:
      existing.remediation_references !== undefined
        ? existing.remediation_references
        : built.remediation_references,
    symptom_references:
      existing.symptom_references !== undefined
        ? existing.symptom_references
        : built.symptom_references,
    clinical_references:
      existing.clinical_references !== undefined
        ? existing.clinical_references
        : built.clinical_references,
    claim_references:
      existing.claim_references !== undefined
        ? existing.claim_references
        : built.claim_references,
    reviewed_by:
      existing.reviewed_by !== undefined ? existing.reviewed_by : built.reviewed_by ?? null,
    reviewed_at:
      existing.reviewed_at !== undefined ? existing.reviewed_at : built.reviewed_at ?? null,
  };
}

/**
 * Returns all 24 pre-built Diagnostic Classes in classId order (0..23)
 * from the synchronized corpus-advisories artifact.
 */
export function getAllDiagnosticClasses(): DiagnosticClassCatalogEntry[] {
  return [...PREBUILT_CLASSES];
}
