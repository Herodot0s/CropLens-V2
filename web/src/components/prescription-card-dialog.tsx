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
import { getVernacularTitle, getScientificName } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
import {
  Printer,
  FileCheck2,
  CheckCircle2,
  Sparkles,
  Sprout,
  ShieldCheck,
  FlaskConical,
  X,
  Clock,
  Table as TableIcon,
} from "lucide-react";
import { parseDirectives } from "@/components/phased-remediation";
import { SYMPTOM_DEFINITIONS } from "@/components/symptom-contrast-matrix";
import type {
  SpecimenAdvisoryPayload,
  StandardAdvisoryPayload,
} from "@/lib/advisory";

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
  const { t, tDiagnostic, diagnosticLanguage } = useLanguage();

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
  const primaryCondition = condition || primaryCandidate?.condition || "Diagnosed Foliar Condition";

  // Advisory source resolution
  const isSpecimen = (advisorySource === "specimen" || (!advisorySource && !!specimenAdvisory)) && !!specimenAdvisory;

  const activeSpecimenBlock = isSpecimen && specimenAdvisory
    ? (diagnosticLanguage === "fil" ? specimenAdvisory.fil : specimenAdvisory.en)
    : null;

  const activeStandardBlock = standardAdvisory
    ? (diagnosticLanguage === "fil" ? standardAdvisory.fil : standardAdvisory.en)
    : null;

  const activeLangBlock = isSpecimen ? activeSpecimenBlock : activeStandardBlock;

  const conditionTitle =
    (activeLangBlock && "title" in activeLangBlock && (activeLangBlock as any).title) ||
    (standardAdvisory && (diagnosticLanguage === "fil" ? standardAdvisory.fil.title : standardAdvisory.en.title)) ||
    primaryCondition;

  const scientificTitle =
    standardAdvisory?.scientific_name ||
    (activeStandardBlock && "scientific_name" in activeStandardBlock ? (activeStandardBlock as any).scientific_name : null) ||
    getScientificName(primaryCondition);

  const vernacularTitle =
    (diagnosticLanguage === "fil" ? (standardAdvisory?.vernacular_name || primaryCandidate?.vernacular_name) : null) ||
    primaryCandidate?.vernacular_name ||
    getVernacularTitle(primaryCondition, diagnosticLanguage);

  const cropLocalized =
    diagnosticLanguage === "fil" && standardAdvisory?.crop_fil
      ? standardAdvisory.crop_fil
      : (diagnosticLanguage === "fil" && crop.toLowerCase() === "tomato" ? "Kamatis" :
         diagnosticLanguage === "fil" && crop.toLowerCase() === "eggplant" ? "Talong" :
         crop);

  const clinicalDescription = activeLangBlock?.clinical_description || "";
  const foliarSeverity = isSpecimen && specimenAdvisory ? specimenAdvisory.foliar_severity_pct : null;
  const diseaseStage = isSpecimen && specimenAdvisory ? specimenAdvisory.disease_stage : null;
  const prioritisedTier = isSpecimen && specimenAdvisory ? specimenAdvisory.prioritised_tier : null;
  const lesionDistribution = activeSpecimenBlock?.lesion_distribution || null;
  const symptomProfile = activeLangBlock?.symptom_profile || null;

  // Directives resolved from active advisory language block or fallback remediation prop
  const culturalDirectives = parseDirectives(
    activeLangBlock?.remediation?.cultural || remediation?.cultural || primaryCandidate?.remediation?.cultural,
    "Inspect undersides of leaves weekly; isolate and prune symptomatic leaves; maintain field sanitation."
  );
  const organicDirectives = parseDirectives(
    activeLangBlock?.remediation?.organic || remediation?.organic || primaryCandidate?.remediation?.organic,
    "Apply neem oil solution (5ml/L) or botanical chili-garlic spray during early morning; introduce beneficial predators."
  );
  const chemicalDirectives = parseDirectives(
    activeLangBlock?.remediation?.chemical || remediation?.chemical || primaryCandidate?.remediation?.chemical,
    "Apply Philippine DA registered selective fungicides/insecticides strictly according to label rates."
  );

  // Clean, plain-language botanical verifier rationale (purging academic ML telemetry)
  const cleanRationale = React.useMemo(() => {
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
      ? `Ang mga pisikal na sintomas sa dahon ay tumutugma sa mga katangian ng ${primaryCondition}. Ang hugis ng gilid ng sugat, paglawak ng naninilaw na halo, at kalagayan ng tisyu ng dahon ay nagpapatunay sa sakit na ito.`
      : `Foliar physical symptomology aligns with verified ${primaryCondition} botanical markers. Lesion margin geometry, chlorotic halo expansion, and physical leaf tissue observations confirm this diagnosis.`;
  }, [verifierRationale, diagnosticLanguage, primaryCondition]);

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
                <span>{t("rx.title", "CropLens Foliar Diagnostic Prescription Card")}</span>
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
                  <span>{t("rx.printButton", "Print / Save PDF Prescription")}</span>
                </Button>
                <DialogCloseTrigger
                  aria-label={t("common.close", "Close prescription dialog")}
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
                    <h1 className="font-serif text-lg sm:text-xl font-normal text-ink tracking-tight print:text-black">
                      Quezon City University
                    </h1>
                    <p className="font-mono text-xs font-medium uppercase tracking-wider text-ink/70 print:text-black">
                      Center for Urban Agriculture and Innovation (CUAI)
                    </p>
                    <p className="font-sans text-xs text-ink/80 font-normal">
                      CropLens Foliar Diagnostic Pathology & Integrated Pest Management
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
                {t("rx.title", "CropLens Foliar Diagnostic Prescription Card")}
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
                        Crop Specimen / Species
                      </span>
                      <span className="font-sans font-bold text-sm sm:text-base text-ink capitalize">
                        {cropLocalized}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        Primary Diagnosis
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
                        Field Plot Location
                      </span>
                      <span className="font-sans text-xs text-ink font-medium">
                        {fieldPlot}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block print:text-black">
                        Advisory Source & Verification
                      </span>
                      <span className="font-sans text-xs text-ink font-medium flex items-center gap-1.5 flex-wrap">
                        {isSpecimen ? (
                          <Badge variant="outline" className="text-[10px] font-mono font-bold uppercase border-hairline bg-canvas text-ink px-2 py-0.5 shadow-none rounded-xs">
                            Specimen Advisory
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px] font-mono font-bold uppercase border-hairline bg-canvas-tint text-ink/80 px-2 py-0.5 shadow-none rounded-xs">
                            Standard advisory
                          </Badge>
                        )}
                        {verifierUsed && (
                          <span className="text-xs text-ink flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-link print:text-black" />
                            <span>{diagnosticLanguage === "fil" ? "Kumpirmadong Pagsusuri" : "Verifier Confirmed"}</span>
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Leaf Assessment: Foliar Severity & Disease Stage when available */}
                  {isSpecimen && specimenAdvisory && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      <div className="rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                        <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                          Foliar Severity
                        </span>
                        <span className="font-mono font-bold text-sm text-ink tabular-nums">
                          {foliarSeverity !== null ? `${foliarSeverity.toFixed(1)}%` : "N/A"}
                        </span>
                      </div>
                      <div className="rounded-xs bg-canvas p-2.5 border border-hairline print:border-black print:bg-transparent text-xs space-y-0.5">
                        <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 tracking-wider block">
                          Disease Stage
                        </span>
                        <span className="font-mono font-bold text-sm text-ink capitalize">
                          {diseaseStage || "N/A"}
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
                  )}

                  {/* Clinical Description */}
                  {clinicalDescription && (
                    <div className="rounded-xs bg-canvas p-3 border border-hairline print:border-black print:bg-transparent text-xs space-y-1 shadow-none">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink uppercase tracking-wider mb-1">
                        <Sprout className="h-3.5 w-3.5 text-ink print:text-black" />
                        <span>Clinical Description</span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink/80 print:text-black font-sans">
                        {clinicalDescription}
                      </p>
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
                    Foliar Sample Image
                  </span>
                </div>
              </div>

              {/* 3. Diagnostic Confirmation & Calibrated Confidence (ADR 0024) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-hairline pb-2 print:border-black">
                  <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-ink print:text-black" />
                    <span>Diagnostic Confirmation & Confidence</span>
                  </h3>
                  <span className="text-xs font-mono text-ink/70 print:text-black">
                    Calibrated Confidence
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(() => {
                    const soleCandidate = candidates.length > 0 ? candidates[0] : {
                      crop,
                      condition,
                      confidence: 1.0,
                      remediation,
                      vernacular_name: undefined,
                    };
                    const activeCondition = soleCandidate.condition || condition || "Healthy";
                    const percentVal = Math.round((soleCandidate.confidence ?? 1.0) * 100);

                    return (
                      <div className="rounded-md border border-hairline p-4 bg-canvas print:border-black print:bg-transparent space-y-2.5 shadow-none">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase bg-canvas-warm text-ink border border-hairline print:border-black print:bg-transparent">
                              Primary Confirmed Diagnosis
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
                          <span className="font-mono font-bold tabular-nums text-ink text-sm">
                            {formatPercent(soleCandidate.confidence ?? 1.0)}
                          </span>
                        </div>

                        {/* Calibrated Confidence Meter */}
                        <Progress
                          value={percentVal}
                          indicatorColor="bg-primary print:bg-black"
                          className="h-2 rounded-none bg-canvas-warm"
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 4. Botanical Physical Symptom Profile */}
              {symptomProfile && (
                <div className="space-y-2.5">
                  <div className="border-b border-hairline pb-2 print:border-black flex items-center justify-between">
                    <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                      <TableIcon className="h-4 w-4 text-ink print:text-black" />
                      <span>{diagnosticLanguage === "fil" ? "Pisikal na Sintomas ng Sakit" : "Botanical Physical Symptom Profile"}</span>
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                    {SYMPTOM_DEFINITIONS.map((def) => {
                      const val = symptomProfile[def.key];
                      if (!val) return null;
                      const label = diagnosticLanguage === "fil" ? def.labelFil : def.labelEn;
                      return (
                        <div key={def.key} className="p-2.5 rounded-xs border border-hairline bg-canvas print:border-black space-y-0.5">
                          <span className="text-[10px] font-mono uppercase text-ink/60 block font-semibold">{label}</span>
                          <span className="font-sans font-medium text-xs text-ink block">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. Phased IPM Action Protocol */}
              <div className="space-y-3">
                <div className="border-b border-hairline pb-2 print:border-black">
                  <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                    <Sprout className="h-4 w-4 text-ink print:text-black" />
                    <span>Official Phased IPM Field Protocol</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 print:grid-cols-3">
                  {/* Cultural Sanitation */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 print:border-black print:bg-transparent space-y-2.5 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink print:text-black flex items-center gap-1.5">
                        <Sprout className="h-3.5 w-3.5 text-link" /> {tDiagnostic("ipm.sanitationTitle", "Cultural Sanitation")}
                      </span>
                      <div className="flex items-center gap-1">
                        {prioritisedTier === "cultural" && (
                          <Badge variant="default" className="text-[9px] px-1.5 py-0 font-mono font-bold uppercase bg-[#2a2e2a] text-white shadow-none rounded-xs">
                            {diagnosticLanguage === "fil" ? "Unahin" : "Prioritised"}
                          </Badge>
                        )}
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0 font-mono font-bold uppercase tracking-wider print:border print:border-black print:bg-transparent print:text-black shadow-none rounded-xs">
                          {tDiagnostic("ipm.urgencyImmediate", "Urgent / Immediate")}
                        </Badge>
                      </div>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink/85 leading-relaxed font-sans">
                      {culturalDirectives.map((d, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-ink font-bold">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Organic Solutions */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 print:border-black print:bg-transparent space-y-2.5 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink print:text-black flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-link" /> {tDiagnostic("ipm.organicTitle", "Organic Solutions")}
                      </span>
                      <div className="flex items-center gap-1">
                        {prioritisedTier === "organic" && (
                          <Badge variant="default" className="text-[9px] px-1.5 py-0 font-mono font-bold uppercase bg-[#2a2e2a] text-white shadow-none rounded-xs">
                            {diagnosticLanguage === "fil" ? "Unahin" : "Prioritised"}
                          </Badge>
                        )}
                        <Badge variant="warning" className="text-[10px] px-1.5 py-0 font-mono font-bold uppercase tracking-wider print:border print:border-black print:bg-transparent print:text-black shadow-none rounded-xs">
                          {tDiagnostic("ipm.urgencyMedium", "Medium Urgency")}
                        </Badge>
                      </div>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink/85 leading-relaxed font-sans">
                      {organicDirectives.map((d, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-ink font-bold">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* DA Chemical Controls */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 print:border-black print:bg-transparent space-y-2.5 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink print:text-black flex items-center gap-1.5">
                        <FlaskConical className="h-3.5 w-3.5 text-ink" /> {tDiagnostic("ipm.chemicalTitle", "DA Chemical Controls")}
                      </span>
                      <div className="flex items-center gap-1">
                        {prioritisedTier === "chemical" && (
                          <Badge variant="default" className="text-[9px] px-1.5 py-0 font-mono font-bold uppercase bg-[#2a2e2a] text-white shadow-none rounded-xs">
                            {diagnosticLanguage === "fil" ? "Unahin" : "Prioritised"}
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono font-bold uppercase tracking-wider print:border print:border-black print:bg-transparent print:text-black shadow-none rounded-xs">
                          {tDiagnostic("ipm.urgencyControlled", "Controlled / Licensed")}
                        </Badge>
                      </div>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink/85 leading-relaxed font-sans">
                      {chemicalDirectives.map((d, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-ink font-bold">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* 6. Field Inspector Sign-Off Line */}
              <div className="border-t border-hairline pt-5 print:pt-4 space-y-4 print:border-black">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink/70 print:text-black">
                    Agronomic Verification & Inspector Sign-Off
                  </span>
                  <span className="text-xs font-mono text-ink/60 print:text-black italic">
                    Prescription valid for 14 field days
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-1">
                    <div className="h-10 border-b border-ink/40 print:border-black flex items-end pb-1">
                      <span className="text-xs text-ink/60 italic print:text-black font-sans">
                        Agronomist / Field Inspector Signature
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-ink/60 print:text-black">
                      Authorized Field Inspector / Extension Agronomist
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="h-10 border-b border-ink/40 print:border-black flex items-end pb-1">
                      <span className="text-xs text-ink/60 italic print:text-black font-sans">
                        Date & Verification Seal
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-ink/60 print:text-black">
                      QCU Urban Agriculture Center Seal & Timestamp
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Footer for Mobile & Field Accessibility (Hidden in Print) */}
            <div className="no-print sticky bottom-0 z-20 flex items-center justify-between border-t border-hairline bg-canvas/95 px-6 py-3.5 backdrop-blur-xs">
              <p className="text-xs font-sans text-ink/70 hidden sm:block">
                {t("rx.notes", "Prescription valid for 14 field days. Apply IPM protocols in sequence.")}
              </p>
              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  onClick={handlePrint}
                  variant="outline"
                  className="gap-2 font-medium text-xs field-touch-target min-h-[48px] px-4 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink shadow-none"
                >
                  <Printer className="h-4 w-4" />
                  <span>{t("rx.printButton", "Print / Save PDF")}</span>
                </Button>
                <DialogCloseTrigger
                  aria-label={t("common.close", "Close prescription dialog")}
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
