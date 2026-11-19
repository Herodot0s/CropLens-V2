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
          {/* Band 1 Skeleton */}
          <div className="w-full bg-canvas pt-4 sm:pt-6 pb-6">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="h-5 w-52 rounded-xs bg-canvas-soft animate-pulse" />
                <div className="h-9 w-24 rounded-xs bg-canvas-soft animate-pulse" />
              </div>
              <div className="h-10 w-80 max-w-full rounded-xs bg-canvas-soft animate-pulse" />
              <div className="w-10 h-1 bg-accent-gold rounded-none" aria-hidden="true" />
              <p className="font-mono text-xs text-ink/75 tabular-nums">
                Loading 24 Plant Conditions...
              </p>
            </div>
          </div>

          {/* Unified Control Panel Skeleton */}
          <div className="w-full bg-canvas pb-6">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
              <div className="rounded-md bg-canvas-soft p-3 sm:p-4 space-y-3">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-12 w-full sm:w-36 rounded-xs bg-canvas animate-pulse"
                    />
                  ))}
                </div>
                <div className="rounded-xs bg-band-teal p-2.5 sm:px-3.5 flex flex-wrap gap-2">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="h-12 w-28 rounded-xs bg-canvas animate-pulse"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Band 3 Grid Skeleton */}
          <div className="w-full pt-2 pb-24 md:pb-12 bg-canvas">
            <div className="container max-w-[1140px] mx-auto px-4 sm:px-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="h-80 rounded-md border border-hairline bg-canvas animate-pulse"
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
