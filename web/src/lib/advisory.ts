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
  tier: AdvisoryReferenceTier;
  kind: AdvisoryReferenceKind;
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
  tier: AdvisoryReferenceTier;
}

export interface RemediationDirectiveReferences {
  cultural?: string[][];
  organic?: string[][];
  chemical?: string[][];
}

export type SymptomTraitReferences = Partial<Record<CanonicalSymptomKey, string[]>>;

export type ConfidenceBand = "high" | "moderate" | "low";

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

export type EtiologyCategory = "Fungal" | "Bacterial" | "Viral & Pests" | "Healthy";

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
  confidence?: number | null;
  condition?: string | null;
  predictedCondition?: string | null;
  predicted_condition?: string | null;
  remediation?: {
    cultural?: string | string[] | null;
    organic?: string | string[] | null;
    chemical?: string | string[] | null;
  } | null;
  symptoms?: AdvisorySymptomProfile | null;
  top_diagnoses?: Array<{ confidence?: number | null; crop?: string; condition?: string }> | null;
  topDiagnoses?: Array<{ confidence?: number | null; crop?: string; condition?: string }> | null;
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
  confidenceBand: ConfidenceBand;
  isHealthy: boolean;
  provenance: ProvenanceKind;
  visibleTiers: RemediationTierKey[];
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
  labelEn: string;
  labelFil: string;
}> = [
  {
    key: "spot_diameter",
    labelEn: "Spot Diameter",
    labelFil: "Laki ng Spot (Spot Diameter)",
  },
  {
    key: "chlorotic_halo",
    labelEn: "Chlorotic Halo",
    labelFil: "Yellow Halo sa Gilid",
  },
  {
    key: "concentric_rings",
    labelEn: "Concentric Rings",
    labelFil: "Target Rings (Bilog na Guhit)",
  },
  {
    key: "sporulation",
    labelEn: "Sporulation",
    labelFil: "Spores / Amag",
  },
  {
    key: "leaf_texture",
    labelEn: "Leaf Texture",
    labelFil: "Texture ng Dahon",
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
    const entry: SymptomTraitEntry = {
      key: trait.key,
      label: isFil ? trait.labelFil : trait.labelEn,
      labelEn: trait.labelEn,
      labelFil: trait.labelFil,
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
    .map((p) => capitalizeDirective(p))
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
  return directives.map(capitalizeDirective);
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
      tier: ref.tier,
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

function resolveDirectiveCitationsMap(
  directivesByTier: Record<RemediationTierKey, string[]>,
  references: readonly AdvisoryReference[],
  standardAdvisory: StandardAdvisoryPayload | null,
  provenance: ProvenanceKind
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

    if (provenance === "specimen") {
      const tierChips = resolveCitationChips(tierUnionIds, references);
      result[tier] = directives.map(() => [...tierChips]);
    } else {
      result[tier] = directives.map((_, idx) => {
        const lineRefIds = Array.isArray(perDirectiveRaw) ? perDirectiveRaw[idx] : undefined;
        const targetIds =
          Array.isArray(lineRefIds) && lineRefIds.length > 0 ? lineRefIds : tierUnionIds;
        return resolveCitationChips(targetIds, references);
      });
    }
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
      confidenceBand: "low",
      isHealthy: false,
      provenance: "standard",
      visibleTiers: [],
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

  const rawConfidence =
    record.confidence ??
    record.top_diagnoses?.[0]?.confidence ??
    record.topDiagnoses?.[0]?.confidence;
  const resolvedConfidence =
    typeof rawConfidence === "number" && Number.isFinite(rawConfidence)
      ? rawConfidence
      : 1.0;
  const confidenceBand = resolveConfidenceBand(resolvedConfidence);

  const resolvedCondition =
    (typeof record.condition === "string" && record.condition.trim()) ||
    (typeof record.predictedCondition === "string" && record.predictedCondition.trim()) ||
    (typeof record.predicted_condition === "string" && record.predicted_condition.trim()) ||
    (typeof standardAdvisory?.condition === "string" && standardAdvisory.condition.trim()) ||
    "";
  const isHealthy = resolveEtiologyCategory(resolvedCondition) === "Healthy";
  const provenance: ProvenanceKind = isSpecimen ? "specimen" : "standard";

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
    const recordDirectives = parseDirectives(record.remediation?.[tier]);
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
    lang
  );

  const references: AdvisoryReference[] = Array.isArray(standardAdvisory?.references)
    ? standardAdvisory.references
    : [];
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
    provenance
  );
  const clinicalCitations = resolveClinicalCitations(references, standardAdvisory);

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
    confidenceBand,
    isHealthy,
    provenance,
    visibleTiers,
    chemicalWithheldReason,
    symptomRows,
    absentTraits,
    references,
    review,
    directiveCitations,
    clinicalCitations,
  };
}
