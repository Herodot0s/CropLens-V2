export type AdvisorySource = "specimen" | "standard" | "pending" | "none";

export interface AdvisorySymptomProfile {
  spot_diameter?: string;
  chlorotic_halo?: string;
  concentric_rings?: string;
  sporulation?: string;
  leaf_texture?: string;
  [key: string]: string | undefined;
}

export interface AdvisoryRemediation {
  cultural: string[];
  organic: string[];
  chemical: string[];
}

export interface AdvisoryLanguageBlock {
  title: string;
  scientific_name: string;
  clinical_description: string;
  symptom_profile: AdvisorySymptomProfile;
  remediation: AdvisoryRemediation;
  lesion_distribution?: string;
}

export interface SpecimenAdvisoryLanguageBlock {
  clinical_description: string;
  symptom_profile: AdvisorySymptomProfile;
  lesion_distribution: string;
  remediation: AdvisoryRemediation;
  title?: string;
  scientific_name?: string;
}

export interface SpecimenAdvisoryPayload {
  foliar_severity_pct: number;
  disease_stage: "early" | "mid" | "late";
  prioritised_tier: "cultural" | "organic" | "chemical";
  en: SpecimenAdvisoryLanguageBlock;
  fil: SpecimenAdvisoryLanguageBlock;
}

export interface StandardAdvisory {
  crop: string;
  crop_fil: string;
  condition: string;
  condition_en: string;
  condition_fil: string;
  vernacular_name: string;
  scientific_name: string;
  en: AdvisoryLanguageBlock;
  fil: AdvisoryLanguageBlock;
}

export type StandardAdvisoryPayload = StandardAdvisory;

export type EtiologyCategory = "Fungal" | "Bacterial" | "Viral & Pests" | "Healthy";

export interface ChemicalAllowlistItem {
  id: string;
  name_en: string;
  name_fil: string;
}

export interface DiagnosticClassCatalogEntry {
  classId: number;
  slug: string;
  crop: "Eggplant" | "Okra" | "Tomato";
  crop_fil: string;
  condition: string;
  condition_en: string;
  condition_fil: string;
  vernacular_name: string;
  scientific_name: string;
  category: EtiologyCategory;
  imagePath: string;
  allowlist_reviewed: boolean;
  chemical_allowlist: ChemicalAllowlistItem[];
  standardAdvisory: StandardAdvisory;
}

const HEALTHY_CONDITIONS = new Set(["fresh eggplant leaf", "healthy"]);
const BACTERIAL_CONDITIONS = new Set(["leaf wilt", "bacterial spot"]);
const VIRAL_PEST_CONDITIONS = new Set([
  "aphids",
  "flea beetles",
  "tobacco mosaic virus",
  "leaf curly virus",
  "mosaic virus",
  "spider mites",
  "yellow leaf curl virus",
]);

/**
 * Resolves the canonical botanical etiology category for a Diagnostic Class condition.
 */
export function resolveEtiologyCategory(condition: string): EtiologyCategory {
  const normalized = (condition || "").trim().toLowerCase();
  if (HEALTHY_CONDITIONS.has(normalized)) {
    return "Healthy";
  }
  if (BACTERIAL_CONDITIONS.has(normalized)) {
    return "Bacterial";
  }
  if (VIRAL_PEST_CONDITIONS.has(normalized)) {
    return "Viral & Pests";
  }
  return "Fungal";
}

export interface ClassCatalogFilterOptions {
  crop?: string;
  category?: EtiologyCategory | "all";
  search?: string;
}

/**
 * Filters the 24-class Diagnostic Class Catalog by crop, etiology category, and bilingual text query.
 */
export function filterDiagnosticClasses(
  classes: DiagnosticClassCatalogEntry[],
  { crop = "all", category = "all", search = "" }: ClassCatalogFilterOptions
): DiagnosticClassCatalogEntry[] {
  const normalizedCrop = crop.trim().toLowerCase();
  const normalizedSearch = search.trim().toLowerCase();

  return classes.filter((entry) => {
    if (normalizedCrop && normalizedCrop !== "all") {
      if (entry.crop.toLowerCase() !== normalizedCrop) {
        return false;
      }
    }

    if (category && category !== "all") {
      if (entry.category !== category) {
        return false;
      }
    }

    if (normalizedSearch.length > 0) {
      const searchableFields = [
        String(entry.classId),
        `#${String(entry.classId).padStart(2, "0")}`,
        entry.crop,
        entry.crop_fil,
        entry.condition,
        entry.condition_en,
        entry.condition_fil,
        entry.vernacular_name,
        entry.scientific_name,
        entry.category,
        entry.standardAdvisory.en.clinical_description,
        entry.standardAdvisory.fil.clinical_description,
      ];
      const matches = searchableFields.some((val) =>
        val.toLowerCase().includes(normalizedSearch)
      );
      if (!matches) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Resolves an optional deep-linked Diagnostic Class from URL query parameters (?classId= or ?crop=&condition=).
 */
export function findDeepLinkedClass(
  classes: DiagnosticClassCatalogEntry[],
  params: {
    classIdParam?: string | null;
    cropParam?: string | null;
    conditionParam?: string | null;
  }
): DiagnosticClassCatalogEntry | null {
  const { classIdParam, cropParam, conditionParam } = params;

  if (classIdParam !== undefined && classIdParam !== null && classIdParam.trim() !== "") {
    const parsedId = Number(classIdParam);
    if (Number.isInteger(parsedId)) {
      const byId = classes.find((c) => c.classId === parsedId);
      if (byId) return byId;
    }
  }

  if (conditionParam && conditionParam.trim() !== "") {
    const targetCond = conditionParam.trim().toLowerCase();
    const targetCrop = cropParam?.trim().toLowerCase() || "";

    const pool = targetCrop && targetCrop !== "all"
      ? classes.filter((c) => c.crop.toLowerCase() === targetCrop)
      : classes;

    const exact = pool.find(
      (c) =>
        c.condition.toLowerCase() === targetCond ||
        c.condition_en.toLowerCase() === targetCond ||
        c.slug.toLowerCase() === targetCond
    );
    if (exact) return exact;

    const partial = pool.find(
      (c) =>
        c.condition.toLowerCase().includes(targetCond) ||
        c.condition_en.toLowerCase().includes(targetCond)
    );
    if (partial) return partial;
  }

  return null;
}

export interface AdvisoryRecord {
  advisorySource?: AdvisorySource | string | null;
  advisory_source?: AdvisorySource | string | null;
  specimenAdvisory?: SpecimenAdvisoryPayload | null;
  specimen_advisory?: SpecimenAdvisoryPayload | null;
  standardAdvisory?: StandardAdvisoryPayload | null;
  standard_advisory?: StandardAdvisoryPayload | null;
  isAdvisoryLoading?: boolean;
  [key: string]: any;
}

export interface ActiveAdvisoryResolution {
  advisorySource: AdvisorySource;
  isSpecimen: boolean;
  isStandard: boolean;
  isPending: boolean;
  specimenAdvisory: SpecimenAdvisoryPayload | null;
  standardAdvisory: StandardAdvisoryPayload | null;
  activeLangBlock: SpecimenAdvisoryLanguageBlock | AdvisoryLanguageBlock | null;
  displayTitle: string | null;
  foliarSeverityPct: number | null;
  diseaseStage: "early" | "mid" | "late" | null;
  prioritisedTier: "cultural" | "organic" | "chemical" | null;
}

/**
 * Resolves the advisory source for a scan record.
 * Legacy records where advisorySource is null or undefined are treated as "standard".
 */
export function resolveAdvisorySource(scan?: {
  advisorySource?: string | null;
  advisory_source?: string | null;
  [key: string]: any;
} | null): string {
  return scan?.advisorySource ?? scan?.advisory_source ?? "standard";
}

const DOSE_PATTERN = /\s*\(?\b\d+(?:\.\d+)?\s*(?:ml|g|tbsp|tsp|kg|ppm)\s*\/\s*(?:L|ha|gal|liter|litro)\b\)?/gi;

export function stripDoseExpressions(text: string): string {
  let cleaned = text.replace(DOSE_PATTERN, "");
  cleaned = cleaned.replace(/\s+/g, " ");
  cleaned = cleaned.replace(/\s+([,.;])/g, "$1");
  return cleaned.trim();
}

export function splitRemediationDirectives(
  text: string,
  isChemical = false,
  isFil = false,
  hasActiveChemicals = true
): string[] {
  if (!text) return [];
  const cleanedText = stripDoseExpressions(text);
  const rawParts = cleanedText
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (rawParts.length === 0) return [];

  const directives = [...rawParts];
  if (isChemical && hasActiveChemicals) {
    const combinedLower = directives.join(" ").toLowerCase();
    if (isFil) {
      const hasGuidance = ["label", "agriculturist", "sukat"].some((term) =>
        combinedLower.includes(term)
      );
      if (!hasGuidance) {
        const last = directives[directives.length - 1].replace(/[.\s]+$/, "");
        directives[directives.length - 1] =
          `${last}. Sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat.`;
      }
    } else {
      const hasGuidance = ["label", "agriculturist"].some((term) =>
        combinedLower.includes(term)
      );
      if (!hasGuidance) {
        const last = directives[directives.length - 1].replace(/[.\s]+$/, "");
        directives[directives.length - 1] =
          `${last}. Follow the product label or consult your municipal agriculturist for dosage.`;
      }
    }
  }
  return directives;
}

/**
 * Shared helper that normalizes advisory source and active payload fields
 * across DB scans, BFF responses, and UI components. Client-safe with 0 Node imports.
 */
export function resolveActiveAdvisory(
  record?: AdvisoryRecord | null,
  lang: string = "en"
): ActiveAdvisoryResolution {
  if (!record) {
    return {
      advisorySource: "standard",
      isSpecimen: false,
      isStandard: true,
      isPending: false,
      specimenAdvisory: null,
      standardAdvisory: null,
      activeLangBlock: null,
      displayTitle: null,
      foliarSeverityPct: null,
      diseaseStage: null,
      prioritisedTier: null,
    };
  }

  const rawSource: string | undefined =
    record.advisorySource ??
    record.advisory_source ??
    (record.isAdvisoryLoading ? "pending" : undefined);

  const specimenAdvisory: SpecimenAdvisoryPayload | null =
    (record.specimenAdvisory ?? record.specimen_advisory ?? null) as SpecimenAdvisoryPayload | null;
  const standardAdvisory: StandardAdvisoryPayload | null =
    (record.standardAdvisory ?? record.standard_advisory ?? null) as StandardAdvisoryPayload | null;

  const isSpecimen =
    (rawSource === "specimen" || (!rawSource && !!specimenAdvisory)) && !!specimenAdvisory;
  const isPending = rawSource === "pending" || !!record.isAdvisoryLoading;
  const isStandard =
    !isPending &&
    !isSpecimen &&
    (rawSource === "standard" || !!standardAdvisory || !rawSource);

  const normalizedSource: AdvisorySource = isSpecimen
    ? "specimen"
    : isPending
    ? "pending"
    : isStandard
    ? "standard"
    : (rawSource === "none" ? "none" : "standard");

  const isFil = lang === "fil";
  const activeLangBlock = isSpecimen && specimenAdvisory
    ? (isFil ? specimenAdvisory.fil : specimenAdvisory.en)
    : standardAdvisory
    ? (isFil ? standardAdvisory.fil : standardAdvisory.en)
    : null;

  const rawActiveTitle =
    activeLangBlock &&
    "title" in activeLangBlock &&
    typeof (activeLangBlock as any).title === "string"
      ? ((activeLangBlock as any).title as string).trim()
      : "";
  const rawStandardTitle = standardAdvisory
    ? isFil
      ? standardAdvisory.fil?.title
      : standardAdvisory.en?.title
    : undefined;
  const standardTitle =
    typeof rawStandardTitle === "string" ? rawStandardTitle.trim() : "";

  const displayTitle: string | null =
    rawActiveTitle.length > 0
      ? (activeLangBlock as any).title
      : standardTitle.length > 0
      ? rawStandardTitle!
      : null;

  const foliarSeverityPct =
    isSpecimen && specimenAdvisory && typeof specimenAdvisory.foliar_severity_pct === "number"
      ? specimenAdvisory.foliar_severity_pct
      : null;

  const diseaseStage =
    isSpecimen && specimenAdvisory?.disease_stage
      ? specimenAdvisory.disease_stage
      : null;

  const prioritisedTier =
    isSpecimen && specimenAdvisory?.prioritised_tier
      ? specimenAdvisory.prioritised_tier
      : null;

  return {
    advisorySource: normalizedSource,
    isSpecimen,
    isStandard,
    isPending,
    specimenAdvisory,
    standardAdvisory,
    activeLangBlock,
    displayTitle,
    foliarSeverityPct,
    diseaseStage,
    prioritisedTier,
  };
}
