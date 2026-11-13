"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import { Sprout, Leaf, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export const TOMATO_CONDITIONS = [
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

export const EGGPLANT_CONDITIONS = [
  "Aphids",
  "Cercospora Leaf Spot",
  "Flea Beetles",
  "Leaf Wilt",
  "Phytophthora Blight",
  "Powdery Mildew",
  "Tobacco Mosaic Virus",
  "Healthy",
] as const;

export const OKRA_CONDITIONS = [
  "Alternaria Leaf Spot",
  "Downy Mildew",
  "Leaf Curly Virus",
  "Phyllosticta Leaf Spot",
  "Powdery Mildew",
  "Healthy",
] as const;

export type BotanicalCategory = "Bacterial" | "Fungal" | "Viral & Pests" | "Healthy";

export interface ConditionCategoryGroup {
  category: BotanicalCategory;
  categoryKey: string;
  conditions: readonly string[];
}

export const TOMATO_CATEGORIES: ConditionCategoryGroup[] = [
  {
    category: "Bacterial",
    categoryKey: "home.crops.categoryBacterial",
    conditions: ["Bacterial Spot"],
  },
  {
    category: "Fungal",
    categoryKey: "home.crops.categoryFungal",
    conditions: [
      "Early Blight",
      "Late Blight",
      "Leaf Mold",
      "Septoria Leaf Spot",
      "Target Spot",
    ],
  },
  {
    category: "Viral & Pests",
    categoryKey: "home.crops.categoryViralPests",
    conditions: [
      "Mosaic Virus",
      "Spider Mites",
      "Yellow Leaf Curl Virus",
    ],
  },
  {
    category: "Healthy",
    categoryKey: "home.crops.categoryHealthy",
    conditions: ["Healthy"],
  },
];

export const EGGPLANT_CATEGORIES: ConditionCategoryGroup[] = [
  {
    category: "Bacterial",
    categoryKey: "home.crops.categoryBacterial",
    conditions: ["Leaf Wilt"],
  },
  {
    category: "Fungal",
    categoryKey: "home.crops.categoryFungal",
    conditions: [
      "Cercospora Leaf Spot",
      "Phytophthora Blight",
      "Powdery Mildew",
    ],
  },
  {
    category: "Viral & Pests",
    categoryKey: "home.crops.categoryViralPests",
    conditions: [
      "Aphids",
      "Flea Beetles",
      "Tobacco Mosaic Virus",
    ],
  },
  {
    category: "Healthy",
    categoryKey: "home.crops.categoryHealthy",
    conditions: ["Healthy"],
  },
];

export const OKRA_CATEGORIES: ConditionCategoryGroup[] = [
  {
    category: "Fungal",
    categoryKey: "home.crops.categoryFungal",
    conditions: [
      "Alternaria Leaf Spot",
      "Downy Mildew",
      "Phyllosticta Leaf Spot",
      "Powdery Mildew",
    ],
  },
  {
    category: "Viral & Pests",
    categoryKey: "home.crops.categoryViralPests",
    conditions: ["Leaf Curly Virus"],
  },
  {
    category: "Healthy",
    categoryKey: "home.crops.categoryHealthy",
    conditions: ["Healthy"],
  },
];

export const TOMATO_TOP_CONDITIONS = [
  "Bacterial Spot",
  "Early Blight",
  "Late Blight",
  "Healthy",
] as const;

export const EGGPLANT_TOP_CONDITIONS = [
  "Phytophthora Blight",
  "Cercospora Leaf Spot",
  "Flea Beetles",
  "Healthy",
] as const;

export const OKRA_TOP_CONDITIONS = [
  "Alternaria Leaf Spot",
  "Downy Mildew",
  "Leaf Curly Virus",
  "Healthy",
] as const;

export interface SupportedCropsRosterProps {
  isProcessing?: boolean;
}

export function SupportedCropsRoster({ isProcessing = false }: SupportedCropsRosterProps) {
  const { tDiagnostic } = useLanguage();
  const t = tDiagnostic;

  const [expandedCrops, setExpandedCrops] = useState<{
    tomato?: boolean;
    eggplant?: boolean;
    okra?: boolean;
  }>({});

  const toggleCropExpanded = (crop: "tomato" | "eggplant" | "okra") => {
    setExpandedCrops((prev) => ({
      ...prev,
      [crop]: !prev[crop],
    }));
  };

  const handleScanCrop = (crop: "Tomato" | "Eggplant" | "Okra") => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("croplens_selected_crop", crop);
      } catch (err) {
        console.warn("Unable to store selected crop in sessionStorage:", err);
      }
      window.dispatchEvent(
        new CustomEvent("croplens:select-crop", { detail: { crop } })
      );
      const target = document.getElementById("hero-intake-console");
      if (target) {
        if (typeof target.scrollIntoView === "function") {
          target.scrollIntoView({ behavior: "smooth" });
        } else {
          window.location.hash = "hero-intake-console";
        }
      } else {
        window.location.hash = "hero-intake-console";
      }
    }
  };

  return (
    /* =========================================================================
       BAND 5: Supported Urban Crops (Kamatis, Talong, Okra)
       Rung 2 on Botanical Neutral Ladder: bg-canvas-soft, py-12, border-b border-hairline
       ========================================================================= */
    <section
      id="supported-crops-roster"
      aria-label={t("home.crops.title")}
      className="w-full bg-canvas-soft py-12 border-b border-hairline"
    >
      <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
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

                {expandedCrops.tomato ? (
                  <div id="crop-conditions-tomato" className="space-y-2.5" data-testid="crop-conditions-tomato">
                    {TOMATO_CATEGORIES.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-ink/70 block">
                          {t(cat.categoryKey, cat.category)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.conditions.map((c) => (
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
                    ))}
                  </div>
                ) : (
                  <div id="crop-conditions-tomato" className="flex flex-wrap gap-1.5" data-testid="crop-conditions-tomato">
                    {TOMATO_TOP_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-rose-200/80 text-rose-950 bg-rose-50/50 font-medium shadow-none hover:border-rose-400 hover:bg-rose-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-rose-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => toggleCropExpanded("tomato")}
                  aria-expanded={Boolean(expandedCrops.tomato)}
                  aria-controls="crop-conditions-tomato"
                  data-testid="toggle-conditions-tomato"
                  className="inline-flex items-center gap-1 text-xs font-mono text-link hover:underline mt-1 pt-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus cursor-pointer"
                >
                  {expandedCrops.tomato ? (
                    <>
                      <span>{t("home.crops.showLess", "Show Less")}</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        {t("home.crops.showMore", "+{count} more conditions").replace(
                          "{count}",
                          String(TOMATO_CONDITIONS.length - TOMATO_TOP_CONDITIONS.length)
                        )}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleScanCrop("Tomato")}
                disabled={isProcessing}
                aria-disabled={isProcessing}
                aria-controls="hero-intake-console"
                data-testid="scan-crop-tomato"
                className={cn(
                  "w-full min-h-[48px] inline-flex items-center justify-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target cursor-pointer",
                  isProcessing && "pointer-events-none opacity-60"
                )}
              >
                {t("home.crops.scanTomatoAction", "Scan Tomato Leaf ↑")}
              </button>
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

                {expandedCrops.eggplant ? (
                  <div id="crop-conditions-eggplant" className="space-y-2.5" data-testid="crop-conditions-eggplant">
                    {EGGPLANT_CATEGORIES.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-ink/70 block">
                          {t(cat.categoryKey, cat.category)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.conditions.map((c) => (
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
                    ))}
                  </div>
                ) : (
                  <div id="crop-conditions-eggplant" className="flex flex-wrap gap-1.5" data-testid="crop-conditions-eggplant">
                    {EGGPLANT_TOP_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-purple-200/80 text-purple-950 bg-purple-50/50 font-medium shadow-none hover:border-purple-400 hover:bg-purple-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-purple-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => toggleCropExpanded("eggplant")}
                  aria-expanded={Boolean(expandedCrops.eggplant)}
                  aria-controls="crop-conditions-eggplant"
                  data-testid="toggle-conditions-eggplant"
                  className="inline-flex items-center gap-1 text-xs font-mono text-link hover:underline mt-1 pt-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus cursor-pointer"
                >
                  {expandedCrops.eggplant ? (
                    <>
                      <span>{t("home.crops.showLess", "Show Less")}</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        {t("home.crops.showMore", "+{count} more conditions").replace(
                          "{count}",
                          String(EGGPLANT_CONDITIONS.length - EGGPLANT_TOP_CONDITIONS.length)
                        )}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleScanCrop("Eggplant")}
                disabled={isProcessing}
                aria-disabled={isProcessing}
                aria-controls="hero-intake-console"
                data-testid="scan-crop-eggplant"
                className={cn(
                  "w-full min-h-[48px] inline-flex items-center justify-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target cursor-pointer",
                  isProcessing && "pointer-events-none opacity-60"
                )}
              >
                {t("home.crops.scanEggplantAction", "Scan Eggplant Leaf ↑")}
              </button>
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

                {expandedCrops.okra ? (
                  <div id="crop-conditions-okra" className="space-y-2.5" data-testid="crop-conditions-okra">
                    {OKRA_CATEGORIES.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-ink/70 block">
                          {t(cat.categoryKey, cat.category)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.conditions.map((c) => (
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
                    ))}
                  </div>
                ) : (
                  <div id="crop-conditions-okra" className="flex flex-wrap gap-1.5" data-testid="crop-conditions-okra">
                    {OKRA_TOP_CONDITIONS.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-xs border border-amber-200/80 text-amber-950 bg-amber-50/50 font-medium shadow-none hover:border-amber-400 hover:bg-amber-50 transition-colors"
                      >
                        <span className="h-1 w-1 rounded-full bg-amber-500/70 shrink-0" aria-hidden="true" />
                        {t(`condition.${c}`, c)}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => toggleCropExpanded("okra")}
                  aria-expanded={Boolean(expandedCrops.okra)}
                  aria-controls="crop-conditions-okra"
                  data-testid="toggle-conditions-okra"
                  className="inline-flex items-center gap-1 text-xs font-mono text-link hover:underline mt-1 pt-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus cursor-pointer"
                >
                  {expandedCrops.okra ? (
                    <>
                      <span>{t("home.crops.showLess", "Show Less")}</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        {t("home.crops.showMore", "+{count} more conditions").replace(
                          "{count}",
                          String(OKRA_CONDITIONS.length - OKRA_TOP_CONDITIONS.length)
                        )}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleScanCrop("Okra")}
                disabled={isProcessing}
                aria-disabled={isProcessing}
                aria-controls="hero-intake-console"
                data-testid="scan-crop-okra"
                className={cn(
                  "w-full min-h-[48px] inline-flex items-center justify-center py-2.5 px-4 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas text-xs font-semibold text-link hover:underline focus-visible:ring-2 focus-visible:ring-focus field-touch-target cursor-pointer",
                  isProcessing && "pointer-events-none opacity-60"
                )}
              >
                {t("home.crops.scanOkraAction", "Scan Okra Leaf ↑")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SupportedCropsRoster;
