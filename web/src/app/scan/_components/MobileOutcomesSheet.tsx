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
import { getVernacularTitle } from "@/lib/i18n";
import { formatPercent } from "@/lib/utils";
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
  const { t, diagnosticLanguage } = useLanguage();

  const cropDisplay =
    diagnosticLanguage === "fil" && result.standard_advisory?.crop_fil
      ? result.standard_advisory.crop_fil
      : (diagnosticLanguage === "fil" && result.crop.toLowerCase() === "tomato" ? "Kamatis" :
         diagnosticLanguage === "fil" && result.crop.toLowerCase() === "eggplant" ? "Talong" :
         result.crop);

  const conditionTitle =
    result.standard_advisory
      ? (diagnosticLanguage === "fil" ? result.standard_advisory.fil.title : result.standard_advisory.en.title)
      : getVernacularTitle(result.condition, diagnosticLanguage);

  const rawDiagnoses = result.top_diagnoses || result.topDiagnoses || [];
  const differentialCandidates = rawDiagnoses.filter(
    (c: any) => c.condition.toLowerCase() !== result.condition.toLowerCase()
  );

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
          className="open-mobile-sheet-trigger field-touch-target min-h-[48px] gap-1.5 text-xs font-bold shrink-0 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs shadow-none"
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
                <div>
                  <DialogTitle className="text-lg font-bold text-ink font-sans">
                    {t("dock.mobileSheetTitle", "Diagnostic Outcomes & IPM Guidance")}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-ink/70">
                    {cropDisplay} &bull;{" "}
                    {conditionTitle} (
                    {formatPercent(result.confidence)})
                  </DialogDescription>
                </div>
                <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px] flex items-center justify-center">
                  <X className="h-5 w-5" />
                </DialogCloseTrigger>
              </div>

              <div className="space-y-6">
                {/* Differential Candidates for Mobile */}
                {differentialCandidates.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-ink/70">
                      Differential Candidates
                    </h4>
                    <div className="space-y-2">
                      {differentialCandidates.map((candidate: any, idx: number) => (
                        <div
                          key={`mobile-cand-${idx}`}
                          className="product-card bg-canvas-soft border border-hairline rounded-xs p-3 text-ink flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-bold text-ink">{candidate.condition}</div>
                            {candidate.vernacular_name && (
                              <div className="text-[11px] text-ink/70 italic">
                                {candidate.vernacular_name}
                              </div>
                            )}
                          </div>
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono border-hairline bg-canvas text-ink"
                          >
                            {formatPercent(candidate.confidence)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <SymptomContrastMatrix
                  candidates={candidates}
                  primaryCondition={result.condition}
                  crop={result.crop}
                />

                <div className="border border-hairline rounded-md p-4 bg-canvas-soft shadow-none">
                  <PhasedRemediation
                    remediation={result.remediation}
                    condition={result.condition}
                    crop={result.crop}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => {
                    onOpenChange(false);
                    onOpenPrescription();
                  }}
                  className="flex-1 field-touch-target min-h-[48px] gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white font-bold rounded-xs shadow-none"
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
