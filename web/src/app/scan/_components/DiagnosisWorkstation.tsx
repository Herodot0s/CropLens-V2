"use client";

import React from "react";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { useLanguage } from "@/components/language-provider";
import { getBilingualDiagnosticFindings } from "@/lib/remediation-bilingual";
import { formatPercent } from "@/lib/utils";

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
  scan_id?: string;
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
}

export interface DiagnosisWorkstationProps {
  result: DiagnosisResultData;
  onOpenPrescription: () => void;
}

export function DiagnosisWorkstation({
  result,
  onOpenPrescription,
}: DiagnosisWorkstationProps) {
  const { t, diagnosticLanguage } = useLanguage();

  const primaryFindings = getBilingualDiagnosticFindings(
    result.condition,
    diagnosticLanguage,
    result.crop
  );

  return (
    <div
      id="foliar-triage"
      className="ex-pricing-tier-featured rounded-md bg-primary text-on-primary p-6 shadow-none border border-transparent space-y-5"
      lang={diagnosticLanguage}
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-xs text-xs font-mono font-bold border border-hairline/30 bg-white/10 text-on-primary">
              {primaryFindings ? primaryFindings.cropLocalized : result.crop}
            </span>
            {result.verifier_used && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-mono font-medium border border-hairline/20 bg-white/5 text-on-primary/90">
                Cloud Verified
              </span>
            )}
            <span className="text-[11px] font-mono text-accent-gold-soft uppercase tracking-wider">
              Primary Diagnosis
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-on-primary tracking-tight font-sans">
            {primaryFindings ? primaryFindings.conditionTitle : result.condition}
          </h2>
          {primaryFindings?.scientificName && (
            <p className="text-xs sm:text-sm text-on-primary/80 italic font-serif">
              {primaryFindings.scientificName}
            </p>
          )}
          {primaryFindings?.vernacularName && (
            <p className="text-xs sm:text-sm text-accent-gold-soft font-medium italic">
              Tagalog: {primaryFindings.vernacularName}
            </p>
          )}
          {primaryFindings?.clinicalDescription && (
            <p className="text-xs sm:text-sm text-on-primary/90 leading-relaxed pt-1 max-w-xl">
              {primaryFindings.clinicalDescription}
            </p>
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
