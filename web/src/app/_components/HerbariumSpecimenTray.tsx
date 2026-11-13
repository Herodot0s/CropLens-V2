"use client";

import React, { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
} from "@/lib/demo-samples";
import { FoliarReticle } from "@/components/foliar-reticle";
import { Sparkles, Leaf, Loader2, ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function HerbariumSpecimenTray() {
  const router = useRouter();
  const { tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic;

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [failedSampleImages, setFailedSampleImages] = useState<Record<string, boolean>>({});

  const carouselRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;

    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0) return;

    const firstChild = children[0];
    const hasLayout = firstChild && firstChild.offsetWidth > 0;

    if (hasLayout && el.clientWidth > 0) {
      const scrollCenter = el.scrollLeft + el.clientWidth / 2;
      let closestIdx = 0;
      let minDistance = Infinity;

      children.forEach((child, idx) => {
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const distance = Math.abs(scrollCenter - childCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIdx = idx;
        }
      });

      setActiveIndex((prev) => (prev !== closestIdx ? closestIdx : prev));
    } else {
      // Fallback for non-layout/test environments (calculating scrollLeft / itemWidth)
      const itemWidth = el.clientWidth > 0 ? el.clientWidth * 0.84 : 300;
      const calculatedIndex = Math.round(el.scrollLeft / itemWidth);
      const clampedIndex = Math.max(0, Math.min(FIELD_DEMO_SAMPLES.length - 1, calculatedIndex));
      setActiveIndex((prev) => (prev !== clampedIndex ? clampedIndex : prev));
    }
  }, []);

  const scrollToSlide = useCallback((index: number) => {
    const targetIndex = Math.max(0, Math.min(FIELD_DEMO_SAMPLES.length - 1, index));
    setActiveIndex(targetIndex);

    const el = carouselRef.current;
    if (!el) return;

    const children = Array.from(el.children) as HTMLElement[];
    const targetChild = children[targetIndex];

    if (targetChild && targetChild.offsetWidth > 0 && el.clientWidth > 0) {
      const targetLeft = targetChild.offsetLeft - (el.clientWidth - targetChild.offsetWidth) / 2;
      if (typeof el.scrollTo === "function") {
        el.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      } else {
        el.scrollLeft = Math.max(0, targetLeft);
      }
    } else {
      const approxWidth = el.clientWidth > 0 ? el.clientWidth * 0.84 : 300;
      const targetLeft = targetIndex * approxWidth;
      if (typeof el.scrollTo === "function") {
        el.scrollTo({ left: targetLeft, behavior: "smooth" });
      } else {
        el.scrollLeft = targetLeft;
      }
    }
  }, []);

  const handlePrev = useCallback(() => {
    if (activeIndex > 0) {
      scrollToSlide(activeIndex - 1);
    }
  }, [activeIndex, scrollToSlide]);

  const handleNext = useCallback(() => {
    if (activeIndex < FIELD_DEMO_SAMPLES.length - 1) {
      scrollToSlide(activeIndex + 1);
    }
  }, [activeIndex, scrollToSlide]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "Home") {
        e.preventDefault();
        scrollToSlide(0);
      } else if (e.key === "End") {
        e.preventDefault();
        scrollToSlide(FIELD_DEMO_SAMPLES.length - 1);
      }
    },
    [handleNext, handlePrev, scrollToSlide]
  );

  const handleSelectDemo = (sample: FieldDemoSample) => {
    if (isProcessing) return;
    setActiveDemoId(sample.id);
    setIsProcessing(true);
    saveDemoSession(sample);
    router.push("/scan");
  };

  return (
    /* =========================================================================
       BAND 4: Daylight Specimen Herbarium Tray
       Rung 1 on Botanical Neutral Ladder: bg-canvas, py-12, border-b border-hairline
       ========================================================================= */
    <section
      aria-label={t("home.demo.title")}
      className="w-full bg-canvas py-12 border-b border-hairline"
    >
      <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
        {/* Header Section */}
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

        {/* Live Authentic Sample Diagnosis Report Preview */}
        <div
          data-testid="sample-output-preview"
          className="rounded-md border border-hairline bg-canvas p-5 sm:p-6 mb-8 shadow-none"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Specimen Leaf with Optical Foliar Reticle */}
            <div className="lg:col-span-5 relative aspect-[4/3] w-full rounded-md overflow-hidden border border-hairline bg-canvas-soft select-none">
              <img
                src="/samples/tomato-bacterial-spot.jpg"
                alt={t("home.demo.previewImageAlt", "Tomato Bacterial Spot Sample Diagnosis Preview")}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <FoliarReticle
                targetAcquired={true}
                species="Solanum lycopersicum"
                prompt={t("home.demo.previewReticlePrompt", "Foliar alignment locked • Xanthomonas perforans")}
                showScanline={true}
              />
              <div className="absolute top-2.5 left-2.5 z-30">
                <Badge
                  variant="outline"
                  className="bg-black/75 border-white/20 text-white text-[10px] font-mono font-semibold rounded-xs shadow-none px-2 py-0.5 backdrop-blur-xs"
                >
                  {t("home.demo.previewReticleBadge", "LIVE RETICLE OVERLAY")}
                </Badge>
              </div>
            </div>

            {/* Right: Confirmed Diagnosis, Calibrated Score & DA-BAR Organic IPM Excerpt */}
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-emerald-50 text-emerald-900 border border-emerald-300/80 font-mono text-xs font-semibold shadow-none">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    <span>{t("home.demo.previewDiagnosis", "Tomato Bacterial Spot • 96.4% Confidence")}</span>
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-ink/60 uppercase tracking-wider bg-canvas-soft px-2 py-0.5 rounded-xs border border-hairline">
                    {t("home.demo.previewTier", "DA-BAR IPM TIER 2")}
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                  {t("home.demo.previewHeading", "Tomato Bacterial Spot (Solanum lycopersicum)")}
                </h3>
                <p className="text-xs font-serif italic text-ink/75">
                  {t("home.demo.previewPathogen", "Xanthomonas perforans")} &bull;{" "}
                  {t("home.demo.previewSymptoms", "Angular necrotic lesions with chlorotic halos")} &bull;{" "}
                  {t("home.demo.previewEmbedding", "DINOv3 ViT-B/16 Cosine Similarity Embedding")}
                </p>
              </div>

              {/* DA-BAR Organic IPM Remediation Excerpt */}
              <div className="rounded-xs border border-emerald-200/80 bg-emerald-50/50 p-3.5 space-y-1.5 shadow-none">
                <div className="flex items-center gap-2">
                  <Leaf className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-900">
                    {t("home.demo.previewIpmHeader", "DA-BAR Organic IPM Remediation Excerpt")}
                  </span>
                </div>
                <p className="text-xs text-ink/90 leading-relaxed font-sans">
                  {t(
                    "home.demo.previewIpmExcerpt",
                    "Apply copper hydroxide or copper sulfate sprays early in the morning. Prune and safely dispose of severely infected lower leaves; avoid overhead sprinkler irrigation to prevent splash dispersal."
                  )}
                </p>
              </div>

              {/* Secondary Tonal 'Try This Sample in Workstation' CTA */}
              <div className="pt-1">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSelectDemo(FIELD_DEMO_SAMPLES[0])}
                  className="w-full sm:w-auto min-h-[48px] px-6 bg-[#E8F3EC] text-[#144222] border border-emerald-200/80 hover:bg-emerald-100/60 active:bg-emerald-200/80 rounded-xs font-sans text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed field-touch-target"
                >
                  {isProcessing && activeDemoId === FIELD_DEMO_SAMPLES[0].id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t("home.demo.loading")}</span>
                    </>
                  ) : (
                    <>
                      <span>{t("home.demo.trySampleAction", "Try This Sample in Workstation →")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Interactive Specimen Plates: Mobile Snapping Carousel with Peek / Desktop 3-Column Grid */}
        <div
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={t("home.demo.title")}
          aria-live="polite"
          tabIndex={0}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory scroll-smooth scrollbar-none pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scroll-px-4 md:scroll-px-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus"
        >
          {FIELD_DEMO_SAMPLES.map((sample, idx) => {
            const isSelected = activeDemoId === sample.id;
            const hasImageError = failedSampleImages[sample.id];
            const slideNumber = idx + 1;
            const totalSlides = FIELD_DEMO_SAMPLES.length;
            const sampleTitle =
              diagnosticLanguage === "fil"
                ? sample.title_fil || sample.title
                : sample.title;
            const sampleCrop =
              diagnosticLanguage === "fil"
                ? sample.crop_fil || sample.crop
                : sample.crop;
            const sampleDescription =
              diagnosticLanguage === "fil"
                ? sample.description_fil || sample.description_en
                : sample.description_en;

            return (
              <article
                key={sample.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${slideNumber} of ${totalSlides}: ${sampleTitle} (${sampleCrop})`}
                data-testid={`demo-chip-${sample.id}`}
                data-slide-index={idx}
                className={cn(
                  "w-[84vw] sm:w-[85vw] max-w-[340px] shrink-0 snap-start md:w-auto md:shrink md:max-w-none group relative rounded-md border border-hairline bg-canvas hover:border-ink p-5 text-left transition-all duration-200 overflow-hidden shadow-none flex flex-col",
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
                        {sampleCrop} Specimen Voucher
                      </span>
                      <span className="text-[10px] font-serif italic text-ink/50 text-center mt-0.5 line-clamp-1">
                        {sample.scientific_name}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={sample.image_url}
                      alt={sampleTitle}
                      loading="lazy"
                      decoding="async"
                      onError={() => {
                        setFailedSampleImages((prev) => ({
                          ...prev,
                          [sample.id]: true,
                        }));
                      }}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="absolute top-2.5 left-2.5">
                    <Badge
                      variant="outline"
                      className="bg-canvas border-hairline text-xs text-ink font-mono font-semibold rounded-xs shadow-none px-2 py-0.5"
                    >
                      {sampleCrop}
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
                    {sampleTitle}
                  </h3>
                  <p className="text-xs font-serif italic text-ink/80 line-clamp-1">
                    {sample.scientific_name}
                  </p>
                  <p className="text-xs text-ink/80 line-clamp-2 leading-relaxed">
                    {sampleDescription}
                  </p>
                </div>

                {/* Bottom Trigger Action - Demoted to Secondary Tonal Button */}
                <div className="pt-4 border-t border-hairline mt-auto">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleSelectDemo(sample)}
                    className="w-full min-h-[48px] bg-[#E8F3EC] text-[#144222] border border-emerald-200/80 hover:bg-emerald-100/60 active:bg-emerald-200/80 rounded-xs font-sans text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed field-touch-target"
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

        {/* Mobile Botanical Stepper & Navigation Controls (< md breakpoint) */}
        <div
          className="flex md:hidden items-center justify-between pt-3 border-t border-hairline mt-2"
          aria-label="Carousel navigation"
        >
          {/* Botanical Stepper Indicator: Mono Counter & Pill Indicators */}
          <div className="flex items-center gap-3">
            <span
              className="font-mono text-xs font-semibold text-ink select-none"
              aria-live="polite"
              aria-atomic="true"
              data-testid="carousel-counter"
            >
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(FIELD_DEMO_SAMPLES.length).padStart(2, "0")}
            </span>
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Specimen slides"
            >
              {FIELD_DEMO_SAMPLES.map((sample, idx) => {
                const isActive = activeIndex === idx;
                const sampleTitle =
                  diagnosticLanguage === "fil"
                    ? sample.title_fil || sample.title
                    : sample.title;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${idx + 1} of ${FIELD_DEMO_SAMPLES.length}: ${sampleTitle}`}
                    data-testid={`carousel-indicator-${idx}`}
                    onClick={() => scrollToSlide(idx)}
                    className="h-11 min-w-[28px] px-1 flex items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-focus group cursor-pointer"
                  >
                    <span
                      className={cn(
                        "h-1 transition-all duration-200 rounded-xs block",
                        isActive
                          ? "w-6 bg-primary"
                          : "w-2 bg-hairline group-hover:bg-ink/40"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Previous & Next Botanical Action Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={activeIndex === 0}
              aria-label="Previous specimen slide"
              data-testid="carousel-prev-button"
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft active:bg-canvas-tint text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus shadow-none cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={activeIndex === FIELD_DEMO_SAMPLES.length - 1}
              aria-label="Next specimen slide"
              data-testid="carousel-next-button"
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft active:bg-canvas-tint text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus shadow-none cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HerbariumSpecimenTray;
