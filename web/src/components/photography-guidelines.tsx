"use client";

import * as React from "react";
import {
  Accordion,
  AccordionItem,
  AccordionItemTrigger,
  AccordionItemContent,
  AccordionItemIndicator,
} from "@/components/ui/accordion";
import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { Leaf, ShieldAlert, Sun, Info } from "lucide-react";

export interface PhotographyGuidelinesProps {
  className?: string;
  defaultOpen?: string[];
  collapsible?: boolean;
}

/**
 * PhotographyGuidelines: Ark UI Accordion collapsible guidance for field foliar capture.
 * 
 * Provides calibrated botanical guidance in the active language (English / Filipino):
 * 1. Single leaf framing (excluding soil/canopy)
 * 2. Non-foliar organ avoidance (fruits/flowers trigger OOD)
 * 3. Outdoor daylight illumination & distance (15-30cm)
 */
export function PhotographyGuidelines({
  className,
  defaultOpen = ["single-leaf"],
  collapsible = true,
}: PhotographyGuidelinesProps) {
  const { t } = useLanguage();

  return (
    <div
      data-testid="photography-guidelines-accordion"
      className={cn("w-full space-y-2", className)}
    >
      <div className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <Info className="h-3.5 w-3.5 text-primary" />
        <span>{t("guidelines.title", "Photography Guidelines for Accurate Diagnosis")}</span>
      </div>

      <Accordion
        collapsible={collapsible}
        defaultValue={defaultOpen}
        className="divide-y divide-border rounded-xl border border-border bg-card shadow-sm"
      >
        {/* Item 1: Single leaf framing (excluding soil/canopy) */}
        <AccordionItem
          value="single-leaf"
          data-testid="guideline-item-single-leaf"
          className="border-none"
        >
          <AccordionItemTrigger className="px-4 py-3 text-sm font-semibold">
            <div className="flex items-center gap-2.5 text-left">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Leaf className="h-3.5 w-3.5" />
              </span>
              <span>
                {t(
                  "guidelines.singleLeafTitle",
                  "Single Leaf Framing (Exclude Soil & Canopy)"
                )}
              </span>
            </div>
            <AccordionItemIndicator />
          </AccordionItemTrigger>
          <AccordionItemContent className="px-4 pb-3.5 pt-0 text-xs text-muted-foreground space-y-1.5">
            <p>
              {t(
                "guidelines.singleLeafDesc",
                "Isolate a single leaf blade in the reticle. Avoid capturing multiple leaves, dense canopy, background soil, or fingers."
              )}
            </p>
            <p className="font-medium text-foreground/80">
              {t(
                "guidelines.centering",
                "Center the primary symptomatic lesion within the circular reticle."
              )}
            </p>
          </AccordionItemContent>
        </AccordionItem>

        {/* Item 2: Non-foliar organ avoidance (fruits/flowers trigger OOD) */}
        <AccordionItem
          value="avoid-organs"
          data-testid="guideline-item-avoid-organs"
          className="border-none"
        >
          <AccordionItemTrigger className="px-4 py-3 text-sm font-semibold">
            <div className="flex items-center gap-2.5 text-left">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-3.5 w-3.5" />
              </span>
              <span>
                {t(
                  "guidelines.avoidOrgansTitle",
                  "Non-Foliar Organ Avoidance (Exclude Fruits & Flowers)"
                )}
              </span>
            </div>
            <AccordionItemIndicator />
          </AccordionItemTrigger>
          <AccordionItemContent className="px-4 pb-3.5 pt-0 text-xs text-muted-foreground space-y-1.5">
            <p>
              {t(
                "guidelines.avoidOrgansDesc",
                "Focus exclusively on foliar tissue. Fruits, flowers, stems, and seed pods will trigger Out-of-Distribution (OOD) rejection."
              )}
            </p>
            <p className="font-medium text-amber-700 dark:text-amber-400">
              {t(
                "scan.avoidFruit",
                "Exclude fruit, stems, and background soil"
              )}
            </p>
          </AccordionItemContent>
        </AccordionItem>

        {/* Item 3: Outdoor daylight illumination & distance (15-30cm) */}
        <AccordionItem
          value="lighting-distance"
          data-testid="guideline-item-lighting-distance"
          className="border-none"
        >
          <AccordionItemTrigger className="px-4 py-3 text-sm font-semibold">
            <div className="flex items-center gap-2.5 text-left">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Sun className="h-3.5 w-3.5" />
              </span>
              <span>
                {t(
                  "guidelines.lightingDistanceTitle",
                  "Outdoor Daylight Illumination & Distance (15–30 cm)"
                )}
              </span>
            </div>
            <AccordionItemIndicator />
          </AccordionItemTrigger>
          <AccordionItemContent className="px-4 pb-3.5 pt-0 text-xs text-muted-foreground space-y-1.5">
            <p>
              {t(
                "guidelines.lightingDistanceDesc",
                "Hold the camera 15–30 cm away under bright, diffused daylight. Avoid dark shadows or direct solar lens flare."
              )}
            </p>
            <p className="font-medium text-foreground/80">
              {t(
                "guidelines.distance",
                "Hold camera 10–20 cm away so the leaf fills at least 60% of the viewfinder."
              )}
            </p>
          </AccordionItemContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
