import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getAllDiagnosticClasses } from "@/lib/advisory-server";
import { ClassesCatalogClient } from "./_components/ClassesCatalogClient";

export const metadata: Metadata = {
  title: "Leaf Disease & Pest Guide | CropLens V2",
  description:
    "Browse all 24 leaf diseases, pests, and healthy leaf guides across Tomato, Eggplant, and Okra — with real leaf photos, symptoms to look for, and practical 3-step care.",
};

export default function ClassesPage() {
  const classes = getAllDiagnosticClasses();

  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          className="min-h-screen bg-canvas text-ink antialiased"
        >
          {/* Band 1 Specimen-Led Opening Skeleton */}
          <div className="w-full bg-canvas-warm border-b border-hairline pt-5 pb-7 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-52 rounded-xs bg-canvas animate-pulse" />
                    <div className="h-9 w-24 rounded-xs bg-canvas animate-pulse" />
                  </div>
                  <div className="h-10 w-80 max-w-full rounded-xs bg-canvas animate-pulse" />
                  <div className="w-10 h-1 bg-accent-gold rounded-none" aria-hidden="true" />
                  <div className="h-12 w-full max-w-[54ch] rounded-xs bg-canvas animate-pulse" />
                  <p className="font-mono text-xs text-ink/75 tabular-nums">
                    Loading 24 Plant Conditions...
                  </p>
                </div>

                <div className="lg:col-span-6">
                  <div className="grid grid-cols-3 sm:grid-cols-12 sm:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:gap-2.5 lg:gap-3">
                    <div className="col-span-1 aspect-[4/3] sm:col-span-7 sm:row-span-2 sm:aspect-[5/4] rounded-xs sm:rounded-md border border-hairline bg-canvas animate-pulse" />
                    <div className="col-span-1 aspect-[4/3] sm:col-span-5 sm:row-span-1 sm:aspect-auto sm:h-full rounded-xs sm:rounded-md border border-hairline bg-canvas animate-pulse" />
                    <div className="col-span-1 aspect-[4/3] sm:col-span-5 sm:row-span-1 sm:aspect-auto sm:h-full rounded-xs sm:rounded-md border border-hairline bg-canvas animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Band 2 Full-Bleed Filter Console Skeleton */}
          <div className="w-full bg-canvas-soft border-b border-hairline py-4 sm:py-5">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8 space-y-3.5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
                <div className="h-12 w-full lg:w-[340px] xl:w-[360px] rounded-sm bg-canvas border border-hairline animate-pulse lg:order-2" />
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 lg:order-1">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-12 w-full sm:w-32 rounded-xs bg-canvas border border-hairline animate-pulse"
                    />
                  ))}
                </div>
              </div>
              <div className="border-t border-hairline/80 pt-3 flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 w-28 rounded-xs bg-canvas border border-hairline animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Band 3 Grid Skeleton */}
          <div className="w-full py-7 sm:py-10 lg:py-12 pb-24 md:pb-12 bg-canvas">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="h-[86px] sm:h-96 rounded-md border border-hairline bg-canvas animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      }
    >
      <ClassesCatalogClient classes={classes} />
    </Suspense>
  );
}
