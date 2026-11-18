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
import { formatPercent } from "@/lib/utils";
import {
  Printer,
  FileCheck2,
  CheckCircle2,
  Sparkles,
  Sprout,
  X,
  Clock,
} from "lucide-react";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { PhasedRemediation } from "@/components/phased-remediation";
import {
  AdvisorySourcesSection,
  CitationChipList,
} from "@/components/advisory-sources-section";
import {
  resolveActiveAdvisory,
  sanitizeVerifierRationale,
  type ActiveAdvisoryResolution,
  type SpecimenAdvisoryPayload,
  type StandardAdvisoryPayload,
} from "@/lib/advisory";
import { ALL_DEMO_SAMPLES } from "@/lib/demo-samples";
export { CONFIDENCE_BAND_COPY, sanitizeVerifierRationale } from "@/lib/advisory";

const TAGALOG_RATIONALE_MARKERS =
  /\b(ang|ng|mga|sa|na|para|dahon|batik|sakit|nakita|nakitang|tugma|walang|hindi|sinuri|gamit|modelo)\b/i;
const ENGLISH_RATIONALE_MARKERS =
  /\b(the|and|with|across|observed|exhibiting|typical|lesions?|foliar|margins?|symptoms?|align|reveals?|detected|reviewed|fallback|borderline|confidence|lamina|necrotic|chlorotic|halos?|rings?|visible|centers?|spots?)\b/i;

function looksLikeEnglishRationale(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return !TAGALOG_RATIONALE_MARKERS.test(trimmed) && ENGLISH_RATIONALE_MARKERS.test(trimmed);
}

function resolveDisplayRationale({
  cleanRationale,
  rawRationale,
  diagnosticRationaleFil,
  diagnosticLanguage,
  verifierUsed,
  conditionTitle,
}: {
  cleanRationale: string;
  rawRationale?: string | null;
  diagnosticRationaleFil?: string | null;
  diagnosticLanguage: string;
  verifierUsed: boolean;
  conditionTitle: string;
}): { text: string; isUntranslatedEnglish: boolean } {
  if (diagnosticLanguage !== "fil") {
    return { text: cleanRationale, isUntranslatedEnglish: false };
  }
  if (diagnosticRationaleFil && diagnosticRationaleFil.trim().length > 0) {
    return { text: diagnosticRationaleFil.trim(), isUntranslatedEnglish: false };
  }

  const rawNorm = (rawRationale || "").trim().toLowerCase();
  const cleanNorm = (cleanRationale || "").trim().toLowerCase();

  for (const sample of ALL_DEMO_SAMPLES) {
    if (!sample.diagnostic_rationale_fil) continue;
    const sampleRawNorm = sample.diagnostic_rationale.trim().toLowerCase();
    const sampleSanitizedNorm = sanitizeVerifierRationale(
      sample.diagnostic_rationale,
      sample.condition,
      "en"
    )
      .trim()
      .toLowerCase();
    if (
      (rawNorm && rawNorm === sampleRawNorm) ||
      (cleanNorm && (cleanNorm === sampleRawNorm || cleanNorm === sampleSanitizedNorm))
    ) {
      return { text: sample.diagnostic_rationale_fil, isUntranslatedEnglish: false };
    }
  }

  const probe = (cleanRationale || rawRationale || "").trim();
  if (/^fail-open fallback:/i.test(probe)) {
    return {
      text: "Na-resolve ng lokal na modelo ang pagsusuri; hindi nakasagot sa oras ang Cloud Verifier kaya ginamit ang curated reference.",
      isUntranslatedEnglish: false,
    };
  }
  if (/^local model resolved diagnosis with high margin/i.test(probe)) {
    return {
      text: "Na-resolve ng lokal na modelo ang diagnosis nang may malinaw na kumpiyansa; hindi na kinailangang i-escalate sa Cloud Verifier.",
      isUntranslatedEnglish: false,
    };
  }
  if (/^cloud secondary verifier reviewed foliar lesion pattern\.?$/i.test(probe)) {
    return {
      text: "Sinuri ng Cloud Verifier ang pattern ng mga batik at sintomas sa dahon.",
      isUntranslatedEnglish: false,
    };
  }
  if (/^(local taxonomic conflict detected|taxonomic crop mismatch)/i.test(probe)) {
    return {
      text: "Hindi tugma ang nakitang uri ng dahon sa napiling pananim batay sa pagsusuri ng hugis ng dahon.",
      isUntranslatedEnglish: false,
    };
  }
  if (
    /^(observed foliar physical symptoms align with reference markers for|physical botanical examination reveals|dinov3\b)/i.test(
      probe
    )
  ) {
    return {
      text: `Tugma ang nakitang mga pisikal na sintomas sa dahon sa reference profile para sa ${conditionTitle}.`,
      isUntranslatedEnglish: false,
    };
  }

  if (looksLikeEnglishRationale(probe)) {
    if (!verifierUsed) {
      return {
        text: `Tugma ang nakitang mga pisikal na sintomas sa dahon sa reference profile para sa ${conditionTitle}.`,
        isUntranslatedEnglish: false,
      };
    }
    return { text: cleanRationale, isUntranslatedEnglish: true };
  }

  return { text: cleanRationale, isUntranslatedEnglish: false };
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
  diagnosticRationaleFil?: string;
  fieldPlot?: string;
  advisory?: ActiveAdvisoryResolution | null;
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
  diagnosticRationaleFil,
  fieldPlot = "QCU Campus Urban Farm - San Bartolome",
  advisory,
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
  const resolvedAdvisory =
    advisory && advisory.lang === diagnosticLanguage
      ? advisory
      : resolveActiveAdvisory(
          {
            advisorySource,
            specimenAdvisory,
            standardAdvisory,
            confidence: resolvedConfidence,
            crop: primaryCrop,
            condition: primaryCondition,
            vernacular_name: primaryCandidate?.vernacular_name,
            verifierRationale,
            remediation: effectiveRemediation,
          },
          diagnosticLanguage
        );

  const {
    isSpecimen,
    specimenAdvisory: specimenAdv,
    conditionTitle,
    scientificName: scientificTitle,
    vernacularName: vernacularTitle,
    cropDisplay: cropLocalized,
    clinicalDescription,
    lesionDistribution,
    foliarSeverityDisplay,
    diseaseStageDisplay,
    provenance,
    provenanceLabel,
    confidence: displayConfidence,
    confidencePercent: percentVal,
    confidenceBandCopy: bandCopy,
    verifierRationaleDisplay: cleanRationale,
    symptomRows,
    absentTraits,
    clinicalCitations,
  } = resolvedAdvisory;

  const primaryConditionTitle =
    diagnosticLanguage === "fil" && !resolvedAdvisory.displayTitle && vernacularTitle
      ? vernacularTitle
      : conditionTitle;
  const showVernacularSubtitle =
    Boolean(vernacularTitle) &&
    diagnosticLanguage !== "fil" &&
    vernacularTitle.trim().toLowerCase() !==
      primaryConditionTitle.trim().toLowerCase();
  const rationaleDisplay = resolveDisplayRationale({
    cleanRationale,
    rawRationale: verifierRationale,
    diagnosticRationaleFil,
    diagnosticLanguage,
    verifierUsed,
    conditionTitle: primaryConditionTitle,
  });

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
                        {primaryConditionTitle}
                      </span>
                      {showVernacularSubtitle && (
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
                            {t("rx.foliarSeverityLabel", "Foliar Severity")}
                          </span>
                          <span className="font-mono font-bold text-sm text-ink tabular-nums">
                            {foliarSeverityDisplay ?? "N/A"}
                          </span>
                        </div>
                        <div className="rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                          <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                            {t("rx.diseaseStageLabel", "Disease Stage")}
                          </span>
                          <span className="font-mono font-bold text-sm text-ink capitalize">
                            {diseaseStageDisplay || "N/A"}
                          </span>
                        </div>
                        {lesionDistribution && (
                          <div className="col-span-2 sm:col-span-1 rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                            <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                              {t("rx.lesionDistributionHeading", "Lesion Distribution")}
                            </span>
                            <span className="font-sans text-xs text-ink break-words">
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
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink uppercase tracking-wider mb-1 flex-wrap">
                      <Sparkles className="h-3.5 w-3.5 text-ink print:text-black" />
                      <span>{t("rx.modelVerifier", "Cloud Verifier Rationale")}</span>
                      {rationaleDisplay.isUntranslatedEnglish && (
                        <span className="text-[10px] font-normal normal-case text-ink/60 print:text-black">
                          (Tala sa Ingles)
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-ink/80 print:text-black font-sans">
                      {rationaleDisplay.text}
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
                    {bandCopy.label}
                  </span>
                </div>

                <div className="rounded-md border border-hairline p-4 bg-canvas print:border-black print:bg-transparent space-y-2.5 shadow-none">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase bg-canvas-warm text-ink border border-hairline print:border-black print:bg-transparent">
                        {t("rx.primaryDiagnosis", "Primary Diagnosis")}
                      </span>
                      <span className="font-serif text-base sm:text-lg font-normal text-ink">
                        {primaryConditionTitle}
                      </span>
                      {showVernacularSubtitle && (
                        <span className="text-ink/70 text-xs font-sans print:text-black hidden sm:inline italic">
                          ({vernacularTitle})
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-ink text-xs block">
                        {bandCopy.label}
                      </span>
                      <span className="font-mono text-ink/75 tabular-nums text-xs">
                        {formatPercent(displayConfidence)}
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
                    {bandCopy.guidance}
                  </p>
                </div>
              </div>

              {/* 4. Botanical Physical Symptom Profile (Collapsed Absent Traits via Resolver) */}
              {(symptomRows.length > 0 || absentTraits.length > 0) && (
                <SymptomContrastMatrix
                  advisory={resolvedAdvisory}
                  className="print:border-black print:bg-transparent"
                />
              )}

              {/* 5. Read-Only Suggested IPM Actions (Withholds Chemical on Healthy / Low Confidence) */}
              <PhasedRemediation advisory={resolvedAdvisory} />

              {/* 6. Sources & Review (Always Visible on Screen and in @media print) */}
              <AdvisorySourcesSection
                advisory={resolvedAdvisory}
                variant="static"
                className="print:border-black print:bg-transparent"
              />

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
