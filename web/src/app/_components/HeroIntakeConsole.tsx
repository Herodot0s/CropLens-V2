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
    const nextCrop =
      selectedCrop?.toLowerCase() === crop.toLowerCase() ? null : crop;
    setSelectedCrop(nextCrop);
    if (typeof window !== "undefined") {
      try {
        if (nextCrop) {
          sessionStorage.setItem("croplens_selected_crop", nextCrop);
        } else {
          sessionStorage.removeItem("croplens_selected_crop");
        }
      } catch (err) {
        console.warn("Unable to update selected crop in sessionStorage:", err);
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

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (isProcessing) return;
    const directFile = e.clipboardData?.files?.[0];
    if (directFile && directFile.type.startsWith("image/")) {
      e.preventDefault();
      await stageFileAndNavigate(directFile);
      return;
    }
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    const pastedFile = imageItem?.getAsFile();
    if (pastedFile) {
      e.preventDefault();
      await stageFileAndNavigate(pastedFile);
    }
  };

  const cropScopeOptions = [
    { crop: "Tomato", labelKey: "home.console.cropKamatis" },
    { crop: "Eggplant", labelKey: "home.console.cropTalong" },
    { crop: "Okra", labelKey: "home.console.cropOkra" },
  ] as const;

  const orderedSamples = selectedCrop
    ? [
        ...FIELD_DEMO_SAMPLES.filter(
          (s) => s.crop.toLowerCase() === selectedCrop.toLowerCase()
        ),
        ...FIELD_DEMO_SAMPLES.filter(
          (s) => s.crop.toLowerCase() !== selectedCrop.toLowerCase()
        ),
      ]
    : FIELD_DEMO_SAMPLES;

  return (
    <div
      id={id}
      onPaste={handlePaste}
      className={cn(
        "w-full scroll-mt-24 rounded-xl border border-hairline bg-canvas p-5 sm:p-7 text-ink shadow-none text-left",
        className
      )}
    >
      {/* Simplified Header: Single Title & Static Telemetry Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-hairline">
        <h2 className="text-base sm:text-lg font-bold text-ink">
          {t("home.console.title")}
        </h2>
        <div className="inline-flex items-center gap-2 text-xs font-mono text-ink bg-canvas-soft px-3 py-1.5 rounded-xs border border-hairline shrink-0 shadow-none self-start sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-link" aria-hidden="true" />
          <span className="font-semibold">{t("home.console.statusOnline")}</span>
        </div>
      </div>

      {/* Subtitle & Toggleable Crop Scope Selector */}
      <div className="mb-5 space-y-2.5">
        <p className="text-xs text-ink/75">
          {t("home.console.subtitle")}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono uppercase text-ink/70">
            {t("home.console.cropScope")}
          </span>
          {cropScopeOptions.map(({ crop, labelKey }) => {
            const isActive = selectedCrop?.toLowerCase() === crop.toLowerCase();
            return (
              <button
                key={crop}
                type="button"
                onClick={() => handleBadgeClick(crop)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xs px-2.5 py-1 text-xs font-mono transition-colors duration-150 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus border",
                  isActive
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-canvas-soft border-hairline text-ink font-medium hover:border-ink/60"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isActive ? "bg-on-primary" : "bg-ink/40"
                  )}
                  aria-hidden="true"
                />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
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
        onPaste={handlePaste}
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
            {isProcessing
              ? t("home.console.loading", "Loading Field Specimen...")
              : selectedCrop
              ? `Drop ${selectedCrop} leaf photo here, or click to browse`
              : t("home.console.unifiedDropPrompt")}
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
          className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xs bg-primary hover:bg-primary-pressed text-on-primary text-sm font-semibold min-h-[44px] transition-colors shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed field-touch-target"
        >
          {isTouchDevice ? (
            <Camera className="h-4 w-4 shrink-0 text-on-primary" />
          ) : (
            <Upload className="h-4 w-4 shrink-0 text-on-primary" />
          )}
          <span>
            {isTouchDevice
              ? selectedCrop
                ? `Open ${selectedCrop} Camera`
                : t("home.console.openCameraCta", "Open Camera")
              : selectedCrop
              ? `Select ${selectedCrop} Leaf Photo`
              : t("home.console.selectFileCta", "Select Leaf Photo")}
          </span>
        </button>

        {/* Inline Photography Checklist */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-canvas border border-hairline text-ink text-xs font-mono">
            <Leaf className="h-3 w-3 text-ink/75" />
            <span>{t("home.console.checklistLeaf")}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-canvas border border-hairline text-ink text-xs font-mono">
            <Sun className="h-3 w-3 text-ink/75" />
            <span>{t("home.console.checklistLight")}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-canvas border border-hairline text-ink text-xs font-mono">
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
          <span className="text-xs text-ink/65 hidden sm:inline">
            {t("home.console.quickSampleSub")}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {orderedSamples.map((sample) => {
            const isSelected = activeDemoId === sample.id;
            const isMatchingCrop =
              Boolean(selectedCrop) &&
              sample.crop.toLowerCase() === selectedCrop?.toLowerCase();
            const hasImageError = failedSampleImages[sample.id];

            return (
              <button
                key={`quick-${sample.id}`}
                type="button"
                disabled={isProcessing}
                onClick={() => handleSelectDemo(sample)}
                className={cn(
                  "w-full min-h-[48px] p-2 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint hover:border-ink text-left transition-colors flex items-center gap-2.5 shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group field-touch-target",
                  isMatchingCrop && "border-ink/60 bg-canvas-tint",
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
                    <span className="text-xs font-mono font-semibold text-ink/70 uppercase">
                      {diagnosticLanguage === "fil" ? (sample.crop_fil || sample.crop) : sample.crop}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink truncate group-hover:text-ink">
                    {diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title}
                  </p>
                  <p className="text-xs font-serif italic text-ink/70 truncate">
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
