"use client";

import React from "react";
import { useLanguage } from "@/components/language-provider";
import {
  Focus,
  Leaf,
  Sun,
  Maximize2,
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
      className="w-full bg-canvas-soft py-10 sm:py-12 border-b border-hairline scroll-mt-24"
    >
      <span id="guidelines" className="sr-only" />
      <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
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
                <span className="text-[10px] font-mono font-semibold text-ink/60 bg-canvas-soft px-2 py-0.5 rounded-xs border border-hairline">
                  01 / 03
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                {t("home.photography.leafDesc")}
              </p>
            </div>

            {/* Side-by-Side Visual Comparison Pair */}
            <div className="pt-3 border-t border-hairline space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Good: Isolated Single Leaf */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaSingleLeafGood", "Good: Isolated single leaf blade on neutral ground")}
                  className="relative aspect-[4/3] rounded-xs border border-emerald-300/80 bg-emerald-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-1-good-single-leaf.jpg"
                    alt={t("home.photography.ariaSingleLeafGood", "Good: Isolated single leaf blade on neutral ground")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none backdrop-blur-xs">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-900 font-semibold bg-emerald-100/90 px-1 py-0.2 rounded-xs border border-emerald-300/60 backdrop-blur-xs">
                      {t("home.photography.tag1Leaf", "1 Leaf")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-emerald-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.leafDo")}
                    </p>
                  </div>
                </div>

                {/* Avoid: Cluttered Canopy */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaSingleLeafAvoid", "Avoid: Cluttered canopy with overlapping foliage")}
                  className="relative aspect-[4/3] rounded-xs border border-rose-300/80 bg-rose-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-1-avoid-cluttered.jpg"
                    alt={t("home.photography.ariaSingleLeafAvoid", "Avoid: Cluttered canopy with overlapping foliage")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none backdrop-blur-xs">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-900 font-semibold bg-rose-100/90 px-1 py-0.2 rounded-xs border border-rose-300/60 backdrop-blur-xs">
                      {t("home.photography.tagMultiLeaf", "Multi-Leaf")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-rose-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.leafDont")}
                    </p>
                  </div>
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
                <span className="text-[10px] font-mono font-semibold text-ink/60 bg-canvas-soft px-2 py-0.5 rounded-xs border border-hairline">
                  02 / 03
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                {t("home.photography.daylightDesc")}
              </p>
            </div>

            {/* Side-by-Side Visual Comparison Pair */}
            <div className="pt-3 border-t border-hairline space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Good: Diffused Daylight */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaDaylightGood", "Good: Natural daylight with even illumination")}
                  className="relative aspect-[4/3] rounded-xs border border-emerald-300/80 bg-emerald-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-2-good-daylight.jpg"
                    alt={t("home.photography.ariaDaylightGood", "Good: Natural daylight with even illumination")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none backdrop-blur-xs">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-900 font-semibold bg-emerald-100/90 px-1 py-0.2 rounded-xs border border-emerald-300/60 backdrop-blur-xs">
                      {t("home.photography.tagDaylight", "Daylight")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-emerald-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.daylightDo")}
                    </p>
                  </div>
                </div>

                {/* Avoid: Harsh Glare / Flash Shadow */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaDaylightAvoid", "Avoid: Harsh glare or deep flash shadow")}
                  className="relative aspect-[4/3] rounded-xs border border-rose-300/80 bg-rose-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-2-avoid-flash-glare.jpg"
                    alt={t("home.photography.ariaDaylightAvoid", "Avoid: Harsh glare or deep flash shadow")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none backdrop-blur-xs">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-900 font-semibold bg-rose-100/90 px-1 py-0.2 rounded-xs border border-rose-300/60 backdrop-blur-xs">
                      {t("home.photography.tagFlashGlare", "Flash Glare")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-rose-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.daylightDont")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Directive 3: Fill the Frame */}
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
                <span className="text-[10px] font-mono font-semibold text-ink/60 bg-canvas-soft px-2 py-0.5 rounded-xs border border-hairline">
                  03 / 03
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
                {t("home.photography.frameDesc")}
              </p>
            </div>

            {/* Side-by-Side Visual Comparison Pair */}
            <div className="pt-3 border-t border-hairline space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Good: 70–80% Leaf Frame */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaFrameGood", "Good: Leaf blade fills 70–80% of frame with sharp focus")}
                  className="relative aspect-[4/3] rounded-xs border border-emerald-300/80 bg-emerald-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-3-good-closeup.jpg"
                    alt={t("home.photography.ariaFrameGood", "Good: Leaf blade fills 70–80% of frame with sharp focus")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none backdrop-blur-xs">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-900 font-semibold bg-emerald-100/90 px-1 py-0.2 rounded-xs border border-emerald-300/60 backdrop-blur-xs">
                      {t("home.photography.tag7080", "70–80%")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-emerald-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.frameDo")}
                    </p>
                  </div>
                </div>

                {/* Avoid: Blurry / Distant */}
                <div
                  role="img"
                  aria-label={t("home.photography.ariaFrameAvoid", "Avoid: Blurry or distant whole plant")}
                  className="relative aspect-[4/3] rounded-xs border border-rose-300/80 bg-rose-50/20 overflow-hidden flex flex-col justify-between p-2 select-none group shadow-none"
                >
                  <img
                    src="/directives/directive-3-avoid-blurry-distant.jpg"
                    alt={t("home.photography.ariaFrameAvoid", "Avoid: Blurry or distant whole plant")}
                    className="object-cover absolute inset-0 w-full h-full"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30 pointer-events-none" />

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none backdrop-blur-xs">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-900 font-semibold bg-rose-100/90 px-1 py-0.2 rounded-xs border border-rose-300/60 backdrop-blur-xs">
                      {t("home.photography.tagBlurry", "Blurry")}
                    </span>
                  </div>

                  <div className="z-10 mt-auto bg-canvas/95 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/80 shadow-none">
                    <p className="text-[10px] sm:text-[11px] text-rose-950 font-medium leading-tight line-clamp-2">
                      {t("home.photography.frameDont")}
                    </p>
                  </div>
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
