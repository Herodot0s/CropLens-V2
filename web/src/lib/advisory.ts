import {
  type EtiologyCategory,
  isHealthyCondition,
  resolveEtiologyCategory,
} from "./taxonomy";
import {
  getVernacularTitle,
  getScientificName,
  getCropDisplayName,
  translate,
  type Language,
} from "./i18n";

export type { EtiologyCategory, Language };
export { resolveEtiologyCategory };

export type AdvisorySource = "specimen" | "standard" | "pending" | "none";

export type AdvisoryReferenceTier = 1 | 2;

export type AdvisoryReferenceKind =
  | "government"
  | "academic"
  | "extension"
  | "journal"
  | "compendium";

export interface AdvisoryReference {
  id: string;
  title: string;
  publisher: string;
  year: number;
  url: string;
  tier?: AdvisoryReferenceTier;
  kind: AdvisoryReferenceKind;
  excerpt?: string | null;
  pageNumber?: number | null;
  isRetrieved?: boolean;
}

export interface RetrievedCitationPayload {
  ref_id: string;
  excerpt?: string | null;
  page_number?: number | null;
  title?: string | null;
  publisher?: string | null;
  year?: number | null;
  url?: string | null;
  kind?: AdvisoryReferenceKind | string | null;
}

export interface AdvisoryReviewMetadata {
  reviewedBy: string | null;
  reviewedAt: string | null;
}

export interface ResolvedCitationChip {
  id: string;
  index: number; // 1-based position in class `references`
  shortPublisher: string;
  year: number;
  label: string; // "${index} · ${shortPublisher} ${year}"
  title: string;
  publisher: string;
  tooltip: string; // "${title} — ${publisher} (${year})"
  url: string;
  tier?: AdvisoryReferenceTier;
}

export interface RemediationDirectiveReferences {
  cultural?: string[][];
  organic?: string[][];
  chemical?: string[][];
}

export type SymptomTraitReferences = Partial<Record<CanonicalSymptomKey, string[]>>;

export type ConfidenceBand = "high" | "moderate" | "low";

export interface ConfidenceBandCopy {
  band: ConfidenceBand;
  labelKey: string;
  labelDefault: string;
  label: string;
  guidanceKey: string;
  guidanceDefault: string;
  guidance: string;
}

export const CONFIDENCE_BAND_COPY: Record<
  ConfidenceBand,
  { labelKey: string; labelDefault: string; guidanceKey: string; guidanceDefault: string }
> = {
  high: {
    labelKey: "rx.confidenceBandHigh",
    labelDefault: "High Confidence",
    guidanceKey: "rx.confidenceGuidanceHigh",
    guidanceDefault: "Clear match with reference profile.",
  },
  moderate: {
    labelKey: "rx.confidenceBandModerate",
    labelDefault: "Moderate Confidence",
    guidanceKey: "rx.confidenceGuidanceModerate",
    guidanceDefault: "Consider retaking the photo in better light for a clearer result.",
  },
  low: {
    labelKey: "rx.confidenceBandLow",
    labelDefault: "Low Confidence",
    guidanceKey: "rx.confidenceGuidanceLow",
    guidanceDefault: "Low certainty — retake the photo or consult your municipal agriculturist.",
  },
};

export function sanitizeVerifierRationale(
  verifierRationale: string | undefined | null,
  primaryCondition: string,
  diagnosticLanguage: string = "en"
): string {
  if (verifierRationale) {
    return verifierRationale
      .replace(/high-resolution deep feature embeddings/gi, "foliar physical symptom patterns")
      .replace(/deep feature embeddings/gi, "foliar symptom characteristics")
      .replace(/DINOv3 foliar feature vectors reveal/gi, "Physical botanical examination reveals")
      .replace(/foliar feature vectors/gi, "foliar physical characteristics")
      .replace(/feature vectors/gi, "symptom patterns")
      .replace(/feature embeddings/gi, "botanical observations")
      .replace(/cosine similarity/gi, "botanical match quality")
      .replace(/angular margin/gi, "diagnostic certainty");
  }

  return diagnosticLanguage === "fil"
    ? `Tugma ang nakitang mga pisikal na sintomas sa dahon sa reference profile para sa ${primaryCondition}.`
    : `Observed foliar physical symptoms align with reference markers for ${primaryCondition}.`;
}

export type ProvenanceKind = "specimen" | "standard";

export type RemediationTierKey = "cultural" | "organic" | "chemical";

export type ChemicalWithheldReason = "healthy" | "low_confidence" | null;

export type CanonicalSymptomKey =
  | "spot_diameter"
  | "chlorotic_halo"
  | "concentric_rings"
  | "sporulation"
  | "leaf_texture";

export interface SymptomTraitEntry {
  key: CanonicalSymptomKey;
  label: string;
  labelEn: string;
  labelFil: string;
  value: string;
  citations?: ResolvedCitationChip[];
}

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
  remediation_references?: RemediationDirectiveReferences;
  retrieved_citations?: RetrievedCitationPayload[];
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
  references?: AdvisoryReference[];
  remediation_references?: RemediationDirectiveReferences;
  symptom_references?: SymptomTraitReferences;
  clinical_references?: string[];
  claim_references?: Record<string, string[]>;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export type StandardAdvisoryPayload = StandardAdvisory;

export interface ChemicalAllowlistItem {
  id: string;
  name_en: string;
  name_fil: string;
  reference_ids?: string[];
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
  confidence?: number | null;
  crop?: string | null;
  crop_fil?: string | null;
  predictedCrop?: string | null;
  predicted_crop?: string | null;
  condition?: string | null;
  predictedCondition?: string | null;
  predicted_condition?: string | null;
  vernacular_name?: string | null;
  vernacularName?: string | null;
  scientific_name?: string | null;
  scientificName?: string | null;
  verifierRationale?: string | null;
  diagnosticRationale?: string | null;
  diagnostic_rationale?: string | null;
  remediation?: {
    cultural?: string | string[] | null;
    organic?: string | string[] | null;
    chemical?: string | string[] | null;
  } | null;
  symptoms?: AdvisorySymptomProfile | null;
  top_diagnoses?: Array<{
    confidence?: number | null;
    crop?: string;
    condition?: string;
    vernacular_name?: string;
    remediation?: {
      cultural?: string | string[] | null;
      organic?: string | string[] | null;
      chemical?: string | string[] | null;
    } | null;
  }> | null;
  topDiagnoses?: Array<{
    confidence?: number | null;
    crop?: string;
    condition?: string;
    vernacular_name?: string;
    remediation?: {
      cultural?: string | string[] | null;
      organic?: string | string[] | null;
      chemical?: string | string[] | null;
    } | null;
  }> | null;
  [key: string]: any;
}

export interface ActiveAdvisoryResolution {
  lang: Language;
  advisorySource: AdvisorySource;
  isSpecimen: boolean;
  isStandard: boolean;
  isPending: boolean;
  specimenAdvisory: SpecimenAdvisoryPayload | null;
  standardAdvisory: StandardAdvisoryPayload | null;
  activeLangBlock: SpecimenAdvisoryLanguageBlock | AdvisoryLanguageBlock | null;
  crop: string;
  cropDisplay: string;
  condition: string;
  displayTitle: string | null;
  conditionTitle: string;
  scientificName: string;
  vernacularName: string;
  etiologyCategory: EtiologyCategory;
  clinicalDescription: string;
  lesionDistribution: string | null;
  foliarSeverityPct: number | null;
  foliarSeverityDisplay: string | null;
  diseaseStage: "early" | "mid" | "late" | null;
  diseaseStageDisplay: string | null;
  prioritisedTier: "cultural" | "organic" | "chemical" | null;
  provenance: ProvenanceKind;
  provenanceLabel: string;
  confidence: number;
  confidencePercent: number;
  confidenceBand: ConfidenceBand;
  confidenceBandCopy: ConfidenceBandCopy;
  verifierRationaleDisplay: string;
  isHealthy: boolean;
  visibleTiers: RemediationTierKey[];
  directivesByTier: Record<RemediationTierKey, string[]>;
  chemicalWithheldReason: ChemicalWithheldReason;
  symptomRows: SymptomTraitEntry[];
  absentTraits: SymptomTraitEntry[];
  references: AdvisoryReference[];
  review: AdvisoryReviewMetadata;
  directiveCitations: Record<RemediationTierKey, ResolvedCitationChip[][]>;
  clinicalCitations: ResolvedCitationChip[];
}

/**
 * Classifies a numeric diagnostic confidence score into the three-tier
 * ADR-0030 confidence band aligned with the Confidence-Gated Cascade.
 */
export function resolveConfidenceBand(confidence?: number | null): ConfidenceBand {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    return "low";
  }
  if (confidence >= 0.75) {
    return "high";
  }
  if (confidence >= 0.5) {
    return "moderate";
  }
  return "low";
}

function normalizeOptionalMetadataText(value?: string | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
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

/**
 * Trims a remediation directive and capitalizes a leading ASCII lowercase letter
 * while leaving numbers, punctuation, and already-capitalized text unchanged.
 */
export function capitalizeDirective(text: string): string {
  if (typeof text !== "string") return "";
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed.replace(/^([a-z])/, (ch) => ch.toUpperCase());
}

/**
 * Parses remediation advisory text (string or string[]) into discrete non-empty
 * actionable directives without substituting hard-coded fallback text.
 */
export function parseDirectives(value?: string | string[] | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? capitalizeDirective(item) : ""))
      .filter((item) => item.length > 0);
  }
  if (typeof value !== "string") return [];
  const content = value.trim();
  if (!content) return [];

  const items = content
    .split(/;|\n|•/)
    .map((item) => capitalizeDirective(item.trim().replace(/^[-*]\s*/, "")))
    .filter((item) => item.length > 0);
  if (items.length === 0) return [];
  if (items.length > 1) {
    return items;
  }

  const sentenceItems = items[0]
    .split(/\.\s+/)
    .map((item) =>
      capitalizeDirective(item.trim().replace(/^[-*]\s*/, "").replace(/\.$/, ""))
    )
    .filter((item) => item.length > 0);
  if (sentenceItems.length === 0) return [];
  if (sentenceItems.length > 1) {
    return sentenceItems;
  }

  return [capitalizeDirective(items[0])];
}

const REMEDIATION_TIER_ORDER: RemediationTierKey[] = ["cultural", "organic", "chemical"];

export const CANONICAL_SYMPTOM_TRAITS: ReadonlyArray<{
  key: CanonicalSymptomKey;
  labelKey: string;
  descKey: string;
  defaultLabelEn: string;
}> = [
  {
    key: "spot_diameter",
    labelKey: "matrix.spotDiameter",
    descKey: "matrix.spotDiameterDesc",
    defaultLabelEn: "Spot Diameter",
  },
  {
    key: "chlorotic_halo",
    labelKey: "matrix.chloroticHalo",
    descKey: "matrix.chloroticHaloDesc",
    defaultLabelEn: "Chlorotic Halo",
  },
  {
    key: "concentric_rings",
    labelKey: "matrix.concentricRings",
    descKey: "matrix.concentricRingsDesc",
    defaultLabelEn: "Concentric Rings",
  },
  {
    key: "sporulation",
    labelKey: "matrix.sporulation",
    descKey: "matrix.sporulationDesc",
    defaultLabelEn: "Sporulation / Spores",
  },
  {
    key: "leaf_texture",
    labelKey: "matrix.leafTexture",
    descKey: "matrix.leafTextureDesc",
    defaultLabelEn: "Leaf Texture",
  },
];

/**
 * Normalizes a symptom trait value and returns true when it represents an absent
 * or non-applicable trait (preserving possible-presence phrases like "Absent or ..."
 * and "Wala o ...").
 */
export function isAbsentSymptomValue(value?: string | null): boolean {
  if (typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();

  // Possible-presence qualifiers remain visible as active morphological traits.
  if (/^(?:absent\s+or|none\s+or|wala\s+o)\b/.test(lower)) {
    return false;
  }

  return (
    /^absent(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^none(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^n\s*\/\s*a(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^n\.a\.(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^not\s+(?:applicable|observed|present|detected|seen|recorded)(?:$|\s|\(|[.,;:-])/.test(
      lower
    ) ||
    /^unrecorded(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^wala(?:$|\s|\(|[.,;:-])/.test(lower) ||
    /^walang\b/.test(lower) ||
    /^hindi\s+(?:applicable|nakita|observed|present|na-record)(?:$|\s|\(|[.,;:-])/.test(
      lower
    )
  );
}

/**
 * Splits a symptom profile into present display rows and collapsed absent traits
 * across the 5 canonical morphological keys with localized trait labels.
 */
export function parseSymptomProfile(
  profile?: AdvisorySymptomProfile | null,
  lang: string = "en"
): { symptomRows: SymptomTraitEntry[]; absentTraits: SymptomTraitEntry[] } {
  if (!profile || typeof profile !== "object") {
    return { symptomRows: [], absentTraits: [] };
  }

  const isFil = lang === "fil";
  const symptomRows: SymptomTraitEntry[] = [];
  const absentTraits: SymptomTraitEntry[] = [];

  for (const trait of CANONICAL_SYMPTOM_TRAITS) {
    const raw = profile[trait.key];
    if (raw === undefined || raw === null) {
      continue;
    }
    const value = String(raw).trim();
    const labelEn = translate(trait.labelKey, "en", trait.defaultLabelEn);
    const labelFil = translate(trait.labelKey, "fil", labelEn);
    const entry: SymptomTraitEntry = {
      key: trait.key,
      label: isFil ? labelFil : labelEn,
      labelEn,
      labelFil,
      value,
    };

    if (isAbsentSymptomValue(value)) {
      absentTraits.push(entry);
    } else {
      symptomRows.push(entry);
    }
  }

  return { symptomRows, absentTraits };
}

const SHORT_PUBLISHER_RULES: ReadonlyArray<{
  match: (lower: string, original: string) => boolean;
  shortName: string;
}> = [
  { match: (l) => l.includes("uc ipm"), shortName: "UC IPM" },
  { match: (l) => l.includes("cornell"), shortName: "Cornell" },
  { match: (l) => l.includes("penn state"), shortName: "Penn State" },
  {
    match: (l) => l.includes("world vegetable center") || l.includes("avrdc"),
    shortName: "WorldVeg",
  },
  { match: (_, o) => /\bcabi\b/i.test(o), shortName: "CABI" },
  {
    match: (l, o) =>
      l.includes("american phytopathological society") || /\baps\b/i.test(o),
    shortName: "APS",
  },
  {
    match: (l) =>
      l.includes("plant pathology & quarantine") ||
      l.includes("plant pathology and quarantine"),
    shortName: "PPQ",
  },
  {
    match: (l) => l.includes("university of the philippines los ba"),
    shortName: "UPLB",
  },
  {
    match: (l) =>
      l.includes("da-bafs") ||
      l.includes("bureau of agriculture and fisheries standards"),
    shortName: "DA-BAFS",
  },
  {
    match: (l) =>
      l.includes("da-bar") ||
      l.includes("bureau of agricultural research"),
    shortName: "DA-BAR",
  },
  {
    match: (l) =>
      l.includes("philrice") ||
      l.includes("philippine rice research institute"),
    shortName: "DA-PhilRice",
  },
  {
    match: (l) =>
      l.includes("annals of tropical research") ||
      l.includes("visayas state university"),
    shortName: "VSU",
  },
  {
    match: (l) => l.includes("benguet state university"),
    shortName: "BSU",
  },
  {
    match: (l) => l.includes("philippine entomologist"),
    shortName: "UPLB",
  },
  {
    match: (l) => l.includes("university of florida") || l.includes("uf/ifas"),
    shortName: "UF/IFAS",
  },
  {
    match: (l) => l.includes("university of minnesota"),
    shortName: "UMN Extension",
  },
  { match: (l) => l.includes("clemson"), shortName: "Clemson" },
];

/**
 * Formats an Advisory Reference publisher string into a compact badge label.
 */
export function formatShortPublisher(publisher: string): string {
  if (typeof publisher !== "string") return "";
  const trimmed = publisher.trim();
  if (!trimmed) return "";

  const acronymMatch = trimmed.match(/\(([A-Z0-9][A-Z0-9\s-]{1,14})\)/);
  if (acronymMatch?.[1]) {
    return acronymMatch[1].trim();
  }

  const lower = trimmed.toLowerCase();
  for (const rule of SHORT_PUBLISHER_RULES) {
    if (rule.match(lower, trimmed)) {
      return rule.shortName;
    }
  }

  return trimmed.split(/\s+(?:-|\/)\s+/)[0].trim();
}

/**
 * Resolves ordered, deduplicated citation chips from reference IDs against a
 * class `references` array using 1-based positions and HTTPS-only URL checks.
 */
export function resolveCitationChips(
  refIds: readonly string[] | undefined | null,
  references: readonly AdvisoryReference[] | undefined | null
): ResolvedCitationChip[] {
  if (
    !Array.isArray(refIds) ||
    refIds.length === 0 ||
    !Array.isArray(references) ||
    references.length === 0
  ) {
    return [];
  }

  const refLookup = new Map<string, { ref: AdvisoryReference; index: number }>();
  references.forEach((ref, idx) => {
    const id = typeof ref?.id === "string" ? ref.id.trim() : "";
    if (id && !refLookup.has(id)) {
      refLookup.set(id, { ref, index: idx + 1 });
    }
  });

  const seen = new Set<string>();
  const chips: ResolvedCitationChip[] = [];

  for (const rawId of refIds) {
    if (typeof rawId !== "string") continue;
    const id = rawId.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const found = refLookup.get(id);
    if (!found) continue;

    const { ref, index } = found;
    const url = typeof ref.url === "string" ? ref.url.trim() : "";
    if (!url.startsWith("https://")) continue;

    const shortPublisher = formatShortPublisher(ref.publisher);
    const publisherYear = shortPublisher
      ? `${shortPublisher} ${ref.year}`
      : String(ref.year);

    chips.push({
      id: ref.id,
      index,
      shortPublisher,
      year: ref.year,
      label: `${index} · ${publisherYear}`,
      title: ref.title,
      publisher: ref.publisher,
      tooltip: `${ref.title} — ${ref.publisher} (${ref.year})`,
      url,
      ...(ref.tier !== undefined ? { tier: ref.tier } : {}),
    });
  }

  return chips;
}

function isFpaReference(ref: AdvisoryReference): boolean {
  const pub = (ref.publisher || "").toLowerCase();
  const id = (ref.id || "").toLowerCase();
  return (
    /\bfpa\b/.test(pub) ||
    pub.includes("fertilizer and pesticide authority") ||
    id === "fpa" ||
    id.startsWith("fpa-")
  );
}

function isFpaOrBpiReference(ref: AdvisoryReference): boolean {
  if (isFpaReference(ref)) return true;
  const pub = (ref.publisher || "").toLowerCase();
  const id = (ref.id || "").toLowerCase();
  return (
    /\b(?:da-)?bpi\b/.test(pub) ||
    pub.includes("bureau of plant industry") ||
    id.includes("da-bpi") ||
    id.startsWith("bpi-")
  );
}

function claimKeyMatchesText(claimKey: string, text: string): boolean {
  const trimmed = claimKey.trim();
  if (!trimmed || !text || !/\d/.test(trimmed)) return false;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefix = /^\d/.test(trimmed) ? "(?<!\\d|\\d\\.)" : "(?<![a-zA-Z0-9])";
  const suffix = /\d$/.test(trimmed)
    ? "(?!\\d|\\.\\d)"
    : /[a-zA-Z]$/.test(trimmed)
    ? "(?![a-zA-Z0-9])"
    : "(?!\\d)";
  return new RegExp(`${prefix}${escaped}${suffix}`, "i").test(text);
}

function collectMatchingClaimReferenceIds(
  text: string,
  claimReferences?: Record<string, string[]> | null
): string[] {
  if (!text || !claimReferences || typeof claimReferences !== "object") {
    return [];
  }
  const matched: string[] = [];
  for (const [claimKey, refIds] of Object.entries(claimReferences)) {
    if (!Array.isArray(refIds) || refIds.length === 0) continue;
    if (claimKeyMatchesText(claimKey, text)) {
      matched.push(...refIds);
    }
  }
  return matched;
}

function resolveDefaultTierFallbackIds(
  tier: RemediationTierKey,
  references: readonly AdvisoryReference[]
): string[] {
  if (references.length === 0) return [];
  if (tier === "chemical") {
    const preferred =
      references.find((ref) => isFpaReference(ref)) ??
      references.find((ref) => isFpaOrBpiReference(ref)) ??
      references[0];
    return preferred?.id ? [preferred.id] : [];
  }
  return references[0]?.id ? [references[0].id] : [];
}

const VALID_REFERENCE_KINDS = new Set<AdvisoryReferenceKind>([
  "government",
  "academic",
  "extension",
  "journal",
  "compendium",
]);

function isPhilippineInstitutionalUrl(url: string | null | undefined): boolean {
  if (typeof url !== "string") return false;
  const cleaned = url.trim();
  if (!cleaned || /\s/.test(cleaned)) return false;

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.trim().toLowerCase();
    if (!host || host.startsWith(".") || host.includes("..")) return false;
    return host.endsWith(".gov.ph") || host.endsWith(".edu.ph");
  } catch {
    return false;
  }
}

function normalizeRetrievedKind(
  rawKind: string | null | undefined,
  url: string
): AdvisoryReferenceKind {
  if (typeof rawKind === "string") {
    const lower = rawKind.trim().toLowerCase() as AdvisoryReferenceKind;
    if (VALID_REFERENCE_KINDS.has(lower)) {
      return lower;
    }
  }
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.endsWith(".edu.ph")) return "academic";
  } catch {
    // ignore
  }
  return "government";
}

function mergeRetrievedReferences(
  standardRefs: readonly AdvisoryReference[],
  retrievedCitations?: readonly RetrievedCitationPayload[] | null
): AdvisoryReference[] {
  if (!Array.isArray(retrievedCitations) || retrievedCitations.length === 0) {
    return [...standardRefs];
  }

  const retrievedById = new Map<string, RetrievedCitationPayload>();
  for (const item of retrievedCitations) {
    if (!item || typeof item.ref_id !== "string") continue;
    const id = item.ref_id.trim();
    if (!id || retrievedById.has(id)) continue;
    retrievedById.set(id, item);
  }

  if (retrievedById.size === 0) {
    return [...standardRefs];
  }

  const seenIds = new Set<string>();
  const merged: AdvisoryReference[] = standardRefs.map((ref) => {
    const id = typeof ref.id === "string" ? ref.id.trim() : "";
    if (id) seenIds.add(id);

    const matched = id ? retrievedById.get(id) : undefined;
    if (!matched) {
      return ref;
    }

    const excerpt =
      typeof matched.excerpt === "string" && matched.excerpt.trim().length > 0
        ? matched.excerpt.trim()
        : null;
    const pageNumber =
      typeof matched.page_number === "number" && Number.isFinite(matched.page_number)
        ? matched.page_number
        : null;

    return {
      ...ref,
      ...(excerpt !== null ? { excerpt } : {}),
      ...(pageNumber !== null ? { pageNumber } : {}),
      isRetrieved: true,
    };
  });

  retrievedById.forEach((ret, id) => {
    if (seenIds.has(id)) return;
    const rawUrl = typeof ret.url === "string" ? ret.url.trim() : "";
    if (!isPhilippineInstitutionalUrl(rawUrl)) return;

    seenIds.add(id);
    const excerpt =
      typeof ret.excerpt === "string" && ret.excerpt.trim().length > 0
        ? ret.excerpt.trim()
        : null;
    const pageNumber =
      typeof ret.page_number === "number" && Number.isFinite(ret.page_number)
        ? ret.page_number
        : null;

    merged.push({
      id,
      title:
        typeof ret.title === "string" && ret.title.trim().length > 0
          ? ret.title.trim()
          : id,
      publisher:
        typeof ret.publisher === "string" && ret.publisher.trim().length > 0
          ? ret.publisher.trim()
          : "Philippine Agricultural Source",
      year:
        typeof ret.year === "number" && Number.isFinite(ret.year)
          ? ret.year
          : new Date().getFullYear(),
      url: rawUrl,
      kind: normalizeRetrievedKind(ret.kind, rawUrl),
      ...(excerpt !== null ? { excerpt } : {}),
      ...(pageNumber !== null ? { pageNumber } : {}),
      isRetrieved: true,
    });
  });

  return merged;
}

function resolveDirectiveCitationsMap(
  directivesByTier: Record<RemediationTierKey, string[]>,
  references: readonly AdvisoryReference[],
  standardAdvisory: StandardAdvisoryPayload | null,
  provenance: ProvenanceKind,
  specimenAdvisory: SpecimenAdvisoryPayload | null = null
): Record<RemediationTierKey, ResolvedCitationChip[][]> {
  const result: Record<RemediationTierKey, ResolvedCitationChip[][]> = {
    cultural: [],
    organic: [],
    chemical: [],
  };

  for (const tier of REMEDIATION_TIER_ORDER) {
    const directives = directivesByTier[tier];
    if (directives.length === 0) {
      result[tier] = [];
      continue;
    }

    if (provenance === "specimen") {
      const specimenPerDirective = specimenAdvisory?.remediation_references?.[tier];
      if (!Array.isArray(specimenPerDirective)) {
        result[tier] = directives.map(() => []);
      } else {
        result[tier] = directives.map((_, idx) => {
          const lineRefIds = specimenPerDirective[idx];
          return Array.isArray(lineRefIds) && lineRefIds.length > 0
            ? resolveCitationChips(lineRefIds, references)
            : [];
        });
      }
      continue;
    }

    const perDirectiveRaw = standardAdvisory?.remediation_references?.[tier];
    const rawUnionIds = Array.isArray(perDirectiveRaw)
      ? perDirectiveRaw
          .flat()
          .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
          .map((id) => id.trim())
      : [];
    const dedupedUnionIds = Array.from(new Set(rawUnionIds));
    const tierUnionIds =
      dedupedUnionIds.length > 0
        ? dedupedUnionIds
        : resolveDefaultTierFallbackIds(tier, references);

    result[tier] = directives.map((_, idx) => {
      const lineRefIds = Array.isArray(perDirectiveRaw) ? perDirectiveRaw[idx] : undefined;
      const targetIds =
        Array.isArray(lineRefIds) && lineRefIds.length > 0 ? lineRefIds : tierUnionIds;
      return resolveCitationChips(targetIds, references);
    });
  }

  return result;
}

function resolveSymptomRowCitations(
  row: SymptomTraitEntry,
  references: readonly AdvisoryReference[],
  standardAdvisory: StandardAdvisoryPayload | null
): ResolvedCitationChip[] {
  const traitRefIds = Array.isArray(standardAdvisory?.symptom_references?.[row.key])
    ? standardAdvisory!.symptom_references![row.key]!
    : [];
  const claimRefIds = collectMatchingClaimReferenceIds(
    row.value,
    standardAdvisory?.claim_references
  );
  const combinedIds = [...traitRefIds, ...claimRefIds];

  const targetIds =
    combinedIds.length > 0
      ? combinedIds
      : references.length > 0
      ? standardAdvisory?.clinical_references?.length
        ? standardAdvisory.clinical_references
        : [references[0].id]
      : [];

  return resolveCitationChips(targetIds, references);
}

function resolveClinicalCitations(
  references: readonly AdvisoryReference[],
  standardAdvisory: StandardAdvisoryPayload | null
): ResolvedCitationChip[] {
  if (references.length === 0) return [];
  const configured = standardAdvisory?.clinical_references;
  if (Array.isArray(configured) && configured.length > 0) {
    return resolveCitationChips(configured, references);
  }
  const nonFpa = references.filter((ref) => !isFpaReference(ref));
  const fallbackRefs = nonFpa.length > 0 ? nonFpa : references.slice(0, 2);
  return resolveCitationChips(
    fallbackRefs.map((ref) => ref.id),
    references
  );
}

function buildConfidenceBandCopy(band: ConfidenceBand, lang: Language): ConfidenceBandCopy {
  const entry = CONFIDENCE_BAND_COPY[band];
  return {
    band,
    labelKey: entry.labelKey,
    labelDefault: entry.labelDefault,
    label: translate(entry.labelKey, lang, entry.labelDefault),
    guidanceKey: entry.guidanceKey,
    guidanceDefault: entry.guidanceDefault,
    guidance: translate(entry.guidanceKey, lang, entry.guidanceDefault),
  };
}

/**
 * Shared helper that normalizes advisory source and active payload fields
 * across DB scans, BFF responses, and UI components. Client-safe with 0 Node imports.
 */
export function resolveActiveAdvisory(
  record?: AdvisoryRecord | null,
  lang: string = "en"
): ActiveAdvisoryResolution {
  const isFil = lang === "fil";
  const normalizedLang: Language = isFil ? "fil" : "en";

  if (!record) {
    const confidenceBand: ConfidenceBand = "low";
    const confidenceBandCopy = buildConfidenceBandCopy(confidenceBand, normalizedLang);
    const verifierRationaleDisplay = sanitizeVerifierRationale(
      undefined,
      "Diagnosed Foliar Condition",
      normalizedLang
    );
    return {
      lang: normalizedLang,
      advisorySource: "standard",
      isSpecimen: false,
      isStandard: true,
      isPending: false,
      specimenAdvisory: null,
      standardAdvisory: null,
      activeLangBlock: null,
      crop: "",
      cropDisplay: "",
      condition: "",
      displayTitle: null,
      conditionTitle: "Diagnosed Foliar Condition",
      scientificName: "",
      vernacularName: "",
      etiologyCategory: "Healthy",
      clinicalDescription: "",
      lesionDistribution: null,
      foliarSeverityPct: null,
      foliarSeverityDisplay: null,
      diseaseStage: null,
      diseaseStageDisplay: null,
      prioritisedTier: null,
      provenance: "standard",
      provenanceLabel: translate(
        "rx.provenanceStandard",
        normalizedLang,
        "Typical for this disease · Curated reference"
      ),
      confidence: 0,
      confidencePercent: 0,
      confidenceBand,
      confidenceBandCopy,
      verifierRationaleDisplay,
      isHealthy: false,
      visibleTiers: [],
      directivesByTier: { cultural: [], organic: [], chemical: [] },
      chemicalWithheldReason: null,
      symptomRows: [],
      absentTraits: [],
      references: [],
      review: { reviewedBy: null, reviewedAt: null },
      directiveCitations: { cultural: [], organic: [], chemical: [] },
      clinicalCitations: [],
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

  const rawConfidence =
    record.confidence ??
    record.top_diagnoses?.[0]?.confidence ??
    record.topDiagnoses?.[0]?.confidence;
  const resolvedConfidence =
    typeof rawConfidence === "number" && Number.isFinite(rawConfidence)
      ? rawConfidence
      : 1.0;
  const confidenceBand = resolveConfidenceBand(resolvedConfidence);
  const confidencePercent = Math.round(resolvedConfidence * 100);
  const confidenceBandCopy = buildConfidenceBandCopy(confidenceBand, normalizedLang);

  const resolvedCrop: string =
    (typeof record.predicted_crop === "string" && record.predicted_crop.trim()) ||
    (typeof record.predictedCrop === "string" && record.predictedCrop.trim()) ||
    (typeof record.crop === "string" && record.crop.trim()) ||
    (typeof record.top_diagnoses?.[0]?.crop === "string" &&
      record.top_diagnoses[0].crop.trim()) ||
    (typeof record.topDiagnoses?.[0]?.crop === "string" &&
      record.topDiagnoses[0].crop.trim()) ||
    (typeof standardAdvisory?.crop === "string" && standardAdvisory.crop.trim()) ||
    "";

  const cropDisplay: string = resolvedCrop
    ? getCropDisplayName(
        resolvedCrop,
        normalizedLang,
        standardAdvisory?.crop_fil ?? record?.crop_fil
      )
    : "";

  const resolvedCondition: string =
    (typeof record.condition === "string" && record.condition.trim()) ||
    (typeof record.predictedCondition === "string" && record.predictedCondition.trim()) ||
    (typeof record.predicted_condition === "string" && record.predicted_condition.trim()) ||
    (typeof record.top_diagnoses?.[0]?.condition === "string" &&
      record.top_diagnoses[0].condition.trim()) ||
    (typeof record.topDiagnoses?.[0]?.condition === "string" &&
      record.topDiagnoses[0].condition.trim()) ||
    (typeof standardAdvisory?.condition === "string" && standardAdvisory.condition.trim()) ||
    "";

  const conditionTitle: string =
    displayTitle || resolvedCondition || "Diagnosed Foliar Condition";

  const scientificName: string =
    standardAdvisory?.scientific_name ||
    (activeLangBlock &&
      "scientific_name" in activeLangBlock &&
      (activeLangBlock as any).scientific_name) ||
    record?.scientific_name ||
    record?.scientificName ||
    (resolvedCondition ? getScientificName(resolvedCondition, resolvedCrop) : "");

  const topCandidate = record.top_diagnoses?.[0] ?? record.topDiagnoses?.[0];
  const topCandidateMatchesCondition =
    !resolvedCondition ||
    !topCandidate?.condition ||
    topCandidate.condition.trim().toLowerCase() === resolvedCondition.toLowerCase();
  const matchingTopVernacular = topCandidateMatchesCondition
    ? topCandidate?.vernacular_name
    : undefined;

  const vernacularName: string = isFil
    ? (standardAdvisory?.vernacular_name ||
        record?.vernacular_name ||
        record?.vernacularName ||
        matchingTopVernacular ||
        (resolvedCondition
          ? getVernacularTitle(resolvedCondition, "fil", resolvedCrop)
          : ""))
    : (record?.vernacular_name ||
        record?.vernacularName ||
        matchingTopVernacular ||
        (resolvedCondition
          ? getVernacularTitle(resolvedCondition, "en", resolvedCrop)
          : ""));

  const etiologyCategory: EtiologyCategory = resolveEtiologyCategory(
    resolvedCondition,
    resolvedCrop
  );

  const clinicalDescription: string = activeLangBlock?.clinical_description || "";

  const lesionDistribution: string | null =
    isSpecimen &&
    activeLangBlock &&
    "lesion_distribution" in activeLangBlock &&
    typeof activeLangBlock.lesion_distribution === "string" &&
    activeLangBlock.lesion_distribution.trim().length > 0
      ? activeLangBlock.lesion_distribution
      : null;

  const foliarSeverityDisplay: string | null =
    foliarSeverityPct !== null
      ? `~${Math.round(foliarSeverityPct)}${translate(
          "rx.leafBladeAffected",
          normalizedLang,
          "% of leaf blade (visual estimate)"
        )}`
      : null;

  const diseaseStageDisplay: string | null =
    diseaseStage === "early"
      ? translate("rx.stageEarly", normalizedLang, "Early")
      : diseaseStage === "mid"
      ? translate("rx.stageMid", normalizedLang, "Mid")
      : diseaseStage === "late"
      ? translate("rx.stageLate", normalizedLang, "Late")
      : diseaseStage;

  const isHealthy =
    isHealthyCondition(resolvedCondition) || etiologyCategory === "Healthy";
  const provenance: ProvenanceKind = isSpecimen ? "specimen" : "standard";
  const provenanceLabel: string =
    provenance === "specimen"
      ? translate(
          "rx.provenanceSpecimen",
          normalizedLang,
          "Seen on your leaf · AI estimate"
        )
      : translate(
          "rx.provenanceStandard",
          normalizedLang,
          "Typical for this disease · Curated reference"
        );

  const verifierRationaleDisplay: string = sanitizeVerifierRationale(
    record?.verifierRationale ??
      record?.diagnosticRationale ??
      record?.diagnostic_rationale,
    resolvedCondition || "Diagnosed Foliar Condition",
    normalizedLang
  );

  const chemicalWithheldReason: ChemicalWithheldReason = isHealthy
    ? "healthy"
    : confidenceBand === "low"
    ? "low_confidence"
    : null;

  const directivesByTier: Record<RemediationTierKey, string[]> = {
    cultural: [],
    organic: [],
    chemical: [],
  };

  const visibleTiers: RemediationTierKey[] = REMEDIATION_TIER_ORDER.filter((tier) => {
    const activeDirectives = parseDirectives(activeLangBlock?.remediation?.[tier]);
    const recordDirectives = parseDirectives(
      record.remediation?.[tier] ??
        record.top_diagnoses?.[0]?.remediation?.[tier] ??
        record.topDiagnoses?.[0]?.remediation?.[tier]
    );
    const directives = activeDirectives.length > 0 ? activeDirectives : recordDirectives;
    directivesByTier[tier] = directives;
    if (tier === "chemical" && chemicalWithheldReason !== null) {
      return false;
    }
    return directives.length > 0;
  });

  const rawSymptomProfile =
    activeLangBlock?.symptom_profile &&
    Object.keys(activeLangBlock.symptom_profile).length > 0
      ? activeLangBlock.symptom_profile
      : record.symptoms &&
        typeof record.symptoms === "object" &&
        Object.keys(record.symptoms).length > 0
      ? record.symptoms
      : null;
  const { symptomRows: rawSymptomRows, absentTraits } = parseSymptomProfile(
    rawSymptomProfile,
    normalizedLang
  );

  const standardRefs: AdvisoryReference[] = Array.isArray(standardAdvisory?.references)
    ? standardAdvisory.references
    : [];
  const references: AdvisoryReference[] = isSpecimen
    ? mergeRetrievedReferences(standardRefs, specimenAdvisory?.retrieved_citations)
    : standardRefs;
  const review: AdvisoryReviewMetadata = {
    reviewedBy: normalizeOptionalMetadataText(
      standardAdvisory?.reviewed_by ?? standardAdvisory?.reviewedBy
    ),
    reviewedAt: normalizeOptionalMetadataText(
      standardAdvisory?.reviewed_at ?? standardAdvisory?.reviewedAt
    ),
  };

  const symptomRows: SymptomTraitEntry[] = rawSymptomRows.map((row) => ({
    ...row,
    citations: resolveSymptomRowCitations(row, references, standardAdvisory),
  }));
  const directiveCitations = resolveDirectiveCitationsMap(
    directivesByTier,
    references,
    standardAdvisory,
    provenance,
    specimenAdvisory
  );
  const clinicalCitations = resolveClinicalCitations(references, standardAdvisory);

  return {
    lang: normalizedLang,
    advisorySource: normalizedSource,
    isSpecimen,
    isStandard,
    isPending,
    specimenAdvisory,
    standardAdvisory,
    activeLangBlock,
    crop: resolvedCrop,
    cropDisplay,
    condition: resolvedCondition,
    displayTitle,
    conditionTitle,
    scientificName,
    vernacularName,
    etiologyCategory,
    clinicalDescription,
    lesionDistribution,
    foliarSeverityPct,
    foliarSeverityDisplay,
    diseaseStage,
    diseaseStageDisplay,
    prioritisedTier,
    provenance,
    provenanceLabel,
    confidence: resolvedConfidence,
    confidencePercent,
    confidenceBand,
    confidenceBandCopy,
    verifierRationaleDisplay,
    isHealthy,
    visibleTiers,
    directivesByTier,
    chemicalWithheldReason,
    symptomRows,
    absentTraits,
    references,
    review,
    directiveCitations,
    clinicalCitations,
  };
}
