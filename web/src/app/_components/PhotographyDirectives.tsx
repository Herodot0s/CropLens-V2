"use client";

import React from "react";
import { useLanguage } from "@/components/language-provider";
import {
  Focus,
  Leaf,
  Layers,
  Sun,
  Sparkles,
  Maximize2,
  Eye,
  CheckCircle2,
  XCircle,
} from "lucide-react";

export function PhotographyDirectives() {
  const { tDiagnostic } = useLanguage();
  const t = tDiagnostic;

  return (
    /* =========================================================================
       BAND 3: Field Photography Directives
       Rung 2 on Botanical Neutral Ladder: bg-canvas-soft, py-12, border-b border-hairline
       ========================================================================= */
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
  );
}

export default PhotographyDirectives;
