"use client";

import React, { useState, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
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

export type HeroIntakeStage =
  | "idle"
  | "crop-selected"
  | "hover-drop"
  | "dragging"
  | "processing";

interface HeroIntakeConsoleProps {
  id?: string;
  className?: string;
  onStageChange?: (stage: HeroIntakeStage) => void;
}

export function HeroIntakeConsole({
  id = "hero-intake-console",
  className,
  onStageChange,
}: HeroIntakeConsoleProps = {}) {
  const { t } = useLanguage();
  const router = useRouter();

  const [isDragging, setIsDragging] = useState(false);
  const [isDropHovered, setIsDropHovered] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [failedSampleImages, setFailedSampleImages] = useState<Record<string, boolean>>({});
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onStageChange) return;
    if (isProcessing || activeDemoId !== null) {
      onStageChange("processing");
    } else if (isDragging) {
      onStageChange("dragging");
    } else if (isDropHovered) {
      onStageChange("hover-drop");
    } else if (selectedCrop) {
      onStageChange("crop-selected");
    } else {
      onStageChange("idle");
    }
  }, [onStageChange, isProcessing, activeDemoId, isDragging, isDropHovered, selectedCrop]);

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

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const docWithVT =
      typeof document !== "undefined"
        ? (document as Document & {
            startViewTransition?: (cb: () => void) => unknown;
          })
        : null;

    if (docWithVT?.startViewTransition && !prefersReducedMotion) {
      docWithVT.startViewTransition(() => {
        flushSync(() => {
          setSelectedCrop(nextCrop);
        });
      });
    } else {
      setSelectedCrop(nextCrop);
    }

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

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = sheetRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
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
    { crop: "Tomato", labelKey: "crop.tomato", dotClass: "bg-[#99241b]" },
    { crop: "Eggplant", labelKey: "crop.eggplant", dotClass: "bg-[#512169]" },
    { crop: "Okra", labelKey: "crop.okra", dotClass: "bg-[#15803d]" },
  ] as const;

  const activeCropIndex = cropScopeOptions.findIndex(
    ({ crop }) => crop.toLowerCase() === selectedCrop?.toLowerCase()
  );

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
      ref={sheetRef}
      id={id}
      onPaste={handlePaste}
      onPointerMove={handleSheetPointerMove}
      className={cn(
        "w-full scroll-mt-24 ios-glass-sheet p-4 sm:p-7 text-[#0f2a19] text-left relative overflow-hidden",
        className
      )}
    >
      {/* Simplified Header */}
      <div className="flex items-center justify-between gap-2 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-[#14532d]/10">
        <h2 className="text-lg sm:text-[20px] font-bold text-[#0f2a19] tracking-[-0.015em]">
          {t("home.console.title")}
        </h2>
      </div>

      {/* Subtitle & Spring-Sliding iOS Segmented Crop Scope Selector */}
      <div className="mb-4 sm:mb-5 space-y-2">
        <p className="text-xs text-[#1c3b28]/75">
          {t("home.console.subtitle")}
        </p>

        <div className="space-y-1.5">
          <span className="block text-xs font-mono uppercase tracking-[0.04em] text-[#14532d]/70">
            {t("home.console.cropScope")}
          </span>
          <div className="ios-segmented-track p-1 sm:p-1.5">
            <div className="relative grid grid-cols-3 gap-2 w-full">
              <div
                aria-hidden="true"
                className="ios-segmented-thumb pointer-events-none absolute inset-y-0 left-0"
                style={{
                  width: "calc((100% - 16px) / 3)",
                  transform:
                    activeCropIndex >= 0
                      ? `translateX(calc(${activeCropIndex * 100}% + ${activeCropIndex * 8}px))`
                      : "translateX(0) scale(0.94)",
                  opacity: activeCropIndex >= 0 ? 1 : 0,
                }}
              />
              {cropScopeOptions.map(({ crop, labelKey, dotClass }) => {
                const isActive = selectedCrop?.toLowerCase() === crop.toLowerCase();
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => handleBadgeClick(crop)}
                    aria-pressed={isActive}
                    className={cn(
                      "relative z-10 inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[44px] rounded-[10px] px-1 sm:px-2.5 py-2 text-xs font-mono transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus min-w-0",
                      isActive
                        ? "text-[#0f2a19] font-semibold"
                        : "text-[#14532d]/75 hover:text-[#0f2a19] font-medium"
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full shrink-0 transition-transform duration-200",
                        isActive ? cn(dotClass, "scale-110") : "bg-[#14532d]/30"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t(labelKey, crop)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Enlarged Optical iOS Viewfinder Dropzone */}
      <div
        data-crop={selectedCrop?.toLowerCase() || "default"}
        data-dragging={isDragging && !isProcessing ? "true" : "false"}
        onDrop={isProcessing ? undefined : handleDrop}
        onDragOver={isProcessing ? undefined : handleDragOver}
        onDragLeave={isProcessing ? undefined : handleDragLeave}
        onMouseEnter={() => setIsDropHovered(true)}
        onMouseLeave={() => setIsDropHovered(false)}
        onPaste={handlePaste}
        onClick={() => {
          if (!isProcessing) {
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "w-full ios-viewfinder-zone py-5 sm:py-10 px-5 sm:px-8 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group flex flex-col items-center justify-center mb-4 sm:mb-6",
          isProcessing && "opacity-60 cursor-not-allowed pointer-events-none"
        )}
      >
        {/* Optical Corner Focus Brackets */}
        <span aria-hidden="true" className="ios-vf-bracket ios-vf-bracket-tl" />
        <span aria-hidden="true" className="ios-vf-bracket ios-vf-bracket-tr" />
        <span aria-hidden="true" className="ios-vf-bracket ios-vf-bracket-bl" />
        <span aria-hidden="true" className="ios-vf-bracket ios-vf-bracket-br" />

        <input
          type="file"
          ref={fileInputRef}
          disabled={isProcessing}
          onChange={handleFileInputChange}
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-label={t("home.console.unifiedDropPrompt")}
        />
        <div className="w-12 h-12 ios-icon-tile flex items-center justify-center text-[#15803d] shrink-0 group-hover:scale-105 group-hover:-translate-y-0.5 transition-transform duration-300 mb-3">
          {isProcessing ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#15803d]" />
          ) : (
            <Upload className="h-6 w-6 text-[#15803d]" />
          )}
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="text-base sm:text-lg font-bold text-[#0f2a19]">
            {isProcessing
              ? t("home.console.loading", "Loading Field Specimen...")
              : selectedCrop
              ? `Drop ${selectedCrop} leaf photo here, or click to browse`
              : t("home.console.unifiedDropPrompt")}
          </p>
          <p className="text-xs text-[#1c3b28]/75">
            {t("home.console.unifiedDropSub")} &bull;{" "}
            <span className="underline-offset-2 hover:underline text-[#1b6e4e] font-medium">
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
          className="ios-cta-canopy mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 text-on-primary text-sm font-semibold min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed field-touch-target"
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
          <span className="ios-checklist-pill inline-flex items-center gap-1.5 px-3 py-1 text-[#14532d] text-xs font-mono">
            <Leaf className="h-3 w-3 text-[#1b6e4e]" />
            <span>{t("home.console.checklistLeaf")}</span>
          </span>
          <span className="ios-checklist-pill inline-flex items-center gap-1.5 px-3 py-1 text-[#14532d] text-xs font-mono">
            <Sun className="h-3 w-3 text-[#1b6e4e]" />
            <span>{t("home.console.checklistLight")}</span>
          </span>
          <span className="ios-checklist-pill inline-flex items-center gap-1.5 px-3 py-1 text-[#14532d] text-xs font-mono">
            <Maximize2 className="h-3 w-3 text-[#1b6e4e]" />
            <span>{t("home.console.checklistFrame")}</span>
          </span>
        </div>
      </div>

      {/* Instant Sample Trigger Bar: Quick-pick demonstration specimen row */}
      <div className="pt-4 border-t border-[#14532d]/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5">
          <span className="text-xs font-semibold text-[#0f2a19]">
            {t("home.console.quickSamplePrompt")}
          </span>
          <span className="text-xs text-[#1c3b28]/70 hidden sm:inline">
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
                data-matched={isMatchingCrop ? "true" : "false"}
                data-selected={isSelected ? "true" : "false"}
                style={{ viewTransitionName: `hero-sample-${sample.id}` }}
                onClick={() => handleSelectDemo(sample)}
                className="ios-sample-card w-full min-h-[48px] p-2 text-left flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group field-touch-target"
              >
                {/* Enlarged 40x40px (w-10 h-10) Thumbnail */}
                <div className="w-10 h-10 rounded-[10px] overflow-hidden shrink-0 ring-1 ring-[#14532d]/12 bg-white flex items-center justify-center">
                  {isSelected ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#15803d]" />
                  ) : hasImageError ? (
                    <Leaf className="h-5 w-5 text-[#1b6e4e]" />
                  ) : (
                    <img
                      src={sample.image_url}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={() => setFailedSampleImages((prev) => ({ ...prev, [sample.id]: true }))}
                    />
                  )}
                </div>

                {/* Crop Badge & Condition Title */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-mono font-semibold text-[#1b6e4e] uppercase">
                      {sample.crop}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0f2a19] truncate">
                    {sample.title}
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
