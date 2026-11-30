"use client";

import * as React from "react";
import { useEffect } from "react";
import { AdvisorySourcesSection } from "@/components/advisory-sources-section";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { PhasedRemediation } from "@/components/phased-remediation";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogBackdrop,
  DialogCloseTrigger,
  DialogContent,
  DialogDescription,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  Portal,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { resolveActiveAdvisory } from "@/lib/advisory";
import { formatCropMismatchExplanation, type Language } from "@/lib/i18n";
import { cn, formatDate, formatPercent } from "@/lib/utils";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Leaf,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ETIOLOGY_THEME,
  getConfidenceIndicatorClass,
  getCropTheme,
  getSteppedHistoryScan,
  resolveHistoryGuardrailMeta,
  shouldShowVernacularSubtitle,
  withSanitizedCrop,
  type ScanRecord,
} from "./types";

export interface HistoryInspectionDialogProps {
  scan: ScanRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filteredScans: ScanRecord[];
  onSelectScan: (scan: ScanRecord) => void;
  diagnosticLanguage: Language;
  tDiag: (key: string, defaultValue?: string) => string;
  isZoomed: boolean;
  onToggleZoom: () => void;
  onOpenPrescription: () => void;
  isPrescriptionOpen?: boolean;
}

/**
 * 2-column Herbarium Specimen Inspection Dossier modal for saved `/history` records.
 * Supports keyboard Left/Right stepping across `filteredScans`, 1x/2x leaf photo
 * zoom, scoped EN/FIL switching, symptom profile, phased IPM, and summary handoff.
 */
export function HistoryInspectionDialog({
  scan,
  open,
  onOpenChange,
  filteredScans,
  onSelectScan,
  diagnosticLanguage,
  tDiag,
  isZoomed,
  onToggleZoom,
  onOpenPrescription,
  isPrescriptionOpen = false,
}: HistoryInspectionDialogProps) {
  useEffect(() => {
    if (!open || !scan || isPrescriptionOpen || filteredScans.length <= 1) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        const prev = getSteppedHistoryScan(filteredScans, scan, -1);
        if (prev) {
          event.preventDefault();
          onSelectScan(prev);
        }
      } else if (event.key === "ArrowRight") {
        const next = getSteppedHistoryScan(filteredScans, scan, 1);
        if (next) {
          event.preventDefault();
          onSelectScan(next);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, scan, isPrescriptionOpen, filteredScans, onSelectScan]);

  if (!scan) {
    return null;
  }

  const modalSanitizedScan = withSanitizedCrop(scan);
  const modalAdv = resolveActiveAdvisory(modalSanitizedScan, diagnosticLanguage);
  const { isIntegrityRejected, isCropMismatch, integrityCopy } =
    resolveHistoryGuardrailMeta(scan, diagnosticLanguage);
  const isRejected = isIntegrityRejected || isCropMismatch || scan.isOod;
  const modalConditionTitle = isIntegrityRejected
    ? integrityCopy?.title ??
      tDiag("integrity.statusLabel", "Specimen Integrity Rejected")
    : isCropMismatch
    ? tDiag("mismatch.title", "Crop Mismatch Detected")
    : modalAdv.conditionTitle;
  const trimmedRationale = scan.diagnosticRationale?.trim() || "";
  const cropTheme = getCropTheme(modalSanitizedScan.predictedCrop);
  const etiologyTheme =
    ETIOLOGY_THEME[modalAdv.etiologyCategory] ?? ETIOLOGY_THEME.Healthy;
  const topBarClass = isCropMismatch
    ? "bg-accent-gold"
    : isRejected
    ? "bg-error"
    : etiologyTheme.accentBarClass;
  const meterClass = getConfidenceIndicatorClass(
    modalAdv.confidenceBand,
    modalAdv.isHealthy,
    isRejected
  );
  const showModalVernacular =
    !isIntegrityRejected &&
    !isCropMismatch &&
    shouldShowVernacularSubtitle(
      modalAdv.vernacularName,
      modalConditionTitle,
      diagnosticLanguage,
      Boolean(modalAdv.displayTitle)
    );
  const canStepScans = filteredScans.length > 1;

  return (
    <DialogRoot
      open={open && Boolean(scan)}
      onOpenChange={(details) => onOpenChange(details.open)}
    >
      <Portal>
        <DialogBackdrop
          className="fixed inset-0 z-[60] bg-ink/65 pointer-events-auto"
          style={{ backdropFilter: "none", WebkitBackdropFilter: "none" }}
        />
        <DialogPositioner className="fixed inset-0 z-[60] pt-4 pb-4 px-2 sm:p-6 flex items-end sm:items-center justify-center overflow-hidden pointer-events-auto">
          <DialogContent
            data-testid="history-inspection-dialog"
            className="relative z-[60] max-w-5xl w-full max-h-[88dvh] sm:max-h-[92vh] flex flex-col overflow-hidden rounded-t-xl sm:rounded-md bg-canvas border-t sm:border border-hairline shadow-none p-0"
            lang={diagnosticLanguage}
          >
            {/* 4px Semantic Top Accent Bar */}
            <div
              className={cn("h-1 w-full shrink-0", topBarClass)}
              aria-hidden="true"
            />

            {/* Pinned Top Dossier Bar */}
            <div className="shrink-0 border-b border-hairline/80 bg-canvas-soft px-4 sm:px-7 lg:px-8 py-3 flex flex-wrap-reverse sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none inline-flex items-center gap-1.5 border max-w-full",
                    cropTheme.bgClass,
                    cropTheme.inkClass,
                    cropTheme.borderClass
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full shrink-0",
                      cropTheme.dotClass
                    )}
                    aria-hidden="true"
                  />
                  <span>{modalAdv.cropDisplay}</span>
                </Badge>

                {!isRejected && (
                  modalAdv.isSpecimen ? (
                    <Badge
                      variant="outline"
                      className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none max-w-full"
                    >
                      {tDiag("rx.specimenAdvisory", "Specimen Advisory")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      data-testid="standard-advisory-badge"
                      className="bg-canvas-tint text-ink/80 border border-hairline rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none max-w-full"
                    >
                      {tDiag("rx.standardAdvisory", "Standard advisory")}
                    </Badge>
                  )
                )}

                {isRejected && (
                  isIntegrityRejected ? (
                    <Badge
                      data-testid="history-dossier-integrity-badge"
                      variant="destructive"
                      className="bg-canvas text-error border border-error/40 rounded-xs font-mono text-xs shadow-none max-w-full inline-flex items-center gap-1"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {integrityCopy?.badge ??
                          tDiag("integrity.statusLabel", "Specimen Integrity Rejected")}
                      </span>
                    </Badge>
                  ) : isCropMismatch ? (
                    <Badge
                      data-testid="history-dossier-mismatch-badge"
                      variant="outline"
                      className="border-accent-gold/50 bg-accent-gold/10 text-ink rounded-xs font-mono text-xs shadow-none max-w-full inline-flex items-center gap-1"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{tDiag("mismatch.title", "Crop Mismatch Detected")}</span>
                    </Badge>
                  ) : (
                    <Badge
                      data-testid="history-dossier-ood-badge"
                      variant="destructive"
                      className="bg-canvas text-error border border-error/40 rounded-xs font-mono text-xs shadow-none max-w-full inline-flex items-center gap-1"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{tDiag("history.oodBadge", "Out-of-Distribution")}</span>
                    </Badge>
                  )
                )}

                <span className="font-mono text-xs text-ink/70">
                  {formatDate(scan.createdAt)}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <DiagnosticLanguageToggle size="sm" />
                <DialogCloseTrigger
                  aria-label={tDiag("common.close", "Close")}
                  className="static shrink-0 field-touch-target min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] h-11 w-11 sm:h-12 sm:w-12 flex items-center justify-center rounded-xs bg-canvas border border-hairline hover:bg-canvas-tint text-ink/75 hover:text-ink shadow-none cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </DialogCloseTrigger>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-7 sm:py-7 lg:px-8 space-y-6 sm:space-y-7">
              {/* Upper 2-Column Specimen Dossier (Title-first on mobile, Photo-left / Dossier-right on Desktop) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
                {/* Right 7 Columns: Identification, Specimen Assessment, Clinical Summary */}
                <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1 space-y-4 min-w-0">
                  <div className="space-y-2">
                    <p className="text-xs font-mono font-semibold text-ink/75">
                      {isIntegrityRejected
                        ? integrityCopy?.subtitle ??
                          tDiag(
                            "integrity.subtitle",
                            "Photo failed specimen integrity screening before disease diagnosis."
                          )
                        : isCropMismatch
                        ? tDiag(
                            "mismatch.subtitle",
                            "The photographed leaf does not match the target crop selected in Step 1."
                          )
                        : (
                          <>
                            {tDiag("rx.mostLikelyCondition", "Most Likely Condition")}{" "}
                            &bull; {tDiag("rx.primaryDiagnosis", "Primary Diagnosis")}
                          </>
                        )}
                    </p>

                    <DialogTitle className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-normal text-ink leading-[1.18]">
                      {modalConditionTitle}
                    </DialogTitle>

                    {(showModalVernacular || (!isRejected && modalAdv.scientificName)) && (
                      <DialogDescription className="font-sans text-xs sm:text-sm text-ink/75 space-y-1 mt-0">
                        {showModalVernacular && (
                          <span>{modalAdv.vernacularName}</span>
                        )}
                        {showModalVernacular && !isRejected && modalAdv.scientificName && (
                          <span className="text-hairline mx-1.5">•</span>
                        )}
                        {!isRejected && modalAdv.scientificName && (
                          <span className="font-serif italic text-ink/80">
                            {modalAdv.scientificName}
                          </span>
                        )}
                      </DialogDescription>
                    )}
                  </div>

                  {/* Rejection Explanation & Diagnostic Rationale (for OOD / Integrity / Mismatch) */}
                  {isRejected ? (
                    <div
                      data-testid="history-rejection-rationale"
                      className={cn(
                        "overflow-hidden rounded-xs border bg-canvas-soft shadow-none",
                        isCropMismatch ? "border-accent-gold/50" : "border-error/40"
                      )}
                    >
                      <div
                        className={cn(
                          "h-[3px] w-full",
                          isCropMismatch ? "bg-accent-gold" : "bg-error"
                        )}
                        aria-hidden="true"
                      />
                      <div className="p-3.5 sm:p-4 space-y-2.5">
                        {integrityCopy ? (
                          <>
                            <p className="font-sans text-xs sm:text-sm font-semibold text-ink leading-relaxed flex items-start gap-2">
                              <ShieldAlert
                                className="h-4 w-4 text-error shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{integrityCopy.reason}</span>
                            </p>
                            <p className="font-sans text-xs sm:text-sm text-ink/85 leading-relaxed">
                              {integrityCopy.advice}
                            </p>
                          </>
                        ) : isIntegrityRejected ? (
                          <p className="font-sans text-xs sm:text-sm font-semibold text-ink leading-relaxed flex items-start gap-2">
                            <ShieldAlert
                              className="h-4 w-4 text-error shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              {tDiag(
                                "integrity.subtitle",
                                "Photo failed specimen integrity screening before disease diagnosis."
                              )}
                            </span>
                          </p>
                        ) : isCropMismatch ? (
                          <>
                            <p className="font-sans text-xs sm:text-sm font-semibold text-ink leading-relaxed flex items-start gap-2">
                              <AlertTriangle
                                className="h-4 w-4 text-ink shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>
                                {scan.detectedCrop
                                  ? formatCropMismatchExplanation(
                                      scan.cropContext || modalSanitizedScan.predictedCrop,
                                      scan.detectedCrop,
                                      diagnosticLanguage
                                    )
                                  : tDiag(
                                      "mismatch.subtitle",
                                      "The photographed leaf does not match the target crop selected in Step 1."
                                    )}
                              </span>
                            </p>
                            <p className="font-sans text-xs sm:text-sm text-ink/85 leading-relaxed">
                              {tDiag(
                                "mismatch.advice",
                                "To prevent misdiagnosis, switch to the detected crop or retake a photo of the intended plant."
                              )}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-sans text-xs sm:text-sm font-semibold text-ink leading-relaxed flex items-start gap-2">
                              <ShieldAlert
                                className="h-4 w-4 text-error shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>
                                {tDiag(
                                  "ood.reason",
                                  "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded."
                                )}
                              </span>
                            </p>
                            <p className="font-sans text-xs sm:text-sm text-ink/85 leading-relaxed">
                              {tDiag(
                                "ood.summaryAdvice",
                                "To prevent misdiagnosis and inappropriate chemical intervention, please consult the recapture quality checklist and photograph a clear single leaf blade in outdoor daylight."
                              )}
                            </p>
                          </>
                        )}

                        {trimmedRationale && (
                          <div className="pt-2 border-t border-hairline/70 space-y-1">
                            <span className="font-mono text-xs font-semibold text-ink/75 block">
                              {tDiag(
                                "history.verifierRationale",
                                "Cloud Verifier Rationale"
                              )}
                            </span>
                            <p className="font-sans text-xs sm:text-sm text-ink/80 leading-relaxed italic">
                              {trimmedRationale}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Specimen Leaf Assessment or Standard Provenance */}
                      {modalAdv.isSpecimen ? (
                        <div className="space-y-2 pt-1">
                          <p className="text-xs font-mono text-ink/75 font-semibold">
                            {modalAdv.provenanceLabel}
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            <div className="min-w-0 rounded-xs border border-hairline bg-canvas-soft p-2.5 space-y-0.5">
                              <span className="text-xs font-mono font-semibold text-ink/70 block">
                                {tDiag("rx.foliarSeverityLabel", "Foliar Severity")}
                              </span>
                              <span className="font-mono font-bold text-sm text-ink tabular-nums">
                                {modalAdv.foliarSeverityDisplay ?? "N/A"}
                              </span>
                            </div>
                            <div className="min-w-0 rounded-xs border border-hairline bg-canvas-soft p-2.5 space-y-0.5">
                              <span className="text-xs font-mono font-semibold text-ink/70 block">
                                {tDiag("rx.diseaseStageLabel", "Disease Stage")}
                              </span>
                              <span className="font-mono font-bold text-sm text-ink capitalize">
                                {modalAdv.diseaseStageDisplay || "N/A"}
                              </span>
                            </div>
                            {modalAdv.lesionDistribution && (
                              <div className="col-span-2 sm:col-span-1 min-w-0 rounded-xs border border-hairline bg-canvas-soft p-2.5 space-y-0.5">
                                <span className="text-xs font-mono font-semibold text-ink/70 block">
                                  {tDiag(
                                    "rx.lesionDistributionHeading",
                                    "Lesion Distribution"
                                  )}
                                </span>
                                <span className="font-sans text-xs text-ink break-words">
                                  {modalAdv.lesionDistribution}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs font-mono text-ink/75 font-semibold pt-1">
                          {modalAdv.provenanceLabel}
                        </p>
                      )}

                      {modalAdv.clinicalDescription && (
                        <div
                          className={cn(
                            "overflow-hidden rounded-xs border bg-canvas-soft shadow-none",
                            etiologyTheme.borderClass
                          )}
                        >
                          <div
                            className={cn("h-[2px] w-full", topBarClass)}
                            aria-hidden="true"
                          />
                          <div className="p-3.5 sm:p-4">
                            <p className="font-sans text-xs sm:text-sm text-ink/85 leading-relaxed max-w-[68ch]">
                              {modalAdv.clinicalDescription}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Left 5 Columns: Zoomable Leaf Photo + Calibrated Confidence Meter */}
                <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 space-y-4 min-w-0">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-ink/75 flex items-center gap-1.5">
                        <Maximize2
                          className="h-3.5 w-3.5 text-ink"
                          aria-hidden="true"
                        />
                        <span>
                          {tDiag("history.highResPreview", "Leaf Photo")}
                        </span>
                      </span>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onToggleZoom}
                        className="history-btn-step field-touch-target min-h-[48px] px-4 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-sans text-xs font-semibold gap-1.5 shadow-none"
                      >
                        {isZoomed ? (
                          <>
                            <ZoomOut className="h-4 w-4" aria-hidden="true" />
                            <span>{tDiag("history.zoomOut", "Fit 1x")}</span>
                          </>
                        ) : (
                          <>
                            <ZoomIn className="h-4 w-4" aria-hidden="true" />
                            <span>{tDiag("history.zoomIn", "Zoom 2x")}</span>
                          </>
                        )}
                      </Button>
                    </div>

                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-canvas-soft border border-hairline shadow-none">
                      {scan.imageUrl ? (
                        <div className="absolute inset-0 overflow-auto flex items-center justify-center p-2">
                          <img
                            src={scan.imageUrl}
                            alt={`${modalAdv.cropDisplay} — ${modalConditionTitle}`}
                            onClick={onToggleZoom}
                            className={cn(
                              "h-full w-full object-contain transition-transform duration-300",
                              isZoomed
                                ? "scale-150 sm:scale-[1.8] transform-gpu cursor-zoom-out"
                                : "scale-100 cursor-zoom-in"
                            )}
                          />
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-ink/30">
                          <Leaf
                            className="h-12 w-12 opacity-30"
                            aria-hidden="true"
                          />
                        </div>
                      )}

                      <div className="pointer-events-none absolute bottom-2.5 right-2.5">
                        <Badge
                          variant="secondary"
                          className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-xs px-2 py-0.5 shadow-none tabular-nums"
                        >
                          {isZoomed
                            ? tDiag("history.zoomBadge2x", "2x Zoom")
                            : tDiag("history.zoomBadge1x", "1x Fit")}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Calibrated Confidence Level Panel */}
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-4 space-y-2 shadow-none">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="font-mono text-ink/75 flex items-center gap-1.5">
                        <ShieldCheck
                          className="h-4 w-4 text-ink shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {tDiag("history.confidenceMeter", "Confidence Level")}
                        </span>
                      </span>
                      <div className="text-right">
                        <span className="font-sans text-sm font-bold text-ink">
                          {modalAdv.confidenceBandCopy.label}
                        </span>
                        <span className="font-mono text-xs text-ink/70 tabular-nums ml-2">
                          {formatPercent(modalAdv.confidence)}
                        </span>
                      </div>
                    </div>
                    <Progress
                      value={modalAdv.confidencePercent}
                      className="h-2 rounded-none bg-canvas-warm"
                    >
                      <Progress.Track className="h-full w-full bg-canvas-warm rounded-none">
                        <Progress.Range
                          className={cn(
                            "history-confidence-fill h-full rounded-none transition-all duration-500 ease-out",
                            meterClass
                          )}
                        />
                      </Progress.Track>
                    </Progress>
                    <p className="text-xs text-ink/80 font-sans">
                      {modalAdv.confidenceBandCopy.guidance}
                    </p>
                  </div>
                </div>
              </div>

              {!isRejected && (
                <>
                  {/* Botanical Physical Symptom Profile */}
                  <SymptomContrastMatrix advisory={modalAdv} />

                  {/* Suggested IPM Actions */}
                  <div className="space-y-3">
                    <h4 className="font-serif text-lg font-normal text-ink flex items-center gap-2">
                      <Leaf className="h-4 w-4 text-ink" aria-hidden="true" />
                      <span>
                        {tDiag(
                          "history.phasedIpmSummary",
                          "Suggested IPM Actions"
                        )}
                      </span>
                    </h4>

                    <PhasedRemediation advisory={modalAdv} />
                  </div>

                  {/* Sources & Review */}
                  <AdvisorySourcesSection advisory={modalAdv} />
                </>
              )}
            </div>

            {/* Pinned Bottom Action Footer */}
            <div className="shrink-0 border-t border-hairline bg-canvas-soft px-4 sm:px-7 lg:px-8 py-3 sm:py-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {!isRejected ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onOpenPrescription}
                  className="history-btn-step field-touch-target min-h-[48px] px-4 rounded-xs border border-ink bg-canvas text-ink hover:bg-canvas-tint font-sans text-xs font-semibold gap-2 shadow-none"
                >
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  <span>{tDiag("rx.title", "Diagnostic Summary Card")}</span>
                </Button>
              ) : (
                <div aria-hidden="true" />
              )}

              <div className="flex items-center justify-between sm:justify-end gap-2">
                {canStepScans && (
                  <div className="inline-flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      data-testid="history-modal-prev"
                      aria-label={tDiag("classes.prev", "Prev")}
                      onClick={() => {
                        const prev = getSteppedHistoryScan(
                          filteredScans,
                          scan,
                          -1
                        );
                        if (prev) onSelectScan(prev);
                      }}
                      className="history-btn-step field-touch-target min-h-[48px] min-w-[48px] h-12 w-12 rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-tint shadow-none"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      data-testid="history-modal-next"
                      aria-label={tDiag("classes.next", "Next")}
                      onClick={() => {
                        const next = getSteppedHistoryScan(
                          filteredScans,
                          scan,
                          1
                        );
                        if (next) onSelectScan(next);
                      }}
                      className="history-btn-step field-touch-target min-h-[48px] min-w-[48px] h-12 w-12 rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-tint shadow-none"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className={cn(
                    "history-btn-step field-touch-target min-h-[48px] px-6 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] text-white font-semibold text-xs shadow-none",
                    canStepScans ? "flex-1 sm:flex-initial" : "w-full sm:w-auto"
                  )}
                >
                  {tDiag("common.close", "Close")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}
