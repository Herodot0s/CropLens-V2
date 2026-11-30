"use client";

import React, { useEffect, useRef } from "react";

interface LightLobe {
  baseX: number;
  baseY: number;
  radiusRatio: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phase: number;
  color: string;
}

const CANOPY_LOBES: LightLobe[] = [
  {
    baseX: 0.16,
    baseY: 0.18,
    radiusRatio: 0.42,
    ampX: 0.035,
    ampY: 0.025,
    freqX: 0.24,
    freqY: 0.19,
    phase: 0.0,
    color: "rgba(240, 204, 113, 0.11)", // Morning gold sunbeam
  },
  {
    baseX: 0.46,
    baseY: 0.22,
    radiusRatio: 0.36,
    ampX: 0.03,
    ampY: 0.03,
    freqX: 0.17,
    freqY: 0.23,
    phase: 1.4,
    color: "rgba(255, 255, 255, 0.065)", // Sunlit ivory canopy clearing
  },
  {
    baseX: 0.82,
    baseY: 0.16,
    radiusRatio: 0.40,
    ampX: 0.03,
    ampY: 0.025,
    freqX: 0.21,
    freqY: 0.16,
    phase: 2.7,
    color: "rgba(140, 194, 161, 0.11)", // Botanical sage mist
  },
  {
    baseX: 0.28,
    baseY: 0.78,
    radiusRatio: 0.38,
    ampX: 0.025,
    ampY: 0.03,
    freqX: 0.18,
    freqY: 0.21,
    phase: 4.1,
    color: "rgba(82, 134, 96, 0.14)", // Emerald canopy glow
  },
  {
    baseX: 0.76,
    baseY: 0.80,
    radiusRatio: 0.45,
    ampX: 0.035,
    ampY: 0.025,
    freqX: 0.15,
    freqY: 0.18,
    phase: 5.2,
    color: "rgba(14, 32, 20, 0.24)", // Deep pine shadow
  },
  {
    baseX: 0.58,
    baseY: 0.52,
    radiusRatio: 0.34,
    ampX: 0.04,
    ampY: 0.035,
    freqX: 0.20,
    freqY: 0.15,
    phase: 3.3,
    color: "rgba(140, 194, 161, 0.09)", // Canopy clearing mist
  },
];

/**
 * Ambient low-resolution Canvas2D sunlit canopy light backdrop for Hero Band 1.
 * Pauses off-screen via IntersectionObserver and when tab is hidden; renders a
 * single static frame under prefers-reduced-motion.
 */
export function SunlitCanopyBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isInView = true;
    let isPageVisible = document.visibilityState !== "hidden";
    let lastDrawTime = 0;

    let width = 320;
    let height = 200;
    const SCALE = 0.35;

    // Normalized pointer coordinates with critically-damped lerp
    let targetPx = 0.55;
    let targetPy = 0.42;
    let currentPx = 0.55;
    let currentPy = 0.42;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(160, Math.round(rect.width * SCALE));
      const nextH = Math.max(120, Math.round(rect.height * SCALE));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      width = nextW;
      height = nextH;
    };

    const drawFrame = (timeMs: number) => {
      const t = timeMs * 0.001;
      currentPx += (targetPx - currentPx) * 0.06;
      currentPy += (targetPy - currentPy) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const minDim = Math.max(width, height);

      // Soft botanical caustic light lobes
      for (let i = 0; i < CANOPY_LOBES.length; i++) {
        const lobe = CANOPY_LOBES[i];
        const cx =
          (lobe.baseX + Math.sin(t * lobe.freqX + lobe.phase) * lobe.ampX) * width;
        const cy =
          (lobe.baseY + Math.cos(t * lobe.freqY + lobe.phase) * lobe.ampY) * height;
        const r = lobe.radiusRatio * minDim;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, lobe.color);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gentle pointer-reactive sunlit refraction beam
      const rx = currentPx * width;
      const ry = currentPy * height;
      const beamR = minDim * 0.32;
      const beam = ctx.createRadialGradient(rx, ry, 0, rx, ry, beamR);
      beam.addColorStop(0, "rgba(247, 224, 161, 0.09)");
      beam.addColorStop(0.55, "rgba(255, 255, 255, 0.03)");
      beam.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(rx, ry, beamR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle geometric botanical canopy arc caustics
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1.25;
      for (let a = 0; a < 2; a++) {
        const offset = Math.sin(t * 0.16 + a * 2.1) * (height * 0.04);
        ctx.beginPath();
        ctx.ellipse(
          width * (0.28 + a * 0.45),
          height * (0.12 + a * 0.68) + offset,
          width * 0.34,
          height * 0.22,
          a === 0 ? -0.22 : 0.25,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      if (!isInView || !isPageVisible || prefersReducedMotion) {
        rafId = null;
        return;
      }

      if (now - lastDrawTime >= 32) {
        lastDrawTime = now;
        drawFrame(now);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReducedMotion || rafId !== null || !isInView || !isPageVisible) {
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    syncSize();
    drawFrame(0);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncSize();
        drawFrame(performance.now());
      });
      resizeObserver.observe(container);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isInView = visible;
          if (visible && isPageVisible) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 }
      );
      intersectionObserver.observe(container);
    }

    const handleVisibilityChange = () => {
      isPageVisible = document.visibilityState !== "hidden";
      if (isPageVisible && isInView) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      targetPy = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (!prefersReducedMotion) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      startLoop();
    }

    return () => {
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-hidden no-print print:hidden"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-90"
        aria-hidden="true"
      />
    </div>
  );
}

export default SunlitCanopyBackdrop;
