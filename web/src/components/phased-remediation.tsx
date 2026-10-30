"use client";

import * as React from "react";
import { useState, useMemo, useEffect } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sprout,
  ShieldCheck,
  FlaskConical,
  RotateCcw,
  CheckCircle2,
  ListTodo,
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
}

interface PhaseConfig {
  id: "cultural" | "organic" | "chemical";
  titleKey: string;
  defaultTitle: string;
  badgeKey: string;
  defaultBadge: string;
  badgeVariant: "destructive" | "warning" | "secondary";
  badgeExtraClass?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  cardBorder: string;
  fallbackDirective: string;
}

/**
 * Parses free-form remediation advisory text into discrete actionable directives.
 * Splits on semicolons (;), line breaks (\n), or bullet points.
 */
export function parseDirectives(text?: string, fallback?: string): string[] {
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
}: PhasedRemediationProps) {
  const { t, language } = useLanguage();

  const phases: PhaseConfig[] = useMemo(
    () => [
      {
        id: "cultural",
        titleKey: "ipm.sanitationTitle",
        defaultTitle: "Cultural Sanitation (Immediate Action)",
        badgeKey: "ipm.urgencyImmediate",
        defaultBadge: "Urgent / Immediate",
        badgeVariant: "destructive",
        badgeExtraClass: "bg-rose-600 text-white hover:bg-rose-700",
        icon: Sprout,
        accentColor: "text-rose-600 dark:text-rose-400",
        cardBorder: "border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10",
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
        badgeExtraClass: "bg-amber-500 text-white hover:bg-amber-600",
        icon: ShieldCheck,
        accentColor: "text-amber-600 dark:text-amber-400",
        cardBorder: "border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10",
        fallbackDirective:
          "Apply cold-pressed neem oil (5ml/L) or botanical garlic-chili extract; introduce beneficial biocontrols during morning hours.",
      },
      {
        id: "chemical",
        titleKey: "ipm.chemicalTitle",
        defaultTitle: "DA Chemical Controls (Controlled / Licensed)",
        badgeKey: "ipm.urgencyControlled",
        defaultBadge: "Controlled / Licensed",
        badgeVariant: "secondary",
        badgeExtraClass: "bg-blue-600 text-white hover:bg-blue-700",
        icon: FlaskConical,
        accentColor: "text-blue-600 dark:text-blue-400",
        cardBorder: "border-blue-200 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/10",
        fallbackDirective:
          "Apply Philippine Department of Agriculture (DA) registered systemic controls strictly in accordance with certified label rates.",
      },
    ],
    []
  );

  // Parse each phase's actionable items
  const parsedPhases = useMemo(() => {
    return phases.map((phase) => {
      const rawText = remediation ? remediation[phase.id] : undefined;
      const items = parseDirectives(rawText, phase.fallbackDirective);
      return {
        ...phase,
        rawText,
        items,
      };
    });
  }, [phases, remediation]);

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
    >
      {/* Optional Progress Summary Header */}
      {showProgressSummary && totalItemsCount > 0 && (
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/60 border border-border/80 text-xs">
          <div className="flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {language === "fil"
                ? "Katayuan sa Pagpapatupad ng Remediation:"
                : "Field Remediation Tracking:"}
            </span>
            <span className="tabular-nums font-bold text-primary">
              {completedCount} / {totalItemsCount}{" "}
              {language === "fil" ? "natapos" : "completed"}
            </span>
            {completedCount === totalItemsCount && (
              <Badge variant="success" className="gap-1 text-[10px] py-0">
                <CheckCircle2 className="h-3 w-3" />
                {language === "fil" ? "Lahat ng Hakbang Naisagawa" : "All Verified"}
              </Badge>
            )}
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{language === "fil" ? "I-reset" : "Reset"}</span>
            </button>
          )}
        </div>
      )}

      {/* 3 IPM Phases: Cultural Sanitation, Organic Solutions, DA Chemical Controls */}
      <div className="space-y-3.5">
        {parsedPhases.map((phase) => {
          const Icon = phase.icon;
          const phaseTitle = t(phase.titleKey, phase.defaultTitle);
          const badgeLabel = t(phase.badgeKey, phase.defaultBadge);

          return (
            <div
              key={phase.id}
              data-phase={phase.id}
              className={cn(
                "rounded-xl border p-4 transition-all shadow-sm",
                phase.cardBorder
              )}
            >
              {/* Phase Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg bg-background border border-border/60 shadow-xs",
                      phase.accentColor
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-foreground tracking-tight">
                      {phaseTitle}
                    </h4>
                  </div>
                </div>

                {/* Urgency Badge */}
                <Badge
                  variant={phase.badgeVariant}
                  className={cn("text-[10px] font-bold tracking-wide uppercase px-2 py-0.5", phase.badgeExtraClass)}
                >
                  {badgeLabel}
                </Badge>
              </div>

              {/* Actionable Checkbox Directives List */}
              <div className="space-y-2.5 pt-1">
                {phase.items.map((directive, idx) => {
                  const itemId = `${phase.id}-${idx}`;
                  const isChecked = !!checkedState[itemId];

                  return (
                    <div
                      key={itemId}
                      className={cn(
                        "flex items-start gap-3 rounded-lg p-2.5 transition-colors border",
                        isChecked
                          ? "bg-secondary/40 border-border/40 opacity-75"
                          : "bg-card border-border/80 hover:border-primary/40"
                      )}
                    >
                      <Checkbox
                        data-testid="remediation-checkbox"
                        checked={isChecked}
                        onCheckedChange={() => toggleItem(itemId)}
                        className="mt-0.5 shrink-0"
                      />
                      <label
                        onClick={() => toggleItem(itemId)}
                        className={cn(
                          "cursor-pointer text-xs leading-relaxed select-none transition-all flex-1",
                          isChecked
                            ? "text-muted-foreground line-through italic"
                            : "text-foreground font-medium"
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
