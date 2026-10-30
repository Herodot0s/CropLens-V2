"use client";

import React, { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BOTANICAL_TAXONOMY, getScientificName, getVernacularTitle } from "@/lib/i18n";
import { formatPercent, cn } from "@/lib/utils";
import { Sparkles, Compass, ShieldAlert, CheckCircle2, HelpCircle } from "lucide-react";

export type ArcMarginTier = "high" | "moderate" | "borderline";

export interface ArcMarginTierInfo {
  tier: ArcMarginTier;
  labelKey: string;
  descKey: string;
  defaultLabelEn: string;
  defaultLabelFil: string;
  defaultDescEn: string;
  defaultDescFil: string;
  thresholdLabel: string;
  badgeVariant: "success" | "warning" | "destructive" | "secondary";
  colorClass: string;
  strokeColor: string;
  bgTint: string;
}

/**
 * Agronomic classification thresholds for Sub-Center ArcMargin angular separation:
 * - High (>0.25 rad): Distinct pathological cluster.
 * - Moderate (0.15–0.25 rad): Definite diagnosis with overlapping symptoms.
 * - Borderline (<0.15 rad): Close morphological lookalikes requiring microscopic or laboratory confirmation.
 */
export function getArcMarginTier(radians: number): ArcMarginTierInfo {
  if (radians > 0.25) {
    return {
      tier: "high",
      labelKey: "telemetry.tierHigh",
      descKey: "telemetry.descHigh",
      defaultLabelEn: "High Separation",
      defaultLabelFil: "Mataas na Pagkahiwalay",
      defaultDescEn: "Distinct pathological cluster (>0.25 rad). Clear diagnostic boundary.",
      defaultDescFil: "Malinaw na hiwalay na kumpol ng sakit (>0.25 rad). Tiyak ang hangganan ng diagnosis.",
      thresholdLabel: ">0.25 rad",
      badgeVariant: "success",
      colorClass: "text-emerald-500 dark:text-emerald-400",
      strokeColor: "#16a34a",
      bgTint: "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200",
    };
  }

  if (radians >= 0.15) {
    return {
      tier: "moderate",
      labelKey: "telemetry.tierModerate",
      descKey: "telemetry.descModerate",
      defaultLabelEn: "Moderate Separation",
      defaultLabelFil: "Katamtamang Pagkahiwalay",
      defaultDescEn: "Definite diagnosis with overlapping symptoms (0.15–0.25 rad).",
      defaultDescFil: "Tiyak na pagsusuri ngunit may magkakatulad na sintomas (0.15–0.25 rad).",
      thresholdLabel: "0.15–0.25 rad",
      badgeVariant: "warning",
      colorClass: "text-amber-500 dark:text-amber-400",
      strokeColor: "#f59e0b",
      bgTint: "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200",
    };
  }

  return {
    tier: "borderline",
    labelKey: "telemetry.tierBorderline",
    descKey: "telemetry.descBorderline",
    defaultLabelEn: "Borderline Separation",
    defaultLabelFil: "Alanganing Pagkahiwalay",
    defaultDescEn: "Close morphological lookalikes (<0.15 rad). Laboratory or microscopic confirmation advised.",
    defaultDescFil: "Masyadong magkamukha (<0.15 rad). Ipinapayo ang kumpirmasyon sa laboratoryo o mikroskopyo.",
    thresholdLabel: "<0.15 rad",
    badgeVariant: "destructive",
    colorClass: "text-rose-500 dark:text-rose-400",
    strokeColor: "#ef4444",
    bgTint: "bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200",
  };
}

/**
 * Computes geodesic angular separation Delta theta = arccos(cosine_sim) on unit hypersphere.
 * Enforces strict [-1.0, 1.0] clamping against floating point domain overflow.
 */
export function computeAngularSeparation(cosineSim: number): { radians: number; degrees: number } {
  const clampedSim = Math.max(-1.0, Math.min(1.0, cosineSim));
  const radians = Math.acos(clampedSim);
  const degrees = radians * (180 / Math.PI);
  return { radians, degrees };
}

export interface ArcMarginMeterProps {
  radians?: number;
  degrees?: number;
  cosineSim?: number;
  deltaTheta?: {
    radians: number;
    degrees?: number;
    tier?: string;
    tier_tagalog?: string;
    threshold_label?: string;
  };
  candidateA?: { condition: string; confidence: number };
  candidateB?: { condition: string; confidence: number };
  className?: string;
  showExplanation?: boolean;
}

/**
 * ArcMargin Angular Separation Meter (Ticket #27)
 * 
 * Visualizes geodesic angular separation Delta theta = arccos(cosine_sim) on the unit hypersphere
 * between the primary candidate and the second differential candidate.
 * Categorizes metric confidence into explicit agronomic tiers:
 * - High (>0.25 rad)
 * - Moderate (0.15-0.25 rad)
 * - Borderline (<0.15 rad)
 */
export function ArcMarginMeter({
  radians: inputRadians,
  degrees: inputDegrees,
  cosineSim,
  deltaTheta,
  candidateA,
  candidateB,
  className,
  showExplanation = true,
}: ArcMarginMeterProps) {
  const { t, language } = useLanguage();

  // Resolve radians and degrees
  const { radians, degrees } = useMemo(() => {
    if (typeof inputRadians === "number" && !isNaN(inputRadians)) {
      const deg = typeof inputDegrees === "number" ? inputDegrees : inputRadians * (180 / Math.PI);
      return { radians: inputRadians, degrees: deg };
    }

    if (deltaTheta?.radians !== undefined) {
      const deg = deltaTheta.degrees ?? deltaTheta.radians * (180 / Math.PI);
      return { radians: deltaTheta.radians, degrees: deg };
    }

    if (typeof cosineSim === "number" && !isNaN(cosineSim)) {
      return computeAngularSeparation(cosineSim);
    }

    if (candidateA && candidateB) {
      // Softmax margin to cosine similarity heuristic proxy
      const diff = Math.max(0, candidateA.confidence - candidateB.confidence);
      const approxCosine = Math.max(0.5, Math.min(0.99, 1.0 - diff * 0.15));
      return computeAngularSeparation(approxCosine);
    }

    // Baseline fallback: High separation
    return { radians: 0.285, degrees: 16.33 };
  }, [inputRadians, inputDegrees, cosineSim, deltaTheta, candidateA, candidateB]);

  const tierInfo = useMemo(() => getArcMarginTier(radians), [radians]);

  // Semicircular Gauge Geometry:
  // Center: (100, 95), Radius: 70
  // Arc sweeps from 180 deg (left, x=30, y=95) to 0 deg (right, x=170, y=95)
  // Perimeter of semicircle = Math.PI * 70 ≈ 219.91
  const r = 70;
  const cx = 100;
  const cy = 95;
  const arcLength = Math.PI * r;

  // Full scale is 0.50 radians (~28.6 degrees). High tier (>0.25 rad) starts at 50% of the gauge.
  const maxRadians = 0.50;
  const clampedFraction = Math.max(0, Math.min(1, radians / maxRadians));
  const dashOffset = arcLength * (1 - clampedFraction);

  // Position of needle / current value dot along arc
  // Angle in radians along semicircle from left (pi) to right (0):
  const angleRad = Math.PI - clampedFraction * Math.PI;
  const dotX = cx + r * Math.cos(angleRad);
  const dotY = cy - r * Math.sin(angleRad);

  const tierLabel =
    language === "fil"
      ? deltaTheta?.tier_tagalog || t(tierInfo.labelKey, tierInfo.defaultLabelFil)
      : deltaTheta?.tier || t(tierInfo.labelKey, tierInfo.defaultLabelEn);

  const tierDesc =
    language === "fil"
      ? t(tierInfo.descKey, tierInfo.defaultDescFil)
      : t(tierInfo.descKey, tierInfo.defaultDescEn);

  return (
    <div
      data-testid="arcmargin-meter"
      role="meter"
      aria-label="ArcMargin Angular Separation Meter"
      aria-valuenow={radians}
      aria-valuemin={0}
      aria-valuemax={maxRadians}
      aria-valuetext={`${radians.toFixed(3)} rad (${degrees.toFixed(1)}°) - ${tierLabel}`}
      tabIndex={0}
      className={cn(
        "rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring space-y-4",
        className
      )}
    >
      {/* Header & Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5">
              <span>{t("telemetry.arcmarginTitle", "Sub-Center ArcMargin Angular Separation (Δθ)")}</span>
            </h4>
            <p className="text-[11px] text-muted-foreground">
              {t("telemetry.formulaLabel", "Geodesic Metric: Δθ = arccos(cosine_sim)")}
            </p>
          </div>
        </div>

        {/* Agronomic Tier Badge */}
        <Badge
          data-testid="arcmargin-tier-badge"
          variant={tierInfo.badgeVariant}
          className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5"
        >
          {tierLabel} ({tierInfo.thresholdLabel})
        </Badge>
      </div>

      {/* Visual SVG Radial/Arc Meter */}
      <div className="flex flex-col items-center justify-center pt-1 pb-2">
        <div className="relative w-full max-w-[280px] aspect-[200/125]">
          <svg
            viewBox="0 0 200 125"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              {/* Radial gradient glow for current progress arc */}
              <linearGradient id="arcGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="35%" stopColor="#f59e0b" />
                <stop offset="60%" stopColor="#16a34a" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
            </defs>

            {/* Background Semicircle Track */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              className="text-muted/30"
            />

            {/* Threshold Section Markers on Track */}
            {/* 1. Borderline Zone (0 - 0.15 rad): 0% to 30% of arc */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="#ef4444"
              strokeWidth="10"
              strokeDasharray={`${arcLength * 0.3} ${arcLength}`}
              strokeDashoffset="0"
              strokeLinecap="round"
              className="opacity-25"
            />

            {/* 2. Moderate Zone (0.15 - 0.25 rad): 30% to 50% of arc */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="10"
              strokeDasharray={`${arcLength * 0.2} ${arcLength}`}
              strokeDashoffset={`${-arcLength * 0.3}`}
              className="opacity-30"
            />

            {/* 3. High Zone (>0.25 rad): 50% to 100% of arc */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="#16a34a"
              strokeWidth="10"
              strokeDasharray={`${arcLength * 0.5} ${arcLength}`}
              strokeDashoffset={`${-arcLength * 0.5}`}
              strokeLinecap="round"
              className="opacity-35"
            />

            {/* Active Foreground Arc showing actual Delta Theta */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={tierInfo.strokeColor}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
              style={{
                transition: "stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.3s ease",
              }}
            />

            {/* Active Pointer Marker Node */}
            <circle
              cx={dotX}
              cy={dotY}
              r="6.5"
              fill={tierInfo.strokeColor}
              stroke="white"
              strokeWidth="2.5"
              className="drop-shadow-md"
              style={{
                transition: "cx 0.6s cubic-bezier(0.16, 1, 0.3, 1), cy 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            />

            {/* Center Angular Metric Readout */}
            <text
              x={cx}
              y={cy - 16}
              textAnchor="middle"
              className="fill-foreground font-mono font-black text-2xl tracking-tight"
            >
              {radians.toFixed(3)}
              <tspan className="text-xs font-sans font-normal text-muted-foreground fill-muted-foreground ml-1">
                {" "}rad
              </tspan>
            </text>

            <text
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              className="fill-muted-foreground font-sans font-semibold text-[11px]"
            >
              Δθ = {degrees.toFixed(1)}°
            </text>

            {/* Baseline Scale Labels */}
            <text
              x={cx - r}
              y={cy + 18}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px] font-mono"
            >
              0.0
            </text>
            <text
              x={cx - 15}
              y={cy - r + 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px] font-mono"
            >
              0.25
            </text>
            <text
              x={cx + r}
              y={cy + 18}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px] font-mono"
            >
              0.50 rad
            </text>
          </svg>
        </div>

        {/* Angular Separation Description Banner */}
        {showExplanation && (
          <div className={cn("w-full rounded-xl border p-3 text-xs text-center mt-1", tierInfo.bgTint)}>
            <p className="font-semibold">{tierDesc}</p>
            <p className="text-[10px] opacity-80 mt-0.5">
              {t(
                "telemetry.arcmarginSubtitle",
                "Geodesic hypersphere distance between primary and secondary disease cluster centroids."
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export interface DifferentialCandidateItem {
  crop: string;
  condition: string;
  vernacular_name?: string;
  scientific_name?: string;
  confidence: number;
}

export interface DifferentialBarsProps {
  candidates: DifferentialCandidateItem[];
  selectedIndex?: number;
  onSelectCandidate?: (index: number) => void;
  className?: string;
}

/**
 * Top-3 Differential Confidence Telemetry Bars (Ticket #27)
 * 
 * Displays calibrated horizontal comparative bars showing softmax probabilities
 * for Top-3 candidates with scientific binomial taxonomy and Tagalog vernacular names.
 */
export function DifferentialBars({
  candidates,
  selectedIndex = 0,
  onSelectCandidate,
  className,
}: DifferentialBarsProps) {
  const { t, language } = useLanguage();

  const top3 = candidates.slice(0, 3);

  return (
    <div
      data-testid="differential-bars"
      className={cn("rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3.5", className)}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-border/80 pb-3">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>{t("telemetry.differentialTitle", "Top-3 Differential Confidence Telemetry")}</span>
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(
              "telemetry.differentialSubtitle",
              "Calibrated softmax comparison displaying binomial taxonomy and Tagalog vernacular names."
            )}
          </p>
        </div>

        <span className="text-[11px] text-muted-foreground font-medium shrink-0">
          {top3.length} {t("telemetry.evaluatedCount", "candidates evaluated")}
        </span>
      </div>

      <div className="space-y-3 pt-1">
        {top3.map((cand, idx) => {
          const isPrimary = idx === 0;
          const isSelected = selectedIndex === idx;
          const percentVal = Math.round(cand.confidence * 100);

          // Authoritative scientific binomial resolution
          const binomial =
            cand.scientific_name ||
            getScientificName(cand.condition) ||
            BOTANICAL_TAXONOMY[cand.condition]?.scientificName ||
            cand.condition;

          // Tagalog vernacular resolution
          const vernacular =
            cand.vernacular_name ||
            getVernacularTitle(cand.condition, "fil") ||
            BOTANICAL_TAXONOMY[cand.condition]?.tagalogVernacular ||
            cand.condition;

          const barColor = isPrimary
            ? "bg-primary"
            : idx === 1
            ? "bg-amber-500"
            : "bg-teal-500";

          return (
            <div
              key={idx}
              data-testid={`differential-bar-${idx}`}
              onClick={() => onSelectCandidate?.(idx)}
              className={cn(
                "rounded-xl border p-3.5 transition-all text-left block w-full",
                onSelectCandidate ? "cursor-pointer hover:border-primary/50" : "",
                isSelected
                  ? "border-primary bg-primary/5 shadow-xs"
                  : "border-border/80 bg-background hover:bg-muted/30"
              )}
            >
              {/* Row Header: Rank Badge, Condition, Softmax Percent */}
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={isPrimary ? "success" : "secondary"}
                    className="text-[10px] font-black uppercase px-2 py-0.5 tracking-wide"
                  >
                    #{idx + 1} {isPrimary ? t("telemetry.primaryCandidate", "Primary Diagnosis") : t("telemetry.differentialCandidate", "Differential Candidate")}
                  </Badge>
                  <span className="text-xs sm:text-sm font-bold text-foreground">
                    {cand.condition}
                  </span>
                </div>

                <span className="text-xs sm:text-sm font-mono font-black text-foreground tabular-nums shrink-0">
                  {formatPercent(cand.confidence)}
                </span>
              </div>

              {/* Nomenclature: Scientific Binomial and Tagalog Vernacular */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs mb-2">
                <span className="font-serif italic text-muted-foreground text-[11px]">
                  {binomial}
                </span>
                {vernacular && (
                  <span className="text-emerald-800 dark:text-emerald-400 font-medium text-[11px]">
                    Tagalog: {vernacular}
                  </span>
                )}
              </div>

              {/* Calibrated Horizontal Confidence Bar */}
              <div className="w-full">
                <Progress
                  value={percentVal}
                  indicatorColor={barColor}
                  className="h-2 rounded-full"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const DifferentialTelemetryBars = DifferentialBars;
