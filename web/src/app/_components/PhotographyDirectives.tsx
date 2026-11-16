"use client";

import React, { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import {
  Focus,
  Leaf,
  Sun,
  Maximize2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface ComparisonTileConfig {
  kind: "good" | "avoid";
  src: string;
  ariaKey: string;
  ariaFallback: string;
  tagKey: string;
  tagFallback: string;
  captionKey: string;
}

interface DirectiveCardConfig {
  id: string;
  stepNumber: number;
  icon: React.ComponentType<{ className?: string }>;
  titleKey: string;
  descKey: string;
  good: ComparisonTileConfig;
  avoid: ComparisonTileConfig;
}

const DIRECTIVE_CARDS: DirectiveCardConfig[] = [
  {
    id: "single-leaf",
    stepNumber: 1,
    icon: Leaf,
    titleKey: "home.photography.leaf",
    descKey: "home.photography.leafDesc",
    good: {
      kind: "good",
      src: "/directives/directive-1-good-single-leaf.jpg",
      ariaKey: "home.photography.ariaSingleLeafGood",
      ariaFallback: "Good: Isolated single leaf blade on neutral ground",
      tagKey: "home.photography.tag1Leaf",
      tagFallback: "1 Leaf",
      captionKey: "home.photography.leafDo",
    },
    avoid: {
      kind: "avoid",
      src: "/directives/directive-1-avoid-cluttered.jpg",
      ariaKey: "home.photography.ariaSingleLeafAvoid",
      ariaFallback: "Avoid: Cluttered canopy with overlapping foliage",
      tagKey: "home.photography.tagMultiLeaf",
      tagFallback: "Multi-Leaf",
      captionKey: "home.photography.leafDont",
    },
  },
  {
    id: "daylight",
    stepNumber: 2,
    icon: Sun,
    titleKey: "home.photography.daylight",
    descKey: "home.photography.daylightDesc",
    good: {
      kind: "good",
      src: "/directives/directive-2-good-daylight.jpg",
      ariaKey: "home.photography.ariaDaylightGood",
      ariaFallback: "Good: Natural daylight with even illumination",
      tagKey: "home.photography.tagDaylight",
      tagFallback: "Daylight",
      captionKey: "home.photography.daylightDo",
    },
    avoid: {
      kind: "avoid",
      src: "/directives/directive-2-avoid-flash-glare.jpg",
      ariaKey: "home.photography.ariaDaylightAvoid",
      ariaFallback: "Avoid: Harsh glare or deep flash shadow",
      tagKey: "home.photography.tagFlashGlare",
      tagFallback: "Flash Glare",
      captionKey: "home.photography.daylightDont",
    },
  },
  {
    id: "frame",
    stepNumber: 3,
    icon: Maximize2,
    titleKey: "home.photography.frame",
    descKey: "home.photography.frameDesc",
    good: {
      kind: "good",
      src: "/directives/directive-3-good-closeup.jpg",
      ariaKey: "home.photography.ariaFrameGood",
      ariaFallback: "Good: Leaf blade fills 70–80% of frame with sharp focus",
      tagKey: "home.photography.tag7080",
      tagFallback: "70–80%",
      captionKey: "home.photography.frameDo",
    },
    avoid: {
      kind: "avoid",
      src: "/directives/directive-3-avoid-blurry-distant.jpg",
      ariaKey: "home.photography.ariaFrameAvoid",
      ariaFallback: "Avoid: Blurry or distant whole plant",
      tagKey: "home.photography.tagBlurry",
      tagFallback: "Blurry",
      captionKey: "home.photography.frameDont",
    },
  },
];

export function PhotographyDirectives() {
  const { tDiagnostic } = useLanguage();
  const t = tDiagnostic;
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const updateMatch = () => setIsMobile(mediaQuery.matches);
    updateMatch();
    mediaQuery.addEventListener?.("change", updateMatch);
    return () => mediaQuery.removeEventListener?.("change", updateMatch);
  }, []);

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
          <span className="text-xs font-sans text-ink/70 font-medium self-start sm:self-auto select-none">
            {t("home.photography.badge")}
          </span>
        </div>

        {/* Mobile Horizontal Swipe Rail / Desktop 3-Column Grid */}
        <div
          role="region"
          aria-roledescription={isMobile ? "carousel" : undefined}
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
          {DIRECTIVE_CARDS.map(({ id, stepNumber, icon: Icon, titleKey, descKey, good, avoid }) => (
            <div
              key={id}
              role="group"
              aria-roledescription={isMobile ? "slide" : undefined}
              aria-label={`${stepNumber} of 3: ${t(titleKey)}`}
              className="w-[85vw] sm:w-[420px] md:w-auto shrink-0 md:shrink snap-start rounded-md border border-hairline bg-canvas p-4 sm:p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-bold text-ink">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-xs bg-canvas-soft border border-hairline text-ink shrink-0">
                      <Icon className="h-3.5 w-3.5 text-ink" />
                    </span>
                    <span>{t(titleKey)}</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-ink/60 shrink-0 select-none">
                    0{stepNumber}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-ink/85 leading-relaxed">
                  {t(descKey)}
                </p>
              </div>

              {/* Side-by-Side Visual Comparison Pair with Unobstructed Leaf Photos & Full Captions */}
              <div className="pt-1">
                <div className="grid grid-cols-2 gap-3">
                  {[good, avoid].map((tile) => {
                    const isGood = tile.kind === "good";
                    const ariaText = t(tile.ariaKey, tile.ariaFallback);
                    // Retain base canvas contrast pairing while applying semantic etiology header accents
                    const tileBaseTone = isGood ? "bg-canvas text-ink" : "bg-canvas-warm text-ink";
                    const verdictLabel = isGood
                      ? t("home.photography.goodLabel", "Good")
                      : t("home.photography.avoidLabel", "Avoid");
                    const verdictSymbol = isGood ? "✓" : "✕";
                    const verdictGuidance = t(isGood ? "home.photography.do" : "home.photography.dont");
                    return (
                      <div
                        key={tile.src}
                        role="img"
                        aria-label={ariaText}
                        data-tone={tileBaseTone}
                        className={`rounded-xs border overflow-hidden flex flex-col select-none bg-canvas ${
                          isGood ? "border-etiology-healthy-border" : "border-etiology-bacterial-border"
                        }`}
                      >
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 border-b border-t-2 text-xs font-sans font-semibold ${
                            isGood
                              ? "bg-etiology-healthy-bg text-etiology-healthy-ink border-b-etiology-healthy-border border-t-etiology-healthy-accent"
                              : "bg-etiology-bacterial-bg text-etiology-bacterial-ink border-b-etiology-bacterial-border border-t-etiology-bacterial-accent"
                          }`}
                        >
                          {isGood ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-etiology-healthy-accent shrink-0" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-etiology-bacterial-accent shrink-0" />
                          )}
                          <span aria-hidden="true" className="whitespace-nowrap">
                            {verdictLabel}
                          </span>
                          <span className="sr-only">
                            {`${verdictSymbol} ${verdictLabel} (${verdictGuidance})`}
                          </span>
                        </div>

                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-canvas-soft">
                          <img
                            src={tile.src}
                            alt={ariaText}
                            className="object-cover w-full h-full"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>

                        <div className="bg-canvas border-t border-hairline px-2.5 py-2 mt-auto flex-1">
                          <p
                            className={`text-xs font-mono font-semibold uppercase tracking-wide mb-0.5 ${
                              isGood ? "text-etiology-healthy-ink" : "text-etiology-bacterial-ink"
                            }`}
                          >
                            {t(tile.tagKey, tile.tagFallback)}
                          </p>
                          <p className="text-xs text-ink font-medium leading-relaxed">
                            {t(tile.captionKey)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PhotographyDirectives;
