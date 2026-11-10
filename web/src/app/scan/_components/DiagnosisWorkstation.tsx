"use client";

import React from "react";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { useLanguage } from "@/components/language-provider";
import { getVernacularTitle, getScientificName } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
import type {
  SpecimenAdvisoryPayload,
  StandardAdvisoryPayload,
} from "@/lib/advisory";

export interface RemediationTier {
  cultural: string;
  organic: string;
  chemical: string;
}

export interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name: string;
  confidence: number;
  remediation?: RemediationTier;
  scientific_name?: string;
  symptoms?: Record<string, string>;
}

export interface DiagnosisResultData {
  crop: string;
  condition: string;
  vernacular_name: string;
  confidence: number;
  is_ood: boolean;
  remediation: RemediationTier;
  top_diagnoses?: DiagnosticCandidate[];
  topDiagnoses?: DiagnosticCandidate[];
  verifier_used?: boolean;
  verification_status?: string;
  diagnostic_rationale?: string;
  image_url?: string;
  scan_id?: string | null;
  delta_theta?: {
    radians: number;
    degrees: number;
    tier: string;
    tier_tagalog?: string;
    threshold_label?: string;
  };
  sample_id?: string;
  demo_mode?: boolean;
  symptoms?: Record<string, string>;
  saliency_matrix?: number[][];
  advisory_source?: "specimen" | "standard" | "pending" | "none";
  specimen_advisory?: SpecimenAdvisoryPayload | null;
  standard_advisory?: StandardAdvisoryPayload | null;
  verifier_dissent?: Record<string, any> | null;
  validator_removed_count?: number;
}

export interface DiagnosisWorkstationProps {
  result: DiagnosisResultData;
  onOpenPrescription: () => void;
  isAdvisoryLoading?: boolean;
}

export function DiagnosisWorkstation({
  result,
  onOpenPrescription,
  isAdvisoryLoading,
}: DiagnosisWorkstationProps) {
  const { t, diagnosticLanguage } = useLanguage();

  const isSpecimen = result.advisory_source === "specimen" && !!result.specimen_advisory;
  const isStandard =
    result.advisory_source === "standard" ||
    (!isSpecimen && result.advisory_source !== "pending" && (!!result.standard_advisory || !result.advisory_source));
  const isPending = result.advisory_source === "pending" || !!isAdvisoryLoading;

  const specimenAdv = result.specimen_advisory;
  const standardAdv = result.standard_advisory;

  // Resolve language block from active payload
  const activeLangBlock = isSpecimen && specimenAdv
    ? (diagnosticLanguage === "fil" ? specimenAdv.fil : specimenAdv.en)
    : standardAdv
    ? (diagnosticLanguage === "fil" ? standardAdv.fil : standardAdv.en)
    : null;

  const conditionTitle =
    (activeLangBlock && "title" in activeLangBlock ? activeLangBlock.title : null) ||
    (standardAdv && (diagnosticLanguage === "fil" ? standardAdv.fil.title : standardAdv.en.title)) ||
    result.condition;
  const scientificName =
    standardAdv?.scientific_name ||
    (activeLangBlock && "scientific_name" in activeLangBlock ? (activeLangBlock as any).scientific_name : null) ||
    getScientificName(result.condition);
  const vernacularName =
    (diagnosticLanguage === "fil" ? (standardAdv?.vernacular_name || result.vernacular_name) : null) ||
    result.vernacular_name ||
    getVernacularTitle(result.condition, diagnosticLanguage);
  const clinicalDescription =
    activeLangBlock?.clinical_description || "";
  const cropDisplay =
    diagnosticLanguage === "fil" && standardAdv?.crop_fil
      ? standardAdv.crop_fil
      : (diagnosticLanguage === "fil" && result.crop.toLowerCase() === "tomato" ? "Kamatis" :
         diagnosticLanguage === "fil" && result.crop.toLowerCase() === "eggplant" ? "Talong" :
         result.crop);

  return (
    <div
      id="foliar-triage"
      className="ex-pricing-tier-featured rounded-md bg-[#2a2e2a] text-white p-6 shadow-none border border-hairline space-y-5"
      lang={diagnosticLanguage}
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-xs text-xs font-mono font-bold border border-hairline/30 bg-white/10 text-on-primary">
              {cropDisplay}
            </span>
            {result.verifier_used && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-mono font-medium border border-hairline/20 bg-white/5 text-on-primary/90">
                Cloud Verified
              </span>
            )}
            {isStandard && (
              <span
                data-testid="standard-advisory-badge"
                className="inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-mono font-bold border border-hairline/30 bg-white/10 text-on-primary"
              >
                Standard advisory
              </span>
            )}
            {isPending && (
              <span
                data-testid="advisory-loading-skeleton"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs text-[10px] font-mono font-medium border border-accent-gold/40 bg-accent-gold/20 text-accent-gold-soft animate-pulse"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-gold animate-ping" />
                Advisory Generating...
              </span>
            )}
            <span className="text-[11px] font-mono text-accent-gold-soft uppercase tracking-wider">
              Primary Diagnosis
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-on-primary tracking-tight font-serif">
            {conditionTitle}
          </h2>
          {scientificName && (
            <p className="text-xs sm:text-sm text-on-primary/80 italic font-serif">
              {scientificName}
            </p>
          )}
          {vernacularName && (
            <p className="text-xs sm:text-sm text-accent-gold-soft font-medium italic">
              Tagalog: {vernacularName}
            </p>
          )}
          {clinicalDescription && (
            <p className="text-xs sm:text-sm text-on-primary/90 leading-relaxed pt-1 max-w-xl">
              {clinicalDescription}
            </p>
          )}

          {/* New Specimen Advisory UI Elements */}
          {isSpecimen && specimenAdv && (
            <div className="pt-3 space-y-2 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  data-testid="foliar-severity"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-black/25 border border-white/15 text-xs font-mono"
                >
                  <span className="text-accent-gold-soft font-bold">Severity:</span>
                  <span className="font-extrabold text-white">
                    {specimenAdv.foliar_severity_pct}% of leaf blade affected
                  </span>
                </div>
                <div
                  data-testid="disease-stage"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-black/25 border border-white/15 text-xs font-mono capitalize"
                >
                  <span className="text-accent-gold-soft font-bold">Stage:</span>
                  <span className="font-extrabold text-white">
                    {specimenAdv.disease_stage}
                  </span>
                </div>
              </div>
              {activeLangBlock && "lesion_distribution" in activeLangBlock && (
                <div
                  data-testid="lesion-distribution"
                  className="text-xs text-on-primary/90 italic pt-0.5"
                >
                  <span className="font-semibold text-accent-gold-soft">Lesion distribution: </span>
                  {activeLangBlock.lesion_distribution}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col items-start sm:items-end gap-2.5 shrink-0">
          <DiagnosticLanguageToggle size="sm" />
          <div className="flex flex-col items-start sm:items-end bg-black/30 rounded-xs px-4 py-3 border border-white/15">
            <span className="text-[10px] text-accent-gold-soft uppercase font-bold tracking-wider font-mono">
              {t("rx.confidenceScore", "Diagnostic Confidence")}
            </span>
            <span className="text-2xl sm:text-3xl font-black text-on-primary tabular-nums">
              {formatPercent(result.confidence)}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="text-xs text-on-primary/75">
          Authoritative Linnaean diagnosis &bull; Calibrated against QCU botanical catalog
        </div>
        <Button
          type="button"
          onClick={onOpenPrescription}
          className="button-primary-inverse bg-canvas text-ink rounded-xs px-4 py-2 hover:bg-canvas-soft border-0 transition-colors field-touch-target min-h-[48px] font-bold text-xs sm:text-sm shrink-0 gap-2 shadow-none cursor-pointer"
        >
          <FileCheck2 className="h-4 w-4 text-ink" />
          <span>{t("rx.title", "Prescription Card")}</span>
        </Button>
      </div>
    </div>
  );
}

export default DiagnosisWorkstation;
