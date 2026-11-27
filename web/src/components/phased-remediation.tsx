"use client";

import * as React from "react";
import { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import {
  Sprout,
  ShieldCheck,
  FlaskConical,
  AlertTriangle,
  Star,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  parseDirectives as parseAdvisoryDirectives,
  resolveActiveAdvisory,
  type ActiveAdvisoryResolution,
  type ChemicalWithheldReason,
  type RemediationTierKey,
  type ResolvedCitationChip,
  type StandardAdvisoryPayload,
} from "@/lib/advisory";

export interface RemediationDirectives {
  cultural?: string;
  organic?: string;
  chemical?: string;
}

export interface PhasedRemediationProps {
  advisory?: ActiveAdvisoryResolution | null;
  remediation?:
    | RemediationDirectives
    | {
        cultural?: string | string[] | null;
        organic?: string | string[] | null;
        chemical?: string | string[] | null;
      }
    | null;
  condition?: string;
  crop?: string;
  className?: string;
  prioritisedTier?: RemediationTierKey | null;
  advisoryRemediation?: {
    cultural?: string[] | string | null;
    organic?: string[] | string | null;
    chemical?: string[] | string | null;
  } | null;
  visibleTiers?: RemediationTierKey[];
  chemicalWithheldReason?: ChemicalWithheldReason;
  isHealthy?: boolean;
  directiveCitations?: Partial<Record<RemediationTierKey, ResolvedCitationChip[][]>> | null;
  standardAdvisory?: StandardAdvisoryPayload | null;
  /** @deprecated No-op retained for caller compatibility; tracking is disabled per ADR-0030. */
  showProgressSummary?: boolean;
  /** @deprecated No-op retained for caller compatibility; client-side persistence is removed per ADR-0030. */
  storageKey?: string;
}

interface PhaseConfig {
  id: RemediationTierKey;
  titleKey: string;
  defaultTitle: string;
  badgeKey: string;
  defaultBadge: string;
  badgeVariant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning";
  badgeExtraClass?: string;
  headerBgClass: string;
  headerBorderClass: string;
  accentBarClass: string;
  iconWellClass: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}

const PHASE_CONFIGS: ReadonlyArray<PhaseConfig> = [
  {
    id: "cultural",
    titleKey: "ipm.sanitationTitle",
    defaultTitle: "Cultural & Sanitation Practice",
    badgeKey: "ipm.urgencyImmediate",
    defaultBadge: "Step 1 · Cultural",
    badgeVariant: "secondary",
    badgeExtraClass: "bg-canvas border-etiology-healthy-border text-etiology-healthy-ink",
    headerBgClass: "bg-etiology-healthy-bg",
    headerBorderClass: "border-etiology-healthy-border",
    accentBarClass: "bg-etiology-healthy-accent",
    iconWellClass: "bg-canvas border-etiology-healthy-border text-etiology-healthy-ink",
    icon: Sprout,
    accentColor: "text-etiology-healthy-ink",
  },
  {
    id: "organic",
    titleKey: "ipm.organicTitle",
    defaultTitle: "Organic & Biological Options",
    badgeKey: "ipm.urgencyMedium",
    defaultBadge: "Step 2 · Organic",
    badgeVariant: "warning",
    badgeExtraClass: "bg-canvas border-etiology-fungal-border text-etiology-fungal-ink",
    headerBgClass: "bg-etiology-fungal-bg",
    headerBorderClass: "border-etiology-fungal-border",
    accentBarClass: "bg-etiology-fungal-accent",
    iconWellClass: "bg-canvas border-etiology-fungal-border text-etiology-fungal-ink",
    icon: ShieldCheck,
    accentColor: "text-etiology-fungal-ink",
  },
  {
    id: "chemical",
    titleKey: "ipm.chemicalTitle",
    defaultTitle: "Chemical Controls (Last Resort)",
    badgeKey: "ipm.urgencyControlled",
    defaultBadge: "Step 3 · Chemical (last resort)",
    badgeVariant: "destructive",
    badgeExtraClass: "bg-canvas border-etiology-bacterial-border text-etiology-bacterial-ink",
    headerBgClass: "bg-etiology-bacterial-bg",
    headerBorderClass: "border-etiology-bacterial-border",
    accentBarClass: "bg-etiology-bacterial-accent",
    iconWellClass: "bg-canvas border-etiology-bacterial-border text-etiology-bacterial-ink",
    icon: FlaskConical,
    accentColor: "text-etiology-bacterial-ink",
  },
];

/**
 * Parses remediation advisory text (string or string[]) into discrete actionable directives.
 * Delegates to the shared advisory parser without hard-coded fallback text.
 */
export function parseDirectives(
  text?: string | string[] | null,
  fallback?: string
): string[] {
  const primary = parseAdvisoryDirectives(text);
  if (primary.length > 0) return primary;
  return fallback ? parseAdvisoryDirectives(fallback) : [];
}

/**
 * Read-only Suggested IPM Actions component implementing ADR-0030:
 * renders step-ordered, corpus-grounded directives without checkboxes, tracking,
 * hard-coded fallbacks, or cure promises, and withholds chemical suggestions
 * when the leaf is healthy or diagnostic confidence is low.
 */
export function PhasedRemediation({
  advisory,
  remediation,
  condition,
  crop,
  className,
  prioritisedTier,
  advisoryRemediation,
  visibleTiers,
  chemicalWithheldReason,
  isHealthy,
  directiveCitations,
  standardAdvisory,
}: PhasedRemediationProps) {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();
  const highlightTimersRef = React.useRef<Map<Element, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  React.useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const handleJumpToSource = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, chipId: string) => {
      if (typeof document === "undefined") return;
      const container =
        event.currentTarget.closest(
          '[role="dialog"], [data-testid="prescription-dialog-content"], [data-testid="history-inspection-dialog"], [data-testid="class-detail-modal"]'
        ) ?? document;

      const escapedId =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(chipId)
          : chipId.replace(/["\\]/g, "\\$&");

      const target = container.querySelector(`[data-source-ref-id="${escapedId}"]`);
      if (!target) return;

      const details =
        target.closest("details") ??
        container.querySelector('[data-testid="advisory-sources-section"]');
      if (details) {
        if ("open" in details) {
          (details as HTMLDetailsElement).open = true;
        }
        details.setAttribute?.("open", "");
      }

      if (typeof (target as HTMLElement).scrollIntoView === "function") {
        (target as HTMLElement).scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }

      const existingTimer = highlightTimersRef.current.get(target);
      if (existingTimer !== undefined) {
        clearTimeout(existingTimer);
      }
      target.setAttribute("data-highlighted", "true");
      const timerId = setTimeout(() => {
        target.removeAttribute("data-highlighted");
        highlightTimersRef.current.delete(target);
      }, 2000);
      highlightTimersRef.current.set(target, timerId);
    },
    []
  );

  // Derive defaults via the shared advisory resolver when legacy callers omit view-model props.
  const fallbackResolution = useMemo(() => {
    if (advisory != null) {
      return advisory;
    }
    if (
      visibleTiers !== undefined &&
      chemicalWithheldReason !== undefined &&
      isHealthy !== undefined &&
      !standardAdvisory
    ) {
      return null;
    }
    return resolveActiveAdvisory(
      {
        condition: condition ?? null,
        crop: crop ?? null,
        remediation: advisoryRemediation ?? remediation ?? null,
        standardAdvisory: standardAdvisory ?? null,
      },
      diagnosticLanguage
    );
  }, [
    advisory,
    visibleTiers,
    chemicalWithheldReason,
    isHealthy,
    standardAdvisory,
    condition,
    crop,
    advisoryRemediation,
    remediation,
    diagnosticLanguage,
  ]);

  const resolvedDirectiveCitations =
    directiveCitations ??
    advisory?.directiveCitations ??
    fallbackResolution?.directiveCitations ??
    null;

  const resolvedVisibleTiers =
    visibleTiers !== undefined
      ? visibleTiers
      : (fallbackResolution?.visibleTiers ?? []);
  const resolvedChemicalWithheldReason =
    chemicalWithheldReason !== undefined
      ? chemicalWithheldReason
      : (fallbackResolution?.chemicalWithheldReason ?? null);
  const resolvedIsHealthy =
    isHealthy !== undefined
      ? isHealthy
      : (fallbackResolution?.isHealthy ?? false);
  const resolvedPrioritisedTier =
    prioritisedTier !== undefined
      ? prioritisedTier
      : (fallbackResolution?.prioritisedTier ?? null);

  const visiblePhases = useMemo(() => {
    return PHASE_CONFIGS.filter((phase) => {
      if (!resolvedVisibleTiers.includes(phase.id)) return false;
      if (phase.id === "chemical" && resolvedChemicalWithheldReason !== null) {
        return false;
      }
      return true;
    })
      .map((phase) => {
        if (
          advisoryRemediation === undefined &&
          remediation === undefined &&
          fallbackResolution?.directivesByTier?.[phase.id]
        ) {
          return { ...phase, items: fallbackResolution.directivesByTier[phase.id] };
        }
        const rawText =
          advisoryRemediation !== undefined && advisoryRemediation !== null
            ? advisoryRemediation[phase.id]
            : remediation !== undefined && remediation !== null
            ? remediation[phase.id]
            : fallbackResolution?.activeLangBlock?.remediation?.[phase.id];
        const items = parseDirectives(rawText);
        return { ...phase, items };
      })
      .filter((phase) => phase.items.length > 0);
  }, [
    resolvedVisibleTiers,
    resolvedChemicalWithheldReason,
    advisoryRemediation,
    remediation,
    fallbackResolution,
  ]);

  return (
    <div
      data-testid="phased-remediation"
      className={cn("space-y-4 w-full", className)}
      lang={diagnosticLanguage}
    >
      {/* Honest Heading, IPM Ladder Guidance & Decision-Support Disclaimer */}
      <div className="space-y-2 pb-1">
        <div className="space-y-1">
          <h3 className="font-serif text-lg sm:text-xl font-normal text-ink">
            {tDiagnostic("ipm.heading", "Suggested IPM Actions")}
          </h3>
          <p className="text-xs sm:text-sm text-ink/80 leading-relaxed">
            {tDiagnostic(
              "ipm.ladderInstruction",
              "Start with Step 1; move to the next step only if symptoms keep spreading."
            )}
          </p>
        </div>

        <div
          data-testid="remediation-disclaimer"
          className="flex items-start gap-2 rounded-xs border border-hairline bg-canvas-soft px-3.5 py-2.5 text-xs text-ink/80"
        >
          <Info className="h-3.5 w-3.5 shrink-0 text-ink/65 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {tDiagnostic(
              "ipm.disclaimer",
              "CropLens is decision support, not a guaranteed diagnosis or cure."
            )}
          </p>
        </div>
      </div>

      {/* Healthy Leaf Monitoring Banner */}
      {resolvedIsHealthy && (
        <div
          data-testid="healthy-monitoring-banner"
          className="flex items-center gap-2.5 rounded-xs border border-etiology-healthy-border bg-etiology-healthy-bg px-4 py-3 text-xs sm:text-sm font-medium text-etiology-healthy-ink"
        >
          <Sprout className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {tDiagnostic(
              "ipm.healthyBanner",
              "No disease detected — keep routine monitoring"
            )}
          </span>
        </div>
      )}

      {/* Visible IPM Tier Cards (Read-Only Ordered Lists) */}
      {visiblePhases.length > 0 && (
        <div className="space-y-4">
          {visiblePhases.map((phase) => {
            const Icon = phase.icon;
            const phaseTitle = tDiagnostic(phase.titleKey, phase.defaultTitle);
            const badgeLabel = tDiagnostic(phase.badgeKey, phase.defaultBadge);
            const isPrioritised = resolvedPrioritisedTier === phase.id;

            return (
              <div
                key={phase.id}
                data-phase={phase.id}
                className={cn(
                  "product-card channel-column overflow-hidden rounded-md border bg-canvas text-ink p-0 shadow-none transition-colors",
                  isPrioritised ? "border-field-border" : phase.headerBorderClass
                )}
              >
                {/* 3px Semantic Tier Top Accent Bar */}
                <div className={cn("h-[3px] w-full", phase.accentBarClass)} aria-hidden="true" />

                {/* Tinted Semantic Tier Header Strip */}
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5",
                    phase.headerBgClass
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-xs border shadow-none",
                        phase.iconWellClass
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h4
                      className={cn(
                        "text-sm font-bold tracking-normal font-sans",
                        phase.accentColor
                      )}
                    >
                      {phaseTitle}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isPrioritised && (
                      <Badge
                        data-testid="prioritised-tier-badge"
                        variant="outline"
                        className="rounded-xs text-xs font-mono font-bold tracking-normal uppercase px-2.5 py-0.5 border border-accent-gold bg-accent-gold-soft text-ink shadow-none inline-flex items-center gap-1"
                      >
                        <Star className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{tDiagnostic("ipm.prioritisedTier", "Prioritised Tier")}</span>
                      </Badge>
                    )}

                    <Badge
                      variant={phase.badgeVariant}
                      className={cn(
                        "rounded-xs text-xs font-mono font-semibold tracking-normal px-2.5 py-0.5 shadow-none border",
                        phase.badgeExtraClass
                      )}
                    >
                      {badgeLabel}
                    </Badge>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* PPE Caution & Escalation Note for Chemical Step (Tier 3) */}
                  {phase.id === "chemical" && (
                    <div className="rounded-xs border border-etiology-bacterial-border bg-etiology-bacterial-bg p-4 shadow-none">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-etiology-bacterial-ink mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant="destructive"
                              className="rounded-xs text-xs font-mono font-bold tracking-normal uppercase px-2 py-0.5 shadow-none border border-etiology-bacterial-border bg-canvas text-etiology-bacterial-ink"
                            >
                              {tDiagnostic(
                                "ipm.chemicalBadge",
                                "Check FPA Registration • Last Resort"
                              )}
                            </Badge>
                            <span className="text-xs font-bold text-etiology-bacterial-ink uppercase tracking-normal font-mono">
                              {tDiagnostic("ipm.safetyCautionLabel", "Safety Caution")}
                            </span>
                          </div>
                          <p className="text-xs font-normal leading-relaxed text-etiology-bacterial-ink">
                            {tDiagnostic(
                              "ipm.ppeCaution",
                              "Personal Protective Equipment (PPE) required per FPA safety guidelines."
                            )}
                          </p>
                          <p
                            data-testid="chemical-escalation-note"
                            className="text-xs font-medium leading-relaxed text-etiology-bacterial-ink"
                          >
                            {tDiagnostic(
                              "ipm.chemicalEscalation",
                              "Confirm with your municipal agriculturist or DA Regional Field Office and check the product's FPA registration before use."
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Read-Only Numbered IPM Directives */}
                  <ol className="space-y-2.5 list-none m-0 p-0">
                    {phase.items.map((directive, idx) => {
                      const rawChips = resolvedDirectiveCitations?.[phase.id]?.[idx];
                      const seenChipIds = new Set<string>();
                      const lineChips = Array.isArray(rawChips)
                        ? rawChips.filter((chip) => {
                            if (!chip?.id || seenChipIds.has(chip.id)) return false;
                            seenChipIds.add(chip.id);
                            return true;
                          })
                        : [];

                      return (
                        <li
                          key={`${phase.id}-${idx}`}
                          className="flex items-start gap-3 rounded-xs p-3.5 border border-hairline bg-canvas shadow-none w-full"
                        >
                          <span
                            aria-hidden="true"
                            className="font-mono text-xs font-semibold text-ink/65 tabular-nums shrink-0 mt-0.5"
                          >
                            {idx + 1}.
                          </span>
                          <span className="text-xs sm:text-sm leading-relaxed text-ink font-medium flex-1 min-w-0">
                            {directive}
                            {lineChips.length > 0 && (
                              <span className="inline-flex flex-wrap items-center gap-1 ml-1.5 align-baseline">
                                {lineChips.map((chip) => {
                                  const jumpAria = tDiagnostic(
                                    "sources.jumpToSourceAria",
                                    "Jump to source {index}: {title}"
                                  )
                                    .replace("{index}", String(chip.index))
                                    .replace("{title}", chip.title);
                                  return (
                                    <button
                                      key={chip.id}
                                      type="button"
                                      onClick={(e) => handleJumpToSource(e, chip.id)}
                                      title={chip.tooltip}
                                      aria-label={jumpAria}
                                      data-testid={`directive-citation-badge-${chip.id}`}
                                      data-citation-index={chip.index}
                                      className="relative inline-flex items-center justify-center rounded-xs border border-hairline bg-canvas-soft px-1.5 py-0.5 font-mono text-xs font-semibold leading-none text-link hover:border-link hover:bg-canvas-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus transition-colors tabular-nums cursor-pointer after:content-[''] after:absolute after:-inset-3 print:border-none print:bg-transparent print:text-black print:p-0 print:after:hidden"
                                    >
                                      {`[${chip.index}]`}
                                    </button>
                                  );
                                })}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Single Explanatory Line Replacing Withheld Chemical Tier */}
      {resolvedChemicalWithheldReason !== null && (
        <p
          data-testid="chemical-withheld-notice"
          data-reason={resolvedChemicalWithheldReason}
          className="rounded-xs border border-hairline bg-canvas-soft px-4 py-3 text-xs sm:text-sm text-ink/85 leading-relaxed"
        >
          {resolvedChemicalWithheldReason === "healthy"
            ? tDiagnostic(
                "ipm.chemicalWithheldHealthy",
                "No chemical needed — keep routine monitoring and preventive upkeep."
              )
            : tDiagnostic(
                "ipm.chemicalWithheldLowConfidence",
                "Chemical suggestions are withheld because confidence is low — retake the photo in better light or consult your municipal agriculturist before any chemical."
              )}
        </p>
      )}
    </div>
  );
}
