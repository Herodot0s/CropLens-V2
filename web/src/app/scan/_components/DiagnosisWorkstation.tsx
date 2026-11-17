"use client";

import React from "react";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { CitationChipList } from "@/components/advisory-sources-section";
import { useLanguage } from "@/components/language-provider";
import { getVernacularTitle, getScientificName, getCropDisplayName } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
import {
  AdvisoryRecord,
  ConfidenceBand,
  resolveActiveAdvisory,
} from "@/lib/advisory";
import { CropMismatchAlertCard } from "./OodWarningDialog";

const CONFIDENCE_BAND_COPY: Record<
  ConfidenceBand,
  {
    labelKey: string;
    labelDefault: string;
    guidanceKey: string;
    guidanceDefault: string;
  }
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

export interface DiagnosisResultData extends AdvisoryRecord {
  crop: string;
  condition: string;
  vernacular_name: string;
  confidence: number;
  is_ood: boolean;
  crop_mismatch?: boolean;
  detected_crop?: string | null;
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
  verifier_dissent?: Record<string, any> | null;
  validator_removed_count?: number;
}

export interface DiagnosisWorkstationProps {
  result: DiagnosisResultData;
  onOpenPrescription: () => void;
  isAdvisoryLoading?: boolean;
  onSwitchAndDiagnose?: () => void;
  onRetake?: () => void;
}

export function DiagnosisWorkstation({
  result,
  onOpenPrescription,
  isAdvisoryLoading,
  onSwitchAndDiagnose,
  onRetake,
}: DiagnosisWorkstationProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  if (result.crop_mismatch || result.verification_status === "crop_mismatch") {
    return (
      <CropMismatchAlertCard
        selectedCrop={result.crop}
        detectedCrop={result.detected_crop || "Unknown"}
        onSwitchAndDiagnose={onSwitchAndDiagnose || (() => {})}
        onRetake={onRetake || (() => {})}
        confidence={result.confidence}
      />
    );
  }

  const {
    isSpecimen,
    isStandard,
    isPending,
    specimenAdvisory: specimenAdv,
    standardAdvisory: standardAdv,
    activeLangBlock,
    displayTitle,
    foliarSeverityPct,
    diseaseStage,
    confidenceBand,
    provenance,
    clinicalCitations,
  } = resolveActiveAdvisory({ ...result, isAdvisoryLoading }, diagnosticLanguage);

  const bandCopy = CONFIDENCE_BAND_COPY[confidenceBand];

  const diseaseStageDisplay =
    diseaseStage === "early"
      ? t("rx.stageEarly", "Early")
      : diseaseStage === "mid"
      ? t("rx.stageMid", "Mid")
      : diseaseStage === "late"
      ? t("rx.stageLate", "Late")
      : diseaseStage;

  const conditionTitle = displayTitle || result.condition;
  const scientificName =
    standardAdv?.scientific_name ||
    (activeLangBlock && "scientific_name" in activeLangBlock ? (activeLangBlock as any).scientific_name : null) ||
    getScientificName(result.condition, result.crop);
  const vernacularName =
    (diagnosticLanguage === "fil" ? (standardAdv?.vernacular_name || result.vernacular_name) : null) ||
    result.vernacular_name ||
    getVernacularTitle(result.condition, diagnosticLanguage, result.crop);
  const clinicalDescription =
    activeLangBlock?.clinical_description || "";
  const cropDisplay = getCropDisplayName(
    result.crop,
    diagnosticLanguage,
    standardAdv?.crop_fil
  );

  return (
    <div
      id="foliar-triage"
      className="ex-pricing-tier-featured rounded-md bg-action-charcoal text-on-primary p-6 shadow-none border border-hairline space-y-5"
      lang={diagnosticLanguage}
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between">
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
                {t("rx.standardAdvisory", "Standard advisory")}
              </span>
            )}
            {isPending && (
              <span
                data-testid="advisory-loading-skeleton"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs text-[10px] font-mono font-medium border border-accent-gold/40 bg-accent-gold/20 text-accent-gold-soft animate-pulse"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-gold animate-ping" />
                {t("rx.advisoryGenerating", "Advisory Generating...")}
              </span>
            )}
            <span
              data-testid="primary-diagnosis-label"
              className="text-[11px] font-mono text-accent-gold-soft uppercase tracking-wider"
            >
              {t("rx.primaryDiagnosis", "Primary Diagnosis")}
            </span>
          </div>
          <p
            data-testid="most-likely-condition-label"
            className="text-xs font-mono uppercase tracking-wider text-accent-gold-soft font-bold pt-0.5"
          >
            {t("rx.mostLikelyCondition", "Most Likely Condition")}
          </p>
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
            <div>
              <p className="text-xs sm:text-sm text-on-primary/90 leading-relaxed pt-1 max-w-xl">
                {clinicalDescription}
              </p>
              <CitationChipList chips={clinicalCitations} variant="dark" className="pt-1.5" />
            </div>
          )}

          {provenance === "specimen" && isSpecimen && specimenAdv ? (
            <div
              data-testid="specimen-observations"
              className="pt-3 space-y-2 border-t border-white/10"
            >
              <p
                data-testid="diagnosis-provenance-label"
                className="text-[11px] font-mono uppercase tracking-wider text-accent-gold-soft font-bold"
              >
                {t("rx.provenanceSpecimen", "Seen on your leaf · AI estimate")}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {foliarSeverityPct !== null && (
                  <div
                    data-testid="foliar-severity"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-black/25 border border-white/15 text-xs font-mono"
                  >
                    <span className="text-accent-gold-soft font-bold">{t("rx.severityLabel", "Severity:")}</span>
                    <span className="font-extrabold text-white">
                      {`~${Math.round(foliarSeverityPct)}${t(
                        "rx.leafBladeAffected",
                        "% of leaf blade (visual estimate)"
                      )}`}
                    </span>
                  </div>
                )}
                {diseaseStageDisplay && (
                  <div
                    data-testid="disease-stage"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-black/25 border border-white/15 text-xs font-mono capitalize"
                  >
                    <span className="text-accent-gold-soft font-bold">{t("rx.stageLabel", "Stage:")}</span>
                    <span className="font-extrabold text-white">
                      {diseaseStageDisplay}
                    </span>
                  </div>
                )}
              </div>
              {activeLangBlock && "lesion_distribution" in activeLangBlock && activeLangBlock.lesion_distribution && (
                <div
                  data-testid="lesion-distribution"
                  className="text-xs text-on-primary/90 italic pt-0.5"
                >
                  <span className="font-semibold text-accent-gold-soft">{t("rx.lesionDistributionLabel", "Lesion distribution:")} </span>
                  {activeLangBlock.lesion_distribution}
                </div>
              )}
            </div>
          ) : (
            <div className="pt-2 border-t border-white/10">
              <p
                data-testid="diagnosis-provenance-label"
                className="text-[11px] font-mono uppercase tracking-wider text-on-primary/80 font-semibold"
              >
                {t("rx.provenanceStandard", "Typical for this disease · Curated reference")}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col items-start sm:items-end gap-2.5 shrink-0">
          <DiagnosticLanguageToggle size="sm" />
          <div
            data-testid="confidence-block"
            className="flex flex-col items-start sm:items-end bg-black/30 rounded-xs px-4 py-3 border border-white/15 max-w-xs"
          >
            <span className="text-[10px] text-accent-gold-soft uppercase font-bold tracking-wider font-mono">
              {t("rx.confidenceScore", "Diagnostic Confidence")}
            </span>
            <span
              data-testid="confidence-band-label"
              className="text-lg sm:text-xl font-black text-on-primary leading-tight mt-0.5"
            >
              {t(bandCopy.labelKey, bandCopy.labelDefault)}
            </span>
            <span
              data-testid="confidence-percentage"
              className="text-xs font-mono text-on-primary/75 tabular-nums mt-0.5"
            >
              {formatPercent(result.confidence)}
            </span>
            <p
              data-testid="confidence-guidance"
              className="text-[11px] text-on-primary/85 leading-snug sm:text-right mt-1.5"
            >
              {t(bandCopy.guidanceKey, bandCopy.guidanceDefault)}
            </p>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
        <Button
          type="button"
          onClick={onOpenPrescription}
          className="button-primary-inverse bg-canvas text-ink rounded-xs px-4 py-2 hover:bg-canvas-soft border-0 transition-colors field-touch-target min-h-[48px] font-bold text-xs sm:text-sm shrink-0 gap-2 shadow-none cursor-pointer"
        >
          <FileCheck2 className="h-4 w-4 text-ink" />
          <span>{t("rx.title", "Diagnostic Summary Card")}</span>
        </Button>
      </div>
    </div>
  );
}

export default DiagnosisWorkstation;
