import React from "react";

export interface CropLensLogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  variant?: "badge" | "mark";
  showBackground?: boolean;
  className?: string;
}

export function CropLensLogo({
  size,
  variant = "badge",
  showBackground,
  className,
  width,
  height,
  ...props
}: CropLensLogoProps) {
  // If showBackground is explicitly provided, respect it; otherwise use variant === "badge"
  const renderBackground = showBackground !== undefined ? showBackground : variant === "badge";
  const displayWidth = size ?? width ?? "100%";
  const displayHeight = size ?? height ?? "100%";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={displayWidth}
      height={displayHeight}
      className={className}
      aria-label="CropLens Brand Logo"
      role="img"
      {...props}
    >
      <defs>
        {/* Background Gradient (Deep Botanical Dark Forest) */}
        <linearGradient id="cl-bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#041f0f" />
          <stop offset="50%" stopColor="#06381a" />
          <stop offset="100%" stopColor="#02180b" />
        </linearGradient>

        {/* Leaf Left Gradient (Sharp Botanical Deep Green #15803d) */}
        <linearGradient id="cl-leafLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#16a34a" />
          <stop offset="45%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#0f5125" />
        </linearGradient>

        {/* Leaf Right Gradient (Vibrant Chlorophyll Emerald #22c55e) */}
        <linearGradient id="cl-leafRightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="40%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>

        {/* Aperture Blade Metallic Forest Gradient */}
        <linearGradient id="cl-bladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f4a25" />
          <stop offset="100%" stopColor="#062813" />
        </linearGradient>

        {/* Optical Depth Shadow */}
        <filter id="cl-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Container Squircle Badge (Rendered when badge mode or showBackground is enabled) */}
      {renderBackground && (
        <rect
          x="20"
          y="20"
          width="472"
          height="472"
          rx="108"
          fill="url(#cl-bgGrad)"
          stroke="#22c55e"
          strokeWidth="3"
          strokeOpacity="0.3"
        />
      )}

      {/* Outer Camera Lens Barrel */}
      <circle cx="256" cy="256" r="172" fill="none" stroke="#15803d" strokeWidth="2.5" strokeOpacity="0.4" />
      <circle cx="256" cy="256" r="162" fill="none" stroke="#22c55e" strokeWidth="2" strokeOpacity="0.5" />
      <circle
        cx="256"
        cy="256"
        r="144"
        fill="none"
        stroke="#86efac"
        strokeWidth="1.8"
        strokeOpacity="0.55"
        strokeDasharray="6 8"
      />

      {/* Camera Aperture Iris Blades (8-Blade Shutter Mechanism) */}
      <g stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.45" fill="url(#cl-bladeGrad)">
        <polygon points="156.4,364.5 308.3,308.3 370.4,370.4 256.0,418.0 147.6,370.4 156.4,364.5" />
        <polygon points="147.5,156.4 203.7,308.3 141.6,370.4 94.0,256.0 141.6,147.6 147.5,156.4" />
        <polygon points="355.6,147.5 203.7,203.7 141.6,141.6 256.0,94.0 364.4,141.6 355.6,147.5" />
        <polygon points="364.5,355.6 308.3,203.7 370.4,141.6 418.0,256.0 370.4,364.4 364.5,355.6" />
        <polygon points="256.0,418.0 330.0,256.0 418.0,256.0 395.0,345.0 320.0,400.0 256.0,418.0" />
        <polygon points="94.0,256.0 256.0,330.0 256.0,418.0 167.0,395.0 112.0,320.0 94.0,256.0" />
        <polygon points="256.0,94.0 182.0,256.0 94.0,256.0 117.0,167.0 192.0,112.0 256.0,94.0" />
        <polygon points="418.0,256.0 256.0,182.0 256.0,94.0 345.0,117.0 400.0,192.0 418.0,256.0" />
      </g>

      {/* Viewfinder Reticle Framing Brackets (4 corners) */}
      <g stroke="#22c55e" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none" filter="url(#cl-shadow)">
        <path d="M 68 132 L 68 68 L 132 68" />
        <path d="M 380 68 L 444 68 L 444 132" />
        <path d="M 444 380 L 444 444 L 380 444" />
        <path d="M 132 444 L 68 444 L 68 380" />
      </g>

      {/* Precision Optical Reticle Crosshairs (Cardinal Ticks) */}
      <g stroke="#4ade80" strokeWidth="5" strokeLinecap="round">
        <line x1="256" y1="68" x2="256" y2="102" />
        <line x1="256" y1="410" x2="256" y2="444" />
        <line x1="68" y1="256" x2="102" y2="256" />
        <line x1="410" y1="256" x2="444" y2="256" />
      </g>

      {/* Central Foliar Leaf Blade (Dual Toned Botanical Green & Vibrant Emerald) */}
      <g filter="url(#cl-shadow)">
        {/* Left Leaf Blade (Sharp Botanical Green #15803d) */}
        <path
          d="M 256 112 C 194 148 166 218 166 274 C 166 332 218 376 256 392 L 256 112 Z"
          fill="url(#cl-leafLeftGrad)"
        />

        {/* Right Leaf Blade (Vibrant Chlorophyll Emerald #22c55e) */}
        <path
          d="M 256 112 C 318 148 346 218 346 274 C 346 332 294 376 256 392 L 256 112 Z"
          fill="url(#cl-leafRightGrad)"
        />

        {/* Foliar Veins (Diagnostic Scanlines - Left Side) */}
        <g stroke="#86efac" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.85">
          <line x1="256" y1="175" x2="212" y2="145" />
          <line x1="256" y1="225" x2="188" y2="195" />
          <line x1="256" y1="275" x2="178" y2="250" />
          <line x1="256" y1="325" x2="195" y2="305" />
        </g>

        {/* Foliar Veins (Diagnostic Scanlines - Right Side) */}
        <g stroke="#bbf7d0" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.95">
          <line x1="256" y1="175" x2="300" y2="145" />
          <line x1="256" y1="225" x2="324" y2="195" />
          <line x1="256" y1="275" x2="334" y2="250" />
          <line x1="256" y1="325" x2="317" y2="305" />
        </g>

        {/* Central Midrib / Diagnostic Laser Axis */}
        <line x1="256" y1="112" x2="256" y2="392" stroke="#f0fdf4" strokeWidth="4.5" strokeLinecap="round" />
      </g>

      {/* Center Diagnostic Reticle & Optical Target */}
      <g>
        {/* Outer Focus Reticle Ring */}
        <circle
          cx="256"
          cy="256"
          r="40"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeDasharray="10 6"
          strokeOpacity="0.9"
        />
        {/* Inner Precision Optics Ring */}
        <circle cx="256" cy="256" r="20" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeOpacity="0.95" />
        {/* Micro Crosshairs */}
        <line
          x1="256"
          y1="238"
          x2="256"
          y2="274"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        <line
          x1="238"
          y1="256"
          x2="274"
          y2="256"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        {/* Central Focal Bullseye Dot */}
        <circle cx="256" cy="256" r="6" fill="#4ade80" />
      </g>
    </svg>
  );
}

export default CropLensLogo;
