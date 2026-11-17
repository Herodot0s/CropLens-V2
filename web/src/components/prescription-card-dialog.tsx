"use client";

import * as React from "react";
import {
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
  Portal,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CropLensLogo } from "@/components/brand-logo";
import { useLanguage } from "@/components/language-provider";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { getVernacularTitle, getScientificName, getCropDisplayName } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
import {
  Printer,
  FileCheck2,
  CheckCircle2,
  Sparkles,
  Sprout,
  ShieldCheck,
  X,
  Clock,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { PhasedRemediation } from "@/components/phased-remediation";
import { CitationChipList } from "@/components/advisory-sources-section";
import {
  parseDirectives,
  resolveActiveAdvisory,
  type ConfidenceBand,
  type SpecimenAdvisoryPayload,
  type StandardAdvisoryPayload,
} from "@/lib/advisory";

export const CONFIDENCE_BAND_COPY: Record<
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

export function sanitizeVerifierRationale(
  verifierRationale: string | undefined,
  primaryCondition: string,
  diagnosticLanguage: string
): string {
  if (verifierRationale) {
    return verifierRationale
      .replace(/high-resolution deep feature embeddings/gi, "foliar physical symptom patterns")
      .replace(/deep feature embeddings/gi, "foliar symptom characteristics")
      .replace(/DINOv3 foliar feature vectors reveal/gi, "Physical botanical examination reveals")
      .replace(/foliar feature vectors/gi, "foliar physical characteristics")
      .replace(/feature vectors/gi, "symptom patterns")
      .replace(/feature embeddings/gi, "botanical observations")
      .replace(/cosine similarity/gi, "botanical match quality")
      .replace(/angular margin/gi, "diagnostic certainty");
  }

  return diagnosticLanguage === "fil"
    ? `Tugma ang nakitang mga pisikal na sintomas sa dahon sa reference profile para sa ${primaryCondition}.`
    : `Observed foliar physical symptoms align with reference markers for ${primaryCondition}.`;
}

export interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: {
    cultural?: string | string[];
    organic?: string | string[];
    chemical?: string | string[];
  };
}

export interface PrescriptionCardDialogProps {
  open: boolean;
  onOpenChange: (details: { open: boolean }) => void;
  scanId?: string;
  timestamp?: string | Date;
  crop: string;
  condition?: string;
  confidence?: number | null;
  imageUrl?: string | null;
  candidates?: DiagnosticCandidate[];
  remediation?: {
    cultural?: string | string[];
    organic?: string | string[];
    chemical?: string | string[];
  } | null;
  verifierUsed?: boolean;
  verifierRationale?: string;
  fieldPlot?: string;
  advisorySource?: "specimen" | "standard" | "pending" | "none" | null;
  specimenAdvisory?: SpecimenAdvisoryPayload | null;
  standardAdvisory?: StandardAdvisoryPayload | null;
}

export function PrescriptionCardDialog({
  open,
  onOpenChange,
  scanId,
  timestamp,
  crop,
  condition,
  confidence,
  imageUrl,
  candidates = [],
  remediation,
  verifierUsed = false,
  verifierRationale,
  fieldPlot = "QCU Campus Urban Farm - San Bartolome",
  advisorySource,
  specimenAdvisory,
  standardAdvisory,
}: PrescriptionCardDialogProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const formattedDate = React.useMemo(() => {
    const dateObj = timestamp ? new Date(timestamp) : new Date();
    try {
      return dateObj.toLocaleDateString(diagnosticLanguage === "fil" ? "fil-PH" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateObj.toISOString();
    }
  }, [timestamp, diagnosticLanguage]);

  const effectiveScanId = scanId || `QCU-SCAN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  // Primary candidate or top candidate
  const primaryCandidate = candidates[0];
  const primaryCrop = crop || primaryCandidate?.crop;
  const primaryCondition = condition || primaryCandidate?.condition || "Diagnosed Foliar Condition";
  const resolvedConfidence =
    typeof confidence === "number" && Number.isFinite(confidence)
      ? confidence
      : typeof primaryCandidate?.confidence === "number" &&
        Number.isFinite(primaryCandidate.confidence)
      ? primaryCandidate.confidence
      : 1.0;
  const effectiveRemediation = remediation ?? primaryCandidate?.remediation ?? null;

  // Advisory source resolution via shared helper (single source of view-model rules)
  const {
    isSpecimen,
    specimenAdvisory: specimenAdv,
    standardAdvisory: standardAdv,
    activeLangBlock,
    displayTitle,
    foliarSeverityPct: foliarSeverity,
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
  } = resolveActiveAdvisory(
    {
      advisorySource,
      specimenAdvisory,
      standardAdvisory,
      confidence: resolvedConfidence,
      crop: primaryCrop,
      condition: primaryCondition,
      remediation: effectiveRemediation,
    },
    diagnosticLanguage
  );

  const bandCopy = CONFIDENCE_BAND_COPY[confidenceBand];
  const percentVal = Math.round(resolvedConfidence * 100);

  const conditionTitle =
    displayTitle ||
    (activeLangBlock && "title" in activeLangBlock && (activeLangBlock as any).title) ||
    (standardAdv && (diagnosticLanguage === "fil" ? standardAdv.fil.title : standardAdv.en.title)) ||
    primaryCondition;

  const scientificTitle =
    standardAdv?.scientific_name ||
    (activeLangBlock && "scientific_name" in activeLangBlock ? (activeLangBlock as any).scientific_name : null) ||
    getScientificName(primaryCondition, primaryCrop);

  const vernacularTitle =
    (diagnosticLanguage === "fil" ? (standardAdv?.vernacular_name || primaryCandidate?.vernacular_name) : null) ||
    primaryCandidate?.vernacular_name ||
    getVernacularTitle(primaryCondition, diagnosticLanguage, primaryCrop);

  const cropLocalized = getCropDisplayName(
    crop,
    diagnosticLanguage,
    standardAdv?.crop_fil
  );

  const clinicalDescription = activeLangBlock?.clinical_description || "";
  const lesionDistribution =
    activeLangBlock && "lesion_distribution" in activeLangBlock ? activeLangBlock.lesion_distribution : null;

  const diseaseStageDisplay =
    diseaseStage === "early"
      ? t("rx.stageEarly", "Early")
      : diseaseStage === "mid"
      ? t("rx.stageMid", "Mid")
      : diseaseStage === "late"
      ? t("rx.stageLate", "Late")
      : diseaseStage;

  // Merge active language block directives per tier with record fallback without hard-coded text
  const mergedAdvisoryRemediation = activeLangBlock?.remediation
    ? {
        cultural:
          parseDirectives(activeLangBlock.remediation.cultural).length > 0
            ? activeLangBlock.remediation.cultural
            : effectiveRemediation?.cultural ?? null,
        organic:
          parseDirectives(activeLangBlock.remediation.organic).length > 0
            ? activeLangBlock.remediation.organic
            : effectiveRemediation?.organic ?? null,
        chemical:
          parseDirectives(activeLangBlock.remediation.chemical).length > 0
            ? activeLangBlock.remediation.chemical
            : effectiveRemediation?.chemical ?? null,
      }
    : undefined;

  // Clean, plain-language botanical verifier rationale (purging academic ML telemetry)
  const cleanRationale = React.useMemo(
    () => sanitizeVerifierRationale(verifierRationale, primaryCondition, diagnosticLanguage),
    [verifierRationale, diagnosticLanguage, primaryCondition]
  );

  const provenanceLabel =
    provenance === "specimen"
      ? t("rx.provenanceSpecimen", "Seen on your leaf · AI estimate")
      : t("rx.provenanceStandard", "Typical for this disease · Curated reference");

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <Portal>
        <DialogBackdrop className="no-print bg-ink/60 backdrop-blur-sm" />
        <DialogPositioner className="p-2 sm:p-4 md:p-6 flex items-center justify-center">
          <DialogContent
            data-testid="prescription-dialog-content"
            lang={diagnosticLanguage}
            className="printable-card relative z-50 max-w-3xl w-full max-h-[92vh] overflow-y-auto bg-canvas text-ink p-0 rounded-md border border-hairline shadow-none print:max-w-none print:w-full print:max-h-none print:overflow-visible print:border print:border-black print:shadow-none print:rounded-none print:bg-white print:text-black"
          >
            {/* Header Action Bar (Hidden in Print) */}
            <div className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-hairline bg-canvas/95 px-6 py-3.5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-xs font-mono font-medium text-ink/70 uppercase tracking-wider">
                <FileCheck2 className="h-4 w-4 text-ink" />
                <span>{t("rx.title", "Diagnostic Summary Card")}</span>
              </div>

              <div className="flex items-center gap-2">
                <DiagnosticLanguageToggle size="sm" />
                <Button
                  type="button"
                  onClick={handlePrint}
                  size="sm"
                  className="gap-2 bg-primary text-on-primary hover:bg-primary-pressed font-medium text-xs rounded-xs field-touch-target min-h-[48px] px-4 shadow-none"
                >
                  <Printer className="h-4 w-4" />
                  <span>{t("rx.printButton", "Print / Save PDF Summary")}</span>
                </Button>
                <DialogCloseTrigger
                  aria-label={tShell("common.close", "Close")}
                  className="static min-h-[48px] min-w-[48px] flex items-center justify-center p-2.5 hover:bg-canvas-tint rounded-xs text-ink/70 hover:text-ink field-touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </DialogCloseTrigger>
              </div>
            </div>

            {/* Printable Official Document Body */}
            <div className="p-6 sm:p-8 space-y-6 print:p-6 print:space-y-4 text-ink">
              {/* 1. QCU Urban Farming Official Linnaean Header */}
              <header className="border-b border-hairline pb-5 print:pb-3 print:border-black flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xs bg-canvas-soft border border-hairline p-2 print:border-black shadow-none">
                    <CropLensLogo size={42} variant="badge" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink/70 print:text-black">
                      {t("rx.title", "Diagnostic Summary Card")}
                    </p>
                    <h1 className="font-serif text-lg sm:text-xl font-normal text-ink tracking-tight print:text-black">
                      Quezon City University
                    </h1>
                    <p className="font-mono text-xs font-medium uppercase tracking-wider text-ink/70 print:text-black">
                      Center for Urban Agriculture and Innovation (CUAI)
                    </p>
                    <p className="font-sans text-xs text-ink/80 font-normal">
                      {t("rx.subtitle", "Official QCU Urban Farming Field Diagnostic Summary & Action Plan")}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs space-y-1">
                  <div className="inline-block px-2.5 py-1 rounded-xs bg-canvas-soft text-ink font-mono text-xs border border-hairline print:border-black print:bg-transparent shadow-none">
                    {effectiveScanId}
                  </div>
                  <p className="text-xs font-mono text-ink/70 flex items-center gap-1.5 sm:justify-end print:text-black">
                    <Clock className="h-3 w-3" />
                    <span>{formattedDate}</span>
                  </p>
                </div>
              </header>

              <DialogTitle className="sr-only">
                {t("rx.title", "Diagnostic Summary Card")}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t("rx.subtitle", "Official QCU Urban Farming Field Diagnostic Summary & Action Plan")}
              </DialogDescription>

              {/* 2. Metadata & Specimen Thumbnail Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 rounded-md border border-hairline bg-canvas-soft p-4 sm:p-5 print:border-black print:bg-transparent shadow-none">
                <div className="md:col-span-2 space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        {t("rx.cropSpeciesLabel", "Crop Specimen / Species")}
                      </span>
                      <span className="font-sans font-bold text-sm sm:text-base text-ink capitalize">
                        {cropLocalized}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        {t("rx.mostLikelyCondition", "Most Likely Condition")} &bull; {t("rx.primaryDiagnosis", "Primary Diagnosis")}
                      </span>
                      <span className="font-serif text-base sm:text-lg font-normal text-ink print:text-black block">
                        {conditionTitle}
                      </span>
                      {vernacularTitle && (
                        <span className="text-xs font-sans text-link font-medium italic print:text-black block">
                          Tagalog: {vernacularTitle}
                        </span>
                      )}
                      {scientificTitle && (
                        <span className="font-serif text-xs text-ink/70 italic print:text-black block">
                          {scientificTitle}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        {t("rx.fieldPlotLabel", "Field Plot Location")}
                      </span>
                      <span className="font-sans text-xs text-ink font-medium">
                        {fieldPlot}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        {t("rx.advisorySourceLabel", "Advisory Source")}
                      </span>
                      <span className="font-sans text-xs text-ink font-medium flex items-center gap-1.5 flex-wrap">
                        {isSpecimen ? (
                          <Badge variant="outline" className="text-[10px] font-mono font-bold uppercase border-hairline bg-canvas text-ink px-2 py-0.5 shadow-none rounded-xs">
                            {t("rx.specimenAdvisory", "Specimen Advisory")}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px] font-mono font-bold uppercase border-hairline bg-canvas-tint text-ink/80 px-2 py-0.5 shadow-none rounded-xs">
                            {t("rx.standardAdvisory", "Standard advisory")}
                          </Badge>
                        )}
                        {verifierUsed && (
                          <span className="text-xs text-ink flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-link print:text-black" />
                            <span>{t("rx.cloudVerifierReviewed", "Cloud Verifier Reviewed")}</span>
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Leaf Assessment / Provenance Block */}
                  {provenance === "specimen" && isSpecimen && specimenAdv ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-mono uppercase font-semibold text-ink/70 tracking-wider print:text-black">
                        {provenanceLabel}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        <div className="rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                          <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                            Foliar Severity
                          </span>
                          <span className="font-mono font-bold text-sm text-ink tabular-nums">
                            {foliarSeverity !== null
                              ? `~${Math.round(foliarSeverity)}${t("rx.leafBladeAffected", "% of leaf blade (visual estimate)")}`
                              : "N/A"}
                          </span>
                        </div>
                        <div className="rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                          <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                            Disease Stage
                          </span>
                          <span className="font-mono font-bold text-sm text-ink capitalize">
                            {diseaseStageDisplay || "N/A"}
                          </span>
                        </div>
                        {lesionDistribution && (
                          <div className="col-span-2 sm:col-span-1 rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                            <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                              Lesion Distribution
                            </span>
                            <span className="font-sans text-xs text-ink line-clamp-2">
                              {lesionDistribution}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] font-mono uppercase font-semibold text-ink/70 tracking-wider pt-1 print:text-black">
                      {provenanceLabel}
                    </p>
                  )}

                  {/* Clinical Description */}
                  {clinicalDescription && (
                    <div className="rounded-xs bg-canvas p-3 border border-hairline print:border-black print:bg-transparent text-xs space-y-1 shadow-none">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold text-ink uppercase tracking-wider mb-1">
                        <span className="flex items-center gap-1.5">
                          <Sprout className="h-3.5 w-3.5 text-ink print:text-black" />
                          <span>{t("rx.clinicalDescription", "Clinical Description")}</span>
                        </span>
                        <span className="text-[10px] font-normal text-ink/65 print:text-black normal-case">
                          {provenanceLabel}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink/80 print:text-black font-sans">
                        {clinicalDescription}
                      </p>
                      <CitationChipList chips={clinicalCitations} className="pt-1.5" />
                    </div>
                  )}

                  {/* Verifier Rationale Summary */}
                  <div className="rounded-xs bg-canvas p-3 border border-hairline print:border-black print:bg-transparent text-xs space-y-1 shadow-none">
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink uppercase tracking-wider mb-1">
                      <Sparkles className="h-3.5 w-3.5 text-ink print:text-black" />
                      <span>{t("rx.modelVerifier", "Cloud Verifier Rationale")}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink/80 print:text-black font-sans">
                      {cleanRationale}
                    </p>
                  </div>
                </div>

                {/* Specimen Thumbnail Image */}
                <div className="flex flex-col items-center justify-center p-2 rounded-xs border border-hairline bg-canvas print:border-black print:bg-transparent shadow-none">
                  {imageUrl ? (
                    <div className="relative aspect-square w-full max-w-[140px] overflow-hidden rounded-xs border border-hairline print:border-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt="Diagnosed leaf specimen"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-square w-full max-w-[140px] flex-col items-center justify-center rounded-xs bg-canvas-soft text-ink/60 border border-hairline print:border-black">
                      <Sprout className="h-8 w-8 text-ink/50 mb-1" />
                      <span className="text-[10px] font-mono">Leaf Specimen</span>
                    </div>
                  )}
                  <span className="text-[10px] text-ink/60 mt-1.5 font-mono print:text-black">
                    {t("rx.foliarSampleImage", "Foliar Sample Image")}
                  </span>
                </div>
              </div>

              {/* 3. Primary Diagnosis & Calibrated Confidence Band (ADR 0030) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-hairline pb-2 print:border-black">
                  <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-ink print:text-black" />
                    <span>{t("rx.confidenceScore", "Diagnostic Confidence")}</span>
                  </h3>
                  <span className="text-xs font-mono text-ink/70 print:text-black">
                    {t(bandCopy.labelKey, bandCopy.labelDefault)}
                  </span>
                </div>

                <div className="rounded-md border border-hairline p-4 bg-canvas print:border-black print:bg-transparent space-y-2.5 shadow-none">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase bg-canvas-warm text-ink border border-hairline print:border-black print:bg-transparent">
                        {t("rx.primaryDiagnosis", "Primary Diagnosis")}
                      </span>
                      <span className="font-serif text-base sm:text-lg font-normal text-ink">
                        {conditionTitle}
                      </span>
                      {vernacularTitle && (
                        <span className="text-ink/70 text-xs font-sans print:text-black hidden sm:inline italic">
                          ({vernacularTitle})
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-ink text-xs block">
                        {t(bandCopy.labelKey, bandCopy.labelDefault)}
                      </span>
                      <span className="font-mono text-ink/75 tabular-nums text-xs">
                        {formatPercent(resolvedConfidence)}
                      </span>
                    </div>
                  </div>

                  {/* Calibrated Confidence Meter */}
                  <Progress
                    value={percentVal}
                    indicatorColor="bg-primary print:bg-black"
                    className="h-2 rounded-none bg-canvas-warm"
                  />

                  <p className="text-xs text-ink/80 print:text-black font-sans">
                    {t(bandCopy.guidanceKey, bandCopy.guidanceDefault)}
                  </p>
                </div>
              </div>

              {/* 4. Botanical Physical Symptom Profile (Collapsed Absent Traits via Resolver) */}
              {(symptomRows.length > 0 || absentTraits.length > 0) && (
                <SymptomContrastMatrix
                  primaryCondition={primaryCondition}
                  crop={crop}
                  symptomRows={symptomRows}
                  absentTraits={absentTraits}
                  provenance={provenance}
                  className="print:border-black print:bg-transparent"
                />
              )}

              {/* 5. Read-Only Suggested IPM Actions (Withholds Chemical on Healthy / Low Confidence) */}
              <PhasedRemediation
                remediation={effectiveRemediation}
                condition={primaryCondition}
                crop={crop}
                advisoryRemediation={mergedAdvisoryRemediation}
                visibleTiers={visibleTiers}
                chemicalWithheldReason={chemicalWithheldReason}
                isHealthy={isHealthy}
                prioritisedTier={prioritisedTier}
                directiveCitations={directiveCitations}
                standardAdvisory={standardAdv}
              />

              {/* 6. Sources & Review (Always Visible on Screen and in @media print) */}
              <section
                data-testid="summary-sources-review"
                aria-label={t("sources.title", "Sources & Review")}
                className="rounded-md border border-hairline bg-canvas p-4 sm:p-5 space-y-3.5 print:border-black print:bg-transparent"
              >
                {(() => {
                  const safeRefs = Array.isArray(references) ? references : [];
                  const reviewedBy = review?.reviewedBy?.trim() || null;
                  const reviewedAt = review?.reviewedAt?.trim() || null;
                  const countLabel =
                    safeRefs.length === 1
                      ? t("sources.countSingular", "1 source")
                      : t("sources.countPlural", "{count} sources").replace(
                          "{count}",
                          String(safeRefs.length)
                        );
                  const reviewBadgeLabel = reviewedBy
                    ? t("sources.reviewedBadge", "Reviewed")
                    : t("sources.pendingReviewBadge", "Pending review");
                  const reviewStatusText = reviewedBy
                    ? reviewedAt
                      ? t("sources.reviewedByOn", "Reviewed by {reviewedBy} on {reviewedAt}")
                          .replace("{reviewedBy}", reviewedBy)
                          .replace("{reviewedAt}", reviewedAt)
                      : t("sources.reviewedByOnly", "Reviewed by {reviewedBy}").replace(
                          "{reviewedBy}",
                          reviewedBy
                        )
                    : t(
                        "sources.pendingReview",
                        "Compiled by the CropLens team — pending agronomist review"
                      );
                  const sourcesProvenanceText =
                    provenance === "specimen"
                      ? t("sources.provenanceSpecimen", "AI-generated from the curated corpus")
                      : t("sources.provenanceStandard", "Curated reference");
                  const listHeading =
                    provenance === "specimen"
                      ? t("sources.referenceBasis", "Reference basis")
                      : t("sources.curatedReferences", "Curated references");

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5 print:border-black">
                        <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2 print:text-black">
                          <BookOpen className="h-4 w-4 text-brand-mark print:text-black" aria-hidden="true" />
                          <span>{t("sources.title", "Sources & Review")}</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="rounded-xs font-mono text-xs px-2 py-0.5 bg-canvas text-ink border-hairline print:border-black print:bg-transparent shadow-none tabular-nums"
                          >
                            {countLabel}
                          </Badge>
                          <Badge
                            variant={reviewedBy ? "success" : "secondary"}
                            className="rounded-xs font-mono text-xs px-2 py-0.5 print:border print:border-black print:bg-transparent print:text-black shadow-none"
                          >
                            {reviewBadgeLabel}
                          </Badge>
                        </div>
                      </div>

                      <div className="rounded-xs border border-hairline bg-canvas-soft p-3 space-y-1.5 print:border-black print:bg-transparent">
                        <p className="text-xs font-mono text-ink/80 print:text-black">
                          {sourcesProvenanceText}
                        </p>
                        <p className="text-xs text-ink font-medium inline-flex items-start gap-1.5 print:text-black">
                          <ShieldCheck
                            className="h-3.5 w-3.5 text-brand-mark shrink-0 mt-0.5 print:text-black"
                            aria-hidden="true"
                          />
                          <span>{reviewStatusText}</span>
                        </p>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/75 print:text-black">
                          {listHeading}
                        </h4>
                        {safeRefs.length === 0 ? (
                          <p className="text-xs text-ink/70 italic print:text-black">
                            {t(
                              "sources.noReferences",
                              "No curated references attached yet for this condition."
                            )}
                          </p>
                        ) : (
                          <ol className="space-y-2 list-decimal list-inside">
                            {safeRefs.map((ref) => {
                              const tierLabel =
                                ref.tier === 1
                                  ? t("sources.tierPhilippine", "Philippine Authority")
                                  : t("sources.tierInternational", "International Reference");
                              const hasSafeUrl =
                                typeof ref.url === "string" && ref.url.trim().startsWith("https://");

                              return (
                                <li
                                  key={ref.id}
                                  data-testid={`summary-source-item-${ref.id}`}
                                  className="rounded-xs border border-hairline bg-canvas-soft/60 p-2.5 text-xs leading-relaxed space-y-1 print:border-black print:bg-transparent"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    {hasSafeUrl ? (
                                      <a
                                        href={ref.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-semibold text-link hover:underline inline-flex items-start gap-1.5 break-words print:text-black"
                                      >
                                        <span>{ref.title}</span>
                                        <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5 print:hidden" aria-hidden="true" />
                                      </a>
                                    ) : (
                                      <span className="font-semibold text-ink print:text-black">
                                        {ref.title}
                                      </span>
                                    )}
                                    <Badge
                                      variant="outline"
                                      className="rounded-xs font-mono text-[11px] px-1.5 py-0.5 bg-canvas text-ink/80 border-hairline print:border-black print:bg-transparent print:text-black shadow-none shrink-0"
                                    >
                                      {tierLabel}
                                    </Badge>
                                  </div>
                                  <p className="text-ink/75 font-mono text-[11px] print:text-black">
                                    {ref.publisher} &bull; {ref.year}
                                  </p>
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    </>
                  );
                })()}
              </section>

              {/* 6. Field Inspector Sign-Off Line */}
              <div className="border-t border-hairline pt-5 print:pt-4 space-y-4 print:border-black">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink/70 print:text-black">
                    {t("rx.inspectorSignOff", "Agronomic Review & Field Record Sign-Off")}
                  </span>
                  <span className="text-xs font-mono text-ink/60 print:text-black italic">
                    {t("rx.notes", "CropLens is decision support, not a guaranteed diagnosis or cure.")}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-1">
                    <div className="h-10 border-b border-ink/40 print:border-black flex items-end pb-1">
                      <span className="text-xs text-ink/60 italic print:text-black font-sans">
                        {t("rx.signatureLine", "Agronomist / Field Inspector Signature")}
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-ink/60 print:text-black">
                      {t("rx.signatureRole", "Authorized Field Inspector / Extension Agronomist")}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="h-10 border-b border-ink/40 print:border-black flex items-end pb-1">
                      <span className="text-xs text-ink/60 italic print:text-black font-sans">
                        {t("rx.dateSealLine", "Date & Field Record Seal")}
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-ink/60 print:text-black">
                      {t("rx.dateSealRole", "QCU Urban Agriculture Center Seal & Timestamp")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Footer for Mobile & Field Accessibility (Hidden in Print) */}
            <div className="no-print sticky bottom-0 z-20 flex items-center justify-between border-t border-hairline bg-canvas/95 px-6 py-3.5 backdrop-blur-xs">
              <p className="text-xs font-sans text-ink/70 hidden sm:block">
                {t("rx.notes", "CropLens is decision support, not a guaranteed diagnosis or cure.")}
              </p>
              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  onClick={handlePrint}
                  variant="outline"
                  className="gap-2 font-medium text-xs field-touch-target min-h-[48px] px-4 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink shadow-none"
                >
                  <Printer className="h-4 w-4" />
                  <span>{t("rx.printButton", "Print / Save PDF Summary")}</span>
                </Button>
                <DialogCloseTrigger
                  aria-label={tShell("common.close", "Close")}
                  className="static min-h-[48px] px-5 py-2.5 bg-primary text-on-primary hover:bg-primary-pressed font-medium text-xs rounded-xs field-touch-target flex items-center justify-center transition-colors shadow-none cursor-pointer"
                >
                  <span>{t("common.close", "Close")}</span>
                </DialogCloseTrigger>
              </div>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}
