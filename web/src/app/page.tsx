"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toaster } from "@/components/ui/toast";
import {
  AccordionRoot,
  AccordionItem,
  AccordionItemTrigger,
  AccordionItemContent,
  AccordionItemIndicator,
} from "@/components/ui/accordion";
import { useLanguage } from "@/components/language-provider";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
} from "@/lib/demo-samples";
import {
  Camera,
  Upload,
  Focus,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sun,
  Maximize2,
  Sprout,
  BookOpen,
  WifiOff,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  Layers,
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
async function downsampleImage(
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

const TOMATO_CONDITIONS = [
  "Bacterial Spot",
  "Early Blight",
  "Late Blight",
  "Leaf Mold",
  "Mosaic Virus",
  "Septoria Leaf Spot",
  "Spider Mites",
  "Target Spot",
  "Yellow Leaf Curl Virus",
  "Healthy",
] as const;

const EGGPLANT_CONDITIONS = [
  "Aphids",
  "Cercospora Leaf Spot",
  "Flea Beetles",
  "Leaf Wilt",
  "Phytophthora Blight",
  "Powdery Mildew",
  "Tobacco Mosaic Virus",
  "Healthy",
] as const;

const OKRA_CONDITIONS = [
  "Alternaria Leaf Spot",
  "Downy Mildew",
  "Leaf Curly Virus",
  "Phyllosticta Leaf Spot",
  "Powdery Mildew",
  "Healthy",
] as const;

export default function HomePage() {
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
    <div className="relative min-h-screen bg-canvas text-ink antialiased selection:bg-accent-gold-soft selection:text-ink">
      {/* =========================================================================
          BAND 1: Hero & Field Diagnostic Intake (Above-the-fold)
          Rung 4 on Botanical Neutral Ladder: bg-canvas-warm, py-12, border-b border-hairline
          ========================================================================= */}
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
          <div className="max-w-2xl mx-auto rounded-xl border border-hairline bg-canvas p-6 sm:p-8 text-ink shadow-none text-left">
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

            {/* Unified Upload Actions: Open Field Camera & Unified Browse/Drop Zone */}
            <div className="flex flex-col md:flex-row items-stretch gap-3.5 mb-5">
              <div className="w-full md:flex-1 flex flex-col gap-2">
                <Button
                  disabled={isProcessing}
                  onClick={() => router.push("/scan?trigger=camera")}
                  size="lg"
                  className="w-full h-14 min-h-[56px] text-sm sm:text-base font-semibold bg-primary text-on-primary hover:bg-primary-pressed rounded-xs shadow-none flex items-center justify-center gap-2.5 field-touch-target disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Camera className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
                  <span className="text-sm sm:text-base font-semibold">{t("home.console.launchCamera")}</span>
                </Button>

                {/* Mobile-only compact secondary browse option (<768px / md) */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="md:hidden w-full min-h-[48px] py-2 px-3 text-xs font-mono font-medium text-ink/80 hover:text-ink underline-offset-4 hover:underline flex items-center justify-center gap-1.5 field-touch-target cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t("home.console.compactBrowse")}</span>
                </button>
              </div>

              {/* Streamlined Unified Diagnostic Dropzone (Tablet/Desktop: hidden on mobile, rendered md:flex) */}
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
                  "hidden md:flex w-full md:flex-1 rounded-xs border border-dashed border-field-border bg-canvas-soft hover:bg-canvas-tint hover:border-ink p-4 sm:p-6 text-center sm:text-left transition-all duration-200 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group flex-col justify-center",
                  isDragging && !isProcessing && "border-ink bg-canvas-tint scale-[1.01]",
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
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xs bg-canvas border border-hairline flex items-center justify-center text-ink shrink-0 group-hover:scale-105 transition-transform shadow-none mt-0.5">
                    {isProcessing ? (
                      <Loader2 className="h-5 w-5 animate-spin text-ink" />
                    ) : (
                      <Upload className="h-5 w-5" />
                    )}
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div>
                      <p className="text-sm sm:text-base font-bold text-ink">
                        {isProcessing ? t("home.demo.loading") : t("home.console.unifiedDropPrompt")}
                      </p>
                      <p className="text-xs text-ink/70 mt-0.5">
                        {t("home.console.unifiedDropSub")} &bull;{" "}
                        <span className="underline-offset-2 hover:underline">
                          {t("home.console.browseOrLink")}
                        </span>
                      </p>
                    </div>

                    {/* Inline Photography Checklist */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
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
                </div>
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

      {/* =========================================================================
          BAND 2: Diagnostic Pipeline Ribbon (01-02-03)
          Rung 1 on Botanical Neutral Ladder: bg-canvas, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        aria-label="Diagnostic Pipeline"
        className="w-full bg-canvas py-12 border-b border-hairline"
      >
        <div className="container max-w-5xl mx-auto px-4">
          <div className="rounded-md border border-hairline bg-canvas-soft shadow-none overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-divider">
            {/* Step 1: Field Capture */}
            <div className="p-6 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-mono font-bold text-ink/80">01</span>
                <div className="p-2.5 rounded-xs bg-canvas text-ink border border-hairline shadow-none">
                  <Camera className="h-5 w-5" />
                </div>
              </div>
              <h2 className="text-base font-bold text-ink mb-2">
                {t("home.ribbon.step1Title").replace(/^\d+\.\s*/, "")}
              </h2>
              <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
                {t("home.ribbon.step1Desc")}
              </p>
            </div>

            {/* Step 2: Instant Botanical Triage */}
            <div className="p-6 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-mono font-bold text-ink/80">02</span>
                <div className="p-2.5 rounded-xs bg-canvas text-ink border border-hairline shadow-none">
                  <Leaf className="h-5 w-5" />
                </div>
              </div>
              <h2 className="text-base font-bold text-ink mb-2">
                {t("home.ribbon.step2Title").replace(/^\d+\.\s*/, "")}
              </h2>
              <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
                {t("home.ribbon.step2Desc")}
              </p>
            </div>

            {/* Step 3: Phased IPM Remedies */}
            <div className="p-6 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-mono font-bold text-ink/80">03</span>
                <div className="p-2.5 rounded-xs bg-canvas text-ink border border-hairline shadow-none">
                  <ShieldCheck className="h-5 w-5" />
                </div>
              </div>
              <h2 className="text-base font-bold text-ink mb-2">
                {t("home.ribbon.step3Title").replace(/^\d+\.\s*/, "")}
              </h2>
              <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
                {t("home.ribbon.step3Desc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 3: Field Photography Directives
          Rung 2 on Botanical Neutral Ladder: bg-canvas-soft, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        id="photography-directives"
        aria-label={t("home.photography.title")}
        className="w-full bg-canvas-soft py-12 border-b border-hairline scroll-mt-24"
      >
        <span id="guidelines" className="sr-only" />
        <div className="container max-w-5xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Focus className="h-5 w-5 text-ink" />
                <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                  {t("home.photography.title")}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink/80">
                {t("home.photography.summary")}
              </p>
            </div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-ink/60 font-semibold self-start sm:self-auto select-none">
              {t("home.photography.badge")}
            </span>
          </div>

          {/* Mobile Horizontal Swipe Rail / Desktop 3-Column Grid */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={t("home.photography.title")}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.currentTarget.scrollBy({ left: 300, behavior: "smooth" });
              } else if (e.key === "ArrowLeft") {
                e.currentTarget.scrollBy({ left: -300, behavior: "smooth" });
              }
            }}
            className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory scrollbar-none pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus"
          >
            {/* Directive 1: Capture a Single Leaf */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`1 of 3: ${t("home.photography.leaf")}`}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas p-5 space-y-4 shadow-none flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Leaf className="h-4 w-4 text-ink shrink-0" />
                    <span>{t("home.photography.leaf")}</span>
                  </div>
                  <Layers className="h-4 w-4 text-ink/40 shrink-0" />
                </div>
                <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                  {t("home.photography.leafDesc")}
                </p>
              </div>

              {/* Comparative Do vs Don't Container */}
              <div className="pt-3 border-t border-hairline space-y-2">
                {/* DO */}
                <div className="rounded-xs border border-emerald-200/80 bg-emerald-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                        {t("home.photography.do")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-emerald-900 bg-emerald-100/70 border border-emerald-300/80 font-medium">
                        <Leaf className="h-2.5 w-2.5 text-emerald-700" />
                        <span>Single Leaf Target</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.leafDo")}
                    </p>
                  </div>
                </div>

                {/* DON'T */}
                <div className="rounded-xs border border-rose-200/80 bg-rose-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                        {t("home.photography.dont")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-rose-900 bg-rose-100/70 border border-rose-300/80 font-medium">
                        <Layers className="h-2.5 w-2.5 text-rose-700" />
                        <span>Cluttered Foliage</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.leafDont")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Directive 2: Use Good Natural Light */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`2 of 3: ${t("home.photography.daylight")}`}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas p-5 space-y-4 shadow-none flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Sun className="h-4 w-4 text-ink shrink-0" />
                    <span>{t("home.photography.daylight")}</span>
                  </div>
                  <Sparkles className="h-4 w-4 text-ink/40 shrink-0" />
                </div>
                <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                  {t("home.photography.daylightDesc")}
                </p>
              </div>

              {/* Comparative Do vs Don't Container */}
              <div className="pt-3 border-t border-hairline space-y-2">
                {/* DO */}
                <div className="rounded-xs border border-emerald-200/80 bg-emerald-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                        {t("home.photography.do")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-emerald-900 bg-emerald-100/70 border border-emerald-300/80 font-medium">
                        <Sun className="h-2.5 w-2.5 text-emerald-700" />
                        <span>Even Sunlight</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.daylightDo")}
                    </p>
                  </div>
                </div>

                {/* DON'T */}
                <div className="rounded-xs border border-rose-200/80 bg-rose-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                        {t("home.photography.dont")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-rose-900 bg-rose-100/70 border border-rose-300/80 font-medium">
                        <Sparkles className="h-2.5 w-2.5 text-rose-700" />
                        <span>Glare / Flash Washout</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.daylightDont")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Directive 3: Get Close and Clear / Fill the Frame */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`3 of 3: ${t("home.photography.frame")}`}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas p-5 space-y-4 shadow-none flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Maximize2 className="h-4 w-4 text-ink shrink-0" />
                    <span>{t("home.photography.frame")}</span>
                  </div>
                  <Eye className="h-4 w-4 text-ink/40 shrink-0" />
                </div>
                <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                  {t("home.photography.frameDesc")}
                </p>
              </div>

              {/* Comparative Do vs Don't Container */}
              <div className="pt-3 border-t border-hairline space-y-2">
                {/* DO */}
                <div className="rounded-xs border border-emerald-200/80 bg-emerald-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                        {t("home.photography.do")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-emerald-900 bg-emerald-100/70 border border-emerald-300/80 font-medium">
                        <Maximize2 className="h-2.5 w-2.5 text-emerald-700" />
                        <span>70–80% Leaf Frame</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.frameDo")}
                    </p>
                  </div>
                </div>

                {/* DON'T */}
                <div className="rounded-xs border border-rose-200/80 bg-rose-50/40 p-2.5 flex items-start gap-2 shadow-none">
                  <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                        {t("home.photography.dont")}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono text-rose-900 bg-rose-100/70 border border-rose-300/80 font-medium">
                        <Eye className="h-2.5 w-2.5 text-rose-700" />
                        <span>Blurry / Distant</span>
                      </span>
                    </div>
                    <p className="text-xs text-ink/90 font-medium leading-snug">
                      {t("home.photography.frameDont")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 4: Daylight Specimen Herbarium Tray
          Rung 1 on Botanical Neutral Ladder: bg-canvas, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        aria-label={t("home.demo.title")}
        className="w-full bg-canvas py-12 border-b border-hairline"
      >
        <div className="container max-w-5xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-ink" />
                <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                  {t("home.demo.title")}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink/80">
                {t("home.demo.subtitle")}
              </p>
            </div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-ink/60 font-semibold self-start sm:self-auto select-none">
              {t("home.demo.tag")}
            </span>
          </div>

          {/* 3 Interactive Specimen Plates: Mobile Horizontal Swipe Rail / Desktop 3-Column Grid */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={t("home.demo.title")}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.currentTarget.scrollBy({ left: 300, behavior: "smooth" });
              } else if (e.key === "ArrowLeft") {
                e.currentTarget.scrollBy({ left: -300, behavior: "smooth" });
              }
            }}
            className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory scrollbar-none pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus"
          >
            {FIELD_DEMO_SAMPLES.map((sample) => {
              const isSelected = activeDemoId === sample.id;
              const hasImageError = failedSampleImages[sample.id];

              return (
                <article
                  key={sample.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title} (${sample.crop})`}
                  data-testid={`demo-chip-${sample.id}`}
                  className={cn(
                    "w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start group relative rounded-md border border-hairline bg-canvas hover:border-ink p-5 text-left transition-all duration-200 overflow-hidden shadow-none flex flex-col",
                    isSelected && "border-ink bg-canvas-soft ring-1 ring-ink/20",
                    isProcessing && "opacity-60"
                  )}
                >
                  {/* Sample Specimen Image Thumbnail with Graceful Botanical Fallback */}
                  <div className="relative aspect-[16/10] w-full rounded-md overflow-hidden mb-4 border border-hairline bg-canvas-soft">
                    {hasImageError ? (
                      <div
                        className="h-full w-full flex flex-col items-center justify-center p-4 bg-canvas-soft text-ink/60 select-none"
                        role="img"
                        aria-label={`${sample.title} specimen fallback`}
                      >
                        <Leaf className="h-7 w-7 text-ink/40 mb-1.5" />
                        <span className="text-[11px] font-mono font-semibold text-ink/70 uppercase tracking-wider text-center">
                          {diagnosticLanguage === "fil" ? (sample.crop_fil || sample.crop) : sample.crop} Specimen Voucher
                        </span>
                        <span className="text-[10px] font-serif italic text-ink/50 text-center mt-0.5 line-clamp-1">
                          {sample.scientific_name}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={sample.image_url}
                        alt={diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title}
                        loading="lazy"
                        decoding="async"
                        onError={() => {
                          setFailedSampleImages((prev) => ({ ...prev, [sample.id]: true }));
                        }}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute top-2.5 left-2.5">
                      <Badge
                        variant="outline"
                        className="bg-canvas border-hairline text-xs text-ink font-mono font-semibold rounded-xs shadow-none px-2 py-0.5"
                      >
                        {diagnosticLanguage === "fil" ? (sample.crop_fil || sample.crop) : sample.crop}
                      </Badge>
                    </div>
                    <div className="absolute bottom-2.5 right-2.5">
                      <Badge className="bg-primary text-on-primary text-xs font-mono rounded-xs shadow-none px-2 py-0.5">
                        {t("home.demo.specimenVoucher")}
                      </Badge>
                    </div>
                  </div>

                  {/* Title & Vernacular Name */}
                  <div className="space-y-1 mb-3.5">
                    <h3 className="text-base font-bold text-ink group-hover:text-ink-deep transition-colors">
                      {diagnosticLanguage === "fil" ? (sample.title_fil || sample.title) : sample.title}
                    </h3>
                    <p className="text-xs font-serif italic text-ink/80 line-clamp-1">
                      {sample.scientific_name}
                    </p>
                    <p className="text-xs text-ink/80 line-clamp-2 leading-relaxed">
                      {diagnosticLanguage === "fil" ? (sample.description_fil || sample.description_en) : sample.description_en}
                    </p>
                  </div>

                  {/* Bottom Trigger Action */}
                  <div className="pt-4 border-t border-hairline mt-auto">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleSelectDemo(sample)}
                      className="w-full min-h-[48px] bg-primary text-on-primary hover:bg-primary-pressed active:bg-ink-deep rounded-xs font-sans text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed field-touch-target"
                    >
                      {isSelected ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{t("home.demo.loading")}</span>
                        </>
                      ) : (
                        <>
                          <span>{t("home.demo.run")}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 5: Supported Urban Crops (Kamatis, Talong, Okra)
          Rung 2 on Botanical Neutral Ladder: bg-canvas-soft, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        aria-label={t("home.crops.title")}
        className="w-full bg-canvas-soft py-12 border-b border-hairline"
      >
        <div className="container max-w-5xl mx-auto px-4">
          <div className="space-y-1 mb-6">
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-ink" />
              <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                {t("home.crops.title")}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-ink/80">
              {t("home.crops.subtitle")}
            </p>
          </div>

          {/* Supported Crops: Mobile Horizontal Swipe Rail / Desktop 3-Column Grid */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={t("home.crops.title")}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.currentTarget.scrollBy({ left: 300, behavior: "smooth" });
              } else if (e.key === "ArrowLeft") {
                e.currentTarget.scrollBy({ left: -300, behavior: "smooth" });
              }
            }}
            className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory scrollbar-none pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus"
          >
            {/* Tomato */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={t("home.crops.tomatoTitle")}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas hover:border-ink shadow-none transition-colors p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      data-testid="crop-icon-tomato"
                      className="h-10 w-10 rounded-xs bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0 shadow-none"
                    >
                      <Leaf className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        {t("home.crops.tomatoTitle")}
                      </h3>
                      <p className="text-xs font-serif italic text-ink/80">
                        Solanum lycopersicum
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs shrink-0">
                    Solanaceae
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-ink font-semibold">{t("home.crops.conditionsLabel")}</strong>
                    <span className="font-mono text-[11px] text-ink/80">
                      {TOMATO_CONDITIONS.length} {t("home.crops.conditionCount")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" data-testid="crop-conditions-tomato">
                    {TOMATO_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-rose-200/80 text-rose-950 bg-rose-50/50 font-medium shadow-none hover:border-rose-400 hover:bg-rose-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-rose-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/scan?crop=Tomato"
                  aria-disabled={isProcessing}
                  tabIndex={isProcessing ? -1 : 0}
                  className={cn(
                    "min-h-[48px] inline-flex items-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target",
                    isProcessing && "pointer-events-none opacity-60"
                  )}
                >
                  {t("home.crops.tomatoAction")} &rarr;
                </Link>
              </div>
            </div>

            {/* Eggplant */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={t("home.crops.eggplantTitle")}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas hover:border-ink shadow-none transition-colors p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      data-testid="crop-icon-eggplant"
                      className="h-10 w-10 rounded-xs bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0 shadow-none"
                    >
                      <Sprout className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        {t("home.crops.eggplantTitle")}
                      </h3>
                      <p className="text-xs font-serif italic text-ink/80">
                        Solanum melongena
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs shrink-0">
                    Solanaceae
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-ink font-semibold">{t("home.crops.conditionsLabel")}</strong>
                    <span className="font-mono text-[11px] text-ink/80">
                      {EGGPLANT_CONDITIONS.length} {t("home.crops.conditionCount")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" data-testid="crop-conditions-eggplant">
                    {EGGPLANT_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-purple-200/80 text-purple-950 bg-purple-50/50 font-medium shadow-none hover:border-purple-400 hover:bg-purple-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-purple-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/scan?crop=Eggplant"
                  aria-disabled={isProcessing}
                  tabIndex={isProcessing ? -1 : 0}
                  className={cn(
                    "min-h-[48px] inline-flex items-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target",
                    isProcessing && "pointer-events-none opacity-60"
                  )}
                >
                  {t("home.crops.eggplantAction")} &rarr;
                </Link>
              </div>
            </div>

            {/* Okra */}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={t("home.crops.okraTitle")}
              className="w-[85vw] sm:w-[320px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas hover:border-ink shadow-none transition-colors p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      data-testid="crop-icon-okra"
                      className="h-10 w-10 rounded-xs bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 shadow-none"
                    >
                      <Leaf className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        {t("home.crops.okraTitle")}
                      </h3>
                      <p className="text-xs font-serif italic text-ink/80">
                        Abelmoschus esculentus
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs shrink-0">
                    Malvaceae
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-ink font-semibold">{t("home.crops.conditionsLabel")}</strong>
                    <span className="font-mono text-[11px] text-ink/80">
                      {OKRA_CONDITIONS.length} {t("home.crops.conditionCount")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" data-testid="crop-conditions-okra">
                    {OKRA_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-amber-200/80 text-amber-950 bg-amber-50/50 font-medium shadow-none hover:border-amber-400 hover:bg-amber-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-amber-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/scan?crop=Okra"
                  aria-disabled={isProcessing}
                  tabIndex={isProcessing ? -1 : 0}
                  className={cn(
                    "min-h-[48px] inline-flex items-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target",
                    isProcessing && "pointer-events-none opacity-60"
                  )}
                >
                  {t("home.crops.okraAction")} &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 6: Four Field-Tested Guarantees for QC Urban Farmers
          Band Forest: bg-band-forest text-white, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        aria-label={t("home.guarantees.title")}
        className="w-full bg-band-forest text-white py-12 border-b border-hairline"
      >
        <div className="container max-w-5xl mx-auto px-4">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-accent-gold shrink-0" />
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white">
                {t("home.guarantees.title")}
              </h2>
            </div>
            <p className="text-sm text-white/80 max-w-2xl leading-relaxed">
              {t("home.guarantees.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Conditions */}
            <div className="rounded-md border border-white/15 bg-white/5 p-5 space-y-2.5 hover:bg-white/10 transition-colors shadow-none">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xs bg-white/10 text-accent-gold shadow-none">
                  <Leaf className="h-4 w-4" />
                </div>
                <span className="text-xs font-mono text-accent-gold uppercase tracking-wider font-semibold">
                  {t("home.telemetry.backboneTitle")}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                {t("home.guarantees.conditionsTitle")}
              </h3>
              <p className="text-xs text-white/80 leading-relaxed">
                {t("home.guarantees.conditionsDesc")}
              </p>
            </div>

            {/* Card 2: Free */}
            <div className="rounded-md border border-white/15 bg-white/5 p-5 space-y-2.5 hover:bg-white/10 transition-colors shadow-none">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xs bg-white/10 text-accent-gold shadow-none">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="text-xs font-mono text-accent-gold uppercase tracking-wider font-semibold">
                  {t("home.telemetry.lossTitle")}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                {t("home.guarantees.freeTitle")}
              </h3>
              <p className="text-xs text-white/80 leading-relaxed">
                {t("home.guarantees.freeDesc")}
              </p>
            </div>

            {/* Card 3: Organic */}
            <div className="rounded-md border border-white/15 bg-white/5 p-5 space-y-2.5 hover:bg-white/10 transition-colors shadow-none">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xs bg-white/10 text-accent-gold shadow-none">
                  <Sprout className="h-4 w-4" />
                </div>
                <span className="text-xs font-mono text-accent-gold uppercase tracking-wider font-semibold">
                  {t("home.telemetry.cropsTitle")}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                {t("home.guarantees.organicTitle")}
              </h3>
              <p className="text-xs text-white/80 leading-relaxed">
                {t("home.guarantees.organicDesc")}
              </p>
            </div>

            {/* Card 4: Offline */}
            <div className="rounded-md border border-white/15 bg-white/5 p-5 space-y-2.5 hover:bg-white/10 transition-colors shadow-none">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xs bg-white/10 text-accent-gold shadow-none">
                  <WifiOff className="h-4 w-4" />
                </div>
                <span className="text-xs font-mono text-accent-gold uppercase tracking-wider font-semibold">
                  {t("home.telemetry.controlsTitle")}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                {t("home.guarantees.offlineTitle")}
              </h3>
              <p className="text-xs text-white/80 leading-relaxed">
                {t("home.guarantees.offlineDesc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 7: Research & Methodology Drawer
          Rung 3 on Botanical Neutral Ladder: bg-canvas-tint, py-12, border-b border-hairline
          ========================================================================= */}
      <section
        aria-label={t("home.research.title")}
        className="w-full bg-canvas-tint py-12 border-b border-hairline"
      >
        <div className="container max-w-5xl mx-auto px-4">
          <AccordionRoot
            defaultValue={[]}
            multiple
            collapsible
            className="border border-hairline bg-canvas rounded-md shadow-none overflow-hidden divide-y divide-hairline"
          >
            <AccordionItem value="methodology" className="border-none">
              <AccordionItemTrigger className="px-5 py-4 hover:bg-canvas-soft transition-colors">
                <div className="flex items-center gap-3.5 text-left">
                  <div className="p-2.5 rounded-xs bg-canvas-soft text-ink border border-hairline shrink-0 shadow-none">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-ink">
                      {t("home.research.title")}
                    </h3>
                    <p className="text-xs text-ink/70 mt-0.5">
                      {t("home.research.badge")}
                    </p>
                  </div>
                </div>
                <AccordionItemIndicator />
              </AccordionItemTrigger>

              <AccordionItemContent className="px-5 pb-6 pt-4 border-t border-hairline bg-canvas-soft">
                <p className="text-xs text-ink/75 mb-4 leading-relaxed">
                  {t("home.research.subtitle")}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Vision Backbone */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 space-y-1 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        {t("home.research.backboneTitle")}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs">
                        ViT-B/16
                      </Badge>
                    </div>
                    <p className="text-xs font-mono font-bold text-ink">
                      {t("home.research.backboneVal")}
                    </p>
                    <p className="text-xs text-ink/75 leading-normal pt-1">
                      {t("home.research.backboneDesc")}
                    </p>
                  </div>

                  {/* Metric Projection Loss */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 space-y-1 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        {t("home.research.lossTitle")}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs">
                        s=64, m=0.5
                      </Badge>
                    </div>
                    <p className="text-xs font-mono font-bold text-ink">
                      {t("home.research.lossVal")}
                    </p>
                    <p className="text-xs text-ink/75 leading-normal pt-1">
                      {t("home.research.lossDesc")}
                    </p>
                  </div>

                  {/* Taxonomic Classes */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 space-y-1 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        {t("home.research.datasetTitle")}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs">
                        24 Classes
                      </Badge>
                    </div>
                    <p className="text-xs font-mono font-bold text-ink">
                      {t("home.research.datasetVal")}
                    </p>
                    <p className="text-xs text-ink/75 leading-normal pt-1">
                      {t("home.research.datasetDesc")}
                    </p>
                  </div>

                  {/* Remediation Framework */}
                  <div className="rounded-md border border-hairline bg-canvas p-4 space-y-1 shadow-none">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        {t("home.research.ipmTitle")}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs">
                        DA-BAR
                      </Badge>
                    </div>
                    <p className="text-xs font-mono font-bold text-ink">
                      {t("home.research.ipmVal")}
                    </p>
                    <p className="text-xs text-ink/75 leading-normal pt-1">
                      {t("home.research.ipmDesc")}
                    </p>
                  </div>
                </div>
              </AccordionItemContent>
            </AccordionItem>
          </AccordionRoot>
        </div>
      </section>
    </div>
  );
}
