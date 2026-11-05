"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toast";
import { useLanguage } from "@/components/language-provider";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
} from "@/lib/demo-samples";
import {
  Leaf,
  Upload,
  Loader2,
  Sun,
  Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Downsamples an image file on the client using an in-memory HTML5 Canvas
 * to a maximum dimension (width or height <= 1024px) at JPEG quality 0.85.
 * 
 * Uses URL.createObjectURL(file) instead of FileReader.readAsDataURL(file)
 * to avoid double-buffering large base64 strings in memory before canvas rendering,
 * drastically reducing peak RAM pressure on low-spec mobile devices.
 * 
 * Properly revokes the Object URL in onload / onerror / finally.
 * 
 * Guarantees storage succeeds and transfers smoothly to /scan by preventing
 * QuotaExceededError in sessionStorage (~5MB limit) from high-res phone uploads (10MB+).
 */
export async function downsampleImage(
  file: File,
  maxDimension = 1024,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("File is not an image"));
      return;
    }

    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(file);
    } catch (err) {
      reject(err);
      return;
    }

    const img = new Image();

    img.onerror = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
      reject(new Error("Failed to load image into element"));
    };

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Failed to acquire 2D canvas rendering context"));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      } catch (err) {
        reject(err);
      } finally {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = null;
        }
      }
    };

    img.src = objectUrl;
  });
}

export function HeroIntakeConsole() {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic;
  const router = useRouter();

  const [isDragging, setIsDragging] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [failedSampleImages, setFailedSampleImages] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle demo specimen selection
  const handleSelectDemo = (sample: FieldDemoSample) => {
    if (isProcessing) return;
    setActiveDemoId(sample.id);
    saveDemoSession(sample);
    router.push("/scan");
  };

  // Stage user-selected file with downsampling and route to scan workstation
  const stageFileAndNavigate = async (file: File) => {
    if (isProcessing) return;
    if (!file.type.startsWith("image/")) {
      toaster.create({
        title: "Invalid File Type",
        description: "Please select a valid leaf image (JPEG, PNG, or WebP).",
        type: "error",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const dataUrl = await downsampleImage(file, 1024, 0.85);
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("croplens_staged_image", dataUrl);
          sessionStorage.removeItem("croplens_demo_session");
        } catch (storageErr) {
          console.warn("Storage quota exceeded, retrying with 512px downsampling:", storageErr);
          const fallbackDataUrl = await downsampleImage(file, 512, 0.8);
          sessionStorage.setItem("croplens_staged_image", fallbackDataUrl);
          sessionStorage.removeItem("croplens_demo_session");
        }
      }
      router.push("/scan");
    } catch (err) {
      console.error("Downsampling or staging error:", err);
      toaster.create({
        title: "Image Processing Error",
        description: "Could not process leaf image. Please try again with another photo.",
        type: "error",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await stageFileAndNavigate(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isProcessing) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isProcessing) return;
    const file = e.target.files?.[0];
    if (file) {
      await stageFileAndNavigate(file);
    }
    e.target.value = "";
  };

  return (
    /* =========================================================================
       BAND 1: Hero & Field Diagnostic Intake (Above-the-fold)
       Rung 4 on Botanical Neutral Ladder: bg-canvas-warm, py-12, border-b border-hairline
       ========================================================================= */
    <section className="w-full bg-canvas-warm py-12 border-b border-hairline">
      <div className="container max-w-5xl mx-auto px-4 text-center">
        {/* Primary Editorial Headline: Georgia display serif */}
        <h1 className="font-serif text-3xl sm:text-5xl font-normal text-ink leading-[1.2] max-w-3xl mx-auto">
          {t("home.headline")}
        </h1>

        {/* 40x4px Harvest Gold rule directly under the headline */}
        <div
          className="w-10 h-1 bg-accent-gold rounded-none mx-auto my-4 hero-eyebrow-rule"
          aria-hidden="true"
        />

        {/* Grounded subheadline in text-ink/80 */}
        <p className="text-base sm:text-lg text-ink/80 max-w-2xl mx-auto leading-relaxed mb-6">
          {t("home.subheadline")}
        </p>

        {/* Central Diagnostic Intake Console: High-level intake console wrapped in content-card */}
        <div className="max-w-3xl mx-auto rounded-xl border border-hairline bg-canvas p-6 sm:p-8 text-ink shadow-none text-left">
          {/* Console Header & Status Telemetry Pin */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 mb-5 border-b border-hairline">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-ink/75 mb-1">
                <Leaf className="h-3.5 w-3.5 text-ink shrink-0" />
                <span>{t("home.badge")}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-ink">
                {t("home.console.title")}
              </h2>
              <p className="text-xs text-ink/70 mt-0.5">
                {t("home.console.subtitle")}
              </p>

              {/* Crop Scope Badges */}
              <div className="flex flex-wrap items-center gap-2 mt-3 pt-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink/60">
                  {t("home.console.cropScope")}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-mark" aria-hidden="true" />
                  {t("home.console.cropKamatis")}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-mark" aria-hidden="true" />
                  {t("home.console.cropTalong")}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-mark" aria-hidden="true" />
                  {t("home.console.cropOkra")}
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-ink bg-canvas-soft px-3 py-1.5 rounded-xs border border-hairline shrink-0 shadow-none self-start sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-brand-mark animate-pulse" />
              <span className="font-semibold tracking-wider">{t("home.console.statusOnline")}</span>
            </div>
          </div>

          {/* Enlarged Unified Diagnostic Dropzone */}
          <div
            role="button"
            tabIndex={isProcessing ? -1 : 0}
            aria-disabled={isProcessing}
            aria-label={t("home.console.unifiedDropPrompt")}
            onDrop={isProcessing ? undefined : handleDrop}
            onDragOver={isProcessing ? undefined : handleDragOver}
            onDragLeave={isProcessing ? undefined : handleDragLeave}
            onClick={() => {
              if (!isProcessing) {
                fileInputRef.current?.click();
              }
            }}
            onKeyDown={(e) => {
              if (!isProcessing && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "w-full rounded-xs border-2 border-dashed border-field-border bg-canvas-soft hover:bg-canvas-tint hover:border-ink py-10 sm:py-14 px-6 sm:px-10 text-center transition-all duration-200 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group flex flex-col items-center justify-center mb-6",
              isDragging && !isProcessing && "border-ink bg-canvas-tint scale-[1.005] ring-2 ring-ink/10",
              isProcessing && "opacity-60 cursor-not-allowed pointer-events-none"
            )}
          >
            <input
              type="file"
              ref={fileInputRef}
              disabled={isProcessing}
              onChange={handleFileInputChange}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              aria-label={t("home.console.unifiedDropPrompt")}
            />
            <div className="w-14 h-14 rounded-xs bg-canvas border border-hairline flex items-center justify-center text-ink shrink-0 group-hover:scale-105 transition-transform shadow-none mb-4">
              {isProcessing ? (
                <Loader2 className="h-6 w-6 animate-spin text-ink" />
              ) : (
                <Upload className="h-6 w-6" />
              )}
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <p className="text-base sm:text-lg md:text-xl font-bold text-ink">
                {isProcessing ? t("home.demo.loading") : t("home.console.unifiedDropPrompt")}
              </p>
              <p className="text-xs sm:text-sm text-ink/70">
                {t("home.console.unifiedDropSub")} &bull;{" "}
                <span className="underline-offset-2 hover:underline">
                  {t("home.console.browseOrLink")}
                </span>
              </p>
            </div>

            {/* Inline Photography Checklist */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-5 pt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-canvas border border-hairline text-ink text-[11px] font-mono">
                <Leaf className="h-3 w-3 text-ink/75" />
                <span>{t("home.console.checklistLeaf")}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-canvas border border-hairline text-ink text-[11px] font-mono">
                <Sun className="h-3 w-3 text-ink/75" />
                <span>{t("home.console.checklistLight")}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-canvas border border-hairline text-ink text-[11px] font-mono">
                <Maximize2 className="h-3 w-3 text-ink/75" />
                <span>{t("home.console.checklistFrame")}</span>
              </span>
            </div>
          </div>

          {/* Instant Sample Trigger Bar: Quick-pick demonstration specimen row */}
          <div className="pt-4 border-t border-hairline">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5">
              <span className="text-xs font-semibold text-ink">
                {t("home.console.quickSamplePrompt")}
              </span>
              <span className="text-[11px] text-ink/60 hidden sm:inline">
                {t("home.console.quickSampleSub")}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FIELD_DEMO_SAMPLES.map((sample) => {
                const isSelected = activeDemoId === sample.id;
                const hasImageError = failedSampleImages[sample.id];

                return (
                  <button
                    key={`quick-${sample.id}`}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleSelectDemo(sample)}
                    className={cn(
                      "w-full min-h-[48px] p-2 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint hover:border-ink text-left transition-colors flex items-center gap-2.5 shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group field-touch-target",
                      isSelected && "border-ink bg-canvas-tint ring-1 ring-ink/20"
                    )}
                  >
                    {/* Mini Image Thumbnail or Leaf Icon */}
                    <div className="w-8 h-8 rounded-xs overflow-hidden shrink-0 border border-hairline bg-canvas flex items-center justify-center">
                      {isSelected ? (
                        <Loader2 className="h-4 w-4 animate-spin text-ink" />
                      ) : hasImageError ? (
                        <Leaf className="h-4 w-4 text-ink/60" />
                      ) : (
                        <img
                          src={sample.image_url}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={() => setFailedSampleImages((prev) => ({ ...prev, [sample.id]: true }))}
                        />
                      )}
                    </div>

                    {/* Crop Badge & Condition Title */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-mono font-medium text-ink/60 uppercase">
                          {diagnosticLanguage === "fil" ? (sample.crop_fil || sample.crop) : sample.crop}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-ink truncate group-hover:text-ink">
                        {diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroIntakeConsole;
