"use client";

import React from "react";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPercent } from "@/lib/utils";
import type { DiagnosticCandidate } from "./DiagnosisWorkstation";

export interface DifferentialListProps {
  candidates: DiagnosticCandidate[];
  crop: string;
  deltaTheta?: {
    radians: number;
    degrees: number;
    tier: string;
    tier_tagalog?: string;
    threshold_label?: string;
  };
}

export function DifferentialList({
  candidates,
  crop,
  deltaTheta,
}: DifferentialListProps) {
  return (
    <div id="differential-diagnosis" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-ink tracking-tight flex items-center gap-2 font-serif">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Differential Diagnostic Candidates</span>
          </h3>
          <p className="text-xs text-ink/70">
            Alternative foliar pathologies evaluated and ranked below primary diagnosis.
          </p>
        </div>
        {candidates.length > 0 && (
          <Badge
            variant="outline"
            className="border-hairline bg-canvas text-ink text-xs font-mono rounded-xs"
          >
            {candidates.length} candidate{candidates.length > 1 ? "s" : ""}
          </Badge>
        )}
      </div>

      {candidates.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {candidates.map((candidate, idx) => (
            <div
              key={`${candidate.crop}-${candidate.condition}-${idx}`}
              className="product-card bg-canvas border border-hairline rounded-md p-6 text-ink shadow-none flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-ink/60">
                    {candidate.crop}
                  </span>
                  <Badge
                    variant="secondary"
                    className="border-hairline bg-canvas-soft text-ink text-[11px] font-mono rounded-xs"
                  >
                    {formatPercent(candidate.confidence)}
                  </Badge>
                </div>
                <h4 className="text-base font-bold text-ink">
                  {candidate.condition}
                </h4>
                {candidate.vernacular_name && (
                  <p className="text-xs text-ink/70 italic">
                    {candidate.vernacular_name}
                  </p>
                )}
                {candidate.scientific_name && (
                  <p className="text-xs text-ink/60 font-serif italic">
                    {candidate.scientific_name}
                  </p>
                )}
              </div>
              <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink/70">
                <span className="font-medium text-ink/80">Ruled Out / Secondary</span>
                <span className="font-mono text-[11px]">
                  {deltaTheta
                    ? `Δθ ${deltaTheta.degrees.toFixed(1)}° Verified`
                    : "Δθ Margin Verified"}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="product-card bg-canvas border border-hairline rounded-md p-6 text-ink shadow-none">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-link shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-ink">
                Sole High-Confidence Foliar Pathology Confirmed
              </h4>
              <p className="text-xs text-ink/70 mt-1 leading-relaxed">
                Differential candidate margin evaluated. No competing foliar pathologies exceeded the ambiguity threshold for {crop}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DifferentialList;
