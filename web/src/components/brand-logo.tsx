import React from "react";
import { cn } from "@/lib/utils";

export type LogoSize = "sm" | "md" | "lg" | number | string;

export interface CropLensLogoProps extends React.SVGProps<SVGSVGElement> {
  size?: LogoSize;
  variant?: "badge" | "mark";
  showBackground?: boolean;
  className?: string;
}

const SIZE_MAP: Record<"sm" | "md" | "lg", number> = {
  sm: 24,
  md: 36,
  lg: 48,
};

function resolveSize(size?: LogoSize, fallback?: number | string): { width: number | string; height: number | string } {
  if (typeof size === "number") {
    return { width: size, height: size };
  }
  if (typeof size === "string") {
    if (size in SIZE_MAP) {
      const val = SIZE_MAP[size as "sm" | "md" | "lg"];
      return { width: val, height: val };
    }
    return { width: size, height: size };
  }
  const defaultVal = fallback ?? 36;
  return { width: defaultVal, height: defaultVal };
}

/**
 * CropLens pure monoline geometric brandmark.
 *
 * Features an interlocking foliar leaf contour (#16a34a) and optical lens
 * aperture focal arc (#4ade80) rendered with pure SVG paths.
 */
export function CropLensLogo({
  size,
  variant = "badge",
  showBackground,
  className,
  width,
  height,
  ...props
}: CropLensLogoProps) {
  const renderBackground = showBackground !== undefined ? showBackground : variant === "badge";
  const resolved = resolveSize(size, width ?? height ?? 36);
  const displayWidth = width ?? resolved.width;
  const displayHeight = height ?? resolved.height;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={displayWidth}
      height={displayHeight}
      className={className}
      aria-label="CropLens Brand Logo"
      role="img"
      {...props}
    >
      {/* Squircle Dark Botanical Baseline (#09130d) rendered for badge variant */}
      {renderBackground && (
        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          rx="10"
          fill="#09130d"
          stroke="#16a34a"
          strokeWidth="1.2"
          strokeOpacity="0.8"
        />
      )}

      {/* Optical Lens Aperture Ring (Mint #4ade80) */}
      <path
        d="M 7 24 A 17 17 0 1 1 41 24 A 17 17 0 1 1 7 24"
        fill="none"
        stroke="#4ade80"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Viewfinder Reticle Horizontal Alignment Ticks (Mint #4ade80) */}
      <path
        d="M 3 24 H 7 M 41 24 H 45"
        fill="none"
        stroke="#4ade80"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Optical Lens Center Focal Ring (Mint #4ade80) */}
      <path
        d="M 16.5 24 A 7.5 7.5 0 1 1 31.5 24 A 7.5 7.5 0 1 1 16.5 24"
        fill="none"
        stroke="#4ade80"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Foliar Leaf Contour (Canonical Botanical Emerald #16a34a) */}
      <path
        d="M 24 42 C 10.5 31 10.5 17 24 6 C 37.5 17 37.5 31 24 42 Z"
        fill="none"
        stroke="#16a34a"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Foliar Diagnostic Midrib Vein (Emerald #16a34a) */}
      <path
        d="M 24 42 V 11"
        fill="none"
        stroke="#16a34a"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Foliar Diagnostic Lateral Veins (Emerald #16a34a) */}
      <path
        d="M 17 23.5 L 24 29 L 31 23.5"
        fill="none"
        stroke="#16a34a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface BrandLogoProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg";
  variant?: "badge" | "mark";
  showBackground?: boolean;
  showTagline?: boolean;
  tagline?: string;
  versionBadge?: string;
  className?: string;
}

const BRAND_CONFIGS = {
  sm: {
    logoSize: 24 as const,
    gap: "gap-2",
    titleSize: "text-sm font-bold tracking-tight",
    taglineSize: "text-[9px]",
  },
  md: {
    logoSize: 36 as const,
    gap: "gap-2.5",
    titleSize: "text-base font-extrabold tracking-tight",
    taglineSize: "text-[10px]",
  },
  lg: {
    logoSize: 48 as const,
    gap: "gap-3",
    titleSize: "text-xl sm:text-2xl font-black tracking-tight",
    taglineSize: "text-xs",
  },
} as const;

/**
 * BrandLogo pairs the monoline geometric mark with clean sans typography:
 * "Crop" in foreground and "Lens" in canonical emerald (#16a34a).
 */
export function BrandLogo({
  size = "md",
  variant = "badge",
  showBackground,
  showTagline = false,
  tagline,
  versionBadge,
  className,
  ...props
}: BrandLogoProps) {
  const config = BRAND_CONFIGS[size] ?? BRAND_CONFIGS.md;

  return (
    <div className={cn("inline-flex items-center", config.gap, className)} {...props}>
      <CropLensLogo
        size={config.logoSize}
        variant={variant}
        showBackground={showBackground}
        className="shrink-0"
      />
      <div className="flex flex-col leading-none">
        <span className={cn("font-sans leading-none tracking-tight", config.titleSize)}>
          <span className="text-foreground">Crop</span>
          <span className="text-[#16a34a]">Lens</span>
          {versionBadge && (
            <span className="ml-1.5 text-[0.65em] font-bold text-[#16a34a] bg-[#16a34a]/10 px-1.5 py-0.5 rounded-full border border-[#16a34a]/20 align-middle">
              {versionBadge}
            </span>
          )}
        </span>
        {showTagline && tagline && (
          <span className={cn("text-muted-foreground font-medium mt-0.5", config.taglineSize)}>
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
}

export default CropLensLogo;
