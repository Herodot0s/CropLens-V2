"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { resolveActiveAdvisory } from "@/lib/advisory";
import { formatCropMismatchExplanation, type Language } from "@/lib/i18n";
import { cn, formatDate, formatPercent } from "@/lib/utils";
import {
  AlertTriangle,
  Archive,
  ChevronRight,
  ExternalLink,
  Leaf,
  Maximize2,
  ShieldAlert,
} from "lucide-react";
import {
  ETIOLOGY_THEME,
  getConfidenceIndicatorClass,
  getCropTheme,
  resolveHistoryGuardrailMeta,
  shouldShowVernacularSubtitle,
  withSanitizedCrop,
  type ScanRecord,
} from "./types";

export interface HistoryRecordCardProps {
  scan: ScanRecord;
  diagnosticLanguage: Language;
  tDiag: (key: string, defaultValue?: string) => string;
  deletingId: string | null;
  onInspect: (scan: ScanRecord) => void;
  onDelete: (scanId: string) => void;
}

/**
 * Herbarium Specimen Plate card for saved diagnostic scan records on `/history`.
 * Renders a compact horizontal touch row on mobile (<640px) and an archival
 * 4:3 specimen plate on tablet/desktop (sm:+).
 */
export function HistoryRecordCard({
  scan,
  diagnosticLanguage,
  tDiag,
  deletingId,
  onInspect,
  onDelete,
}: HistoryRecordCardProps) {
  const sanitizedScan = withSanitizedCrop(scan);
  const adv = resolveActiveAdvisory(sanitizedScan, diagnosticLanguage);
  const { isIntegrityRejected, isCropMismatch, integrityCopy } =
    resolveHistoryGuardrailMeta(scan, diagnosticLanguage);
  const isRejected = isIntegrityRejected || isCropMismatch || scan.isOod;
  const trimmedRationale = scan.diagnosticRationale?.trim() || "";
  const displayTitle = isIntegrityRejected
    ? integrityCopy?.title ??
      tDiag("integrity.statusLabel", "Specimen Integrity Rejected")
    : isCropMismatch
    ? tDiag("mismatch.title", "Crop Mismatch Detected")
    : adv.conditionTitle;
  const rejectionBadge = isIntegrityRejected
    ? {
        testId: "history-integrity-badge",
        label:
          integrityCopy?.badge ??
          tDiag("integrity.statusLabel", "Specimen Integrity Rejected"),
        variant: "destructive" as const,
        className:
          "bg-canvas text-error border border-error/40 rounded-xs font-mono text-xs shadow-none inline-flex items-center gap-1",
        Icon: ShieldAlert,
      }
    : isCropMismatch
    ? {
        testId: "history-mismatch-badge",
        label: tDiag("mismatch.title", "Crop Mismatch Detected"),
        variant: "outline" as const,
        className:
          "border-accent-gold/50 bg-accent-gold/10 text-ink rounded-xs font-mono text-xs shadow-none inline-flex items-center gap-1",
        Icon: AlertTriangle,
      }
    : scan.isOod
    ? {
        testId: "history-ood-badge",
        label: tDiag("history.oodBadge", "Out-of-Distribution"),
        variant: "destructive" as const,
        className:
          "bg-canvas text-error border border-error/40 rounded-xs font-mono text-xs shadow-none inline-flex items-center gap-1",
        Icon: ShieldAlert,
      }
    : null;
  const rejectionSummary = !isRejected
    ? ""
    : trimmedRationale ||
      (isIntegrityRejected
        ? integrityCopy?.reason ??
          tDiag(
            "integrity.subtitle",
            "Photo failed specimen integrity screening before disease diagnosis."
          )
        : isCropMismatch
        ? scan.detectedCrop
          ? formatCropMismatchExplanation(
              scan.cropContext || sanitizedScan.predictedCrop,
              scan.detectedCrop,
              diagnosticLanguage
            )
          : tDiag(
              "mismatch.subtitle",
              "The photographed leaf does not match the target crop selected in Step 1."
            )
        : tDiag(
            "ood.reason",
            "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded."
          ));
  const cropTheme = getCropTheme(sanitizedScan.predictedCrop);
  const etiologyTheme =
    ETIOLOGY_THEME[adv.etiologyCategory] ?? ETIOLOGY_THEME.Healthy;
  const topBarClass = isCropMismatch
    ? "bg-accent-gold"
    : isRejected
    ? "bg-error"
    : etiologyTheme.accentBarClass;
  const meterClass = getConfidenceIndicatorClass(
    adv.confidenceBand,
    adv.isHealthy,
    isRejected
  );
  const showVernacular =
    !isIntegrityRejected &&
    !isCropMismatch &&
    shouldShowVernacularSubtitle(
      adv.vernacularName,
      displayTitle,
      diagnosticLanguage,
      Boolean(adv.displayTitle)
    );
  const detailsLabel = `${displayTitle} — ${tDiag("history.details", "Details")}`;
  const deleteLabel = tDiag("history.delete", "Archive Scan");

  return (
    <article
      data-testid={`history-record-${scan.id}`}
      className="history-plate-card group relative flex flex-col justify-between overflow-hidden rounded-md border border-hairline bg-canvas shadow-none"
    >
      {/* 2px Semantic Etiology Top Hairline */}
      <div
        className={cn("h-[2px] w-full shrink-0", topBarClass)}
        aria-hidden="true"
      />

      {/* Compact Mobile Horizontal Touch Row (<640px) */}
      <div className="flex sm:hidden items-center gap-3 p-3 min-h-[76px]">
        <button
          type="button"
          onClick={() => onInspect(scan)}
          aria-label={detailsLabel}
          className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs"
        >
          <div className="h-[72px] w-[72px] shrink-0 rounded-xs overflow-hidden bg-canvas-warm border border-hairline">
            {scan.imageUrl ? (
              <img
                src={scan.imageUrl}
                alt={`${adv.cropDisplay} — ${displayTitle}`}
                width={72}
                height={72}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-ink/30">
                <Leaf className="h-6 w-6 opacity-40" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-serif text-base font-normal text-ink leading-snug line-clamp-1">
              {displayTitle}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="secondary"
                className={cn(
                  "rounded-xs font-mono text-xs px-1.5 py-0.5 shadow-none inline-flex items-center gap-1 border",
                  cropTheme.bgClass,
                  cropTheme.inkClass,
                  cropTheme.borderClass
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full shrink-0",
                    cropTheme.dotClass
                  )}
                  aria-hidden="true"
                />
                <span>{adv.cropDisplay}</span>
              </Badge>
              {rejectionBadge ? (
                <Badge
                  variant={rejectionBadge.variant}
                  className={cn(rejectionBadge.className, "px-1.5 py-0.5 max-w-full")}
                >
                  <rejectionBadge.Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{rejectionBadge.label}</span>
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-canvas-soft text-ink border border-hairline rounded-xs font-sans text-xs font-medium px-1.5 py-0.5 shadow-none"
                >
                  {adv.confidenceBandCopy.label}
                </Badge>
              )}
            </div>
            {isRejected && rejectionSummary && (
              <p className="font-sans text-xs text-ink/75 leading-snug line-clamp-2">
                {rejectionSummary}
              </p>
            )}
            <p className="font-mono text-xs text-ink/70 truncate">
              {formatDate(scan.createdAt)}
            </p>
          </div>

          <ChevronRight
            className="history-arrow h-4 w-4 shrink-0 text-ink/50"
            aria-hidden="true"
          />
        </button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="field-touch-target min-h-[44px] min-w-[44px] h-11 w-11 shrink-0 rounded-xs border border-hairline bg-canvas text-ink/60 hover:text-error hover:border-error/40 hover:bg-canvas-soft shadow-none"
          onClick={() => onDelete(scan.id)}
          disabled={deletingId === scan.id}
          title={deleteLabel}
          aria-label={deleteLabel}
        >
          <Archive className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      {/* Desktop / Tablet Herbarium Specimen Plate (sm:+) */}
      <div className="hidden sm:flex sm:flex-col sm:justify-between sm:flex-1">
        {/* Clean Leaf Specimen Plate (Zero Dark Scrim Overlays) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-canvas-warm border-b border-hairline">
          {scan.imageUrl ? (
            <img
              src={scan.imageUrl}
              alt={`${adv.cropDisplay} — ${displayTitle}`}
              width={640}
              height={480}
              loading="lazy"
              decoding="async"
              className="history-plate-img h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-ink/30">
              <Leaf className="h-10 w-10 opacity-30" aria-hidden="true" />
            </div>
          )}

          <div className="pointer-events-none history-zoom-cue absolute bottom-2.5 right-2.5 rounded-xs border border-hairline bg-canvas px-2.5 py-1 text-xs font-sans font-medium text-ink inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tDiag("history.zoomImage", "Inspect & Zoom")}</span>
          </div>
        </div>

        {/* Identification Details (No Latin Binomials on Summary Cards) */}
        <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
          <div className="space-y-3 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <Badge
                variant="secondary"
                className={cn(
                  "rounded-xs font-mono text-xs px-2 py-0.5 shadow-none inline-flex items-center gap-1.5 border shrink-0",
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
                <span>{adv.cropDisplay}</span>
              </Badge>

              <div className="text-right shrink-0 space-y-0.5">
                <span className="font-sans text-xs font-semibold text-ink block">
                  {adv.confidenceBandCopy.label}
                </span>
                <span className="font-mono text-xs text-ink/75 tabular-nums block">
                  {formatPercent(adv.confidence)}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              {rejectionBadge && (
                <Badge
                  data-testid={rejectionBadge.testId}
                  variant={rejectionBadge.variant}
                  className={cn(rejectionBadge.className, "px-2 py-0.5 w-fit max-w-full")}
                >
                  <rejectionBadge.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{rejectionBadge.label}</span>
                </Badge>
              )}
              <h3 className="font-serif text-[20px] font-normal text-ink leading-[1.24] truncate">
                {displayTitle}
              </h3>
              {showVernacular && (
                <p className="font-sans text-xs text-ink/75 truncate">
                  {adv.vernacularName}
                </p>
              )}
              {isRejected && rejectionSummary && (
                <p
                  data-testid="history-card-rejection-summary"
                  className="font-sans text-xs text-ink/75 leading-relaxed line-clamp-2"
                >
                  {rejectionSummary}
                </p>
              )}
            </div>
          </div>

          <div className="w-full pt-1">
            <Progress
              value={adv.confidencePercent}
              className="h-1.5 rounded-none bg-canvas-warm"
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
          </div>
        </div>

        {/* Card Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-hairline/80 bg-canvas-soft text-xs font-mono text-ink/70">
          <span className="min-w-0 truncate">{formatDate(scan.createdAt)}</span>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative z-10 history-btn-step field-touch-target min-h-[48px] min-w-[48px] rounded-xs border border-hairline bg-canvas text-ink/60 hover:text-error hover:border-error/40 hover:bg-canvas-soft shadow-none"
              onClick={() => onDelete(scan.id)}
              disabled={deletingId === scan.id}
              title={deleteLabel}
              aria-label={deleteLabel}
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="history-btn-step field-touch-target min-h-[48px] px-4 rounded-xs border border-ink bg-canvas text-ink hover:bg-canvas-tint font-sans text-xs font-semibold gap-1.5 shadow-none after:absolute after:inset-0 after:content-[''] after:z-[1]"
              onClick={() => onInspect(scan)}
              aria-label={detailsLabel}
            >
              <span>{tDiag("history.details", "Details")}</span>
              <ExternalLink
                className="h-3.5 w-3.5 history-arrow"
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
