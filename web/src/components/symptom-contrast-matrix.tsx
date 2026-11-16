"use client";

import React, { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { BOTANICAL_TAXONOMY, getScientificName, getVernacularTitle, Language } from "@/lib/i18n";
import { resolveEtiologyCategory, type EtiologyCategory } from "@/lib/advisory";
import { cn } from "@/lib/utils";
import {
  Table as TableIcon,
  Ruler,
  SunMedium,
  Target,
  CircleDot,
  Fingerprint,
  Info,
} from "lucide-react";

export type SymptomKey =
  | "spot_diameter"
  | "chlorotic_halo"
  | "concentric_rings"
  | "sporulation"
  | "leaf_texture";

export interface SymptomDefinition {
  key: SymptomKey;
  labelEn: string;
  labelFil: string;
  descEn: string;
  descFil: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SYMPTOM_DEFINITIONS: SymptomDefinition[] = [
  {
    key: "spot_diameter",
    labelEn: "Spot Diameter",
    labelFil: "Laki ng Spot (Spot Diameter)",
    descEn: "Lesion diameter and geometric boundary shape",
    descFil: "Gaano kalaki ang batik o sira at ano ang hugis nito",
    icon: Ruler,
  },
  {
    key: "chlorotic_halo",
    labelEn: "Chlorotic Halo",
    labelFil: "Yellow Halo sa Gilid",
    descEn: "Yellowish chlorotic boundary margin around necrotic center",
    descFil: "Dilaw na paligid sa labas ng tuyong gitna ng spot",
    icon: SunMedium,
  },
  {
    key: "concentric_rings",
    labelEn: "Concentric Rings",
    labelFil: "Target Rings (Bilog na Guhit)",
    descEn: "Target-board or 'bullseye' concentric rings within lesions",
    descFil: "Bilog-bilog na guhit na parang bullseye o target sa loob ng spot",
    icon: Target,
  },
  {
    key: "sporulation",
    labelEn: "Sporulation",
    labelFil: "Spores / Amag",
    descEn: "Visible fruiting bodies, fungal pycnidia, or bacterial ooze",
    descFil: "Nakikitang amag, black dots (pycnidia), o malagkit na bacterial ooze",
    icon: CircleDot,
  },
  {
    key: "leaf_texture",
    labelEn: "Leaf Texture",
    labelFil: "Texture ng Dahon",
    descEn: "Lamina surface texture (water-soaked, leathery, raised, or papery)",
    descFil: "Itsura at hipo ng dahon (parang basa, makunat, nakaumbok, o parang papel)",
    icon: Fingerprint,
  },
];

export interface BotanicalSymptomValues {
  spot_diameter: string;
  chlorotic_halo: string;
  concentric_rings: string;
  sporulation: string;
  leaf_texture: string;
}

export interface CandidateForMatrix {
  condition: string;
  crop?: string;
  confidence?: number;
  scientific_name?: string;
  vernacular_name?: string;
  symptoms?: Partial<BotanicalSymptomValues>;
}

export interface SymptomContrastMatrixProps {
  candidates?: CandidateForMatrix[];
  primaryCondition?: string;
  className?: string;
  crop?: string;
  symptomProfile?: Record<string, string>;
  advisorySource?: string;
}

const MATRIX_ETIOLOGY_STYLES: Record<
  EtiologyCategory,
  {
    bgClass: string;
    borderClass: string;
    inkClass: string;
  }
> = {
  Healthy: {
    bgClass: "bg-etiology-healthy-bg",
    borderClass: "border-etiology-healthy-border",
    inkClass: "text-etiology-healthy-ink",
  },
  Fungal: {
    bgClass: "bg-etiology-fungal-bg",
    borderClass: "border-etiology-fungal-border",
    inkClass: "text-etiology-fungal-ink",
  },
  Bacterial: {
    bgClass: "bg-etiology-bacterial-bg",
    borderClass: "border-etiology-bacterial-border",
    inkClass: "text-etiology-bacterial-ink",
  },
  "Viral & Pests": {
    bgClass: "bg-etiology-viral-bg",
    borderClass: "border-etiology-viral-border",
    inkClass: "text-etiology-viral-ink",
  },
};

/**
 * Botanical Physical Symptom Profile (ADR-0024)
 * 
 * Structured single-diagnosis physical symptom card detailing five morphological markers
 * (Spot Diameter, Chlorotic Halo, Concentric Rings, Sporulation, Leaf Texture) specific
 * to the primary confirmed condition. High-contrast, sunlight-legible layout.
 */
export function SymptomContrastMatrix({
  candidates,
  primaryCondition,
  className,
  crop,
  symptomProfile,
  advisorySource,
}: SymptomContrastMatrixProps) {
  const { t, language } = useLanguage();

  const soleCandidate = useMemo(() => {
    if (candidates && candidates.length > 0) {
      return candidates[0];
    }
    return {
      condition: primaryCondition || "Healthy",
      confidence: 1.0,
      crop: crop,
    };
  }, [candidates, primaryCondition, crop]);

  const activeCondition = soleCandidate.condition;
  const isStandardAdvisory = advisorySource === "standard";
  const etiologyStyle = useMemo(
    () => MATRIX_ETIOLOGY_STYLES[resolveEtiologyCategory(activeCondition)],
    [activeCondition]
  );

  const defaultEmptySymptoms: BotanicalSymptomValues = {
    spot_diameter: language === "fil" ? "Walang nakita / hindi na-record" : "Not observed / unrecorded",
    chlorotic_halo: language === "fil" ? "Walang nakita / hindi na-record" : "Not observed / unrecorded",
    concentric_rings: language === "fil" ? "Walang nakita / hindi na-record" : "Not observed / unrecorded",
    sporulation: language === "fil" ? "Walang nakita / hindi na-record" : "Not observed / unrecorded",
    leaf_texture: language === "fil" ? "Walang nakita / hindi na-record" : "Not observed / unrecorded",
  };

  const symptoms = useMemo<BotanicalSymptomValues>(() => {
    const profile = (symptomProfile && Object.keys(symptomProfile).length > 0)
      ? symptomProfile
      : (soleCandidate.symptoms || {});
    return {
      spot_diameter: profile.spot_diameter || defaultEmptySymptoms.spot_diameter,
      chlorotic_halo: profile.chlorotic_halo || defaultEmptySymptoms.chlorotic_halo,
      concentric_rings: profile.concentric_rings || defaultEmptySymptoms.concentric_rings,
      sporulation: profile.sporulation || defaultEmptySymptoms.sporulation,
      leaf_texture: profile.leaf_texture || defaultEmptySymptoms.leaf_texture,
    };
  }, [symptomProfile, soleCandidate.symptoms, language]);

  const binomial = useMemo(() => {
    return (
      soleCandidate.scientific_name ||
      getScientificName(activeCondition) ||
      BOTANICAL_TAXONOMY[activeCondition]?.scientificName ||
      activeCondition
    );
  }, [soleCandidate, activeCondition]);

  const vernacular = useMemo(() => {
    return (
      soleCandidate.vernacular_name ||
      getVernacularTitle(activeCondition, language) ||
      activeCondition
    );
  }, [soleCandidate, activeCondition, language]);

  return (
    <div
      data-testid="symptom-contrast-matrix"
      className={cn(
        "rounded-md border border-hairline bg-canvas p-4 sm:p-5 shadow-none space-y-3.5",
        className
      )}
    >
      {/* Header (Clean Spacing Without Bottom Divider Line) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <div>
          <h4 className="text-xs sm:text-sm font-extrabold text-ink flex items-center gap-2 uppercase tracking-normal">
            <TableIcon className={cn("h-4 w-4 shrink-0", etiologyStyle.inkClass)} aria-hidden="true" />
            <span>
              {language === "fil"
                ? "Pisikal na Sintomas sa Dahon"
                : t("matrix.title", "Botanical Physical Symptom Profile")}
            </span>
          </h4>
          <p className="text-xs text-ink/75 font-medium mt-0.5">
            {t(
              "matrix.subtitle",
              "Authoritative physical morphological markers and diagnostic field characteristics for confirmed pathology."
            )}
          </p>
        </div>

        <Badge
          variant="outline"
          className={cn(
            "text-xs uppercase font-bold self-start sm:self-auto shadow-none rounded-xs border tracking-normal",
            etiologyStyle.bgClass,
            etiologyStyle.inkClass,
            etiologyStyle.borderClass
          )}
        >
          {activeCondition}
        </Badge>
      </div>

      {/* Accessible Responsive Physical Symptom Profile Table (Stacks Vertically on Mobile <640px) */}
      <div className="overflow-hidden rounded-xs border border-hairline shadow-none">
        <table
          role="table"
          aria-label={
            language === "fil"
              ? "Pisikal na Sintomas sa Dahon"
              : "Botanical Physical Symptom Profile"
          }
          className="block sm:table w-full text-left text-xs border-collapse"
        >
          <thead className="block sm:table-header-group">
            <tr className="block sm:table-row bg-canvas-soft border-b border-hairline">
              {/* Feature Header */}
              <th
                scope="col"
                className="hidden sm:table-cell p-3.5 sm:p-4 font-extrabold text-ink sm:w-[38%] sm:min-w-[160px] sm:border-r sm:border-hairline"
              >
                <span className="uppercase text-xs tracking-normal text-ink/80 block font-bold">
                  {t("matrix.feature", "Physical Symptom")}
                </span>
              </th>

              {/* Sole Diagnosis / Standard Reference Column */}
              <th
                scope="col"
                className="block sm:table-cell w-full p-3.5 sm:p-4 font-semibold align-top bg-canvas-warm/40 text-ink"
              >
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  {isStandardAdvisory ? (
                    <Badge
                      variant="outline"
                      data-testid="symptom-matrix-reference-badge"
                      className={cn(
                        "text-xs font-mono font-semibold px-2.5 py-0.5 rounded-xs shadow-none border tracking-normal",
                        etiologyStyle.bgClass,
                        etiologyStyle.inkClass,
                        etiologyStyle.borderClass
                      )}
                    >
                      Reference Morphology • Standard Advisory
                    </Badge>
                  ) : (
                    <>
                      <Badge
                        variant="success"
                        className="text-xs font-bold uppercase px-2 py-0.5 tracking-normal shadow-none"
                      >
                        {t("telemetry.primaryCandidate", "Confirmed Diagnosis")}
                      </Badge>
                      {soleCandidate.confidence !== undefined && (
                        <span className="text-xs font-mono font-extrabold text-ink tabular-nums">
                          {Math.round(soleCandidate.confidence * 100)}%
                        </span>
                      )}
                    </>
                  )}
                </div>

                <p className="font-extrabold text-xs sm:text-sm text-ink line-clamp-1">
                  {activeCondition}
                </p>
                <p className="font-serif italic text-xs text-ink/80 truncate">
                  {binomial}
                </p>
                {vernacular && (
                  <p className="text-xs text-link font-semibold truncate mt-0.5">
                    {vernacular}
                  </p>
                )}
              </th>
            </tr>
          </thead>

          <tbody className="block sm:table-row-group divide-y divide-hairline">
            {SYMPTOM_DEFINITIONS.map((def) => {
              const Icon = def.icon;
              const featureLabel = language === "fil" ? def.labelFil : def.labelEn;
              const featureDesc = language === "fil" ? def.descFil : def.descEn;
              const value = symptoms[def.key];

              return (
                <tr
                  key={def.key}
                  className="block sm:table-row hover:bg-canvas-soft/70 transition-colors"
                >
                  {/* Feature Label Cell */}
                  <th
                    scope="row"
                    className="block sm:table-cell w-full sm:w-[38%] px-3.5 pt-3.5 pb-1.5 sm:p-4 font-medium text-ink bg-canvas-soft/50 sm:border-r sm:border-hairline align-top"
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border mt-0.5",
                          etiologyStyle.bgClass,
                          etiologyStyle.inkClass,
                          etiologyStyle.borderClass
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-extrabold text-xs sm:text-sm text-ink block tracking-normal">
                          {featureLabel}
                        </span>
                        <span className="text-xs text-ink/75 font-medium leading-snug block mt-0.5">
                          {featureDesc}
                        </span>
                      </div>
                    </div>
                  </th>

                  {/* Sole Diagnosis Morphological Trait */}
                  <td className="block sm:table-cell w-full px-3.5 pb-3.5 pt-1 sm:p-4 align-top leading-relaxed bg-canvas-warm/20 font-semibold text-ink tabular-nums">
                    <span className="text-xs sm:text-sm font-semibold text-ink block leading-relaxed max-w-[68ch]">
                      {value}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const BotanicalSymptomProfile = SymptomContrastMatrix;

export default SymptomContrastMatrix;
