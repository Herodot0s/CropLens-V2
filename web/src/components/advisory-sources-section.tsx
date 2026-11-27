"use client";

import React from "react";
import { BookOpen, ChevronDown, ExternalLink } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ActiveAdvisoryResolution,
  AdvisoryReference,
  AdvisoryReviewMetadata,
  ProvenanceKind,
  ResolvedCitationChip,
} from "@/lib/advisory";

export interface CitationChipListProps {
  chips?: ResolvedCitationChip[] | null;
  variant?: "light" | "dark";
  className?: string;
}

export interface AdvisorySourcesSectionProps {
  advisory?: ActiveAdvisoryResolution | null;
  references?: AdvisoryReference[];
  review?: AdvisoryReviewMetadata | null;
  provenance?: ProvenanceKind;
  variant?: "collapsible" | "static";
  className?: string;
}

function isSafeHttpsUrl(url: string): boolean {
  return typeof url === "string" && url.trim().startsWith("https://");
}

function getReferenceKindLabel(
  ref: AdvisoryReference,
  tDiagnostic: (key: string, defaultValue: string) => string
): string {
  switch (ref.kind) {
    case "government":
      return tDiagnostic("sources.kindGovernment", "Government Agency");
    case "extension":
      return tDiagnostic("sources.kindExtension", "Extension Guide");
    case "academic":
      return tDiagnostic("sources.kindAcademic", "State University");
    case "journal":
      return tDiagnostic("sources.kindJournal", "PH Peer-Reviewed Journal");
    case "compendium":
      return tDiagnostic("sources.kindCompendium", "PH Compendium");
    default:
      return tDiagnostic("sources.tierPhilippine", "Philippine Authority");
  }
}

const CITATION_CHIP_VARIANT_CLASSES: Record<"light" | "dark", string> = {
  light:
    "inline-flex items-center gap-1 rounded-xs border border-hairline bg-canvas-soft px-2 py-0.5 font-mono text-[11px] font-medium text-ink/80 hover:border-link hover:text-link hover:underline transition-colors tabular-nums shrink-0 print:border-black print:bg-transparent print:text-black",
  dark:
    "inline-flex items-center gap-1 rounded-xs border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[11px] font-medium text-on-primary/90 hover:bg-white/20 hover:underline transition-colors tabular-nums shrink-0",
};

/**
 * Reusable inline list of external Advisory Reference citation chips linking to
 * verified HTTPS sources with 1-based corpus numbering and full bibliographic tooltips.
 */
export function CitationChipList({
  chips,
  variant = "light",
  className,
}: CitationChipListProps) {
  const seenIds = new Set<string>();
  const safeChips = Array.isArray(chips)
    ? chips.filter((chip) => {
        if (!chip || !isSafeHttpsUrl(chip.url)) return false;
        if (!chip.id || seenIds.has(chip.id)) return false;
        seenIds.add(chip.id);
        return true;
      })
    : [];

  if (safeChips.length === 0) {
    return null;
  }

  const chipClassName = CITATION_CHIP_VARIANT_CLASSES[variant];

  return (
    <div
      data-testid="citation-chip-list"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {safeChips.map((chip) => (
        <a
          key={chip.id}
          href={chip.url.trim()}
          target="_blank"
          rel="noopener noreferrer"
          title={chip.tooltip}
          data-testid={`citation-chip-${chip.id}`}
          className={chipClassName}
        >
          <span>{`[${chip.label}]`}</span>
          <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

interface SourceReferenceItemProps {
  reference: AdvisoryReference;
  testId: string;
  isStatic: boolean;
  tDiagnostic: (key: string, defaultValue: string) => string;
}

function SourceReferenceItem({
  reference,
  testId,
  isStatic,
  tDiagnostic,
}: SourceReferenceItemProps) {
  const kindLabel = getReferenceKindLabel(reference, tDiagnostic);
  const trimmedExcerpt =
    typeof reference.excerpt === "string" ? reference.excerpt.trim() : "";
  const hasPageNumber =
    typeof reference.pageNumber === "number" &&
    Number.isFinite(reference.pageNumber) &&
    reference.pageNumber > 0;
  const pageLabel = hasPageNumber
    ? tDiagnostic("sources.excerptPage", "p. {page}").replace(
        "{page}",
        String(reference.pageNumber)
      )
    : null;

  return (
    <li
      data-testid={testId}
      data-source-ref-id={reference.id}
      className={cn(
        "rounded-xs border border-hairline bg-canvas-soft/60 text-xs leading-relaxed transition-colors duration-300 data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-focus data-[highlighted=true]:border-link data-[highlighted=true]:bg-accent-gold-soft/45",
        isStatic
          ? "p-2.5 space-y-1 print:border-black print:bg-transparent print:ring-0"
          : "p-3 space-y-1"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        {isSafeHttpsUrl(reference.url) ? (
          <a
            href={reference.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "font-semibold text-link hover:underline inline-flex items-start gap-1.5 break-words",
              isStatic && "print:text-black"
            )}
          >
            <span>{reference.title}</span>
            <ExternalLink
              className={cn("h-3.5 w-3.5 shrink-0 mt-0.5", isStatic && "print:hidden")}
              aria-hidden="true"
            />
          </a>
        ) : (
          <span className={cn("font-semibold text-ink", isStatic && "print:text-black")}>
            {reference.title}
          </span>
        )}
        <Badge
          variant="outline"
          className={cn(
            "rounded-xs font-mono text-[11px] px-1.5 py-0.5 bg-canvas text-ink/80 border-hairline shadow-none shrink-0",
            isStatic && "print:border-black print:bg-transparent print:text-black"
          )}
        >
          {kindLabel}
        </Badge>
      </div>
      <p
        className={cn(
          "text-ink/75 font-mono text-[11px]",
          isStatic && "print:text-black"
        )}
      >
        {reference.publisher} &bull; {reference.year}
      </p>
      {trimmedExcerpt.length > 0 && (
        <blockquote
          data-testid={`source-excerpt-${reference.id}`}
          className="mt-1.5 rounded-xs border-l-2 border-brand-mark/60 bg-canvas px-2.5 py-1.5 text-[11px] leading-relaxed text-ink/85 print:border-l-2 print:border-black print:bg-transparent print:text-black"
        >
          <span className="italic">&ldquo;{trimmedExcerpt}&rdquo;</span>
          {pageLabel && (
            <span className="ml-1.5 font-mono text-[10px] font-semibold text-ink/70 not-italic tabular-nums print:text-black">
              ({pageLabel})
            </span>
          )}
        </blockquote>
      )}
    </li>
  );
}

/**
 * Collapsible "Philippine Sources" section presenting grounded Philippine Advisory
 * References, institutional attribution, and optional retrieved passage excerpts (ADR-0035).
 */
export function AdvisorySourcesSection(props: AdvisorySourcesSectionProps) {
  const {
    advisory,
    review: _legacyReview,
    variant = "collapsible",
    className,
  } = props;
  const references = props.references ?? advisory?.references ?? [];
  const provenance = props.provenance ?? advisory?.provenance ?? "standard";
  const { tDiagnostic, diagnosticLanguage } = useLanguage();

  const safeRefs = Array.isArray(references) ? references : [];
  const hasLiveRetrieved = safeRefs.some((ref) => Boolean(ref?.isRetrieved));

  const sectionTitle = tDiagnostic("sources.title", "Philippine Sources");

  const countLabel =
    safeRefs.length === 1
      ? tDiagnostic("sources.countSingular", "1 source")
      : tDiagnostic("sources.countPlural", "{count} sources").replace(
          "{count}",
          String(safeRefs.length)
        );

  const attributionNote = tDiagnostic(
    "sources.attribution",
    "Grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications."
  );

  const provenanceText =
    provenance === "specimen"
      ? hasLiveRetrieved
        ? tDiagnostic(
            "sources.provenanceSpecimenLive",
            "Grounded in live Philippine agricultural documents"
          )
        : tDiagnostic(
            "sources.provenanceSpecimen",
            "AI-generated from the curated corpus"
          )
      : tDiagnostic("sources.provenanceStandard", "Curated reference");

  const listHeading =
    provenance === "specimen"
      ? tDiagnostic("sources.referenceBasis", "Reference basis")
      : tDiagnostic("sources.curatedReferences", "Curated references");

  if (variant === "static") {
    return (
      <section
        data-testid="summary-sources-review"
        aria-label={sectionTitle}
        lang={diagnosticLanguage}
        className={cn(
          "rounded-md border border-hairline bg-canvas p-4 sm:p-5 space-y-3.5 print:border-black print:bg-transparent",
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5 print:border-black">
          <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-ink flex items-center gap-2 print:text-black">
            <BookOpen className="h-4 w-4 text-brand-mark print:text-black" aria-hidden="true" />
            <span>{sectionTitle}</span>
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="rounded-xs font-mono text-xs px-2 py-0.5 bg-canvas text-ink border-hairline print:border-black print:bg-transparent shadow-none tabular-nums"
            >
              {countLabel}
            </Badge>
          </div>
        </div>

        <div className="rounded-xs border border-hairline bg-canvas-soft p-3 space-y-1.5 print:border-black print:bg-transparent">
          <p className="text-xs font-mono text-ink/80 print:text-black">
            {provenanceText}
          </p>
          <p
            data-testid="sources-attribution-note"
            className="text-xs text-ink/85 leading-relaxed print:text-black"
          >
            {attributionNote}
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/75 print:text-black">
            {listHeading}
          </h4>
          {safeRefs.length === 0 ? (
            <p className="text-xs text-ink/70 italic print:text-black">
              {tDiagnostic(
                "sources.noReferences",
                "No curated references attached yet for this condition."
              )}
            </p>
          ) : (
            <ol className="space-y-2 list-decimal list-inside">
              {safeRefs.map((ref) => (
                <SourceReferenceItem
                  key={ref.id}
                  reference={ref}
                  testId={`summary-source-item-${ref.id}`}
                  isStatic={true}
                  tDiagnostic={tDiagnostic}
                />
              ))}
            </ol>
          )}
        </div>
      </section>
    );
  }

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
          <span>{sectionTitle}</span>
        </span>

        <span className="inline-flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            data-testid="sources-count-badge"
            className="rounded-xs font-mono text-xs px-2 py-0.5 bg-canvas text-ink border-hairline shadow-none tabular-nums"
          >
            {countLabel}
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
            data-testid="sources-attribution-note"
            className="text-xs text-ink/85 leading-relaxed"
          >
            {attributionNote}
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
              {safeRefs.map((ref) => (
                <SourceReferenceItem
                  key={ref.id}
                  reference={ref}
                  testId={`source-item-${ref.id}`}
                  isStatic={false}
                  tDiagnostic={tDiagnostic}
                />
              ))}
            </ol>
          )}
        </div>
      </div>
    </details>
  );
}

export default AdvisorySourcesSection;
