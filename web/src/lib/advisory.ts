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
          `${last}. Sundin ang label ng produkto o kumonsulta sa inyong municipal agriculturist para sa tamang sukat.`;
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
