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

/**
 * Resolves the advisory source for a scan record.
 * Legacy records where advisorySource is null or undefined are treated as "standard".
 */
export function resolveAdvisorySource(scan: { advisorySource?: string | null }): string {
  return scan.advisorySource ?? "standard";
}

const DOSE_PATTERN = /\s*\(?\b\d+(?:\.\d+)?\s*(?:ml|g|tbsp|tsp|kg|ppm)\s*\/\s*(?:L|ha|gal|liter|litro)\b\)?/gi;

function stripDoseExpressions(text: string): string {
  let cleaned = text.replace(DOSE_PATTERN, "");
  cleaned = cleaned.replace(/\s+/g, " ");
  cleaned = cleaned.replace(/\s+([,.;])/g, "$1");
  return cleaned.trim();
}

function splitRemediationDirectives(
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

let cachedAdvisories: { classes: Record<string, any> } | null = null;

function loadAdvisoriesData(): { classes: Record<string, any> } | null {
  if (cachedAdvisories) {
    return cachedAdvisories;
  }
  if (typeof window !== "undefined") {
    return null;
  }
  try {
    const fs = eval("require")("fs");
    const path = eval("require")("path");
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
  } catch {
    return null;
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

function buildFallbackAdvisory(crop: string, condition: string): StandardAdvisory {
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
      clinical_description: "General foliar condition. Monitor foliage for progression.",
      symptom_profile: {
        spot_diameter: "Variable",
        chlorotic_halo: "Present or absent",
        concentric_rings: "Absent",
        sporulation: "None observed",
        leaf_texture: "Normal to slightly wilted",
      },
      remediation: {
        cultural: ["Inspect foliage regularly, sanitize tools, and prune diseased leaves."],
        organic: ["Apply botanical extract or bio-fungicide preventively."],
        chemical: ["Consult DA guidelines and follow product label for registered treatments."],
      },
    },
    fil: {
      title: condition,
      scientific_name: `${crop} sp.`,
      clinical_description: "Pangkalahatang kondisyon ng dahon. Regular na suriin ang halaman.",
      symptom_profile: {
        spot_diameter: "Iba-iba",
        chlorotic_halo: "Maaaring mayroon o wala",
        concentric_rings: "Wala",
        sporulation: "Walang naobserbahan",
        leaf_texture: "Normal hanggang bahagyang nalalanta",
      },
      remediation: {
        cultural: ["Suriin ang mga dahon, linisin ang mga kagamitan, at alisin ang mga apektadong dahon."],
        organic: ["Mag-spray ng organikong botanical extract o bio-fungicide bilang proteksyon."],
        chemical: ["Kumonsulta sa DA at sundin ang label ng produkto para sa tamang pamatay-sakit."],
      },
    },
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
    return buildFallbackAdvisory(crop, condition);
  }

  const resolvedCrop = entry.crop ?? crop;
  const resolvedCropFil = entry.crop_fil ?? resolvedCrop;
  const resolvedCond = entry.condition ?? condition;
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
  };
}
