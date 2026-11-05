"use client";

import React from "react";
import { ShieldAlert, CheckCircle2, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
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
import { useLanguage } from "@/components/language-provider";

export interface OodRecaptureChecklistProps {
  className?: string;
}

export function OodRecaptureChecklist({ className }: OodRecaptureChecklistProps) {
  const { t } = useLanguage();

  return (
    <div className={`rounded-xs bg-canvas-soft p-4 border border-hairline space-y-2 ${className || ""}`}>
      <span className="text-xs font-bold uppercase tracking-wider text-ink block font-mono">
        {t("ood.checklistTitle", "Recapture Quality Checklist")}
      </span>
      <ul className="space-y-2 text-xs text-ink/90">
        <li className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
          <span>
            {t(
              "ood.checkSingleLeaf",
              "Single leaf blade centered within the elliptical reticle"
            )}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
          <span>
            {t(
              "ood.checkNoFruit",
              "Excludes fruits, blossoms, stems, and background soil"
            )}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
          <span>
            {t(
              "ood.checkLighting",
              "Natural outdoor daylight without harsh glare or shadow"
            )}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
          <span>
            {t(
              "ood.checkDistance",
              "Optimal camera distance (15–30 cm) with sharp lesion focus"
            )}
          </span>
        </li>
      </ul>
    </div>
  );
}

export interface OodAlertCardProps {
  confidence?: number;
  onOpenChecklist: () => void;
  onRetake: () => void;
}

export function OodAlertCard({
  onOpenChecklist,
  onRetake,
}: OodAlertCardProps) {
  const { t } = useLanguage();

  return (
    <Card className="border border-field-border bg-canvas-warm text-ink rounded-md shadow-none">
      <CardHeader className="p-6">
        <div className="flex items-center gap-2 text-ink">
          <ShieldAlert className="h-6 w-6 text-error" />
          <CardTitle className="text-lg font-bold font-sans">
            {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-ink/80 pt-1">
          {t(
            "ood.subtitle",
            "The image does not match target crop foliage or falls below the acceptance threshold."
          )}{" "}
          &bull;{" "}
          <span className="font-semibold text-ink">
            {t("ood.matchQuality", "Foliage Pattern Unrecognized / Low Match Quality")}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0 space-y-2">
        <p className="text-xs text-ink/90 leading-relaxed">
          {t(
            "ood.summaryAdvice",
            "To prevent misdiagnosis and inappropriate chemical intervention, please consult the recapture quality checklist and photograph a clear single leaf blade in outdoor daylight."
          )}
        </p>
      </CardContent>
      <CardFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-2">
        <Button
          onClick={onOpenChecklist}
          variant="outline"
          className="w-full sm:w-1/2 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
        >
          <Info className="h-4 w-4 mr-1.5" />
          Inspect Recapture Checklist
        </Button>
        <Button
          onClick={onRetake}
          className="w-full sm:w-1/2 gap-2 bg-primary hover:bg-primary-pressed text-on-primary rounded-xs field-touch-target min-h-[48px] shadow-none"
        >
          <RefreshCw className="h-4 w-4" />
          {t("ood.recapture", "Retake Photo")}
        </Button>
      </CardFooter>
    </Card>
  );
}

export interface OodWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confidence?: number;
  onRetake: () => void;
}

export function OodWarningDialog({
  open,
  onOpenChange,
  confidence,
  onRetake,
}: OodWarningDialogProps) {
  const { t } = useLanguage();

  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
    >
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent
            data-testid="ood-warning-dialog"
            className="border border-hairline bg-canvas p-6 shadow-none max-w-md w-full rounded-md text-ink"
          >
            <div className="flex items-center gap-3 text-error mb-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xs bg-canvas-soft border border-hairline">
                <ShieldAlert className="h-6 w-6 text-error" />
              </span>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold text-ink font-sans">
                  {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                </DialogTitle>
                <p className="text-xs text-ink/70 font-mono">
                  {confidence !== undefined
                    ? `Confidence: ${(confidence * 100).toFixed(1)}%`
                    : "Low Confidence"}
                </p>
              </div>
            </div>

            <DialogDescription className="text-xs text-ink/80 leading-relaxed mb-4">
              {t(
                "ood.reason",
                "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded."
              )}
            </DialogDescription>

            {/* Structured Recapture Checklist */}
            <OodRecaptureChecklist className="mb-6" />

            {/* Dialog Footer Actions */}
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-1/2 field-touch-target min-h-[48px] rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
              >
                {t("ood.closeDialog", "Dismiss & Review")}
              </Button>
              <Button
                type="button"
                onClick={onRetake}
                className="w-full sm:w-1/2 gap-2 bg-primary text-on-primary hover:bg-primary-pressed field-touch-target min-h-[48px] font-bold rounded-xs shadow-none"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t("ood.recapture", "Retake Photo")}</span>
              </Button>
            </div>

            <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px]" />
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}

export default OodWarningDialog;
