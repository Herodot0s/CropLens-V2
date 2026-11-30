"use client";

import React from "react";
import { ShieldAlert, CheckCircle2, RefreshCw, Info, AlertTriangle, ArrowLeftRight } from "lucide-react";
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
import {
  formatCropMismatchExplanation,
  formatSwitchAndDiagnoseButton,
  getSpecimenIntegrityCopy,
  type SpecimenIntegrityCopy,
} from "@/lib/i18n";

const FOOTER_ACTION_LAYOUT =
  "w-full sm:flex-1 sm:w-auto h-auto py-2.5 px-4 whitespace-normal text-center leading-snug";

interface SpecimenIntegrityNoticeProps {
  integrityCopy: SpecimenIntegrityCopy;
  diagnosticRationale?: string | null;
  variant: "card" | "dialog";
}

function SpecimenIntegrityDetails({
  integrityCopy,
  diagnosticRationale,
  asDialogDescription = false,
}: {
  integrityCopy: SpecimenIntegrityCopy;
  diagnosticRationale?: string | null;
  asDialogDescription?: boolean;
}) {
  const trimmedRationale = diagnosticRationale?.trim();
  const ReasonTag = asDialogDescription ? DialogDescription : "p";

  return (
    <div className="space-y-2">
      <ReasonTag className="text-xs text-ink font-semibold leading-relaxed">
        {integrityCopy.reason}
      </ReasonTag>
      <p
        className={
          asDialogDescription
            ? "text-xs text-ink/85 leading-relaxed"
            : "text-xs text-ink/90 leading-relaxed"
        }
      >
        {integrityCopy.advice}
      </p>
      {trimmedRationale && (
        <p className="text-xs text-ink/70 italic leading-relaxed">
          {trimmedRationale}
        </p>
      )}
    </div>
  );
}

function SpecimenIntegrityNotice({
  integrityCopy,
  diagnosticRationale,
  variant,
}: SpecimenIntegrityNoticeProps) {
  const isCard = variant === "card";
  const TitleTag = isCard ? CardTitle : DialogTitle;

  const headerContent = (
    <>
      <div className="flex items-center gap-2.5 text-ink">
        <span
          className={
            isCard
              ? "inline-flex items-center justify-center shrink-0"
              : "flex h-10 w-10 items-center justify-center rounded-xs bg-canvas-soft border border-hairline shrink-0"
          }
        >
          <ShieldAlert className="h-6 w-6 text-error shrink-0" />
        </span>
        <div>
          <TitleTag
            className={
              isCard
                ? "text-lg font-bold font-sans"
                : "text-base sm:text-lg font-bold text-ink font-sans"
            }
          >
            {integrityCopy.title}
          </TitleTag>
          {!isCard && (
            <p className="text-xs text-ink/70 font-mono">
              {integrityCopy.statusLabel}
            </p>
          )}
        </div>
      </div>
      {isCard && (
        <CardDescription className="text-xs text-ink/80 pt-1">
          {integrityCopy.subtitle}{" "}
          &bull;{" "}
          <span className="font-semibold text-ink">
            {integrityCopy.badge}
          </span>
        </CardDescription>
      )}
    </>
  );

  if (isCard) {
    return (
      <>
        <CardHeader className="p-6">{headerContent}</CardHeader>
        <CardContent className="p-6 pt-0">
          <SpecimenIntegrityDetails
            integrityCopy={integrityCopy}
            diagnosticRationale={diagnosticRationale}
          />
        </CardContent>
      </>
    );
  }

  return (
    <div className="space-y-3 mb-3">
      {headerContent}
      <SpecimenIntegrityDetails
        integrityCopy={integrityCopy}
        diagnosticRationale={diagnosticRationale}
        asDialogDescription
      />
    </div>
  );
}

export interface OodRecaptureChecklistProps {
  className?: string;
}

export function OodRecaptureChecklist({ className }: OodRecaptureChecklistProps) {
  const { t: tShell, tDiagnostic } = useLanguage();
  const t = tDiagnostic ?? tShell;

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
              "ood.checkUnedited",
              "Original, unedited single-leaf photo (no collages, drawn markers, or screenshots)"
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

export interface CropMismatchAlertCardProps {
  selectedCrop: string;
  detectedCrop: string;
  onSwitchAndDiagnose: () => void;
  onRetake: () => void;
  confidence?: number;
  className?: string;
}

export function CropMismatchAlertCard({
  selectedCrop,
  detectedCrop,
  onSwitchAndDiagnose,
  onRetake,
  confidence,
  className,
}: CropMismatchAlertCardProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  const explanation = formatCropMismatchExplanation(selectedCrop, detectedCrop, diagnosticLanguage);
  const switchLabel = formatSwitchAndDiagnoseButton(detectedCrop, diagnosticLanguage);

  return (
    <Card
      data-testid="crop-mismatch-alert"
      className={`border border-amber-600/40 bg-canvas-warm text-ink rounded-md shadow-none ${className || ""}`}
    >
      <CardHeader className="p-6">
        <div className="flex items-center gap-2 text-ink">
          <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" />
          <CardTitle className="text-lg font-bold font-sans">
            {t("mismatch.title", "Crop Mismatch Detected")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-ink/80 pt-1">
          {t("mismatch.subtitle", "The photographed leaf does not match the target crop selected in Step 1.")}
          {confidence !== undefined && (
            <>
              {" "}&bull;{" "}
              <span className="font-semibold text-ink font-mono">
                {t("mismatch.matchPct", "{pct}% match").replace(
                  "{pct}",
                  (confidence * 100).toFixed(1)
                )}
              </span>
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0 space-y-2">
        <p className="text-xs text-ink font-semibold leading-relaxed">
          {explanation}
        </p>
        <p className="text-xs text-ink/80 leading-relaxed">
          {t(
            "mismatch.advice",
            "To prevent misdiagnosis, switch to the detected crop or retake a photo of the intended plant."
          )}
        </p>
      </CardContent>
      <CardFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-2">
        <Button
          onClick={() => onSwitchAndDiagnose()}
          data-testid="switch-and-diagnose-btn"
          className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs field-touch-target min-h-[48px] shadow-none font-bold`}
        >
          <ArrowLeftRight className="h-4 w-4 shrink-0" />
          <span>{switchLabel}</span>
        </Button>
        <Button
          onClick={onRetake}
          variant="outline"
          data-testid="mismatch-retake-btn"
          className={`${FOOTER_ACTION_LAYOUT} gap-2 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
        >
          <RefreshCw className="h-4 w-4 shrink-0" />
          <span>{t("mismatch.retake", "Retake Photo")}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}

export interface OodAlertCardProps {
  confidence?: number;
  onOpenChecklist?: () => void;
  onRetake: () => void;
  isMismatch?: boolean;
  selectedCrop?: string | null;
  detectedCrop?: string | null;
  onSwitchAndDiagnose?: () => void;
  rejectionReason?: string | null;
  diagnosticRationale?: string | null;
}

export function OodAlertCard({
  confidence,
  onOpenChecklist,
  onRetake,
  isMismatch = false,
  selectedCrop,
  detectedCrop,
  onSwitchAndDiagnose,
  rejectionReason,
  diagnosticRationale,
}: OodAlertCardProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  if (isMismatch) {
    return (
      <CropMismatchAlertCard
        selectedCrop={selectedCrop || "Unknown"}
        detectedCrop={detectedCrop || "Unknown"}
        onSwitchAndDiagnose={onSwitchAndDiagnose || (() => {})}
        onRetake={onRetake}
        confidence={confidence}
      />
    );
  }

  const integrityCopy = getSpecimenIntegrityCopy(rejectionReason, diagnosticLanguage);
  if (integrityCopy) {
    return (
      <Card
        data-testid="integrity-rejection-alert"
        data-rejection-reason={integrityCopy.reasonCode}
        className="border border-field-border bg-canvas-warm text-ink rounded-md shadow-none"
      >
        <SpecimenIntegrityNotice
          integrityCopy={integrityCopy}
          diagnosticRationale={diagnosticRationale}
          variant="card"
        />
        <CardFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-2">
          <Button
            onClick={onOpenChecklist}
            variant="outline"
            className={`${FOOTER_ACTION_LAYOUT} gap-1.5 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
          >
            <Info className="h-4 w-4 shrink-0" />
            <span>{t("ood.inspectChecklist", "Inspect Recapture Checklist")}</span>
          </Button>
          <Button
            onClick={onRetake}
            className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs field-touch-target min-h-[48px] shadow-none`}
          >
            <RefreshCw className="h-4 w-4 shrink-0" />
            <span>{t("ood.recapture", "Retake Photo")}</span>
          </Button>
        </CardFooter>
      </Card>
    );
  }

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
          className={`${FOOTER_ACTION_LAYOUT} gap-1.5 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>{t("ood.inspectChecklist", "Inspect Recapture Checklist")}</span>
        </Button>
        <Button
          onClick={onRetake}
          className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs field-touch-target min-h-[48px] shadow-none`}
        >
          <RefreshCw className="h-4 w-4 shrink-0" />
          <span>{t("ood.recapture", "Retake Photo")}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}

export interface OodWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confidence?: number;
  verifierUsed?: boolean;
  onRetake: () => void;
  isMismatch?: boolean;
  selectedCrop?: string | null;
  detectedCrop?: string | null;
  onSwitchAndDiagnose?: () => void;
  rejectionReason?: string | null;
  diagnosticRationale?: string | null;
}

function formatConfidenceSubtitle(
  t: (key: string, fallback?: string) => string,
  confidence: number | undefined,
  emptyKey: string,
  emptyFallback: string,
  useNonLeafConfirmed: boolean = false
): string {
  if (confidence !== undefined) {
    const template = useNonLeafConfirmed
      ? t("ood.nonLeafConfirmedTemplate", "Non-Leaf Confirmed: {pct}%")
      : t("ood.confidenceTemplate", "Confidence: {pct}%");
    return template.replace("{pct}", (confidence * 100).toFixed(1));
  }
  return t(emptyKey, emptyFallback);
}

export function OodWarningDialog({
  open,
  onOpenChange,
  confidence,
  verifierUsed = false,
  onRetake,
  isMismatch = false,
  selectedCrop,
  detectedCrop,
  onSwitchAndDiagnose,
  rejectionReason,
  diagnosticRationale,
}: OodWarningDialogProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;

  const explanation = isMismatch && selectedCrop && detectedCrop
    ? formatCropMismatchExplanation(selectedCrop, detectedCrop, diagnosticLanguage)
    : "";
  const switchLabel = isMismatch && detectedCrop
    ? formatSwitchAndDiagnoseButton(detectedCrop, diagnosticLanguage)
    : "";
  const integrityCopy = !isMismatch
    ? getSpecimenIntegrityCopy(rejectionReason, diagnosticLanguage)
    : null;

  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
    >
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent
            data-testid={
              isMismatch
                ? "crop-mismatch-dialog"
                : integrityCopy
                ? "integrity-warning-dialog"
                : "ood-warning-dialog"
            }
            data-rejection-reason={integrityCopy ? integrityCopy.reasonCode : undefined}
            className="border border-hairline bg-canvas p-6 shadow-none max-w-lg w-full rounded-md text-ink"
          >
            {isMismatch ? (
              <>
                <div className="flex items-center gap-3 text-amber-600 mb-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xs bg-canvas-soft border border-hairline">
                    <AlertTriangle className="h-6 w-6 text-amber-600" />
                  </span>
                  <div>
                    <DialogTitle className="text-base sm:text-lg font-bold text-ink font-sans">
                      {t("mismatch.title", "Crop Mismatch Detected")}
                    </DialogTitle>
                    <p className="text-xs text-ink/70 font-mono">
                      {formatConfidenceSubtitle(
                        t,
                        confidence,
                        "mismatch.taxonomicConflict",
                        "Taxonomic Conflict"
                      )}
                    </p>
                  </div>
                </div>

                <DialogDescription className="text-xs text-ink/80 leading-relaxed mb-3">
                  {t(
                    "mismatch.subtitle",
                    "The photographed leaf does not match the target crop selected in Step 1."
                  )}
                </DialogDescription>

                <div className="rounded-xs bg-canvas-soft p-4 border border-amber-600/30 space-y-2 mb-6">
                  <p className="text-xs text-ink font-semibold leading-relaxed">
                    {explanation}
                  </p>
                  <p className="text-xs text-ink/80 leading-relaxed">
                    {t(
                      "mismatch.advice",
                      "To prevent misdiagnosis, switch to the detected crop or retake a photo of the intended plant."
                    )}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {onSwitchAndDiagnose && (
                    <Button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onSwitchAndDiagnose();
                      }}
                      className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white field-touch-target min-h-[48px] font-bold rounded-xs shadow-none`}
                    >
                      <ArrowLeftRight className="h-4 w-4 shrink-0" />
                      <span>{switchLabel}</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onRetake}
                    className={`${FOOTER_ACTION_LAYOUT} gap-2 field-touch-target min-h-[48px] rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
                  >
                    <RefreshCw className="h-4 w-4 shrink-0" />
                    <span>{t("mismatch.retake", "Retake Photo")}</span>
                  </Button>
                </div>
              </>
            ) : integrityCopy ? (
              <>
                <SpecimenIntegrityNotice
                  integrityCopy={integrityCopy}
                  diagnosticRationale={diagnosticRationale}
                  variant="dialog"
                />

                {/* Structured Recapture Checklist */}
                <OodRecaptureChecklist className="mb-6" />

                {/* Dialog Footer Actions */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className={`${FOOTER_ACTION_LAYOUT} field-touch-target min-h-[48px] rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
                  >
                    {t("ood.closeDialog", "Dismiss & Review")}
                  </Button>
                  <Button
                    type="button"
                    onClick={onRetake}
                    className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white field-touch-target min-h-[48px] font-bold rounded-xs shadow-none`}
                  >
                    <RefreshCw className="h-4 w-4 shrink-0" />
                    <span>{t("ood.recapture", "Retake Photo")}</span>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 text-error mb-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xs bg-canvas-soft border border-hairline">
                    <ShieldAlert className="h-6 w-6 text-error" />
                  </span>
                  <div>
                    <DialogTitle className="text-base sm:text-lg font-bold text-ink font-sans">
                      {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                    </DialogTitle>
                    <p className="text-xs text-ink/70 font-mono">
                      {formatConfidenceSubtitle(
                        t,
                        confidence,
                        "ood.lowConfidence",
                        "Low Confidence",
                        verifierUsed
                      )}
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
                    className={`${FOOTER_ACTION_LAYOUT} field-touch-target min-h-[48px] rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none`}
                  >
                    {t("ood.closeDialog", "Dismiss & Review")}
                  </Button>
                  <Button
                    type="button"
                    onClick={onRetake}
                    className={`${FOOTER_ACTION_LAYOUT} gap-2 bg-[#2a2e2a] hover:bg-[#3e443e] text-white field-touch-target min-h-[48px] font-bold rounded-xs shadow-none`}
                  >
                    <RefreshCw className="h-4 w-4 shrink-0" />
                    <span>{t("ood.recapture", "Retake Photo")}</span>
                  </Button>
                </div>
              </>
            )}

            <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px]" />
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}

export default OodWarningDialog;
