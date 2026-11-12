import fs from "fs";
import path from "path";
import type {
  StandardAdvisory,
  AdvisoryRemediation,
} from "./advisory";
import { splitRemediationDirectives } from "./advisory";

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
      remFil.cultural || "Suriin ang mga dahon, linisin ang mga kagamitan, at alisin ang mga apektadong dahon.",
      false,
      true
    ),
    organic: splitRemediationDirectives(
      remFil.organic || "Mag-spray ng organikong botanical extract o bio-fungicide bilang proteksyon.",
      false,
      true
    ),
    chemical: splitRemediationDirectives(
      remFil.chemical || "Kumonsulta sa DA at sundin ang label ng produkto para sa tamang pamatay-sakit.",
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
        ood?.clinical_description_fil || "Pangkalahatang kondisyon ng dahon. Regular na suriin ang halaman.",
      symptom_profile: ood?.symptoms_fil || {
        spot_diameter: "Iba-iba",
        chlorotic_halo: "Maaaring mayroon o wala",
        concentric_rings: "Wala",
        sporulation: "Walang naobserbahan",
        leaf_texture: "Normal hanggang bahagyang nalalanta",
      },
      remediation: filRemediation,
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
    return buildFallbackAdvisory(data, crop, condition);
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
