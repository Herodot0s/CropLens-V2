"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { getCropDisplayName, getVernacularTitle } from "@/lib/i18n";
import {
  Leaf,
  Camera,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface LeafSpecimenPreviewProps {
  imageUrl: string;
  condition?: string;
  crop?: string;
  className?: string;
}

/**
 * LeafSpecimenPreview - High-clarity, interactive leaf specimen viewer (ADR 0024).
 * Replaces the experimental foliar saliency split-curtain and heatmaps with a clean,
 * distraction-free photographic inspection card tailored for outdoor field scouting,
 * featuring an interactive tap-to-expand / click-to-zoom lesion inspection lightbox.
 */
export function LeafSpecimenPreview({
  imageUrl,
  condition,
  crop,
  className,
}: LeafSpecimenPreviewProps) {
  const { t: tShell, tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic ?? tShell;
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  const localizedCrop = crop
    ? getCropDisplayName(crop, diagnosticLanguage)
    : t("specimen.foliarSpecimen", "Foliar Specimen");
  const taxonomyTitle =
    condition && crop && diagnosticLanguage === "fil"
      ? getVernacularTitle(condition, diagnosticLanguage, crop)
      : condition;
  const localizedCondition = condition
    ? taxonomyTitle && taxonomyTitle !== condition
      ? taxonomyTitle
      : t(`condition.${condition}`, condition)
    : "";
  const leafSpecimenFallback = t("rx.leafSpecimenLabel", "Leaf Specimen");
  const specimenAlt = localizedCondition
    ? `${localizedCrop} - ${localizedCondition}`
    : leafSpecimenFallback;

  const handleZoomIn = () => setZoom((prev) => Math.min(Number((prev + 0.5).toFixed(1)), 3.5));
  const handleZoomOut = () => setZoom((prev) => Math.max(Number((prev - 0.5).toFixed(1)), 1));
  const handleResetZoom = () => setZoom(1);

  const handleOpenLightbox = () => {
    setZoom(1);
    setIsLightboxOpen(true);
  };

  return (
    <>
      <div
        data-testid="leaf-specimen-preview"
        lang={diagnosticLanguage}
        className={cn(
          "rounded-md border border-hairline bg-canvas shadow-none overflow-hidden space-y-0",
          className
        )}
      >
        {/* Specimen Header Ribbon */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-hairline bg-canvas-soft">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-xs bg-canvas border border-hairline text-ink">
              <Camera className="h-3.5 w-3.5" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-ink block">
                {t("specimen.title", "Field Foliar Specimen")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {crop && (
              <Badge variant="outline" className="text-[10px] font-mono font-bold uppercase tracking-wider rounded-xs border-hairline bg-canvas text-ink shadow-none">
                {getCropDisplayName(crop, diagnosticLanguage)}
              </Badge>
            )}
            <Badge variant="secondary" className="text-[10px] font-mono font-bold uppercase tracking-wider gap-1 rounded-xs border-hairline bg-canvas-tint text-ink shadow-none">
              <CheckCircle2 className="h-3 w-3 text-link" />
              <span>{t("specimen.verified", "Captured")}</span>
            </Badge>
          </div>
        </div>

        {/* Main Specimen Photo Canvas with click-to-zoom trigger & visual affordance badge */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenLightbox}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOpenLightbox();
            }
          }}
          aria-label={t("specimen.inspectAria", "Tap or click to open interactive lesion inspection lightbox")}
          className="relative aspect-square w-full bg-canvas-warm overflow-hidden flex items-center justify-center cursor-zoom-in group select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={specimenAlt}
            className="h-full w-full object-cover select-none transition-transform duration-300 group-hover:scale-105"
          />

          {/* Top-Right Visual Affordance Badge (Tap to Inspect Lesion Details) */}
          <div className="absolute top-3 right-3 z-10">
            <span className="field-touch-target min-h-[48px] px-3.5 py-2 rounded-xs bg-[#141813]/90 group-hover:bg-[#141813] text-white text-xs font-mono font-medium border border-white/20 shadow-none flex items-center gap-2 transition-colors">
              <Maximize2 className="h-4 w-4 text-emerald-400 group-hover:scale-110 transition-transform" />
              <span>{t("specimen.inspectAffordance", "Inspect Lesion Details")}</span>
            </span>
          </div>

          {/* Ambient bottom gradient vignette with crop/condition pill and Field Specimen tag */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 flex items-end justify-between pointer-events-none">
            <div className="text-white space-y-0.5">
              <p className="text-xs font-mono text-emerald-300 flex items-center gap-1.5">
                <Leaf className="h-3.5 w-3.5" />
                <span>{localizedCrop}</span>
              </p>
              {localizedCondition && (
                <p className="font-serif text-base sm:text-lg font-normal text-white tracking-normal">
                  {localizedCondition}
                </p>
              )}
            </div>
            <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-white/90 bg-black/60 px-2.5 py-1 rounded-xs border border-white/20">
              {t("specimen.fieldSpecimen", "Field Specimen")}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Lesion Inspection Lightbox Dialog (Ark UI) */}
      <DialogRoot
        open={isLightboxOpen}
        onOpenChange={(details) => {
          setIsLightboxOpen(details.open);
          if (!details.open) setZoom(1);
        }}
      >
        <Portal>
          <DialogBackdrop className="bg-ink/60 backdrop-blur-sm" />
          <DialogPositioner className="p-2 sm:p-6 flex items-center justify-center">
            <DialogContent
              data-testid="lesion-inspection-lightbox"
              lang={diagnosticLanguage}
              className="w-full max-w-4xl bg-canvas border border-hairline p-6 rounded-md shadow-none flex flex-col gap-4 max-h-[95vh] overflow-hidden pointer-events-auto"
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between border-b border-hairline pb-4 pr-10">
                <div className="space-y-0.5">
                  <DialogTitle className="font-serif text-xl sm:text-2xl font-normal text-ink flex items-center gap-2.5">
                    <Leaf className="h-5 w-5 text-ink" />
                    <span>{t("specimen.lightboxTitle", "Foliar Lesion Inspection")}</span>
                  </DialogTitle>
                  <DialogDescription className="font-sans text-xs text-ink/75">
                    {localizedCondition ? `${localizedCondition} (${localizedCrop})` : leafSpecimenFallback} &bull;{" "}
                    {t(
                      "specimen.lightboxDesc",
                      "Examine lesion pycnidia, chlorotic halos, and tissue necrosis boundaries against physical leaves."
                    )}
                  </DialogDescription>
                </div>

                <DialogCloseTrigger className="field-touch-target min-h-[48px] min-w-[48px] rounded-xs text-ink/70 hover:text-ink hover:bg-canvas-tint flex items-center justify-center pointer-events-auto cursor-pointer transition-colors">
                  <X className="h-5 w-5" />
                </DialogCloseTrigger>
              </div>

              {/* Lightbox Interactive Image Canvas */}
              <div className="relative w-full h-[55vh] sm:h-[65vh] bg-[#141813] rounded-xs overflow-auto flex items-center justify-center p-2 border border-hairline touch-pan-x touch-pan-y">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={specimenAlt}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "center center",
                    transition: "transform 150ms ease-out",
                  }}
                  className="max-h-full max-w-full object-contain select-none transition-all cursor-move"
                />
              </div>

              {/* Lightbox Control Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-medium uppercase tracking-wider text-ink/70">
                    {t("specimen.zoomLevel", "Zoom")}:
                  </span>
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xs bg-canvas-warm border border-hairline text-ink">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoom <= 1}
                    variant="outline"
                    className="field-touch-target min-h-[48px] px-3 gap-1.5 text-xs font-semibold rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink shadow-none pointer-events-auto cursor-pointer"
                    aria-label={t("specimen.zoomOut", "Zoom Out")}
                  >
                    <ZoomOut className="h-4 w-4" />
                    <span>{t("specimen.zoomOut", "Zoom Out")}</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={handleResetZoom}
                    disabled={zoom === 1}
                    variant="outline"
                    className="field-touch-target min-h-[48px] px-3 gap-1.5 text-xs font-semibold rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink shadow-none pointer-events-auto cursor-pointer"
                    aria-label={t("specimen.resetZoom", "Reset Zoom")}
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t("specimen.reset", "Reset")}</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoom >= 3.5}
                    variant="outline"
                    className="field-touch-target min-h-[48px] px-3 gap-1.5 text-xs font-semibold rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink shadow-none pointer-events-auto cursor-pointer"
                    aria-label={t("specimen.zoomIn", "Zoom In")}
                  >
                    <ZoomIn className="h-4 w-4" />
                    <span>{t("specimen.zoomIn", "Zoom In")}</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => setIsLightboxOpen(false)}
                    className="field-touch-target min-h-[48px] px-6 bg-primary text-on-primary hover:bg-primary-pressed font-semibold text-xs rounded-xs ml-1 shadow-none pointer-events-auto cursor-pointer"
                  >
                    {t("common.done", "Done")}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </DialogPositioner>
        </Portal>
      </DialogRoot>
    </>
  );
}

export default LeafSpecimenPreview;
