"use client";

import * as React from "react";
import { useState, useMemo, useEffect } from "react";
import { useLanguage } from "@/components/language-provider";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { getBilingualRemediation } from "@/lib/remediation-bilingual";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sprout,
  ShieldCheck,
  FlaskConical,
  RotateCcw,
  CheckCircle2,
  ListTodo,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface RemediationDirectives {
  cultural?: string;
  organic?: string;
  chemical?: string;
}

export interface PhasedRemediationProps {
  remediation?: RemediationDirectives | null;
  condition?: string;
  crop?: string;
  className?: string;
  showProgressSummary?: boolean;
  storageKey?: string;
  prioritisedTier?: "cultural" | "organic" | "chemical" | null;
  advisoryRemediation?: {
    cultural: string[];
    organic: string[];
    chemical: string[];
  } | null;
}

interface PhaseConfig {
  id: "cultural" | "organic" | "chemical";
  titleKey: string;
  defaultTitle: string;
  badgeKey: string;
  defaultBadge: string;
  badgeVariant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning";
  badgeExtraClass?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  cardBorder: string;
  fallbackDirective: string;
}

/**
 * Parses free-form remediation advisory text into discrete actionable directives.
 * Splits on semicolons (;), line breaks (\n), or bullet points. Also supports string[].
 */
export function parseDirectives(text?: string | string[], fallback?: string): string[] {
  if (Array.isArray(text)) {
    return text.map((item) => item.trim()).filter((item) => item.length > 0);
  }
  const content = text?.trim() || fallback?.trim() || "";
  if (!content) return [];

  // Split primarily on semicolons or newlines
  const items = content
    .split(/;|\n|•/)
    .map((item) => item.trim().replace(/^[-*]\s*/, ""))
    .filter((item) => item.length > 0);

  if (items.length > 1) {
    return items;
  }

  // Fallback: split on sentence boundaries if there's multiple sentences
  const sentenceItems = content
    .split(/\.\s+/)
    .map((item) => item.trim().replace(/^[-*]\s*/, "").replace(/\.$/, ""))
    .filter((item) => item.length > 0);

  if (sentenceItems.length > 1) {
    return sentenceItems;
  }

  return [content];
}

export function PhasedRemediation({
  remediation,
  condition,
  crop,
  className,
  showProgressSummary = true,
  storageKey,
  prioritisedTier,
  advisoryRemediation,
}: PhasedRemediationProps) {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();

  const phases: PhaseConfig[] = useMemo(
    () => [
      {
        id: "cultural",
        titleKey: "ipm.sanitationTitle",
        defaultTitle: "Cultural Sanitation (Preventive Action)",
        badgeKey: "ipm.urgencyImmediate",
        defaultBadge: "Preventive Care",
        badgeVariant: "secondary",
        badgeExtraClass: "border-hairline bg-canvas-soft text-ink",
        icon: Sprout,
        accentColor: "text-ink",
        cardBorder: "border-hairline bg-canvas",
        fallbackDirective:
          "Prune symptomatic foliage and sanitize shears; ensure adequate plant spacing; rogue out severely infested crop debris.",
      },
      {
        id: "organic",
        titleKey: "ipm.organicTitle",
        defaultTitle: "Organic Solutions (Medium Urgency)",
        badgeKey: "ipm.urgencyMedium",
        defaultBadge: "Medium Urgency",
        badgeVariant: "warning",
        badgeExtraClass: "border-hairline bg-canvas-soft text-ink",
        icon: ShieldCheck,
        accentColor: "text-ink",
        cardBorder: "border-hairline bg-canvas",
        fallbackDirective:
          "Apply cold-pressed neem oil (5ml/L) or botanical garlic-chili extract; introduce beneficial biocontrols during morning hours.",
      },
      {
        id: "chemical",
        titleKey: "ipm.chemicalTitle",
        defaultTitle: "Chemical Synthetics (Restricted Last Resort)",
        badgeKey: "ipm.urgencyControlled",
        defaultBadge: "Controlled / Last Resort",
        badgeVariant: "destructive",
        badgeExtraClass: "border-hairline bg-canvas-soft text-ink",
        icon: FlaskConical,
        accentColor: "text-ink",
        cardBorder: "border-hairline bg-canvas",
        fallbackDirective:
          "Apply Philippine Department of Agriculture (DA) and FPA registered systemic controls strictly in accordance with certified label rates.",
      },
    ],
    []
  );

  // Dynamically resolve bilingual DA-compliant remediation directives when condition is provided
  const effectiveRemediation = useMemo(() => {
    if (advisoryRemediation) {
      return advisoryRemediation;
    }
    if (
      remediation &&
      (Array.isArray(remediation.cultural) ||
        Array.isArray(remediation.organic) ||
        Array.isArray(remediation.chemical))
    ) {
      return remediation;
    }
    if (condition) {
      const bilingual = getBilingualRemediation(condition, diagnosticLanguage, crop);
      return {
        cultural: remediation?.cultural || bilingual.cultural,
        organic: remediation?.organic || bilingual.organic,
        chemical: remediation?.chemical || bilingual.chemical,
      };
    }
    return remediation;
  }, [advisoryRemediation, condition, diagnosticLanguage, crop, remediation]);

  // Parse each phase's actionable items
  const parsedPhases = useMemo(() => {
    return phases.map((phase) => {
      const rawText = effectiveRemediation ? effectiveRemediation[phase.id] : undefined;
      const items = parseDirectives(rawText, phase.fallbackDirective);
      return {
        ...phase,
        rawText,
        items,
      };
    });
  }, [phases, effectiveRemediation]);

  // Scoped localStorage persistence key for survival across page reloads
  const resolvedStorageKey = useMemo(() => {
    if (storageKey) return storageKey;
    const safeCrop = (crop || "crop").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const safeCond = (condition || "general").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    return `croplens_remediation_checklist_${safeCrop}_${safeCond}`;
  }, [storageKey, crop, condition]);

  // Track checked state for each actionable item (phase.id + index)
  const [checkedState, setCheckedState] = useState<Record<string, boolean>>({});

  // Restore checked items from localStorage on client mount or when condition/crop changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(resolvedStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === "object") {
          setCheckedState(parsed);
          return;
        }
      }
      setCheckedState({});
    } catch (err) {
      console.warn("Unable to load remediation checklist from localStorage:", err);
      setCheckedState({});
    }
  }, [resolvedStorageKey]);

  const totalItemsCount = useMemo(() => {
    return parsedPhases.reduce((acc, p) => acc + p.items.length, 0);
  }, [parsedPhases]);

  const completedCount = useMemo(() => {
    return Object.values(checkedState).filter(Boolean).length;
  }, [checkedState]);

  const toggleItem = (itemId: string) => {
    setCheckedState((prev) => {
      const next = {
        ...prev,
        [itemId]: !prev[itemId],
      };
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem(resolvedStorageKey, JSON.stringify(next));
        }
      } catch (err) {
        console.warn("Unable to persist remediation checklist to localStorage:", err);
      }
      return next;
    });
  };

  const resetAll = () => {
    setCheckedState({});
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(resolvedStorageKey);
      }
    } catch (err) {
      console.warn("Unable to clear remediation checklist from localStorage:", err);
    }
  };

  return (
    <div
      data-testid="phased-remediation"
      className={cn("space-y-4 w-full", className)}
      lang={diagnosticLanguage}
    >
      {/* Header bar with Progress Summary & Scoped Bilingual Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-md bg-canvas-soft border border-hairline text-xs text-ink shadow-none">
        {showProgressSummary && totalItemsCount > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <ListTodo className="h-4 w-4 text-primary" />
            <span className="font-semibold text-ink">
              {diagnosticLanguage === "fil"
                ? "Katayuan sa Pagpapatupad ng Remediation:"
                : "Field Remediation Tracking:"}
            </span>
            <span className="tabular-nums font-bold text-ink font-mono">
              {completedCount} / {totalItemsCount}{" "}
              {diagnosticLanguage === "fil" ? "natapos" : "completed"}
            </span>
            {completedCount === totalItemsCount && (
              <Badge variant="secondary" className="gap-1 text-[10px] font-mono py-0 shadow-none border-hairline bg-canvas text-link rounded-xs">
                <CheckCircle2 className="h-3 w-3" />
                {diagnosticLanguage === "fil" ? "Lahat ng Hakbang Naisagawa" : "All Verified"}
              </Badge>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-primary" />
            <span className="font-semibold text-ink">
              {diagnosticLanguage === "fil"
                ? "Gabay sa Remediation (3-Tier IPM)"
                : "Remediation Directives (3-Tier IPM)"}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 ml-auto">
          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="field-touch-target min-h-[48px] inline-flex items-center gap-1 text-[11px] font-medium text-ink/70 hover:text-ink transition-colors mr-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{diagnosticLanguage === "fil" ? "I-reset" : "Reset"}</span>
            </button>
          )}
          <DiagnosticLanguageToggle size="sm" />
        </div>
      </div>

      {/* 3 IPM Phases: Cultural Sanitation, Organic Solutions, DA Chemical Controls */}
      <div className="space-y-4">
        {parsedPhases.map((phase) => {
          const Icon = phase.icon;
          const phaseTitle = tDiagnostic(phase.titleKey, phase.defaultTitle);
          const badgeLabel = tDiagnostic(phase.badgeKey, phase.defaultBadge);

          const isPrioritised = prioritisedTier === phase.id;

          return (
            <div
              key={phase.id}
              data-phase={phase.id}
              className={cn(
                "product-card channel-column rounded-md border bg-canvas text-ink p-6 shadow-none transition-colors space-y-4",
                isPrioritised
                  ? "border-accent-gold ring-1 ring-accent-gold/40"
                  : "border-hairline"
              )}
            >
              {/* Phase Header */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xs bg-canvas-soft border border-hairline text-ink shadow-none">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-ink tracking-tight font-sans">
                      {phaseTitle}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Prioritised Tier Indicator */}
                  {isPrioritised && (
                    <Badge
                      data-testid="prioritised-tier-badge"
                      variant="success"
                      className="rounded-xs text-[10px] font-mono font-bold tracking-wide uppercase px-2.5 py-0.5 shadow-none border border-accent-gold bg-accent-gold text-[#2a2e2a]"
                    >
                      ★ {diagnosticLanguage === "fil" ? "Pangunahing Aksyon" : "Prioritised Tier"}
                    </Badge>
                  )}

                  {/* Urgency Badge */}
                  <Badge
                    variant={phase.badgeVariant}
                    className="rounded-xs text-[10px] font-mono font-bold tracking-wide uppercase px-2.5 py-0.5 shadow-none border border-hairline"
                  >
                    {badgeLabel}
                  </Badge>
                </div>
              </div>

              {/* Explicit Philippine FPA Caution Callout for Chemical Phase (Tier 3) */}
              {phase.id === "chemical" && (
                <div className="rounded-xs border border-field-border bg-canvas-soft p-4 shadow-none">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-error mt-0.5" />
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="destructive"
                          className="rounded-xs text-[10px] font-mono font-bold tracking-wide uppercase px-2 py-0.5 shadow-none border border-hairline"
                        >
                          {diagnosticLanguage === "fil"
                            ? "Rehistrado sa FPA • Huling Paraan Lamang"
                            : "FPA Registered • Restricted Last Resort"}
                        </Badge>
                        <span className="text-[11px] font-bold text-ink uppercase tracking-wider font-mono">
                          {diagnosticLanguage === "fil" ? "Babala sa Kaligtasan" : "Safety Caution"}
                        </span>
                      </div>
                      <p className="text-xs font-normal leading-relaxed text-ink/80">
                        {diagnosticLanguage === "fil"
                          ? "Kinakailangan ang Personal Protective Equipment (PPE) alinsunod sa mga panuntunan sa kaligtasan ng FPA."
                          : "Personal Protective Equipment (PPE) required per FPA safety guidelines."}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actionable Checkbox Directives List */}
              <div className="space-y-2.5 pt-1">
                {phase.items.map((directive, idx) => {
                  const itemId = `${phase.id}-${idx}`;
                  const checkboxId = `checkbox-${phase.id}-${idx}`;
                  const labelId = `label-${checkboxId}`;
                  const isChecked = !!checkedState[itemId];

                  return (
                    <div
                      key={itemId}
                      className={cn(
                        "flex items-start gap-3 rounded-xs p-3 transition-colors border border-hairline min-h-[48px]",
                        isChecked
                          ? "bg-canvas-tint border-hairline text-ink/60"
                          : "bg-canvas border-hairline hover:bg-canvas-soft hover:border-field-border shadow-none"
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        ids={{ hiddenInput: checkboxId, label: labelId }}
                        data-testid="remediation-checkbox"
                        checked={isChecked}
                        onCheckedChange={() => toggleItem(itemId)}
                        className="mt-1 shrink-0 rounded-xs border-field-border data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                      <label
                        id={labelId}
                        htmlFor={checkboxId}
                        className={cn(
                          "cursor-pointer text-xs sm:text-sm leading-relaxed select-none transition-all flex-1 field-touch-target",
                          isChecked
                            ? "text-ink/60 line-through italic"
                            : "text-ink font-medium"
                        )}
                      >
                        {directive}
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
