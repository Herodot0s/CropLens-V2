"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
  Portal,
} from "@/components/ui/dialog";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { PhasedRemediation } from "@/components/phased-remediation";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { AdvisorySourcesSection, CitationChipList } from "@/components/advisory-sources-section";
import { useLanguage } from "@/components/language-provider";
import { getCropDisplayName } from "@/lib/i18n";
import {
  filterDiagnosticClasses,
  findDeepLinkedClass,
  resolveActiveAdvisory,
  resolveCitationChips,
  type DiagnosticClassCatalogEntry,
  type EtiologyCategory,
} from "@/lib/advisory";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Bug,
  Camera,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Droplets,
  FlaskConical,
  Leaf,
  Maximize2,
  RotateCcw,
  Search,
  ShieldCheck,
  Sprout,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "./classes-catalog.css";

export interface ClassesCatalogClientProps {
  classes: DiagnosticClassCatalogEntry[];
  initialCrop?: string;
  initialCategory?: EtiologyCategory | "all";
  initialSearch?: string;
  initialSelectedClassId?: number | null;
}

const CROP_FILTERS: Array<{
  id: "all" | "tomato" | "eggplant" | "okra";
  key: string;
  defaultLabel: string;
}> = [
  { id: "all", key: "classes.allCrops", defaultLabel: "All Crops" },
  { id: "tomato", key: "crop.tomato", defaultLabel: "Tomato" },
  { id: "eggplant", key: "crop.eggplant", defaultLabel: "Eggplant" },
  { id: "okra", key: "crop.okra", defaultLabel: "Okra" },
];

const TAXONOMY_FILTERS: Array<{
  id: EtiologyCategory | "all";
  key: string;
  defaultLabel: string;
}> = [
  { id: "all", key: "classes.allCategories", defaultLabel: "All Categories" },
  { id: "Fungal", key: "classes.categoryFungal", defaultLabel: "Fungal" },
  { id: "Viral & Pests", key: "classes.categoryViralPests", defaultLabel: "Viral & Pests" },
  { id: "Bacterial", key: "classes.categoryBacterial", defaultLabel: "Bacterial" },
  { id: "Healthy", key: "classes.categoryHealthy", defaultLabel: "Healthy Leaves" },
];

const CATEGORY_LABEL_MAP: Record<
  EtiologyCategory,
  { key: string; defaultLabel: string }
> = {
  Fungal: { key: "classes.categoryFungal", defaultLabel: "Fungal" },
  "Viral & Pests": { key: "classes.categoryViralPests", defaultLabel: "Viral & Pests" },
  Bacterial: { key: "classes.categoryBacterial", defaultLabel: "Bacterial" },
  Healthy: { key: "classes.categoryHealthy", defaultLabel: "Healthy Leaves" },
};

const ETIOLOGY_THEME: Record<
  EtiologyCategory,
  {
    bgClass: string;
    borderClass: string;
    inkClass: string;
    activeBorderClass: string;
    accentBarClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Healthy: {
    bgClass: "bg-etiology-healthy-bg",
    borderClass: "border-etiology-healthy-border",
    inkClass: "text-etiology-healthy-ink",
    activeBorderClass: "border-etiology-healthy-ink",
    accentBarClass: "bg-etiology-healthy-accent",
    Icon: Sprout,
  },
  Fungal: {
    bgClass: "bg-etiology-fungal-bg",
    borderClass: "border-etiology-fungal-border",
    inkClass: "text-etiology-fungal-ink",
    activeBorderClass: "border-etiology-fungal-ink",
    accentBarClass: "bg-etiology-fungal-accent",
    Icon: CircleDot,
  },
  Bacterial: {
    bgClass: "bg-etiology-bacterial-bg",
    borderClass: "border-etiology-bacterial-border",
    inkClass: "text-etiology-bacterial-ink",
    activeBorderClass: "border-etiology-bacterial-ink",
    accentBarClass: "bg-etiology-bacterial-accent",
    Icon: Droplets,
  },
  "Viral & Pests": {
    bgClass: "bg-etiology-viral-bg",
    borderClass: "border-etiology-viral-border",
    inkClass: "text-etiology-viral-ink",
    activeBorderClass: "border-etiology-viral-ink",
    accentBarClass: "bg-etiology-viral-accent",
    Icon: Bug,
  },
};

const CROP_THEME: Record<
  "Tomato" | "Eggplant" | "Okra",
  {
    bgClass: string;
    borderClass: string;
    inkClass: string;
    dotClass: string;
    activeDotClass: string;
  }
> = {
  Tomato: {
    bgClass: "bg-crop-tomato-bg",
    borderClass: "border-crop-tomato-border",
    inkClass: "text-crop-tomato-ink",
    dotClass: "bg-crop-tomato-ink",
    activeDotClass: "bg-crop-tomato-border",
  },
  Eggplant: {
    bgClass: "bg-crop-eggplant-bg",
    borderClass: "border-crop-eggplant-border",
    inkClass: "text-crop-eggplant-ink",
    dotClass: "bg-crop-eggplant-ink",
    activeDotClass: "bg-crop-eggplant-border",
  },
  Okra: {
    bgClass: "bg-crop-okra-bg",
    borderClass: "border-crop-okra-border",
    inkClass: "text-crop-okra-ink",
    dotClass: "bg-crop-okra-ink",
    activeDotClass: "bg-crop-okra-border",
  },
};

const CROP_ID_TO_KEY: Record<string, "Tomato" | "Eggplant" | "Okra"> = {
  tomato: "Tomato",
  eggplant: "Eggplant",
  okra: "Okra",
};

const HERO_PLATE_IDS: Record<"all" | "tomato" | "eggplant" | "okra", readonly number[]> = {
  all: [15, 1, 11],
  tomato: [15, 16, 14],
  eggplant: [1, 3, 4],
  okra: [8, 11, 10],
};

function getHeroSpecimenPlates(
  classes: DiagnosticClassCatalogEntry[],
  selectedCrop: string
): DiagnosticClassCatalogEntry[] {
  const normalized = selectedCrop.trim().toLowerCase();
  const key =
    normalized === "tomato" || normalized === "eggplant" || normalized === "okra"
      ? normalized
      : "all";
  const pool =
    key === "all"
      ? classes
      : classes.filter((entry) => entry.crop.toLowerCase() === key);
  const preferredIds = HERO_PLATE_IDS[key];
  const selected: DiagnosticClassCatalogEntry[] = [];
  const seen = new Set<number>();

  for (const id of preferredIds) {
    const match = pool.find((entry) => entry.classId === id);
    if (match && !seen.has(match.classId)) {
      selected.push(match);
      seen.add(match.classId);
    }
  }

  for (const candidate of pool) {
    if (selected.length >= 3) break;
    if (!seen.has(candidate.classId)) {
      selected.push(candidate);
      seen.add(candidate.classId);
    }
  }

  for (const fallback of classes) {
    if (selected.length >= 3) break;
    if (!seen.has(fallback.classId)) {
      selected.push(fallback);
      seen.add(fallback.classId);
    }
  }

  return selected.slice(0, 3);
}

/**
 * Scroll-linked word-highlight moment for Band 4's closing headline.
 * Renders an unsplit plain string during SSR, initial paint, and reduced-motion
 * so server-rendered text assertions and no-JS readability remain verbatim.
 */
function WordHighlightHeading({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [hasMounted, setHasMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [litCount, setLitCount] = useState(0);

  const tokens = useMemo(() => text.split(/(\s+)/), [text]);
  const wordCount = useMemo(
    () => tokens.filter((tok) => tok.trim().length > 0).length,
    [tokens]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    setHasMounted(true);

    const mql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const isReduced = Boolean(mql?.matches);
    setPrefersReducedMotion(isReduced);

    if (isReduced || wordCount === 0) {
      setLitCount(wordCount);
      return;
    }

    let rafId = 0;
    let prevCount = -1;

    const updateHighlight = () => {
      rafId = 0;
      const el = headingRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.9;
      const end = vh * 0.45;
      const raw = (start - rect.top) / Math.max(1, start - end + rect.height);
      const progress = Math.max(0, Math.min(1, raw));
      const atEnd =
        vh + window.scrollY >= document.documentElement.scrollHeight - 4;
      const nextCount = atEnd ? wordCount : Math.round(progress * wordCount);
      if (nextCount !== prevCount) {
        prevCount = nextCount;
        setLitCount(nextCount);
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateHighlight);
      }
    };

    updateHighlight();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [wordCount]);

  if (!hasMounted || prefersReducedMotion) {
    return (
      <h2 ref={headingRef} className={className}>
        {text}
      </h2>
    );
  }

  let wordIdx = 0;
  return (
    <h2 ref={headingRef} className={className}>
      {tokens.map((tok, i) => {
        if (!tok.trim()) {
          return <React.Fragment key={i}>{tok}</React.Fragment>;
        }
        const currentWordIdx = wordIdx++;
        return (
          <span
            key={i}
            className={cn(
              "classes-wh-word",
              currentWordIdx < litCount && "is-lit"
            )}
          >
            {tok}
          </span>
        );
      })}
    </h2>
  );
}

/** Returns the previous or next entry in filteredClasses, wrapping at list boundaries. */
export function getSteppedClassEntry(
  entries: DiagnosticClassCatalogEntry[],
  current: DiagnosticClassCatalogEntry | null,
  delta: -1 | 1
): DiagnosticClassCatalogEntry | null {
  if (entries.length <= 1 || !current) return null;
  const currentIdx = entries.findIndex((c) => c.classId === current.classId);
  const baseIdx = currentIdx >= 0 ? currentIdx : 0;
  const nextIdx = (baseIdx + delta + entries.length) % entries.length;
  return entries[nextIdx] ?? null;
}

export function ClassesCatalogClient({
  classes,
  initialCrop = "all",
  initialCategory = "all",
  initialSearch = "",
  initialSelectedClassId = null,
}: ClassesCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, tDiagnostic, diagnosticLanguage } = useLanguage();
  const tDiag = tDiagnostic ?? t;

  const getCategoryLabel = useCallback(
    (category: EtiologyCategory): string => {
      const meta = CATEGORY_LABEL_MAP[category];
      return tDiag(meta.key, meta.defaultLabel);
    },
    [tDiag]
  );

  const [selectedCrop, setSelectedCrop] = useState<string>(initialCrop);
  const [selectedCategory, setSelectedCategory] = useState<EtiologyCategory | "all">(
    initialCategory
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [activeClass, setActiveClass] = useState<DiagnosticClassCatalogEntry | null>(() => {
    if (initialSelectedClassId !== null && initialSelectedClassId !== undefined) {
      return classes.find((c) => c.classId === initialSelectedClassId) ?? null;
    }
    return null;
  });
  const [isZoomed, setIsZoomed] = useState(false);

  // Sync deep-link query params (?crop=Okra&condition=Cercospora+Leaf+Spot or ?classId=9)
  useEffect(() => {
    if (!searchParams) return;
    const cropParam = searchParams.get("crop");
    const conditionParam = searchParams.get("condition");
    const classIdParam = searchParams.get("classId");

    if (cropParam) {
      const normalizedCrop = cropParam.trim().toLowerCase();
      if (["tomato", "eggplant", "okra", "all"].includes(normalizedCrop)) {
        setSelectedCrop(normalizedCrop);
      }
    }

    if (conditionParam || classIdParam) {
      const matched = findDeepLinkedClass(classes, {
        classIdParam,
        cropParam,
        conditionParam,
      });
      if (matched) {
        setActiveClass(matched);
        setIsZoomed(false);
        if (!cropParam) {
          setSelectedCrop(matched.crop.toLowerCase());
        }
      }
    }
  }, [searchParams, classes]);

  const heroSpecimens = useMemo(
    () => getHeroSpecimenPlates(classes, selectedCrop),
    [classes, selectedCrop]
  );

  const filteredClasses = useMemo(() => {
    return filterDiagnosticClasses(classes, {
      crop: selectedCrop,
      category: selectedCategory,
      search: searchQuery,
    });
  }, [classes, selectedCrop, selectedCategory, searchQuery]);

  const activeClassIndex = useMemo(() => {
    if (!activeClass) return -1;
    return filteredClasses.findIndex((c) => c.classId === activeClass.classId);
  }, [activeClass, filteredClasses]);

  const stepActiveClass = useCallback(
    (delta: -1 | 1) => {
      const nextEntry = getSteppedClassEntry(filteredClasses, activeClass, delta);
      if (nextEntry) {
        setActiveClass(nextEntry);
        setIsZoomed(false);
      }
    },
    [activeClass, filteredClasses]
  );

  useEffect(() => {
    if (!activeClass || typeof window === "undefined") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      if (
        tagName === "input" ||
        tagName === "textarea" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepActiveClass(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepActiveClass(-1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeClass, stepActiveClass]);

  const { categoryCounts, totalForSelectedCrop } = useMemo(() => {
    const scopedByCropAndSearch = filterDiagnosticClasses(classes, {
      crop: selectedCrop,
      category: "all",
      search: searchQuery,
    });
    const counts: Record<EtiologyCategory, number> = {
      Fungal: 0,
      "Viral & Pests": 0,
      Bacterial: 0,
      Healthy: 0,
    };
    for (const c of scopedByCropAndSearch) {
      counts[c.category] = (counts[c.category] ?? 0) + 1;
    }
    return {
      categoryCounts: counts,
      totalForSelectedCrop: scopedByCropAndSearch.length,
    };
  }, [classes, selectedCrop, searchQuery]);

  const cropCounts = useMemo(() => {
    const scopedByCategoryAndSearch = filterDiagnosticClasses(classes, {
      crop: "all",
      category: selectedCategory,
      search: searchQuery,
    });
    const counts: Record<"all" | "tomato" | "eggplant" | "okra", number> = {
      all: scopedByCategoryAndSearch.length,
      tomato: 0,
      eggplant: 0,
      okra: 0,
    };
    for (const c of scopedByCategoryAndSearch) {
      const key = c.crop.toLowerCase() as "tomato" | "eggplant" | "okra";
      if (key in counts) {
        counts[key] += 1;
      }
    }
    return counts;
  }, [classes, selectedCategory, searchQuery]);

  const hasActiveFilters =
    selectedCrop !== "all" || selectedCategory !== "all" || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCrop("all");
    setSelectedCategory("all");
    setSearchQuery("");
  };

  const openClassModal = (entry: DiagnosticClassCatalogEntry) => {
    setActiveClass(entry);
    setIsZoomed(false);
  };

  const handleScanCrop = (crop: "Eggplant" | "Okra" | "Tomato") => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("croplens_selected_crop", crop);
      } catch (err) {
        console.warn("Unable to store selected crop in sessionStorage:", err);
      }
    }
    setActiveClass(null);
    router.push(`/scan?crop=${crop.toLowerCase()}`);
  };

  const activeAdvisoryResolution = activeClass
    ? resolveActiveAdvisory(activeClass, diagnosticLanguage)
    : null;
  const activeLangBlock = activeAdvisoryResolution?.activeLangBlock ?? null;

  const activeEtiologyTheme = activeClass ? ETIOLOGY_THEME[activeClass.category] : null;
  const activeCropTheme = activeClass ? CROP_THEME[activeClass.crop] : null;
  const ActiveCategoryIcon = activeEtiologyTheme ? activeEtiologyTheme.Icon : null;

  return (
    <div className="min-h-screen bg-canvas text-ink antialiased overflow-x-hidden selection:bg-accent-gold-soft selection:text-ink">
      {/* =====================================================================
          BAND 1: Specimen-Led Editorial Opening Band (Warm Linen Rung 4)
          ===================================================================== */}
      <section
        aria-label="Leaf Disease & Pest Guide Header"
        className="w-full bg-canvas-warm border-b border-hairline pt-5 pb-7 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12"
      >
        <div
          className="container max-w-[1140px] mx-auto px-4 sm:px-8"
          lang={diagnosticLanguage}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Left Column: Editorial Headline, Gold Rule, Subtitle & Scoped [EN | FIL] */}
            <div className="lg:col-span-6 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-xs font-mono font-medium text-ink/75 tabular-nums">
                  <BookOpen className="h-3.5 w-3.5 text-brand-mark shrink-0" aria-hidden="true" />
                  <span>
                    {tDiag("classes.eyebrow", "QCU Urban Farming Guide • 24 Plant Conditions")}
                  </span>
                </p>
                <DiagnosticLanguageToggle size="sm" />
              </div>

              <div className="space-y-3">
                <h1 className="classes-enter-1 font-serif text-[32px] sm:text-4xl lg:text-[44px] font-normal text-ink leading-[1.12]">
                  {tDiag("classes.title", "Leaf Disease & Pest Guide")}
                </h1>

                <div
                  className="classes-enter-2 w-10 h-1 bg-accent-gold rounded-none"
                  aria-hidden="true"
                />

                <p className="classes-enter-3 text-sm sm:text-base text-ink/80 leading-[1.55] max-w-[54ch]">
                  {tDiag(
                    "classes.subtitle",
                    "Browse all 24 leaf diseases, pests, and healthy leaf guides across Tomato, Eggplant, and Okra — with real leaf photos, symptoms to look for, and practical 3-step care."
                  )}
                </p>
              </div>
            </div>

            {/* Right Column: Interactive Zero-Caption 3-Specimen Herbarium Trio */}
            {heroSpecimens.length > 0 && (
              <div className="lg:col-span-6 min-w-0">
                <div className="grid grid-cols-3 sm:grid-cols-12 sm:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:gap-2.5 lg:gap-3">
                  {heroSpecimens.map((specimen, idx) => {
                    const specLangBlock =
                      diagnosticLanguage === "fil"
                        ? specimen.standardAdvisory.fil
                        : specimen.standardAdvisory.en;
                    const specCropDisplay = getCropDisplayName(
                      specimen.crop,
                      diagnosticLanguage,
                      specimen.crop_fil
                    );
                    const isFocal = idx === 0;

                    return (
                      <button
                        key={specimen.classId}
                        type="button"
                        onClick={() => openClassModal(specimen)}
                        aria-label={`${tDiag("classes.inspectCta", "View Symptoms & Care")}: ${specLangBlock.title} (${specCropDisplay})`}
                        className={cn(
                          "classes-hero-plate relative w-full overflow-hidden border border-hairline bg-canvas cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none transition-colors hover:border-ink",
                          isFocal
                            ? "col-span-1 aspect-[4/3] sm:col-span-7 sm:row-span-2 sm:aspect-[5/4] rounded-xs sm:rounded-md"
                            : "col-span-1 aspect-[4/3] sm:col-span-5 sm:row-span-1 sm:aspect-auto sm:h-full rounded-xs sm:rounded-md"
                        )}
                      >
                        <img
                          src={specimen.imagePath}
                          alt={`${specCropDisplay} — ${specLangBlock.title}`}
                          width={640}
                          height={480}
                          loading="eager"
                          decoding="async"
                          className="classes-plate-img classes-enter-media absolute inset-0 h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 2: Full-Bleed In-Flow Filter Instrument Console (Rung 2: bg-canvas-soft)
          ===================================================================== */}
      <section
        aria-label="Catalog Filters"
        className="w-full bg-canvas-soft border-b border-hairline py-4 sm:py-5"
        lang={diagnosticLanguage}
      >
        <div className="container max-w-[1140px] mx-auto px-4 sm:px-8 space-y-3.5">
          {/* Upper Row: Search Input + Crop Species Segmented Control */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
            <div className="relative w-full lg:w-[340px] xl:w-[360px] shrink-0 lg:order-2">
              <Search
                className="h-4 w-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="classes-search-input"
                aria-label={tDiag(
                  "classes.searchPlaceholder",
                  "Search disease, pest, Filipino, or crop..."
                )}
                placeholder={tDiag(
                  "classes.searchPlaceholder",
                  "Search disease, pest, Filipino, or crop..."
                )}
                className="field-touch-target min-h-[48px] w-full rounded-sm border border-field-border bg-canvas pl-10 pr-11 py-2 text-sm text-ink placeholder:text-ink/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="field-touch-target min-h-[48px] min-w-[48px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-xs text-ink/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter by crop species"
              className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 lg:order-1"
            >
              {CROP_FILTERS.map((cropOption) => {
                const isActive = selectedCrop === cropOption.id;
                const cropKey = CROP_ID_TO_KEY[cropOption.id];
                const cropTheme = cropKey ? CROP_THEME[cropKey] : null;
                const cropLabel = tDiag(cropOption.key, cropOption.defaultLabel);
                return (
                  <button
                    key={cropOption.id}
                    type="button"
                    data-testid={`filter-crop-${cropOption.id}`}
                    aria-pressed={isActive}
                    onClick={() => setSelectedCrop(cropOption.id)}
                    className={cn(
                      "classes-btn-step field-touch-target min-h-[48px] px-3.5 sm:px-4 py-2 rounded-xs border text-xs font-semibold inline-flex items-center justify-between sm:justify-start gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none min-w-0",
                      isActive
                        ? "bg-[#2a2e2a] text-white border-[#2a2e2a]"
                        : "bg-canvas text-ink border-hairline hover:bg-canvas-tint hover:border-ink"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      {cropTheme && (
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full shrink-0",
                            isActive ? cropTheme.activeDotClass : cropTheme.dotClass
                          )}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate sm:whitespace-nowrap">{cropLabel}</span>
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xs tabular-nums shrink-0",
                        isActive ? "text-white/85" : "text-ink/70"
                      )}
                    >
                      {cropCounts[cropOption.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lower Row: Etiology Category Filters + Result Count & Reset */}
          <div
            data-testid="classes-taxonomic-strip"
            className="border-t border-hairline/80 pt-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-canvas-soft"
          >
            <div
              role="group"
              aria-label="Filter by pathology category"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              {TAXONOMY_FILTERS.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const slug = cat.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                const catTheme = cat.id !== "all" ? ETIOLOGY_THEME[cat.id] : null;
                const CatIcon = catTheme ? catTheme.Icon : null;
                const catCount =
                  cat.id === "all"
                    ? totalForSelectedCrop
                    : categoryCounts[cat.id] ?? 0;
                const catLabel = tDiag(cat.key, cat.defaultLabel);

                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`filter-category-${slug}`}
                    aria-pressed={isActive}
                    onClick={() =>
                      setSelectedCategory((prev) =>
                        cat.id === "all" ? "all" : prev === cat.id ? "all" : cat.id
                      )
                    }
                    className={cn(
                      "classes-btn-step field-touch-target min-h-[48px] px-3 py-1.5 rounded-xs border text-xs font-mono inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none",
                      isActive
                        ? catTheme
                          ? `${catTheme.bgClass} ${catTheme.inkClass} ${catTheme.activeBorderClass} font-bold`
                          : "bg-[#2a2e2a] text-white border-[#2a2e2a] font-semibold"
                        : "bg-canvas text-ink border-hairline hover:border-ink font-medium"
                    )}
                  >
                    {catTheme && CatIcon && (
                      <CatIcon
                        className={cn("h-3.5 w-3.5 shrink-0", catTheme.inkClass)}
                        aria-hidden="true"
                      />
                    )}
                    <span className="tabular-nums font-bold">{catCount}</span><span>{catLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0 pt-0.5 lg:pt-0">
              <span
                data-testid="classes-count-summary"
                className="font-mono text-xs text-ink/80 tabular-nums"
              >
                {tDiag(
                  "classes.showingCount",
                  "Showing {shown} of {total} Plant Conditions"
                )
                  .replace("{shown}", String(filteredClasses.length))
                  .replace("{total}", String(classes.length))}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  data-testid="classes-reset-filters"
                  className="classes-btn-step field-touch-target min-h-[48px] px-3 rounded-xs border border-hairline bg-canvas text-xs font-mono text-link hover:border-link hover:underline inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tDiag("classes.reset", "Reset")}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3: 24-Class Archival Herbarium Specimen Catalog (bg-canvas)
          ===================================================================== */}
      <section aria-label="Diagnostic Class Catalog Grid" className="w-full py-7 sm:py-10 lg:py-12 bg-canvas">
        <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
          {filteredClasses.length === 0 ? (
            <div
              data-testid="classes-empty-state"
              lang={diagnosticLanguage}
              className="rounded-md border border-dashed border-field-border bg-canvas-soft px-6 py-12 sm:py-16 text-center space-y-4 shadow-none"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xs bg-canvas border border-hairline text-ink">
                <Leaf className="h-6 w-6 text-brand-mark" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                  {tDiag("classes.emptyTitle", "No matching conditions found")}
                </h2>
                <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
                  {tDiag(
                    "classes.emptyDesc",
                    "Try clearing your search or switching crop and category filters to browse all 24 plant conditions."
                  )}
                </p>
              </div>
              <Button
                type="button"
                onClick={resetFilters}
                className="classes-btn-step field-touch-target min-h-[48px] px-6 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] text-white text-xs font-semibold shadow-none"
              >
                {tDiag("classes.showAll", "Show All 24 Conditions")}
              </Button>
            </div>
          ) : (
            <div
              data-testid="classes-grid"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6"
            >
              {filteredClasses.map((entry) => {
                const langBlock =
                  diagnosticLanguage === "fil"
                    ? entry.standardAdvisory.fil
                    : entry.standardAdvisory.en;
                const secondaryTitle =
                  diagnosticLanguage === "fil" ? entry.condition_en : entry.vernacular_name;
                const cropDisplay = getCropDisplayName(
                  entry.crop,
                  diagnosticLanguage,
                  entry.crop_fil
                );
                const localizedCategory = getCategoryLabel(entry.category);
                const formattedId = `#${String(entry.classId).padStart(2, "0")}`;
                const theme = ETIOLOGY_THEME[entry.category];
                const CategoryIcon = theme.Icon;
                const cropTheme = CROP_THEME[entry.crop];

                return (
                  <article
                    key={entry.classId}
                    data-testid={`class-card-${entry.classId}`}
                    className="classes-plate-card group relative flex flex-col justify-between overflow-hidden rounded-md border border-hairline bg-canvas shadow-none"
                  >
                    {/* 2px Semantic Etiology Top Hairline */}
                    <div
                      className={cn("h-[2px] w-full shrink-0", theme.accentBarClass)}
                      aria-hidden="true"
                    />

                    {/* Compact Mobile Horizontal Touch Row (<640px, ADR-0031) */}
                    <button
                      type="button"
                      onClick={() => openClassModal(entry)}
                      aria-label={`${tDiag("classes.inspectCta", "View Symptoms & Care")}: ${langBlock.title} (${cropDisplay})`}
                      className="flex sm:hidden items-center gap-3.5 p-3 min-h-[84px] w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                    >
                      <div className="h-[72px] w-[72px] shrink-0 rounded-xs overflow-hidden border border-hairline bg-canvas-warm">
                        <img
                          src={entry.imagePath}
                          alt={`${cropDisplay} — ${langBlock.title}`}
                          width={72}
                          height={72}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5" lang={diagnosticLanguage}>
                        <h2 className="font-serif text-base font-normal text-ink leading-snug line-clamp-1">
                          {langBlock.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className={cn(
                              "rounded-xs font-mono text-xs px-1.5 py-0.5 shadow-none inline-flex items-center gap-1 border",
                              cropTheme.bgClass,
                              cropTheme.inkClass,
                              cropTheme.borderClass
                            )}
                          >
                            <span
                              className={cn("h-1.5 w-1.5 rounded-full shrink-0", cropTheme.dotClass)}
                              aria-hidden="true"
                            />
                            <span>{cropDisplay}</span>
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded-xs font-mono text-xs px-1.5 py-0.5 shadow-none inline-flex items-center gap-1 border",
                              theme.bgClass,
                              theme.inkClass,
                              theme.borderClass
                            )}
                          >
                            <CategoryIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{localizedCategory}</span>
                          </Badge>
                        </div>
                        <p className="text-xs text-ink/75 line-clamp-1">
                          {langBlock.clinical_description}
                        </p>
                      </div>

                      <ChevronRight
                        className="classes-arrow h-4 w-4 shrink-0 text-ink/60"
                        aria-hidden="true"
                      />
                    </button>

                    {/* Desktop / Tablet Archival Herbarium Specimen Plate (sm:+) */}
                    <div className="hidden sm:flex sm:flex-col sm:justify-between sm:flex-1">
                      <div className="flex-1 flex flex-col">
                        {/* Edge-to-Edge Reference Specimen Image (Zero Overlay Badges or Captions) */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-canvas-warm">
                          <img
                            src={entry.imagePath}
                            alt={`${cropDisplay} — ${langBlock.title}`}
                            width={640}
                            height={480}
                            loading="lazy"
                            decoding="async"
                            className="classes-plate-img h-full w-full object-cover"
                          />
                        </div>

                        {/* Specimen Metadata, Title & Ruled Morphological Specs */}
                        <div
                          className="p-5 flex-1 flex flex-col justify-between gap-4"
                          lang={diagnosticLanguage}
                        >
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-medium text-ink/65 tabular-nums">
                                  {formattedId}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className={cn(
                                    "rounded-xs font-mono text-xs px-2 py-0.5 shadow-none inline-flex items-center gap-1.5 border",
                                    cropTheme.bgClass,
                                    cropTheme.inkClass,
                                    cropTheme.borderClass
                                  )}
                                >
                                  <span
                                    className={cn("h-2 w-2 rounded-full shrink-0", cropTheme.dotClass)}
                                    aria-hidden="true"
                                  />
                                  <span>{cropDisplay}</span>
                                </Badge>
                              </div>

                              <Badge
                                variant="outline"
                                className={cn(
                                  "rounded-xs font-mono text-xs px-2 py-0.5 shadow-none inline-flex items-center gap-1 border",
                                  theme.bgClass,
                                  theme.inkClass,
                                  theme.borderClass
                                )}
                              >
                                <CategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{localizedCategory}</span>
                              </Badge>
                            </div>

                            <div className="space-y-1">
                              <h2 className="font-serif text-[20px] font-normal text-ink leading-[1.24]">
                                {langBlock.title}
                              </h2>
                              <p className="text-xs font-medium text-ink/70">{secondaryTitle}</p>
                            </div>

                            <p className="text-sm text-ink/80 leading-[1.5] line-clamp-2">
                              {langBlock.clinical_description}
                            </p>
                          </div>

                          {/* Ruled Morphological Specification Rows (Zero Box-in-Box Nesting) */}
                          <dl className="border-t border-hairline/80 pt-3 space-y-2 text-xs">
                            <div className="flex items-start gap-2">
                              <dt className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink/75 shrink-0">
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full shrink-0",
                                    theme.accentBarClass
                                  )}
                                  aria-hidden="true"
                                />
                                <span>
                                  {tDiag("classes.spotSizeLabel", "Spot Size:")}
                                </span>
                              </dt>
                              <dd className="text-ink min-w-0">
                                {langBlock.symptom_profile.spot_diameter}
                              </dd>
                            </div>
                            <div className="flex items-start gap-2 border-t border-hairline/50 pt-2">
                              <dt className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink/75 shrink-0">
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full shrink-0",
                                    theme.accentBarClass
                                  )}
                                  aria-hidden="true"
                                />
                                <span>
                                  {tDiag("classes.leafTextureLabel", "Leaf Texture:")}
                                </span>
                              </dt>
                              <dd className="text-ink min-w-0">
                                {langBlock.symptom_profile.leaf_texture}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      {/* Flush Hairline-Separated Card Action (Single Stretched Trigger) */}
                      <div className="border-t border-hairline/80 bg-canvas-soft/60 group-hover:bg-canvas-soft transition-colors px-5 py-0.5">
                        <button
                          type="button"
                          data-testid={`inspect-class-${entry.classId}`}
                          onClick={() => openClassModal(entry)}
                          aria-label={`${tDiag("classes.inspectCta", "View Symptoms & Care")}: ${langBlock.title} (${cropDisplay})`}
                          className="field-touch-target min-h-[48px] w-full flex items-center justify-between text-xs font-semibold text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs after:absolute after:inset-0 after:content-['']"
                        >
                          <span>{tDiag("classes.inspectCta", "View Symptoms & Care")}</span>
                          <ChevronRight
                            className="classes-arrow h-4 w-4 shrink-0 text-ink/70 group-hover:text-ink"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          BAND 4: Closing Field Dispatch Band (band-forest #2c4834 + word-highlight)
          ===================================================================== */}
      <section
        aria-label="Live Leaf Diagnostic Dispatch"
        data-testid="classes-field-dispatch-band"
        data-moment="word-highlight"
        lang={diagnosticLanguage}
        className="w-full bg-band-forest text-on-primary pt-12 md:pt-16 pb-24 md:pb-16 border-t border-white/10"
      >
        <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="w-10 h-1 bg-accent-gold rounded-none" aria-hidden="true" />
              <WordHighlightHeading
                text={tDiag("classes.dispatchTitle", "Checking a real leaf in your garden?")}
                className="font-serif text-3xl sm:text-4xl font-normal text-white leading-[1.16]"
              />
              <p className="text-sm sm:text-base text-band-teal leading-relaxed max-w-[54ch]">
                {tDiag(
                  "classes.dispatchDesc",
                  "Open the leaf scanner to snap or upload a leaf photo and get 3-step care guidance."
                )}
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 w-full">
              {(["Tomato", "Eggplant", "Okra"] as const).map((cropName) => {
                const cTheme = CROP_THEME[cropName];
                const localizedCrop = getCropDisplayName(cropName, diagnosticLanguage);
                return (
                  <Button
                    key={cropName}
                    type="button"
                    data-testid={`dispatch-scan-${cropName.toLowerCase()}`}
                    onClick={() => handleScanCrop(cropName)}
                    className="classes-btn-step field-touch-target min-h-[48px] w-full px-5 py-3 rounded-xs bg-canvas text-ink hover:bg-accent-gold-soft font-semibold text-xs inline-flex items-center justify-center gap-2.5 shadow-none border-0"
                  >
                    <span
                      className={cn("h-2.5 w-2.5 rounded-full shrink-0", cTheme.dotClass)}
                      aria-hidden="true"
                    />
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {tDiag("classes.scanCropCta", "Scan {crop} Leaf →").replace(
                        "{crop}",
                        localizedCrop
                      )}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          DETAIL INSPECTION DIALOG (Herbarium Specimen Dossier, Ark UI Modal)
          ===================================================================== */}
      {activeClass && activeLangBlock && activeEtiologyTheme && activeCropTheme && ActiveCategoryIcon && (
        <DialogRoot
          open={true}
          onOpenChange={(details) => {
            if (!details.open) {
              setActiveClass(null);
              setIsZoomed(false);
            }
          }}
        >
          <Portal>
            <DialogBackdrop className="fixed inset-0 z-[60] bg-ink/65 backdrop-blur-none pointer-events-auto" />
            <DialogPositioner className="fixed inset-0 z-[60] pt-4 pb-4 px-2 sm:p-6 flex items-end sm:items-center justify-center overflow-hidden pointer-events-auto">
              <DialogContent
                data-testid="class-detail-modal"
                lang={diagnosticLanguage}
                className="relative z-[60] max-w-5xl w-full max-h-[88dvh] sm:max-h-[92vh] flex flex-col overflow-hidden rounded-t-xl sm:rounded-md bg-canvas border-t sm:border border-hairline shadow-none p-0"
              >
                {/* 4px Semantic Etiology Top Accent Bar */}
                <div
                  className={cn("h-1 w-full shrink-0", activeEtiologyTheme.accentBarClass)}
                  aria-hidden="true"
                />

                {/* Pinned Top Dossier Header Bar */}
                <div className="shrink-0 border-b border-hairline/80 bg-canvas-soft px-4 sm:px-7 lg:px-8 py-3 flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Badge
                      variant="outline"
                      className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-xs tabular-nums px-2.5 py-0.5 shadow-none"
                    >
                      #{String(activeClass.classId).padStart(2, "0")}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none inline-flex items-center gap-1.5 border",
                        activeCropTheme.bgClass,
                        activeCropTheme.inkClass,
                        activeCropTheme.borderClass
                      )}
                    >
                      <span
                        className={cn("h-2 w-2 rounded-full shrink-0", activeCropTheme.dotClass)}
                        aria-hidden="true"
                      />
                      <span>
                        {getCropDisplayName(
                          activeClass.crop,
                          diagnosticLanguage,
                          activeClass.crop_fil
                        )}
                      </span>
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none inline-flex items-center gap-1 border",
                        activeEtiologyTheme.bgClass,
                        activeEtiologyTheme.inkClass,
                        activeEtiologyTheme.borderClass
                      )}
                    >
                      <ActiveCategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{getCategoryLabel(activeClass.category)}</span>
                    </Badge>
                    <Badge
                      variant="secondary"
                      data-testid="class-modal-standard-badge"
                      className="bg-band-teal text-ink border border-etiology-healthy-border rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none"
                    >
                      {tDiag("rx.standardAdvisory", "Standard advisory")}
                    </Badge>
                  </div>

                  <DialogCloseTrigger
                    aria-label={tDiag("common.close", "Close")}
                    className="static shrink-0 field-touch-target min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] h-11 w-11 sm:h-12 sm:w-12 flex items-center justify-center rounded-xs bg-canvas border border-hairline hover:bg-canvas-tint text-ink/75 hover:text-ink shadow-none"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </DialogCloseTrigger>
                </div>

                {/* Scrollable Dossier Body */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 lg:px-8 space-y-6 sm:space-y-7">
                  {/* Upper 2-Column Specimen Dossier (Title-first on mobile, Photo-left / Dossier-right on Desktop) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
                    {/* Block 1: Title, Taxonomy & Scoped Bilingual Switcher */}
                    <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1 space-y-3 min-w-0">
                      <DialogTitle className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-normal text-ink leading-[1.18]">
                        {activeLangBlock.title}
                      </DialogTitle>

                      <DialogDescription className="text-xs sm:text-sm text-ink/80 mt-0 space-y-1">
                        <span className="font-medium text-ink">
                          {diagnosticLanguage === "fil"
                            ? activeClass.condition_en
                            : activeClass.vernacular_name}
                        </span>
                        <span className="text-hairline mx-1.5">•</span>
                        <span className="font-serif italic text-ink/80">
                          {activeClass.scientific_name}
                        </span>
                      </DialogDescription>

                      <div className="pt-1 flex flex-wrap items-center gap-3">
                        <DiagnosticLanguageToggle size="default" />
                        <span className="text-xs text-ink/70">
                          {tDiag(
                            "classes.toggleHint",
                            "Switch condition details and care steps between English and Filipino"
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Block 2: Zoomable Reference Specimen Image (Left 5 Cols on Desktop) */}
                    <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:row-span-2 space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink/80 flex items-center gap-1.5">
                          <Maximize2 className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                          <span>
                            {tDiag("history.highResPreview", "Reference Leaf Photo")}
                          </span>
                        </span>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setIsZoomed((prev) => !prev)}
                          className="classes-btn-step field-touch-target min-h-[48px] px-4 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-sans text-xs font-semibold gap-1.5 shadow-none"
                        >
                          {isZoomed ? (
                            <>
                              <ZoomOut className="h-4 w-4" aria-hidden="true" />
                              <span>{tDiag("history.zoomOut", "Fit 1x")}</span>
                            </>
                          ) : (
                            <>
                              <ZoomIn className="h-4 w-4" aria-hidden="true" />
                              <span>{tDiag("history.zoomIn", "Zoom 2x")}</span>
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-canvas-soft border border-hairline flex items-center justify-center p-2 shadow-none">
                        <div className="w-full h-full overflow-auto flex items-center justify-center">
                          <img
                            src={activeClass.imagePath}
                            alt={`${getCropDisplayName(
                              activeClass.crop,
                              diagnosticLanguage,
                              activeClass.crop_fil
                            )} — ${activeLangBlock.title}`}
                            width={640}
                            height={480}
                            decoding="async"
                            onClick={() => setIsZoomed((prev) => !prev)}
                            className={cn(
                              "max-h-80 w-auto object-contain transition-transform duration-300 cursor-zoom-in",
                              isZoomed ? "scale-150 sm:scale-[1.8] transform-gpu my-8" : "scale-100"
                            )}
                          />
                        </div>
                        <span
                          data-testid="modal-zoom-status"
                          className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-xs border border-hairline bg-canvas px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums"
                        >
                          {isZoomed
                            ? tDiag("classes.zoomStatus2x", "2x Zoom")
                            : tDiag("classes.zoomStatus1x", "1x Fit")}
                        </span>
                      </div>
                    </div>

                    {/* Block 3: Clinical Pathology Summary (Right 7 Cols Row 2 on Desktop) */}
                    <div
                      className={cn(
                        "lg:col-span-7 lg:col-start-6 lg:row-start-2 overflow-hidden rounded-xs border shadow-none min-w-0",
                        activeEtiologyTheme.borderClass
                      )}
                    >
                      <div
                        className={cn(
                          "px-4 py-2.5 flex items-center gap-2",
                          activeEtiologyTheme.bgClass,
                          activeEtiologyTheme.inkClass
                        )}
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <h3 className="font-mono text-xs font-semibold">
                          {tDiag("classes.overviewHeading", "Condition Overview")}
                        </h3>
                      </div>
                      <div className="bg-canvas p-4 sm:p-5">
                        <p className="text-xs sm:text-sm text-ink leading-relaxed max-w-[68ch]">
                          {activeLangBlock.clinical_description}
                        </p>
                        <CitationChipList
                          chips={activeAdvisoryResolution?.clinicalCitations}
                          className="pt-2.5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5-Trait Botanical Physical Symptom Profile */}
                  <SymptomContrastMatrix advisory={activeAdvisoryResolution} />

                  {/* 3-Tier IPM Suggested Actions */}
                  <div className="space-y-3">
                    <PhasedRemediation
                      advisory={activeAdvisoryResolution}
                      showProgressSummary={false}
                    />
                  </div>

                  {/* FPA / DA Registered Active Ingredients Allowlist */}
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-4 sm:p-5 space-y-3 shadow-none">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-mono text-xs font-semibold text-ink flex items-center gap-1.5">
                        <FlaskConical
                          className="h-4 w-4 text-etiology-fungal-ink"
                          aria-hidden="true"
                        />
                        <span>
                          {tDiag(
                            "classes.allowlistHeading",
                            "Permitted DA / FPA Active Ingredients"
                          )}
                        </span>
                      </h3>
                      {activeClass.allowlist_reviewed && (
                        <Badge
                          variant="outline"
                          className="bg-etiology-healthy-bg text-etiology-healthy-ink border border-etiology-healthy-border rounded-xs font-mono text-xs shadow-none"
                        >
                          {tDiag("classes.fpaReviewed", "FPA Reviewed")}
                        </Badge>
                      )}
                    </div>

                    {activeClass.chemical_allowlist.length > 0 ? (
                      <div className="flex flex-wrap gap-2.5">
                        {activeClass.chemical_allowlist.map((chem) => {
                          const chemChips = resolveCitationChips(
                            chem.reference_ids,
                            activeAdvisoryResolution?.references
                          );
                          return (
                            <div
                              key={chem.id}
                              data-testid={`allowlist-item-${chem.id}`}
                              className="inline-flex flex-wrap items-center gap-1.5"
                            >
                              <Badge
                                variant="secondary"
                                className="bg-etiology-fungal-bg text-etiology-fungal-ink border border-etiology-fungal-border rounded-xs font-mono text-xs px-2.5 py-1 shadow-none"
                              >
                                {diagnosticLanguage === "fil" ? chem.name_fil : chem.name_en}
                              </Badge>
                              <CitationChipList chips={chemChips} />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-xs border border-etiology-healthy-border bg-etiology-healthy-bg p-3 text-xs text-etiology-healthy-ink leading-relaxed font-medium">
                        {tDiag(
                          "classes.noChemicalAllowlist",
                          "No synthetic chemical active ingredients required or registered for this condition."
                        )}
                      </p>
                    )}
                  </div>

                  {/* Collapsible Sources & Review (ADR-0030) */}
                  {activeAdvisoryResolution && (
                    <AdvisorySourcesSection advisory={activeAdvisoryResolution} />
                  )}
                </div>

                {/* Pinned Bottom Action & Class Stepping Bar */}
                <div className="shrink-0 border-t border-hairline bg-canvas-soft px-4 sm:px-7 lg:px-8 py-3 sm:py-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                    <Button
                      type="button"
                      data-testid="modal-scan-crop-cta"
                      onClick={() => handleScanCrop(activeClass.crop)}
                      className="classes-btn-step field-touch-target min-h-[48px] w-full sm:w-auto px-6 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] text-white font-semibold text-xs justify-center gap-2 shadow-none sm:order-2"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {tDiag("classes.scanCropCta", "Scan {crop} Leaf →").replace(
                          "{crop}",
                          getCropDisplayName(
                            activeClass.crop,
                            diagnosticLanguage,
                            activeClass.crop_fil
                          )
                        )}
                      </span>
                    </Button>

                    <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 w-full sm:w-auto sm:order-1">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setActiveClass(null);
                          setIsZoomed(false);
                        }}
                        className="classes-btn-step field-touch-target min-h-[48px] px-4 sm:px-5 rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-tint font-semibold text-xs shadow-none"
                      >
                        {tDiag("common.close", "Close")}
                      </Button>

                      {filteredClasses.length > 1 && (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            data-testid="modal-prev-class"
                            aria-label={tDiag("classes.prev", "Prev")}
                            onClick={() => stepActiveClass(-1)}
                            className="classes-btn-step field-touch-target min-h-[48px] px-3 rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-tint font-mono text-xs font-semibold gap-1 shadow-none"
                          >
                            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{tDiag("classes.prev", "Prev")}</span>
                          </Button>
                          <span
                            data-testid="modal-class-position"
                            className="font-mono text-xs tabular-nums text-ink/75 px-1.5"
                          >
                            {`${(activeClassIndex >= 0 ? activeClassIndex : 0) + 1} / ${filteredClasses.length}`}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            data-testid="modal-next-class"
                            aria-label={tDiag("classes.next", "Next")}
                            onClick={() => stepActiveClass(1)}
                            className="classes-btn-step field-touch-target min-h-[48px] px-3 rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-tint font-mono text-xs font-semibold gap-1 shadow-none"
                          >
                            <span>{tDiag("classes.next", "Next")}</span>
                            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </DialogContent>
            </DialogPositioner>
          </Portal>
        </DialogRoot>
      )}
    </div>
  );
}

export default ClassesCatalogClient;
