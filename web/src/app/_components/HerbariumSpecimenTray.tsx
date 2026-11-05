"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
} from "@/lib/demo-samples";
import { Sparkles, Leaf, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function HerbariumSpecimenTray() {
  const router = useRouter();
  const { tDiagnostic, diagnosticLanguage } = useLanguage();
  const t = tDiagnostic;

  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [failedSampleImages, setFailedSampleImages] = useState<Record<string, boolean>>({});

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
  );
}

export default HerbariumSpecimenTray;
