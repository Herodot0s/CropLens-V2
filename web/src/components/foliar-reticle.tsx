"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/language-provider";
import { Focus, Leaf, Sparkles } from "lucide-react";

export interface FoliarReticleProps {
  className?: string;
  prompt?: string;
  active?: boolean;
  showScanline?: boolean;
  targetAcquired?: boolean;
  species?: string;
}

/**
 * FoliarReticle: High-contrast optical viewfinder overlay component.
 * 
 * Engineered for outdoor agricultural fieldwork under high-glare sunlight (ADR-0015).
 * Features:
 * - 4 Corner framing brackets (top-left, top-right, bottom-left, bottom-right)
 * - Central elliptical foliar target zone calibrated for Solanaceae & Malvaceae leaves
 * - Cardinal tick crosshairs (North, South, East, West)
 * - Center bullseye lesion alignment dot
 * - Subtle animated botanical scanline
 * - Dynamic alignment prompt badge
 */
export function FoliarReticle({
  className,
  prompt,
  active = true,
  showScanline = true,
  targetAcquired = false,
  species,
}: FoliarReticleProps) {
  const { t } = useLanguage();
  const displayPrompt = prompt || t("reticle.alignPrompt", "Align leaf blade within target zone");

  return (
    <div
      data-testid="foliar-reticle"
      className={cn(
        "pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between p-4 select-none overflow-hidden",
        className
      )}
      aria-hidden="true"
    >
      <style>{`
        @keyframes foliar-scan-sweep {
          0% {
            top: 12%;
            opacity: 0.25;
          }
          50% {
            opacity: 0.95;
          }
          100% {
            top: 86%;
            opacity: 0.25;
          }
        }
        .animate-foliar-scan {
          animation: foliar-scan-sweep 3s ease-in-out infinite alternate;
        }
      `}</style>

      {/* 4 Corner Framing Brackets */}
      <div className="absolute inset-4 sm:inset-6">
        {/* Top-Left Bracket */}
        <div
          data-testid="reticle-corner-tl"
          className="reticle-corner reticle-corner-tl absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-emerald-400 dark:border-emerald-300 rounded-tl-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        />
        {/* Top-Right Bracket */}
        <div
          data-testid="reticle-corner-tr"
          className="reticle-corner reticle-corner-tr absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-emerald-400 dark:border-emerald-300 rounded-tr-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        />
        {/* Bottom-Left Bracket */}
        <div
          data-testid="reticle-corner-bl"
          className="reticle-corner reticle-corner-bl absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-emerald-400 dark:border-emerald-300 rounded-bl-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        />
        {/* Bottom-Right Bracket */}
        <div
          data-testid="reticle-corner-br"
          className="reticle-corner reticle-corner-br absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-emerald-400 dark:border-emerald-300 rounded-br-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* Central SVG Viewfinder: Target Ellipse + Cardinal Ticks + Bullseye */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 400 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="foliar-reticle-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.8" />
          </filter>
        </defs>

        {/* Central Elliptical Leaf Target Zone */}
        <ellipse
          data-testid="reticle-target-ellipse"
          className={cn(
            "reticle-target-ellipse transition-colors duration-300",
            targetAcquired
              ? "stroke-emerald-300 stroke-[2.5]"
              : "stroke-emerald-400/90 dark:stroke-emerald-300/90 stroke-[2]"
          )}
          cx="200"
          cy="200"
          rx="125"
          ry="155"
          strokeDasharray="10 5"
          filter="url(#foliar-reticle-shadow)"
        />

        {/* Secondary Inner Framing Guide */}
        <ellipse
          cx="200"
          cy="200"
          rx="80"
          ry="105"
          className="stroke-emerald-400/40 dark:stroke-emerald-300/30 stroke-[1]"
          strokeDasharray="4 6"
        />

        {/* Cardinal Tick Crosshairs */}
        {/* North Tick */}
        <line
          data-testid="reticle-crosshair-north"
          className="reticle-crosshair reticle-crosshair-north stroke-emerald-300 stroke-[2]"
          x1="200"
          y1="25"
          x2="200"
          y2="45"
          filter="url(#foliar-reticle-shadow)"
        />
        {/* South Tick */}
        <line
          data-testid="reticle-crosshair-south"
          className="reticle-crosshair reticle-crosshair-south stroke-emerald-300 stroke-[2]"
          x1="200"
          y1="355"
          x2="200"
          y2="375"
          filter="url(#foliar-reticle-shadow)"
        />
        {/* West Tick */}
        <line
          data-testid="reticle-crosshair-west"
          className="reticle-crosshair reticle-crosshair-west stroke-emerald-300 stroke-[2]"
          x1="25"
          y1="200"
          x2="45"
          y2="200"
          filter="url(#foliar-reticle-shadow)"
        />
        {/* East Tick */}
        <line
          data-testid="reticle-crosshair-east"
          className="reticle-crosshair reticle-crosshair-east stroke-emerald-300 stroke-[2]"
          x1="355"
          y1="200"
          x2="375"
          y2="200"
          filter="url(#foliar-reticle-shadow)"
        />

        {/* Inner Lesion Crosshair Ticks */}
        <line
          x1="200"
          y1="180"
          x2="200"
          y2="192"
          className="stroke-emerald-300 stroke-[1.5]"
          filter="url(#foliar-reticle-shadow)"
        />
        <line
          x1="200"
          y1="208"
          x2="200"
          y2="220"
          className="stroke-emerald-300 stroke-[1.5]"
          filter="url(#foliar-reticle-shadow)"
        />
        <line
          x1="180"
          y1="200"
          x2="192"
          y2="200"
          className="stroke-emerald-300 stroke-[1.5]"
          filter="url(#foliar-reticle-shadow)"
        />
        <line
          x1="208"
          y1="200"
          x2="220"
          y2="200"
          className="stroke-emerald-300 stroke-[1.5]"
          filter="url(#foliar-reticle-shadow)"
        />

        {/* Center Bullseye Dot */}
        <circle
          data-testid="reticle-bullseye"
          className="reticle-bullseye fill-emerald-300 stroke-black/60 stroke-[1]"
          cx="200"
          cy="200"
          r="3.5"
          filter="url(#foliar-reticle-shadow)"
        />
        <circle
          className="stroke-emerald-400/80 stroke-[1] fill-none"
          cx="200"
          cy="200"
          r="12"
          strokeDasharray="2 3"
        />
      </svg>

      {/* Subtle Animated Botanical Scanline */}
      {showScanline && active && (
        <div
          data-testid="reticle-scanline"
          className="reticle-scanline animate-foliar-scan absolute left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,0.95)]"
        />
      )}

      {/* Top Status Indicators (Species / Mode) */}
      <div className="w-full flex items-center justify-between text-[11px] font-mono font-bold text-emerald-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] z-10">
        <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-emerald-500/30">
          <Focus className="h-3 w-3 text-emerald-400 animate-pulse" />
          <span>FOLIAR OPTICAL HUD</span>
        </div>
        {species && (
          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-emerald-500/30 uppercase">
            <Leaf className="h-3 w-3 text-emerald-400" />
            <span>{species}</span>
          </div>
        )}
      </div>

      {/* Dynamic Alignment Prompt Badge */}
      <div
        data-testid="reticle-prompt-badge"
        className="reticle-prompt-badge z-10 mt-auto mb-2 flex items-center gap-2 rounded-full bg-black/75 backdrop-blur-md px-3.5 py-1.5 border border-emerald-400/50 text-white shadow-xl max-w-[90%] text-center"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
        <span className="text-xs font-semibold tracking-wide text-emerald-100">
          {displayPrompt}
        </span>
      </div>
    </div>
  );
}
