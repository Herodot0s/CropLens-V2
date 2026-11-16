import fs from "fs";
import path from "path";
import type {
  StandardAdvisory,
  AdvisoryRemediation,
  AdvisoryReference,
  CanonicalSymptomKey,
  DiagnosticClassCatalogEntry,
  ChemicalAllowlistItem,
  RemediationDirectiveReferences,
  SymptomTraitReferences,
} from "./advisory";
import {
  CANONICAL_SYMPTOM_TRAITS,
  splitRemediationDirectives,
  resolveEtiologyCategory,
} from "./advisory";

let cachedAdvisories: { classes: Record<string, any>; ood_recapture?: any } | null = null;

function loadAdvisoriesData(): { classes: Record<string, any>; ood_recapture?: any } | null {
  if (cachedAdvisories) {
    return cachedAdvisories;
  }
  const possiblePaths = [
    path.resolve(process.cwd(), "advisories.json"),
    path.resolve(process.cwd(), "../advisories.json"),
    path.resolve(__dirname, "../../../advisories.json"),
    path.resolve(__dirname, "../../../../advisories.json"),
  ];

  for (const p of possiblePaths) {
    try {
      if (fs.existsSync(p)) {
        const content = fs.readFileSync(p, "utf-8");
        cachedAdvisories = JSON.parse(content);
        return cachedAdvisories;
      }
    } catch {
      // try next path
    }
  }
  return null;
}

function findEntry(classes: Record<string, any>, crop: string, condition: string): any | null {
  const cropClean = crop.trim().toLowerCase();
  const condClean = condition.trim().toLowerCase();

  // 1. Exact match on crop and condition
  for (const adv of Object.values(classes)) {
    if (
      adv?.crop?.trim().toLowerCase() === cropClean &&
      adv?.condition?.trim().toLowerCase() === condClean
    ) {
      return adv;
    }
  }

  // 2. Relaxed matching within the same crop
  for (const adv of Object.values(classes)) {
    if (adv?.crop?.trim().toLowerCase() === cropClean) {
      const advCond = adv?.condition?.trim().toLowerCase() || "";
      if (condClean.includes(advCond) || advCond.includes(condClean)) {
        return adv;
      }
      const isTargetHealthy = condClean.includes("healthy") || condClean.includes("fresh");
      const isAdvHealthy = advCond.includes("healthy") || advCond.includes("fresh");
      if (isTargetHealthy && isAdvHealthy) {
        return adv;
      }
    }
  }

  // 3. Match across any crop by condition name
  for (const adv of Object.values(classes)) {
    if (adv?.condition?.trim().toLowerCase() === condClean) {
      return adv;
    }
  }

  return null;
}

function buildFallbackAdvisory(
  data: { classes?: Record<string, any>; ood_recapture?: any } | null,
  crop: string,
  condition: string
): StandardAdvisory {
  const ood = data?.ood_recapture || (data?.classes ? Object.values(data.classes)[0] : null);
  const remEn = ood?.remediation ?? {};
  const remFil = ood?.remediation_fil ?? {};

  const enRemediation: AdvisoryRemediation = {
    cultural: splitRemediationDirectives(
      remEn.cultural || "Inspect foliage regularly, sanitize tools, and prune diseased leaves."
    ),
    organic: splitRemediationDirectives(
      remEn.organic || "Apply botanical extract or bio-fungicide preventively."
    ),
    chemical: splitRemediationDirectives(
      remEn.chemical || "Consult DA guidelines and follow product label for registered treatments.",
      true,
      false,
      false
    ),
  };

  const filRemediation: AdvisoryRemediation = {
    cultural: splitRemediationDirectives(
      remFil.cultural || "I-check ang mga dahon, linisin ang mga tools, at tanggalin ang infected na dahon.",
      false,
      true
    ),
    organic: splitRemediationDirectives(
      remFil.organic || "Mag-spray ng organic botanical extract o bio-fungicide bilang proteksyon.",
      false,
      true
    ),
    chemical: splitRemediationDirectives(
      remFil.chemical || "Magtanong sa DA o municipal agriculturist at sundin ang label ng produkto para sa tamang sukat.",
      true,
      true,
      false
    ),
  };

  return {
    crop,
    crop_fil: crop,
    condition,
    condition_en: condition,
    condition_fil: condition,
    vernacular_name: `${crop} - ${condition}`,
    scientific_name: `${crop} sp.`,
    en: {
      title: condition,
      scientific_name: `${crop} sp.`,
      clinical_description:
        ood?.clinical_description_en || "General foliar condition. Monitor foliage for progression.",
      symptom_profile: ood?.symptoms_en || {
        spot_diameter: "Variable",
        chlorotic_halo: "Present or absent",
        concentric_rings: "Absent",
        sporulation: "None observed",
        leaf_texture: "Normal to slightly wilted",
      },
      remediation: enRemediation,
    },
    fil: {
      title: condition,
      scientific_name: `${crop} sp.`,
      clinical_description:
        ood?.clinical_description_fil || "General na kondisyon ng dahon. I-check ang halaman regularly.",
      symptom_profile: ood?.symptoms_fil || {
        spot_diameter: "Iba-iba",
        chlorotic_halo: "Pwedeng meron o wala",
        concentric_rings: "Wala",
        sporulation: "Walang nakitang amag o spores",
        leaf_texture: "Normal hanggang medyo nalalanta",
      },
      remediation: filRemediation,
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

const CANONICAL_SYMPTOM_KEY_SET = new Set<string>(
  CANONICAL_SYMPTOM_TRAITS.map((trait) => trait.key)
);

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

/**
 * Normalizes raw Advisory Reference objects from advisories.json without translating titles.
 */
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

/**
 * Normalizes a single advisories.json class entry into a canonical StandardAdvisory.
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

  const hasActiveChemicals =
    Array.isArray(entry.chemical_allowlist) && entry.chemical_allowlist.length > 0;
  const remEn = entry.remediation ?? {};
  const remFil = entry.remediation_fil ?? {};

  const enRemediation: AdvisoryRemediation = {
    cultural: splitRemediationDirectives(remEn.cultural || ""),
    organic: splitRemediationDirectives(remEn.organic || ""),
    chemical: splitRemediationDirectives(
      remEn.chemical || "",
      true,
      false,
      hasActiveChemicals
    ),
  };

  const filRemediation: AdvisoryRemediation = {
    cultural: splitRemediationDirectives(remFil.cultural || "", false, true),
    organic: splitRemediationDirectives(remFil.organic || "", false, true),
    chemical: splitRemediationDirectives(
      remFil.chemical || "",
      true,
      true,
      hasActiveChemicals
    ),
  };

  return {
    crop: resolvedCrop,
    crop_fil: resolvedCropFil,
    condition: resolvedCond,
    condition_en: resolvedCondEn,
    condition_fil: resolvedCondFil,
    vernacular_name: vernacularName,
    scientific_name: scientificName,
    en: {
      title: resolvedCondEn,
      scientific_name: scientificName,
      clinical_description: entry.clinical_description_en ?? "",
      symptom_profile: entry.symptoms_en ?? {},
      remediation: enRemediation,
    },
    fil: {
      title: resolvedCondFil,
      scientific_name: scientificName,
      clinical_description: entry.clinical_description_fil ?? "",
      symptom_profile: entry.symptoms_fil ?? {},
      remediation: filRemediation,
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
 * Builds the canonical Standard Advisory for any in-distribution crop and condition.
 * Reads advisories.json from repo root and falls back safely if condition is not found.
 */
export function buildStandardAdvisory(crop: string, condition: string): StandardAdvisory {
  const data = loadAdvisoriesData();
  const entry = data?.classes ? findEntry(data.classes, crop, condition) : null;
  if (!entry) {
    return buildFallbackAdvisory(data, crop, condition);
  }

  return buildStandardAdvisoryFromEntry(entry, crop, condition);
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

function toClassSlug(crop: string, condition: string): string {
  return `${crop}-${condition}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Loads and normalizes all 24 Diagnostic Classes from advisories.json in classId order (0..23).
 * Builds each StandardAdvisory directly from its exact class index to preserve crop-specific
 * distinctions (e.g., Eggplant vs. Okra Cercospora Leaf Spot and Healthy baselines).
 */
export function getAllDiagnosticClasses(): DiagnosticClassCatalogEntry[] {
  const data = loadAdvisoriesData();
  const classesMap = data?.classes;
  if (!classesMap) {
    return [];
  }

  const catalog: DiagnosticClassCatalogEntry[] = [];
  for (let i = 0; i < 24; i++) {
    const entry = classesMap[String(i)];
    if (!entry) continue;

    const standardAdvisory = buildStandardAdvisoryFromEntry(entry);
    const crop = standardAdvisory.crop as "Eggplant" | "Okra" | "Tomato";
    const condition = standardAdvisory.condition;
    const allowlist: ChemicalAllowlistItem[] = Array.isArray(entry.chemical_allowlist)
      ? entry.chemical_allowlist.map((item: any) => ({
          id: String(item.id ?? ""),
          name_en: String(item.name_en ?? ""),
          name_fil: String(item.name_fil ?? item.name_en ?? ""),
          ...(Array.isArray(item.reference_ids)
            ? { reference_ids: item.reference_ids.map((id: any) => String(id)) }
            : {}),
        }))
      : [];

    catalog.push({
      classId: i,
      slug: toClassSlug(crop, condition),
      crop,
      crop_fil: standardAdvisory.crop_fil,
      condition,
      condition_en: standardAdvisory.condition_en,
      condition_fil: standardAdvisory.condition_fil,
      vernacular_name: standardAdvisory.vernacular_name,
      scientific_name: standardAdvisory.scientific_name,
      category: resolveEtiologyCategory(condition),
      imagePath: `/classes/class-${String(i).padStart(2, "0")}.jpg`,
      allowlist_reviewed: Boolean(entry.allowlist_reviewed),
      chemical_allowlist: allowlist,
      standardAdvisory,
    });
  }

  return catalog;
}
