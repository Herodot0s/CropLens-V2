"use client";

import React from "react";
import { BookOpen, ChevronDown, ExternalLink, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  AdvisoryReference,
  AdvisoryReviewMetadata,
  ProvenanceKind,
} from "@/lib/advisory";

export interface AdvisorySourcesSectionProps {
  references?: AdvisoryReference[];
  review?: AdvisoryReviewMetadata | null;
  provenance?: ProvenanceKind;
  className?: string;
}

function isSafeHttpsUrl(url: string): boolean {
  return typeof url === "string" && url.trim().startsWith("https://");
}

/**
 * Collapsible "Sources & Review" section presenting human-curated Advisory References,
 * review attribution status, and honest provenance framing (ADR-0030).
 */
export function AdvisorySourcesSection({
  references = [],
  review = null,
  provenance = "standard",
  className,
}: AdvisorySourcesSectionProps) {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();

  const safeRefs = Array.isArray(references) ? references : [];
  const reviewedBy = review?.reviewedBy?.trim() || null;
  const reviewedAt = review?.reviewedAt?.trim() || null;

  const countLabel =
    safeRefs.length === 1
      ? tDiagnostic("sources.countSingular", "1 source")
      : tDiagnostic("sources.countPlural", "{count} sources").replace(
          "{count}",
          String(safeRefs.length)
        );

  const reviewBadgeLabel = reviewedBy
    ? tDiagnostic("sources.reviewedBadge", "Reviewed")
    : tDiagnostic("sources.pendingReviewBadge", "Pending review");

  const reviewStatusText = reviewedBy
    ? reviewedAt
      ? tDiagnostic(
          "sources.reviewedByOn",
          "Reviewed by {reviewedBy} on {reviewedAt}"
        )
          .replace("{reviewedBy}", reviewedBy)
          .replace("{reviewedAt}", reviewedAt)
      : tDiagnostic("sources.reviewedByOnly", "Reviewed by {reviewedBy}").replace(
          "{reviewedBy}",
          reviewedBy
        )
    : tDiagnostic(
        "sources.pendingReview",
        "Compiled by the CropLens team — pending agronomist review"
      );

  const provenanceText =
    provenance === "specimen"
      ? tDiagnostic(
          "sources.provenanceSpecimen",
          "AI-generated from the curated corpus"
        )
      : tDiagnostic("sources.provenanceStandard", "Curated reference");

  const listHeading =
    provenance === "specimen"
      ? tDiagnostic("sources.referenceBasis", "Reference basis")
      : tDiagnostic("sources.curatedReferences", "Curated references");

  return (
    <details
      data-testid="advisory-sources-section"
      lang={diagnosticLanguage}
      className={cn(
        "group rounded-md border border-hairline bg-canvas text-ink shadow-none overflow-hidden",
        className
      )}
    >
      <summary className="field-touch-target min-h-[48px] flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-canvas-soft hover:bg-canvas-tint cursor-pointer list-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink">
          <BookOpen className="h-4 w-4 text-brand-mark shrink-0" aria-hidden="true" />
          <span>{tDiagnostic("sources.title", "Sources & Review")}</span>
        </span>

        <span className="inline-flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            data-testid="sources-count-badge"
            className="rounded-xs font-mono text-xs px-2 py-0.5 bg-canvas text-ink border-hairline shadow-none tabular-nums"
          >
            {countLabel}
          </Badge>
          <Badge
            variant={reviewedBy ? "success" : "secondary"}
            data-testid="sources-review-badge"
            className="rounded-xs font-mono text-xs px-2 py-0.5 shadow-none"
          >
            {reviewBadgeLabel}
          </Badge>
          <ChevronDown
            className="h-4 w-4 text-ink/70 transition-transform duration-200 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </span>
      </summary>

      <div className="p-4 sm:p-5 space-y-4 border-t border-hairline bg-canvas text-xs sm:text-sm">
        <div className="rounded-xs border border-hairline bg-canvas-soft p-3 space-y-1.5">
          <p
            data-testid="sources-provenance-note"
            className="text-xs font-mono text-ink/80"
          >
            {provenanceText}
          </p>
          <p
            data-testid="sources-review-status"
            className="text-xs text-ink font-medium inline-flex items-start gap-1.5"
          >
            <ShieldCheck
              className="h-3.5 w-3.5 text-brand-mark shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{reviewStatusText}</span>
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/75">
            {listHeading}
          </h3>

          {safeRefs.length === 0 ? (
            <p className="text-xs text-ink/70 italic">
              {tDiagnostic(
                "sources.noReferences",
                "No curated references attached yet for this condition."
              )}
            </p>
          ) : (
            <ol className="space-y-2.5 list-decimal list-inside">
              {safeRefs.map((ref) => {
                const tierLabel =
                  ref.tier === 1
                    ? tDiagnostic("sources.tierPhilippine", "Philippine Authority")
                    : tDiagnostic("sources.tierInternational", "International Reference");

                return (
                  <li
                    key={ref.id}
                    data-testid={`source-item-${ref.id}`}
                    className="rounded-xs border border-hairline bg-canvas-soft/60 p-3 text-xs leading-relaxed space-y-1"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      {isSafeHttpsUrl(ref.url) ? (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-link hover:underline inline-flex items-start gap-1.5 break-words"
                        >
                          <span>{ref.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="font-semibold text-ink">{ref.title}</span>
                      )}
                      <Badge
                        variant="outline"
                        className="rounded-xs font-mono text-[11px] px-1.5 py-0.5 bg-canvas text-ink/80 border-hairline shadow-none shrink-0"
                      >
                        {tierLabel}
                      </Badge>
                    </div>
                    <p className="text-ink/75 font-mono text-[11px]">
                      {ref.publisher} &bull; {ref.year}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </details>
  );
}

export default AdvisorySourcesSection;
