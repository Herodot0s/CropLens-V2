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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-800/80 bg-emerald-100/60 px-1 py-0.2 rounded-xs border border-emerald-300/50">
                      {t("home.photography.tag1Leaf", "1 Leaf")}
                    </span>
                  </div>

                  {/* SVG: Single Centered Leaf Blade */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="160" height="120" fill="#f4f8f5" />
                    <circle cx="80" cy="60" r="42" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                    <path
                      d="M80 18 C115 35 118 80 80 102 C42 80 45 35 80 18 Z"
                      fill="#2d6a4f"
                      stroke="#1b4332"
                      strokeWidth="1.5"
                    />
                    <path d="M80 20 L80 100" stroke="#74c69d" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M80 40 Q98 48 106 54" stroke="#74c69d" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
                    <path d="M80 40 Q62 48 54 54" stroke="#74c69d" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
                    <path d="M80 58 Q100 66 108 73" stroke="#74c69d" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
                    <path d="M80 58 Q60 66 52 73" stroke="#74c69d" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
                    <circle cx="72" cy="52" r="4" fill="#d97706" opacity="0.9" />
                    <circle cx="72" cy="52" r="6" stroke="#fbbf24" strokeWidth="0.75" fill="none" opacity="0.75" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/60 shadow-none">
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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-800/80 bg-rose-100/60 px-1 py-0.2 rounded-xs border border-rose-300/50">
                      {t("home.photography.tagMultiLeaf", "Multi-Leaf")}
                    </span>
                  </div>

                  {/* SVG: Cluttered Multiple Overlapping Leaves */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="160" height="120" fill="#fdf2f2" />
                    <path d="M20 115 Q70 80 140 100" stroke="#78350f" strokeWidth="2" opacity="0.6" />
                    <path d="M80 120 Q90 60 70 10" stroke="#78350f" strokeWidth="2.5" opacity="0.6" />
                    <path d="M20 30 C50 20 70 50 40 70 C15 65 10 40 20 30 Z" fill="#40916c" opacity="0.6" />
                    <path d="M100 20 C135 15 150 45 130 75 C100 70 95 40 100 20 Z" fill="#52b788" opacity="0.7" />
                    <path d="M45 50 C80 30 110 65 85 95 C55 100 40 75 45 50 Z" fill="#2d6a4f" opacity="0.85" stroke="#1b4332" strokeWidth="1" />
                    <path d="M75 45 C115 40 125 80 95 105 C65 100 65 70 75 45 Z" fill="#1b4332" opacity="0.9" stroke="#081c15" strokeWidth="1" />
                    <circle cx="80" cy="60" r="32" stroke="#e11d48" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />
                    <line x1="60" y1="40" x2="100" y2="80" stroke="#e11d48" strokeWidth="2" opacity="0.6" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/60 shadow-none">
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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-800/80 bg-emerald-100/60 px-1 py-0.2 rounded-xs border border-emerald-300/50">
                      {t("home.photography.tagDaylight", "Daylight")}
                    </span>
                  </div>

                  {/* SVG: Even Daylight Illumination */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="daylight-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.4" />
                        <stop offset="50%" stopColor="#f0fdf4" stopOpacity="0.7" />
                        <stop offset="100%" stopColor="#ecfdf5" stopOpacity="0.9" />
                      </linearGradient>
                      <linearGradient id="leaf-healthy-grad-2" x1="20%" y1="0%" x2="80%" y2="100%">
                        <stop offset="0%" stopColor="#40916c" />
                        <stop offset="100%" stopColor="#1b4332" />
                      </linearGradient>
                    </defs>
                    <rect width="160" height="120" fill="url(#daylight-grad-2)" />
                    <circle cx="20" cy="15" r="35" fill="#fde68a" opacity="0.25" />
                    <path
                      d="M80 20 C112 36 116 78 80 100 C44 78 48 36 80 20 Z"
                      fill="url(#leaf-healthy-grad-2)"
                      stroke="#1b4332"
                      strokeWidth="1.5"
                    />
                    <path d="M80 22 L80 98" stroke="#95d5b2" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M80 42 Q96 49 104 55" stroke="#95d5b2" strokeWidth="1" strokeLinecap="round" />
                    <path d="M80 42 Q64 49 56 55" stroke="#95d5b2" strokeWidth="1" strokeLinecap="round" />
                    <circle cx="138" cy="22" r="10" fill="#10b981" opacity="0.15" />
                    <path d="M134 22 L137 25 L143 19" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/60 shadow-none">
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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-800/80 bg-rose-100/60 px-1 py-0.2 rounded-xs border border-rose-300/50">
                      {t("home.photography.tagFlashGlare", "Flash Glare")}
                    </span>
                  </div>

                  {/* SVG: Harsh Flash Glare & Deep Shadow */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <radialGradient id="flash-glare-2" cx="50%" cy="40%" r="50%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                        <stop offset="35%" stopColor="#ffffff" stopOpacity="0.85" />
                        <stop offset="70%" stopColor="#fef08a" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#1e293b" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="deep-shadow-2" x1="0%" y1="30%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#000000" stopOpacity="0" />
                        <stop offset="60%" stopColor="#020617" stopOpacity="0.85" />
                        <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
                      </linearGradient>
                    </defs>
                    <rect width="160" height="120" fill="#0f172a" />
                    <path
                      d="M80 20 C112 36 116 78 80 100 C44 78 48 36 80 20 Z"
                      fill="#1e3a1e"
                      stroke="#0f2010"
                      strokeWidth="1.5"
                    />
                    <circle cx="80" cy="46" r="32" fill="url(#flash-glare-2)" />
                    <rect y="60" width="160" height="60" fill="url(#deep-shadow-2)" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/60 shadow-none">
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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-none">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700 shrink-0" />
                      <span>{`✓ ${t("home.photography.goodLabel", "Good")}`}</span>
                      <span className="sr-only"> ({t("home.photography.do")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-800/80 bg-emerald-100/60 px-1 py-0.2 rounded-xs border border-emerald-300/50">
                      {t("home.photography.tag7080", "70–80%")}
                    </span>
                  </div>

                  {/* SVG: Large Close-Up Leaf filling 75% frame with sharp focus */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="160" height="120" fill="#f4f8f5" />
                    <rect x="20" y="12" width="120" height="96" stroke="#10b981" strokeWidth="1" strokeDasharray="4 3" opacity="0.45" />
                    <path
                      d="M80 14 C122 28 126 88 80 106 C34 88 38 28 80 14 Z"
                      fill="#2d6a4f"
                      stroke="#1b4332"
                      strokeWidth="1.5"
                    />
                    <path d="M80 16 L80 104" stroke="#74c69d" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M80 38 Q102 46 112 54" stroke="#74c69d" strokeWidth="1.2" strokeLinecap="round" />
                    <path d="M80 38 Q58 46 48 54" stroke="#74c69d" strokeWidth="1.2" strokeLinecap="round" />
                    <circle cx="70" cy="50" r="5" fill="#b45309" stroke="#f59e0b" strokeWidth="1" />
                    <circle cx="92" cy="65" r="4" fill="#b45309" stroke="#f59e0b" strokeWidth="1" />
                    <circle cx="70" cy="50" r="10" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 2" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-emerald-200/60 shadow-none">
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
                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300 shadow-none">
                      <XCircle className="h-2.5 w-2.5 text-rose-700 shrink-0" />
                      <span>{`✕ ${t("home.photography.avoidLabel", "Avoid")}`}</span>
                      <span className="sr-only"> ({t("home.photography.dont")})</span>
                    </span>
                    <span className="text-[9px] font-mono text-rose-800/80 bg-rose-100/60 px-1 py-0.2 rounded-xs border border-rose-300/50">
                      {t("home.photography.tagBlurry", "Blurry")}
                    </span>
                  </div>

                  {/* SVG: Distant Tiny Plant & Blurry Out-Of-Focus effect */}
                  <svg
                    viewBox="0 0 160 120"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <filter id="foliar-blur-2" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2.5" />
                      </filter>
                    </defs>
                    <rect width="160" height="120" fill="#fdf2f2" />
                    <path d="M70 95 L90 95 L88 108 L72 108 Z" fill="#9a3412" opacity="0.6" />
                    <g filter="url(#foliar-blur-2)">
                      <path d="M80 72 L80 95" stroke="#78350f" strokeWidth="2" />
                      <circle cx="75" cy="70" r="10" fill="#40916c" opacity="0.7" />
                      <circle cx="85" cy="68" r="12" fill="#2d6a4f" opacity="0.7" />
                      <circle cx="80" cy="58" r="9" fill="#52b788" opacity="0.7" />
                    </g>
                    <rect x="25" y="20" width="110" height="80" stroke="#f43f5e" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
                  </svg>

                  <div className="z-10 mt-auto bg-canvas/90 backdrop-blur-xs px-1.5 py-1 rounded-xs border border-rose-200/60 shadow-none">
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
