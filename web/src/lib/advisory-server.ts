import corpusAdvisories from "../generated/corpus-advisories.json";
import type {
  StandardAdvisory,
  AdvisoryRemediation,
  AdvisoryReference,
  CanonicalSymptomKey,
  DiagnosticClassCatalogEntry,
  RemediationDirectiveReferences,
  SymptomTraitReferences,
} from "./advisory";
import {
  CANONICAL_SYMPTOM_TRAITS,
  filterDiagnosticClasses,
  parseDirectives,
} from "./advisory";
import {
  CROP_FIL_NAMES,
  getScientificName,
  isHealthyCondition,
  isOodCondition,
  normalizeCropName,
} from "./taxonomy";

export { filterDiagnosticClasses };

const PREBUILT_CLASSES = corpusAdvisories.classes as unknown as DiagnosticClassCatalogEntry[];
const PREBUILT_OOD_RECAPTURE = corpusAdvisories.oodRecapture as unknown as StandardAdvisory;

const CANONICAL_SYMPTOM_KEY_SET = new Set<string>(
  CANONICAL_SYMPTOM_TRAITS.map((trait) => trait.key)
);

function findPrebuiltClassEntry(
  crop: string,
  condition: string
): DiagnosticClassCatalogEntry | null {
  const condClean = (condition || "").trim().toLowerCase();
  if (!condClean) {
    return null;
  }

  const canonicalCrop = normalizeCropName(crop);
  const cropClean = (canonicalCrop ?? (crop || "")).trim().toLowerCase();

  // 1. Exact match on normalized crop and condition
  if (cropClean) {
    for (const entry of PREBUILT_CLASSES) {
      if (
        entry.crop.trim().toLowerCase() === cropClean &&
        entry.condition.trim().toLowerCase() === condClean
      ) {
        return entry;
      }
    }

    // 2. Relaxed matching within the same crop (including healthy aliases)
    const isTargetHealthy =
      isHealthyCondition(condition) ||
      condClean.includes("healthy") ||
      condClean.includes("fresh");

    for (const entry of PREBUILT_CLASSES) {
      if (entry.crop.trim().toLowerCase() === cropClean) {
        const entryCond = entry.condition.trim().toLowerCase();
        if (condClean.includes(entryCond) || entryCond.includes(condClean)) {
          return entry;
        }
        const isEntryHealthy =
          isHealthyCondition(entry.condition) ||
          entryCond.includes("healthy") ||
          entryCond.includes("fresh");
        if (isTargetHealthy && isEntryHealthy) {
          return entry;
        }
      }
    }
  }

  // 3. Cross-crop fallback by exact condition name
  for (const entry of PREBUILT_CLASSES) {
    if (entry.condition.trim().toLowerCase() === condClean) {
      return entry;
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

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeNestedStringArray(raw: unknown): string[][] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(Array.isArray).map((inner) => normalizeStringArray(inner));
}

function normalizeRemediationReferences(raw: unknown): RemediationDirectiveReferences {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    cultural: normalizeNestedStringArray(obj.cultural),
    organic: normalizeNestedStringArray(obj.organic),
    chemical: normalizeNestedStringArray(obj.chemical),
  };
}

function normalizeStringRecord(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim();
    if (!cleanKey) continue;
    const ids = normalizeStringArray(value);
    if (ids.length > 0) {
      result[cleanKey] = ids;
    }
  }
  return result;
}

function normalizeSymptomReferences(raw: unknown): SymptomTraitReferences {
  const record = normalizeStringRecord(raw);
  const result: SymptomTraitReferences = {};
  for (const [key, ids] of Object.entries(record)) {
    if (CANONICAL_SYMPTOM_KEY_SET.has(key)) {
      result[key as CanonicalSymptomKey] = ids;
    }
  }
  return result;
}

function normalizeReferences(raw: unknown): AdvisoryReference[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((ref): ref is Record<string, any> => !!ref && typeof ref === "object")
    .map((ref) => ({
      id: String(ref.id ?? ""),
      title: String(ref.title ?? ""),
      publisher: String(ref.publisher ?? ""),
      year: Number(ref.year ?? 0),
      url: String(ref.url ?? ""),
      tier: (Number(ref.tier) === 1 ? 1 : 2) as 1 | 2,
      kind: String(ref.kind ?? "extension") as AdvisoryReference["kind"],
    }));
}

function normalizeOptionalReviewField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeRemediationBlock(raw: any): AdvisoryRemediation {
  const block = raw && typeof raw === "object" ? raw : {};
  return {
    cultural: parseDirectives(block.cultural),
    organic: parseDirectives(block.organic),
    chemical: parseDirectives(block.chemical),
  };
}

/**
 * Normalizes a single pre-built or legacy advisory entry into a canonical StandardAdvisory.
 */
export function buildStandardAdvisoryFromEntry(
  entry: Record<string, any>,
  fallbackCrop: string = "",
  fallbackCondition: string = ""
): StandardAdvisory {
  const resolvedCrop = entry.crop ?? fallbackCrop;
  const resolvedCropFil = entry.crop_fil ?? resolvedCrop;
  const resolvedCond = entry.condition ?? fallbackCondition;
  const resolvedCondEn = entry.condition_en ?? resolvedCond;
  const resolvedCondFil = entry.condition_fil ?? entry.vernacular_name ?? resolvedCond;
  const vernacularName = entry.vernacular_name ?? resolvedCondFil;
  const scientificName = entry.scientific_name ?? "";

  const enBlock = entry.en && typeof entry.en === "object" ? entry.en : null;
  const filBlock = entry.fil && typeof entry.fil === "object" ? entry.fil : null;

  return {
    crop: resolvedCrop,
    crop_fil: resolvedCropFil,
    condition: resolvedCond,
    condition_en: resolvedCondEn,
    condition_fil: resolvedCondFil,
    vernacular_name: vernacularName,
    scientific_name: scientificName,
    en: enBlock
      ? {
          title: enBlock.title ?? resolvedCondEn,
          scientific_name: enBlock.scientific_name ?? scientificName,
          clinical_description: enBlock.clinical_description ?? "",
          symptom_profile: enBlock.symptom_profile ?? {},
          remediation: normalizeRemediationBlock(enBlock.remediation),
        }
      : {
          title: resolvedCondEn,
          scientific_name: scientificName,
          clinical_description: entry.clinical_description_en ?? "",
          symptom_profile: entry.symptoms_en ?? {},
          remediation: normalizeRemediationBlock(entry.remediation),
        },
    fil: filBlock
      ? {
          title: filBlock.title ?? resolvedCondFil,
          scientific_name: filBlock.scientific_name ?? scientificName,
          clinical_description: filBlock.clinical_description ?? "",
          symptom_profile: filBlock.symptom_profile ?? {},
          remediation: normalizeRemediationBlock(filBlock.remediation),
        }
      : {
          title: resolvedCondFil,
          scientific_name: scientificName,
          clinical_description: entry.clinical_description_fil ?? "",
          symptom_profile: entry.symptoms_fil ?? {},
          remediation: normalizeRemediationBlock(entry.remediation_fil),
        },
    references: normalizeReferences(entry.references),
    remediation_references: normalizeRemediationReferences(entry.remediation_references),
    symptom_references: normalizeSymptomReferences(entry.symptom_references),
    clinical_references: normalizeStringArray(entry.clinical_references),
    claim_references: normalizeStringRecord(entry.claim_references),
    reviewed_by: normalizeOptionalReviewField(entry.reviewed_by),
    reviewed_at: normalizeOptionalReviewField(entry.reviewed_at),
  };
}

/**
 * Builds the canonical Standard Advisory for any in-distribution crop and condition
 * from the pre-built generated corpus artifact, falling back safely to OOD recapture copy.
 */
export function buildStandardAdvisory(crop: string, condition: string): StandardAdvisory {
  const entry = findPrebuiltClassEntry(crop, condition);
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
