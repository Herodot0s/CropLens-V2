"use client";

import React, { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { BOTANICAL_TAXONOMY, getScientificName, getVernacularTitle, Language } from "@/lib/i18n";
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
    labelFil: "Laki ng Batik (Spot Diameter)",
    descEn: "Lesion diameter and geometric boundary shape",
    descFil: "Laki ng sugat at hugis ng hangganan",
    icon: Ruler,
  },
  {
    key: "chlorotic_halo",
    labelEn: "Chlorotic Halo",
    labelFil: "Dilaw na Halo (Chlorotic Halo)",
    descEn: "Yellowish chlorotic boundary margin around necrotic center",
    descFil: "Naninilaw na gilid sa paligid ng patay na tissue",
    icon: SunMedium,
  },
  {
    key: "concentric_rings",
    labelEn: "Concentric Rings",
    labelFil: "Pabilog na Guhit (Concentric Rings)",
    descEn: "Target-board or 'bullseye' concentric rings within lesions",
    descFil: "Pabilog na anyong target o 'bullseye' sa loob ng sugat",
    icon: Target,
  },
  {
    key: "sporulation",
    labelEn: "Sporulation",
    labelFil: "Paglikha ng Spores / Amag (Sporulation)",
    descEn: "Visible fruiting bodies, fungal pycnidia, or bacterial ooze",
    descFil: "Nakikitang amag, fungal pycnidia, o katas ng bakterya",
    icon: CircleDot,
  },
  {
    key: "leaf_texture",
    labelEn: "Leaf Texture",
    labelFil: "Tekstura ng Dahon (Leaf Texture)",
    descEn: "Lamina surface texture (water-soaked, leathery, raised, or papery)",
    descFil: "Hitsura at pakiramdam ng dahon (basa, makunat, umbok, o parang papel)",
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
  const defaultEmptySymptoms: BotanicalSymptomValues = {
    spot_diameter: language === "fil" ? "Hindi naitala" : "Not observed / unrecorded",
    chlorotic_halo: language === "fil" ? "Hindi naitala" : "Not observed / unrecorded",
    concentric_rings: language === "fil" ? "Hindi naitala" : "Not observed / unrecorded",
    sporulation: language === "fil" ? "Hindi naitala" : "Not observed / unrecorded",
    leaf_texture: language === "fil" ? "Hindi naitala" : "Not observed / unrecorded",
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h4 className="text-xs sm:text-sm font-extrabold text-ink flex items-center gap-2 uppercase tracking-wider">
            <TableIcon className="h-4 w-4 text-brand-mark" />
            <span>
              {language === "fil"
                ? "Pisikal na Sintomas ng Sakit"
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

        <Badge variant="success" className="text-[10px] uppercase font-bold tracking-wider self-start sm:self-auto shadow-none">
          {activeCondition}
        </Badge>
      </div>

      {/* Accessible Responsive Physical Symptom Profile Table */}
      <div className="overflow-x-auto rounded-xs border border-hairline shadow-none">
        <table
          role="table"
          aria-label={
            language === "fil"
              ? "Pisikal na Sintomas ng Sakit"
              : "Botanical Physical Symptom Profile"
          }
          className="w-full text-left text-xs border-collapse"
        >
          <thead>
            <tr className="bg-canvas-soft border-b border-hairline">
              {/* Feature Header */}
              <th
                scope="col"
                className="p-3.5 sm:p-4 font-extrabold text-ink w-[38%] min-w-[160px] border-r border-hairline"
              >
                <span className="uppercase text-[11px] tracking-wider text-ink/80 block font-bold">
                  {t("matrix.feature", "Physical Symptom")}
                </span>
              </th>

              {/* Sole Confirmed Diagnosis Column */}
              <th
                scope="col"
                className="p-3.5 sm:p-4 font-semibold align-top bg-canvas-warm/40 border-b border-hairline text-ink"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant="success"
                    className="text-[9px] font-black uppercase px-2 py-0.5 tracking-wide shadow-none"
                  >
                    {t("telemetry.primaryCandidate", "Confirmed Diagnosis")}
                  </Badge>
                  {soleCandidate.confidence !== undefined && (
                    <span className="text-xs font-mono font-extrabold text-ink tabular-nums">
                      {Math.round(soleCandidate.confidence * 100)}%
                    </span>
                  )}
                </div>

                <p className="font-extrabold text-xs sm:text-sm text-ink line-clamp-1">
                  {activeCondition}
                </p>
                <p className="font-serif italic text-[11px] text-ink/80 truncate">
                  {binomial}
                </p>
                {vernacular && (
                  <p className="text-[11px] text-link font-semibold truncate mt-0.5">
                    {vernacular}
                  </p>
                )}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-hairline">
            {SYMPTOM_DEFINITIONS.map((def) => {
              const Icon = def.icon;
              const featureLabel = language === "fil" ? def.labelFil : def.labelEn;
              const featureDesc = language === "fil" ? def.descFil : def.descEn;
              const value = symptoms[def.key];

              return (
                <tr
                  key={def.key}
                  className="hover:bg-canvas-soft/70 transition-colors"
                >
                  {/* Feature Label Cell */}
                  <th
                    scope="row"
                    className="p-3.5 sm:p-4 font-medium text-ink bg-canvas-soft/50 border-r border-hairline align-top"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-canvas-warm text-ink border border-hairline mt-0.5">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-extrabold text-xs sm:text-sm text-ink block tracking-tight">
                          {featureLabel}
                        </span>
                        <span className="text-[11px] text-ink/75 font-medium leading-snug block mt-0.5">
                          {featureDesc}
                        </span>
                      </div>
                    </div>
                  </th>

                  {/* Sole Diagnosis Morphological Trait */}
                  <td className="p-3.5 sm:p-4 align-top leading-relaxed bg-canvas-warm/20 font-semibold text-ink">
                    <span className="text-xs sm:text-sm font-semibold text-ink block leading-relaxed">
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
