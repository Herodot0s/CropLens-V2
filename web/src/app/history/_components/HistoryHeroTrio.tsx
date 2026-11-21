"use client";

import React from "react";
import { resolveActiveAdvisory, type Language } from "@/lib/advisory";
import { cn } from "@/lib/utils";
import { withSanitizedCrop, type ScanRecord } from "./types";

export interface HistoryHeroTrioProps {
  scans: ScanRecord[];
  diagnosticLanguage: Language;
  tDiag: (key: string, defaultValue?: string) => string;
  onInspect: (scan: ScanRecord) => void;
}

interface HeroPlateButtonProps {
  scan: ScanRecord;
  diagnosticLanguage: Language;
  tDiag: (key: string, defaultValue?: string) => string;
  onInspect: (scan: ScanRecord) => void;
  className: string;
}

function HeroPlateButton({
  scan,
  diagnosticLanguage,
  tDiag,
  onInspect,
  className,
}: HeroPlateButtonProps) {
  const sanitizedScan = withSanitizedCrop(scan);
  const adv = resolveActiveAdvisory(sanitizedScan, diagnosticLanguage);

  return (
    <button
      type="button"
      onClick={() => onInspect(scan)}
      aria-label={`${adv.conditionTitle} — ${tDiag("history.details", "Details")}`}
      className={cn(
        "history-plate-card relative overflow-hidden border border-hairline bg-canvas cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none",
        className
      )}
    >
      <div className="history-plate-develop absolute inset-0 h-full w-full">
        <img
          src={scan.imageUrl}
          alt={`${adv.cropDisplay} — ${adv.conditionTitle}`}
          width={640}
          height={480}
          loading="eager"
          decoding="async"
          className="history-plate-img h-full w-full object-cover"
        />
      </div>
    </button>
  );
}

export function HistoryHeroTrio({
  scans,
  diagnosticLanguage,
  tDiag,
  onInspect,
}: HistoryHeroTrioProps) {
  const heroScans = scans.filter((scan) => Boolean(scan.imageUrl)).slice(0, 3);

  if (heroScans.length === 0) {
    return null;
  }

  if (heroScans.length === 1) {
    return (
      <div className="min-w-0">
        <HeroPlateButton
          scan={heroScans[0]}
          diagnosticLanguage={diagnosticLanguage}
          tDiag={tDiag}
          onInspect={onInspect}
          className="block aspect-[4/3] max-w-[440px] w-full lg:ml-auto rounded-xs sm:rounded-md"
        />
      </div>
    );
  }

  if (heroScans.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-2.5 lg:gap-3 min-w-0">
        {heroScans.map((scan) => (
          <HeroPlateButton
            key={scan.id}
            scan={scan}
            diagnosticLanguage={diagnosticLanguage}
            tDiag={tDiag}
            onInspect={onInspect}
            className="aspect-[4/3] w-full rounded-xs sm:rounded-md"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid sm:grid-cols-12 sm:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-2.5 lg:gap-3 min-w-0">
      {heroScans.map((scan, idx) => (
        <HeroPlateButton
          key={scan.id}
          scan={scan}
          diagnosticLanguage={diagnosticLanguage}
          tDiag={tDiag}
          onInspect={onInspect}
          className={
            idx === 0
              ? "w-full aspect-[4/3] sm:col-span-7 sm:row-span-2 sm:aspect-[5/4] rounded-xs sm:rounded-md"
              : "w-full aspect-[4/3] sm:col-span-5 sm:row-span-1 sm:aspect-auto sm:h-full rounded-xs sm:rounded-md"
          }
        />
      ))}
    </div>
  );
}
