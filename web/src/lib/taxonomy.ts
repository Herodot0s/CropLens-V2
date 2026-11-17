import corpusTaxonomy from "../generated/corpus-taxonomy.json";

export type CanonicalCrop = "Tomato" | "Eggplant" | "Okra";

export type CropChoice = "tomato" | "eggplant" | "okra";

export type TaxonomyLanguage = "en" | "fil";

export type EtiologyCategory = "Fungal" | "Bacterial" | "Viral & Pests" | "Healthy";

export interface CorpusTaxon {
  classId: number;
  slug: string;
  crop: CanonicalCrop;
  crop_fil: string;
  condition: string;
  condition_en: string;
  condition_fil: string;
  vernacular_name: string;
  scientific_name: string;
  category: EtiologyCategory;
  isHealthy: boolean;
}

export interface OodRecaptureMetadata {
  crop: string;
  crop_fil: string;
  condition: string;
  condition_en: string;
  condition_fil: string;
  vernacular_name: string;
  scientific_name: string;
  category: null;
  isHealthy: false;
}

export interface ScanCropParseResult {
  canonicalCrop: CanonicalCrop | null;
  cropChoice: CropChoice | null;
  isAuto: boolean;
  isValid: boolean;
  normalizedInput: string;
}

export const ALL_CANONICAL_CROPS: readonly CanonicalCrop[] =
  corpusTaxonomy.canonicalCrops as readonly CanonicalCrop[];

export const CROP_ALIASES: Readonly<Record<string, CanonicalCrop>> =
  corpusTaxonomy.cropAliases as Readonly<Record<string, CanonicalCrop>>;

export const AUTO_CROP_ALIASES: readonly string[] =
  corpusTaxonomy.autoCropAliases as readonly string[];

export const LEGACY_HEALTHY_ALIASES: readonly string[] =
  corpusTaxonomy.legacyHealthyAliases as readonly string[];

export const OOD_RECAPTURE_METADATA: OodRecaptureMetadata =
  corpusTaxonomy.oodRecapture as OodRecaptureMetadata;

export const CORPUS_TAXA: readonly CorpusTaxon[] = Object.values(
  corpusTaxonomy.classes as Record<string, CorpusTaxon>
).sort((a, b) => a.classId - b.classId);

const AUTO_CROP_SET = new Set<string>(
  AUTO_CROP_ALIASES.map((alias) => alias.trim().toLowerCase())
);

const CORPUS_HEALTHY_CONDITIONS = CORPUS_TAXA.filter(
  (taxon) => taxon.category === "Healthy" || taxon.isHealthy
).map((taxon) => taxon.condition);

export const HEALTHY_CONDITIONS: readonly string[] = Array.from(
  new Set<string>([...CORPUS_HEALTHY_CONDITIONS, ...LEGACY_HEALTHY_ALIASES])
);

const HEALTHY_CONDITION_SET = new Set<string>(
  HEALTHY_CONDITIONS.map((condition) => condition.trim().toLowerCase())
);

function buildCanonicalCropConditions(): Record<CanonicalCrop, string[]> {
  const result: Record<CanonicalCrop, string[]> = {
    Tomato: [],
    Eggplant: [],
    Okra: [],
  };

  for (const crop of ALL_CANONICAL_CROPS) {
    const cropTaxa = CORPUS_TAXA.filter((taxon) => taxon.crop === crop);
    const healthy = cropTaxa.filter((taxon) => taxon.isHealthy).map((taxon) => taxon.condition);
    const diseased = cropTaxa.filter((taxon) => !taxon.isHealthy).map((taxon) => taxon.condition);
    result[crop] = [...healthy, ...diseased];
  }

  return result;
}

export const CANONICAL_CROP_CONDITIONS: Record<CanonicalCrop, string[]> =
  buildCanonicalCropConditions();

export const CROP_FIL_NAMES: Readonly<Record<CanonicalCrop, string>> = (() => {
  const map: Partial<Record<CanonicalCrop, string>> = {};
  for (const taxon of CORPUS_TAXA) {
    if (!map[taxon.crop]) {
      map[taxon.crop] = taxon.crop_fil;
    }
  }
  return map as Readonly<Record<CanonicalCrop, string>>;
})();

function toSnakeCaseKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const BY_CROP_AND_CONDITION = new Map<string, CorpusTaxon>();
const BY_CROP_AND_ALIAS = new Map<string, CorpusTaxon>();
const HEALTHY_BY_CROP = new Map<CanonicalCrop, CorpusTaxon>();
const BY_CONDITION_ONLY = new Map<string, CorpusTaxon>();
const BY_CONDITION_ALIAS_ONLY = new Map<string, CorpusTaxon>();

for (const taxon of CORPUS_TAXA) {
  const cropLower = taxon.crop.toLowerCase();
  const condLower = taxon.condition.trim().toLowerCase();
  const condEnLower = taxon.condition_en.trim().toLowerCase();
  const slugLower = taxon.slug.trim().toLowerCase();
  const snakeCond = toSnakeCaseKey(taxon.condition);

  BY_CROP_AND_CONDITION.set(`${cropLower}::${condLower}`, taxon);
  BY_CROP_AND_ALIAS.set(`${cropLower}::${condEnLower}`, taxon);
  BY_CROP_AND_ALIAS.set(`${cropLower}::${slugLower}`, taxon);
  BY_CROP_AND_ALIAS.set(`${cropLower}::${snakeCond}`, taxon);

  if (taxon.isHealthy && !HEALTHY_BY_CROP.has(taxon.crop)) {
    HEALTHY_BY_CROP.set(taxon.crop, taxon);
  }

  if (!BY_CONDITION_ONLY.has(condLower)) {
    BY_CONDITION_ONLY.set(condLower, taxon);
  }
  if (!BY_CONDITION_ALIAS_ONLY.has(condEnLower)) {
    BY_CONDITION_ALIAS_ONLY.set(condEnLower, taxon);
  }
  if (!BY_CONDITION_ALIAS_ONLY.has(slugLower)) {
    BY_CONDITION_ALIAS_ONLY.set(slugLower, taxon);
  }
  if (!BY_CONDITION_ALIAS_ONLY.has(snakeCond)) {
    BY_CONDITION_ALIAS_ONLY.set(snakeCond, taxon);
  }
}

/**
 * Returns true if the input represents an explicit auto-detect crop selection
 * (e.g. "", "auto", "none", "awtomatiko").
 */
export function isAutoCropAlias(crop: string | null | undefined): boolean {
  if (typeof crop !== "string") {
    return false;
  }
  return AUTO_CROP_SET.has(crop.trim().toLowerCase());
}

/**
 * Normalizes an English or Filipino crop alias into a CanonicalCrop ("Tomato", "Eggplant", "Okra"),
 * returning null for null/empty/auto aliases or unsupported crop names.
 */
export function normalizeCropName(crop: string | null | undefined): CanonicalCrop | null {
  if (typeof crop !== "string") {
    return null;
  }
  const cleaned = crop.trim().toLowerCase();
  if (!cleaned || AUTO_CROP_SET.has(cleaned)) {
    return null;
  }
  return CROP_ALIASES[cleaned] ?? null;
}

/**
 * Maps a canonical or aliased crop input to a lowercase scan UI CropChoice, or null.
 */
export function toCropChoice(crop: string | null | undefined): CropChoice | null {
  const canonical = normalizeCropName(crop);
  return canonical ? (canonical.toLowerCase() as CropChoice) : null;
}

/**
 * Parses raw scan crop input (from UI controls or FormData) against canonical crop and auto aliases.
 */
export function parseScanCropInput(crop: unknown): ScanCropParseResult {
  if (crop === null || crop === undefined) {
    return {
      canonicalCrop: null,
      cropChoice: null,
      isAuto: true,
      isValid: true,
      normalizedInput: "",
    };
  }
  if (typeof crop !== "string") {
    return {
      canonicalCrop: null,
      cropChoice: null,
      isAuto: false,
      isValid: false,
      normalizedInput: "",
    };
  }

  const trimmed = crop.trim();
  const lower = trimmed.toLowerCase();
  if (AUTO_CROP_SET.has(lower)) {
    return {
      canonicalCrop: null,
      cropChoice: null,
      isAuto: true,
      isValid: true,
      normalizedInput: lower,
    };
  }

  const canonicalCrop = CROP_ALIASES[lower] ?? null;
  if (canonicalCrop) {
    return {
      canonicalCrop,
      cropChoice: canonicalCrop.toLowerCase() as CropChoice,
      isAuto: false,
      isValid: true,
      normalizedInput: lower,
    };
  }

  return {
    canonicalCrop: null,
    cropChoice: null,
    isAuto: false,
    isValid: false,
    normalizedInput: lower,
  };
}

/**
 * Returns true if the condition matches a Healthy corpus class or a documented legacy healthy alias.
 */
export function isHealthyCondition(condition: string | null | undefined): boolean {
  if (typeof condition !== "string") {
    return false;
  }
  const normalized = condition.trim().toLowerCase();
  return normalized.length > 0 && HEALTHY_CONDITION_SET.has(normalized);
}

/**
 * Returns true if the condition matches the corpus Out-of-Distribution / Non-Target Foliage label.
 */
export function isOodCondition(condition: string | null | undefined): boolean {
  if (typeof condition !== "string") {
    return false;
  }
  const normalized = condition.trim().toLowerCase();
  return (
    normalized === OOD_RECAPTURE_METADATA.condition.toLowerCase() ||
    normalized === "ood"
  );
}

function isOmittedCropContext(crop: string | null | undefined): boolean {
  if (crop === null || crop === undefined) {
    return true;
  }
  if (typeof crop !== "string") {
    return true;
  }
  const cleaned = crop.trim().toLowerCase();
  return !cleaned || AUTO_CROP_SET.has(cleaned) || cleaned === "unknown";
}

/**
 * Resolves a corpus taxon using (crop, condition)-first lookup when crop is supplied,
 * falling back to condition-only lookup only when crop is omitted/auto/unknown.
 */
export function getTaxon(
  crop: string | null | undefined,
  condition: string | null | undefined
): CorpusTaxon | null {
  if (typeof condition !== "string") {
    return null;
  }
  const condTrimmed = condition.trim();
  if (!condTrimmed) {
    return null;
  }
  const condLower = condTrimmed.toLowerCase();
  const snakeCond = toSnakeCaseKey(condTrimmed);

  if (!isOmittedCropContext(crop)) {
    const canonicalCrop = normalizeCropName(crop);
    if (!canonicalCrop) {
      return null;
    }
    const cropLower = canonicalCrop.toLowerCase();
    const exact = BY_CROP_AND_CONDITION.get(`${cropLower}::${condLower}`);
    if (exact) {
      return exact;
    }
    const aliasMatch =
      BY_CROP_AND_ALIAS.get(`${cropLower}::${condLower}`) ??
      BY_CROP_AND_ALIAS.get(`${cropLower}::${snakeCond}`);
    if (aliasMatch) {
      return aliasMatch;
    }
    if (isHealthyCondition(condTrimmed)) {
      return HEALTHY_BY_CROP.get(canonicalCrop) ?? null;
    }
    return null;
  }

  return (
    BY_CONDITION_ONLY.get(condLower) ??
    BY_CONDITION_ALIAS_ONLY.get(condLower) ??
    BY_CONDITION_ALIAS_ONLY.get(snakeCond) ??
    null
  );
}

/**
 * Resolves the scientific binomial name using (crop, condition)-first taxonomy lookup.
 */
export function getScientificName(
  condition: string | null | undefined,
  crop?: string | null
): string {
  if (typeof condition !== "string" || !condition.trim()) {
    return "Taxon unverified";
  }
  if (isOodCondition(condition)) {
    return OOD_RECAPTURE_METADATA.scientific_name;
  }
  const taxon = getTaxon(crop, condition);
  return taxon?.scientific_name || "Taxon unverified";
}

/**
 * Resolves the localized English or Taglish condition title using (crop, condition)-first lookup.
 */
export function getVernacularTitle(
  condition: string | null | undefined,
  lang: TaxonomyLanguage = "fil",
  crop?: string | null
): string {
  if (typeof condition !== "string") {
    return "";
  }
  const trimmed = condition.trim();
  if (!trimmed) {
    return "";
  }
  if (isOodCondition(trimmed)) {
    return lang === "fil"
      ? OOD_RECAPTURE_METADATA.condition_fil
      : OOD_RECAPTURE_METADATA.condition_en;
  }
  const taxon = getTaxon(crop, trimmed);
  if (taxon) {
    return lang === "fil" ? taxon.condition_fil : taxon.condition_en;
  }
  return condition;
}

/**
 * Resolves the canonical Etiology Category ("Fungal", "Bacterial", "Viral & Pests", "Healthy")
 * from the corpus taxonomy and documented legacy healthy aliases.
 */
export function resolveEtiologyCategory(
  condition: string | null | undefined,
  crop?: string | null
): EtiologyCategory {
  if (isHealthyCondition(condition)) {
    return "Healthy";
  }
  const taxon = getTaxon(crop, condition) ?? getTaxon(undefined, condition);
  return taxon?.category ?? "Fungal";
}
