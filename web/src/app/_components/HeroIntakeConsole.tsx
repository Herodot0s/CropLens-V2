"use client";

import React, { useState, useRef, useEffect } from "react";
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
  Camera,
  Loader2,
  Sun,
  Maximize2,
  ChevronDown,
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

interface HeroIntakeConsoleProps {
  id?: string;
  className?: string;
}

export function HeroIntakeConsole({
  id = "hero-intake-console",
  className,
}: HeroIntakeConsoleProps = {}) {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic;
  const router = useRouter();

  const [isDragging, setIsDragging] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTipsOpen, setIsTipsOpen] = useState(false);
  const [failedSampleImages, setFailedSampleImages] = useState<Record<string, boolean>>({});
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync active crop from sessionStorage & listen to custom crop selection events
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem("croplens_selected_crop");
        if (stored) {
          setSelectedCrop(stored);
        }
      } catch (err) {
        console.warn("Unable to access sessionStorage for selected crop:", err);
      }

      const handleCropSelect = (e: Event) => {
        const customEvent = e as CustomEvent<{ crop?: string }>;
        if (customEvent.detail?.crop) {
          setSelectedCrop(customEvent.detail.crop);
        }
      };

      window.addEventListener("croplens:select-crop", handleCropSelect);

      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasTouch);

      return () => {
        window.removeEventListener("croplens:select-crop", handleCropSelect);
      };
    }
  }, []);

  const handleBadgeClick = (crop: string) => {
    setSelectedCrop(crop);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("croplens_selected_crop", crop);
      } catch (err) {
        console.warn("Unable to set selected crop in sessionStorage:", err);
      }
    }
  };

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
    <div
      id={id}
      className={cn(
        "w-full rounded-xl border border-hairline bg-canvas p-5 sm:p-7 text-ink shadow-none text-left",
        className
      )}
    >
      {/* Console Header & Status Telemetry Pin */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 mb-5 border-b border-hairline">
        <div className="min-w-0 flex-1">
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
            <button
              type="button"
              onClick={() => handleBadgeClick("Tomato")}
              aria-pressed={selectedCrop?.toLowerCase() === "tomato"}
              className={cn(
                "inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium transition-all duration-150 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                selectedCrop?.toLowerCase() === "tomato" &&
                  "bg-[#144222] text-white border-[#144222] font-bold shadow-xs ring-1 ring-ink/20"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  selectedCrop?.toLowerCase() === "tomato"
                    ? "bg-[#fef08a]"
                    : "bg-brand-mark"
                )}
                aria-hidden="true"
              />
              <span>{t("home.console.cropKamatis")}</span>
            </button>
            <button
              type="button"
              onClick={() => handleBadgeClick("Eggplant")}
              aria-pressed={selectedCrop?.toLowerCase() === "eggplant"}
              className={cn(
                "inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium transition-all duration-150 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                selectedCrop?.toLowerCase() === "eggplant" &&
                  "bg-[#144222] text-white border-[#144222] font-bold shadow-xs ring-1 ring-ink/20"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  selectedCrop?.toLowerCase() === "eggplant"
                    ? "bg-[#fef08a]"
                    : "bg-brand-mark"
                )}
                aria-hidden="true"
              />
              <span>{t("home.console.cropTalong")}</span>
            </button>
            <button
              type="button"
              onClick={() => handleBadgeClick("Okra")}
              aria-pressed={selectedCrop?.toLowerCase() === "okra"}
              className={cn(
                "inline-flex items-center gap-1.5 bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium transition-all duration-150 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                selectedCrop?.toLowerCase() === "okra" &&
                  "bg-[#144222] text-white border-[#144222] font-bold shadow-xs ring-1 ring-ink/20"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  selectedCrop?.toLowerCase() === "okra"
                    ? "bg-[#fef08a]"
                    : "bg-brand-mark"
                )}
                aria-hidden="true"
              />
              <span>{t("home.console.cropOkra")}</span>
            </button>
          </div>

          {/* Collapsible Photo Tips Micro-Checklist Drawer in Header */}
          <div className="mt-3.5 pt-2 border-t border-hairline/60">
            <button
              type="button"
              aria-expanded={isTipsOpen}
              aria-controls="hero-photo-tips-drawer"
              onClick={() => setIsTipsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-ink/80 hover:text-ink transition-colors cursor-pointer group"
            >
              <span>📸 {t("home.console.photoTipsTitle", "Photo Tips for 95%+ Accuracy")}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink/60 transition-transform duration-200 group-hover:text-ink",
                  isTipsOpen && "rotate-180"
                )}
              />
            </button>

            {isTipsOpen && (
              <div
                id="hero-photo-tips-drawer"
                className="mt-2.5 p-3 rounded-md bg-canvas-soft border border-hairline text-xs grid grid-cols-1 sm:grid-cols-3 gap-2.5 shadow-none"
              >
                <div className="flex items-start gap-2">
                  <div className="p-1 rounded-xs bg-canvas text-ink border border-hairline shrink-0">
                    <Leaf className="h-3.5 w-3.5 text-brand-mark" />
                  </div>
                  <div>
                    <span className="font-bold text-ink block">
                      {t("home.console.photoTipsRule1Title", "1 Single Leaf")}
                    </span>
                    <span className="text-[11px] text-ink/75 leading-tight block">
                      {t("home.console.photoTipsRule1Desc", "Isolate one leaf blade; keep background foliage out.")}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="p-1 rounded-xs bg-canvas text-ink border border-hairline shrink-0">
                    <Sun className="h-3.5 w-3.5 text-accent-gold" />
                  </div>
                  <div>
                    <span className="font-bold text-ink block">
                      {t("home.console.photoTipsRule2Title", "Even Daylight")}
                    </span>
                    <span className="text-[11px] text-ink/75 leading-tight block">
                      {t("home.console.photoTipsRule2Desc", "Soft natural daylight; avoid harsh direct flash or shadows.")}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="p-1 rounded-xs bg-canvas text-ink border border-hairline shrink-0">
                    <Maximize2 className="h-3.5 w-3.5 text-ink" />
                  </div>
                  <div>
                    <span className="font-bold text-ink block">
                      {t("home.console.photoTipsRule3Title", "Fill 70–80% Frame")}
                    </span>
                    <span className="text-[11px] text-ink/75 leading-tight block">
                      {t("home.console.photoTipsRule3Desc", "Hold 15–30 cm away; ensure disease lesions are sharp.")}
                    </span>
                  </div>
                </div>
              </div>
            )}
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
          "w-full rounded-xs border-2 border-dashed border-field-border bg-canvas-soft hover:bg-canvas-tint hover:border-ink py-8 sm:py-12 px-6 sm:px-8 text-center transition-all duration-200 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group flex flex-col items-center justify-center mb-6",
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
        <div className="w-12 h-12 rounded-xs bg-canvas border border-hairline flex items-center justify-center text-ink shrink-0 group-hover:scale-105 transition-transform shadow-none mb-3">
          {isProcessing ? (
            <Loader2 className="h-6 w-6 animate-spin text-ink" />
          ) : (
            <Upload className="h-6 w-6 text-ink" />
          )}
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="text-base sm:text-lg font-bold text-ink">
            {isProcessing ? t("home.demo.loading") : t("home.console.unifiedDropPrompt")}
          </p>
          <p className="text-xs text-ink/70">
            {t("home.console.unifiedDropSub")} &bull;{" "}
            <span className="underline-offset-2 hover:underline">
              {t("home.console.browseOrLink")}
            </span>
          </p>
        </div>

        {/* Primary Action CTA Button inside Dropzone */}
        <button
          type="button"
          disabled={isProcessing}
          onClick={(e) => {
            e.stopPropagation();
            if (!isProcessing) {
              fileInputRef.current?.click();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              if (!isProcessing) {
                fileInputRef.current?.click();
              }
            }
          }}
          className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] active:bg-[#1f221f] text-white text-sm font-semibold min-h-[44px] transition-colors shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ink cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed field-touch-target"
        >
          {isTouchDevice ? (
            <Camera className="h-4 w-4 shrink-0 text-white" />
          ) : (
            <Upload className="h-4 w-4 shrink-0 text-white" />
          )}
          <span>
            {isTouchDevice
              ? t("home.console.openCameraCta", "Open Camera")
              : t("home.console.selectFileCta", "Select Leaf Photo")}
          </span>
        </button>

        {/* Inline Photography Checklist */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-1">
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
                {/* Enlarged 40x40px (w-10 h-10) Thumbnail */}
                <div className="w-10 h-10 rounded-xs overflow-hidden shrink-0 border border-hairline bg-canvas flex items-center justify-center">
                  {isSelected ? (
                    <Loader2 className="h-5 w-5 animate-spin text-ink" />
                  ) : hasImageError ? (
                    <Leaf className="h-5 w-5 text-ink/60" />
                  ) : (
                    <img
                      src={sample.image_url}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={() => setFailedSampleImages((prev) => ({ ...prev, [sample.id]: true }))}
                    />
                  )}
                </div>

                {/* Crop Badge, Condition Title & Linnaean Scientific Binomial */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-mono font-semibold text-ink/60 uppercase">
                      {diagnosticLanguage === "fil" ? (sample.crop_fil || sample.crop) : sample.crop}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink truncate group-hover:text-ink">
                    {diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title}
                  </p>
                  <p className="text-[11px] font-serif italic text-ink/70 truncate">
                    {sample.scientific_name}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default HeroIntakeConsole;
