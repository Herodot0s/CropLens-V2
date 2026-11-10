"use client";

import React from "react";
import { Camera, FileCheck2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { PhasedRemediation } from "@/components/phased-remediation";
import { useLanguage } from "@/components/language-provider";
import { getVernacularTitle, getCropDisplayName } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
import { resolveActiveAdvisory } from "@/lib/advisory";
import type { DiagnosisResultData } from "./DiagnosisWorkstation";

export interface MobileOutcomesSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: DiagnosisResultData;
  candidates: any[];
  onOpenPrescription: () => void;
  onResetScan: () => void;
}

export function MobileOutcomesSheet({
  open,
  onOpenChange,
  result,
  candidates,
  onOpenPrescription,
  onResetScan,
}: MobileOutcomesSheetProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  const {
    advisorySource,
    isSpecimen,
    isStandard,
    isPending,
    specimenAdvisory,
    standardAdvisory,
    activeLangBlock,
    foliarSeverityPct,
    diseaseStage,
    prioritisedTier,
  } = resolveActiveAdvisory(result, diagnosticLanguage);

  const diseaseStageDisplay =
    diseaseStage === "early"
      ? t("rx.stageEarly", "Early")
      : diseaseStage === "mid"
      ? t("rx.stageMid", "Mid")
      : diseaseStage === "late"
      ? t("rx.stageLate", "Late")
      : diseaseStage;

  const cropDisplay = getCropDisplayName(
    result.crop,
    diagnosticLanguage,
    standardAdvisory?.crop_fil
  );

  const conditionTitle =
    (activeLangBlock && "title" in activeLangBlock ? activeLangBlock.title : null) ||
    (standardAdvisory && (diagnosticLanguage === "fil" ? standardAdvisory.fil.title : standardAdvisory.en.title)) ||
    getVernacularTitle(result.condition, diagnosticLanguage);

  return (
    <>
      {/* Mobile Quick Trigger Bar for Bottom Sheet (<lg) */}
      <div className="lg:hidden flex items-center justify-between gap-3 p-3 bg-canvas-soft border border-hairline rounded-md shadow-none">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="text-xs border-hairline bg-canvas text-ink rounded-xs font-mono"
          >
            {cropDisplay}
          </Badge>
          <span className="text-xs font-bold truncate max-w-[140px] text-ink">
            {conditionTitle}
          </span>
        </div>
        <Button
          size="sm"
          onClick={() => onOpenChange(true)}
          data-testid="open-mobile-sheet-trigger"
          className="open-mobile-sheet-trigger field-touch-target min-h-[48px] gap-1.5 text-xs font-bold shrink-0 bg-action-charcoal hover:bg-action-charcoal-pressed text-on-primary rounded-xs shadow-none"
        >
          <FileCheck2 className="h-4 w-4" />
          <span>{t("dock.viewOutcomes", "View Diagnostic Outcomes")}</span>
        </Button>
      </div>

      {/* Mobile PWA Ark UI Fluid Bottom Sheet for Diagnostic Outcomes (<768px) */}
      <DialogRoot
        open={open}
        onOpenChange={(details) => onOpenChange(details.open)}
      >
        <Portal>
          <DialogBackdrop />
          <DialogPositioner variant="bottom-sheet">
            <DialogContent
              variant="bottom-sheet"
              data-testid="mobile-bottom-sheet"
              className="space-y-6 max-h-[88vh] overflow-y-auto border border-hairline bg-canvas shadow-none rounded-t-md p-6 text-ink"
            >
              {/* Pull handle bar */}
              <div className="mx-auto w-12 h-1 rounded-none bg-divider mb-2" />
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <DialogTitle className="text-lg font-bold text-ink font-sans">
                      {t("dock.mobileSheetTitle", "Diagnostic Outcomes & IPM Guidance")}
                    </DialogTitle>
                    {isStandard && (
                      <Badge
                        variant="outline"
                        data-testid="standard-advisory-badge"
                        className="text-[10px] font-mono font-bold border-hairline bg-canvas text-ink"
                      >
                        {t("rx.standardAdvisory", "Standard advisory")}
                      </Badge>
                    )}
                    {isPending && (
                      <Badge
                        variant="outline"
                        data-testid="advisory-loading-skeleton"
                        className="text-[10px] font-mono font-medium border-accent-gold/40 bg-accent-gold/20 text-accent-gold-soft animate-pulse"
                      >
                        {t("rx.advisoryGenerating", "Advisory Generating...")}
                      </Badge>
                    )}
                  </div>
                  <DialogDescription className="text-xs text-ink/70">
                    {cropDisplay} &bull;{" "}
                    {conditionTitle} (
                    {formatPercent(result.confidence)})
                  </DialogDescription>
                  {isSpecimen && specimenAdvisory && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <div
                        data-testid="foliar-severity"
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-canvas-soft border border-hairline text-xs font-mono"
                      >
                        <span className="font-bold text-ink/70">{t("rx.severityLabel", "Severity:")}</span>
                        <span className="font-extrabold text-ink">
                          {foliarSeverityPct}{t("rx.leafBladeAffected", "% of leaf blade affected")}
                        </span>
                      </div>
                      <div
                        data-testid="disease-stage"
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-canvas-soft border border-hairline text-xs font-mono capitalize"
                      >
                        <span className="font-bold text-ink/70">{t("rx.stageLabel", "Stage:")}</span>
                        <span className="font-extrabold text-ink">
                          {diseaseStageDisplay}
                        </span>
                      </div>
                      {activeLangBlock && "lesion_distribution" in activeLangBlock && activeLangBlock.lesion_distribution && (
                        <div
                          data-testid="lesion-distribution"
                          className="w-full text-[11px] text-ink/80 italic pt-0.5"
                        >
                          <span className="font-semibold text-ink">{t("rx.lesionDistributionLabel", "Lesion distribution:")} </span>
                          {activeLangBlock.lesion_distribution}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px] flex items-center justify-center">
                  <X className="h-5 w-5" />
                </DialogCloseTrigger>
              </div>

              <div className="space-y-6">
                <SymptomContrastMatrix
                  candidates={candidates}
                  primaryCondition={result.condition}
                  crop={result.crop}
                  symptomProfile={activeLangBlock?.symptom_profile as Record<string, string> | undefined}
                  advisorySource={advisorySource}
                />

                <div className="border border-hairline rounded-md p-4 bg-canvas-soft shadow-none">
                  <PhasedRemediation
                    remediation={result.remediation}
                    condition={result.condition}
                    crop={result.crop}
                    advisoryRemediation={activeLangBlock?.remediation}
                    prioritisedTier={prioritisedTier}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => {
                    onOpenChange(false);
                    onOpenPrescription();
                  }}
                  className="flex-1 field-touch-target min-h-[48px] gap-2 bg-action-charcoal hover:bg-action-charcoal-pressed text-on-primary font-bold rounded-xs shadow-none"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>{t("rx.title", "Prescription Card")}</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onResetScan();
                  }}
                  className="flex-1 field-touch-target min-h-[48px] gap-2 border border-hairline bg-canvas text-ink hover:bg-canvas-soft rounded-xs shadow-none"
                >
                  <Camera className="h-4 w-4" />
                  <span>Scan Another Leaf</span>
                </Button>
              </div>
            </DialogContent>
          </DialogPositioner>
        </Portal>
      </DialogRoot>
    </>
  );
}

export default MobileOutcomesSheet;
