"use client";

import React, { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import {
  parseSymptomProfile,
  resolveEtiologyCategory,
  type ActiveAdvisoryResolution,
  type EtiologyCategory,
  type ProvenanceKind,
  type SymptomTraitEntry,
} from "@/lib/advisory";
import { cn } from "@/lib/utils";
import {
  Table as TableIcon,
  Ruler,
  SunMedium,
  Target,
  CircleDot,
  Fingerprint,
} from "lucide-react";

export type SymptomKey =
  | "spot_diameter"
  | "chlorotic_halo"
  | "concentric_rings"
  | "sporulation"
  | "leaf_texture";

export interface SymptomDefinition {
  key: SymptomKey;
  labelKey: string;
  descKey: string;
  defaultLabelEn: string;
  defaultDescEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SYMPTOM_DEFINITIONS: SymptomDefinition[] = [
  {
    key: "spot_diameter",
    labelKey: "matrix.spotDiameter",
    descKey: "matrix.spotDiameterDesc",
    defaultLabelEn: "Spot Diameter",
    defaultDescEn: "Size and shape of the spots",
    icon: Ruler,
  },
  {
    key: "chlorotic_halo",
    labelKey: "matrix.chloroticHalo",
    descKey: "matrix.chloroticHaloDesc",
    defaultLabelEn: "Chlorotic Halo",
    defaultDescEn: "Yellow ring around the dead spot",
    icon: SunMedium,
  },
  {
    key: "concentric_rings",
    labelKey: "matrix.concentricRings",
    descKey: "matrix.concentricRingsDesc",
    defaultLabelEn: "Concentric Rings",
    defaultDescEn: "Target-like rings inside the spots",
    icon: Target,
  },
  {
    key: "sporulation",
    labelKey: "matrix.sporulation",
    descKey: "matrix.sporulationDesc",
    defaultLabelEn: "Sporulation / Spores",
    defaultDescEn: "Visible mold, tiny black dots, or sticky bacterial droplets",
    icon: CircleDot,
  },
  {
    key: "leaf_texture",
    labelKey: "matrix.leafTexture",
    descKey: "matrix.leafTextureDesc",
    defaultLabelEn: "Leaf Texture",
    defaultDescEn: "Surface feel of the leaf (wet, leathery, raised, or dry and papery)",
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
  advisory?: ActiveAdvisoryResolution | null;
  candidates?: CandidateForMatrix[];
  primaryCondition?: string;
  className?: string;
  crop?: string;
  symptomProfile?: Record<string, string>;
  advisorySource?: string;
  symptomRows?: SymptomTraitEntry[];
  absentTraits?: SymptomTraitEntry[];
  provenance?: ProvenanceKind;
}

const SYMPTOM_DEFINITION_MAP = new Map<SymptomKey, SymptomDefinition>(
  SYMPTOM_DEFINITIONS.map((def) => [def.key, def])
);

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
 * Botanical Physical Symptom Profile (ADR-0024, amended by ADR-0030)
 *
 * Structured physical symptom card detailing observed morphological markers
 * specific to the Primary Diagnosis and collapsing absent/N/A traits into a
 * single summary line without duplicating condition identity metadata.
 */
export function SymptomContrastMatrix({
  advisory,
  candidates,
  primaryCondition,
  className,
  crop,
  symptomProfile,
  advisorySource,
  symptomRows,
  absentTraits,
  provenance,
}: SymptomContrastMatrixProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  const soleCandidate = useMemo(() => {
    if (candidates && candidates.length > 0) {
      return candidates[0];
    }
    return {
      condition: primaryCondition || advisory?.condition || "Healthy",
      confidence: advisory?.confidence ?? 1.0,
      crop: crop || advisory?.crop || undefined,
    };
  }, [candidates, primaryCondition, crop, advisory]);

  const activeCondition = soleCandidate.condition;
  const activeCrop = crop || soleCandidate.crop || advisory?.crop || undefined;
  const resolvedProvenance: ProvenanceKind =
    provenance ??
    (advisorySource
      ? advisorySource === "specimen"
        ? "specimen"
        : "standard"
      : (advisory?.provenance ?? "standard"));
  const isStandardAdvisory = resolvedProvenance === "standard";
  const etiologyStyle = useMemo(
    () => MATRIX_ETIOLOGY_STYLES[resolveEtiologyCategory(activeCondition, activeCrop)],
    [activeCondition, activeCrop]
  );

  const rawProfile = useMemo(() => {
    if (symptomProfile && Object.keys(symptomProfile).length > 0) {
      return symptomProfile;
    }
    return soleCandidate.symptoms ?? null;
  }, [symptomProfile, soleCandidate.symptoms]);

  const parsedProfile = useMemo(
    () => parseSymptomProfile(rawProfile, diagnosticLanguage),
    [rawProfile, diagnosticLanguage]
  );

  const resolvedSymptomRows =
    symptomRows ??
    (symptomProfile || candidates?.[0]?.symptoms
      ? parsedProfile.symptomRows
      : (advisory?.symptomRows ?? []));
  const resolvedAbsentTraits =
    absentTraits ??
    (symptomProfile || candidates?.[0]?.symptoms
      ? parsedProfile.absentTraits
      : (advisory?.absentTraits ?? []));

  return (
    <div
      data-testid="symptom-contrast-matrix"
      className={cn(
        "rounded-md border border-hairline bg-canvas p-4 sm:p-5 shadow-none space-y-3.5",
        className
      )}
    >
      {/* Header (Clean Spacing Without Repeated Identity Metadata) */}
      <div className="pb-1">
        <h4 className="text-xs sm:text-sm font-extrabold text-ink flex items-center gap-2 uppercase tracking-normal">
          <TableIcon className={cn("h-4 w-4 shrink-0", etiologyStyle.inkClass)} aria-hidden="true" />
          <span>{t("matrix.title", "Botanical Physical Symptom Profile")}</span>
        </h4>
        <p className="text-xs text-ink/75 font-medium mt-0.5">
          {t(
            "matrix.subtitle",
            "Observed or reference physical leaf traits for the primary diagnosis."
          )}
        </p>
      </div>

      {/* Accessible Responsive Physical Symptom Profile Table (Stacks Vertically on Mobile <640px) */}
      <div className="overflow-hidden rounded-xs border border-hairline shadow-none">
        <table
          role="table"
          aria-label={t("matrix.title", "Botanical Physical Symptom Profile")}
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

              {/* Provenance Column Header */}
              <th
                scope="col"
                className="block sm:table-cell w-full p-3.5 sm:p-4 font-semibold align-middle bg-canvas-warm/40 text-ink"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="uppercase text-xs tracking-normal text-ink/80 font-bold">
                    {t("matrix.observationHeader", "Observed / Reference Trait")}
                  </span>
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
                      {t("matrix.provenanceStandard", "Typical for this disease · Curated reference")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      data-testid="symptom-matrix-specimen-badge"
                      className={cn(
                        "text-xs font-mono font-semibold px-2.5 py-0.5 rounded-xs shadow-none border tracking-normal",
                        etiologyStyle.bgClass,
                        etiologyStyle.inkClass,
                        etiologyStyle.borderClass
                      )}
                    >
                      {t("matrix.provenanceSpecimen", "Seen on your leaf · AI estimate")}
                    </Badge>
                  )}
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="block sm:table-row-group divide-y divide-hairline">
            {resolvedSymptomRows.length > 0 ? (
              resolvedSymptomRows.map((row) => {
                const def = SYMPTOM_DEFINITION_MAP.get(row.key);
                const Icon = def?.icon ?? CircleDot;
                const featureLabel = def
                  ? t(def.labelKey, def.defaultLabelEn)
                  : diagnosticLanguage === "fil"
                  ? row.labelFil
                  : row.labelEn || row.label;
                const featureDesc = def ? t(def.descKey, def.defaultDescEn) : "";

                return (
                  <tr
                    key={row.key}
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
                          {featureDesc && (
                            <span className="text-xs text-ink/75 font-medium leading-snug block mt-0.5">
                              {featureDesc}
                            </span>
                          )}
                        </div>
                      </div>
                    </th>

                    {/* Morphological Trait Value */}
                    <td className="block sm:table-cell w-full px-3.5 pb-3.5 pt-1 sm:p-4 align-top leading-relaxed bg-canvas-warm/20 font-semibold text-ink tabular-nums">
                      <span className="text-xs sm:text-sm font-semibold text-ink block leading-relaxed max-w-[68ch]">
                        {row.value}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr className="block sm:table-row">
                <th
                  scope="row"
                  className="block sm:table-cell w-full sm:w-[38%] px-3.5 pt-3.5 pb-1.5 sm:p-4 font-bold text-ink bg-canvas-soft/50 sm:border-r sm:border-hairline align-top"
                >
                  {t("matrix.feature", "Physical Symptom")}
                </th>
                <td className="block sm:table-cell w-full px-3.5 pb-3.5 pt-1 sm:p-4 align-top text-ink/75 font-medium bg-canvas-warm/20">
                  {t("matrix.noObservedTraits", "No physical symptom traits recorded for this profile.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {resolvedAbsentTraits.length > 0 && (
        <p
          data-testid="symptom-absent-traits"
          className="text-xs text-ink/75 font-medium leading-relaxed pt-0.5"
        >
          <span className="font-mono font-semibold text-ink">
            {t("matrix.notPresentPrefix", "Not present:")}
          </span>
          {` ${resolvedAbsentTraits
            .map((entry) => {
              const def = SYMPTOM_DEFINITION_MAP.get(entry.key);
              if (def) {
                return t(def.labelKey, def.defaultLabelEn);
              }
              return diagnosticLanguage === "fil"
                ? entry.labelFil
                : entry.labelEn || entry.label;
            })
            .join(", ")}`}
        </p>
      )}
    </div>
  );
}

export const BotanicalSymptomProfile = SymptomContrastMatrix;

export default SymptomContrastMatrix;
