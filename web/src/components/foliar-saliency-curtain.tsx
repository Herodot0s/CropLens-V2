"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ChevronsLeftRight, Layers, Sparkles, RotateCcw } from "lucide-react";
import { generateFoliarSaliencyGrid } from "@/lib/demo-samples";
import { cn } from "@/lib/utils";

export interface FoliarSaliencyCurtainProps {
  imageUrl: string;
  condition?: string;
  crop?: string;
  saliencyMatrix?: number[][];
  className?: string;
  initialSplit?: number; // 0 to 100, default 50
  initialOpacity?: number; // 0 to 100, default 75
}

/**
 * Botanical Colormap:
 * - <0.3 attention: Emerald rgba(34, 197, 94, 0.2)
 * - 0.3-0.6 attention: Amber rgba(245, 158, 11, 0.6)
 * - >0.6 attention: Crimson rgba(239, 68, 68, 0.85)
 * Interpolates smoothly across the continuous attention range [0, 1].
 */
export function getBotanicalColor(attention: number): [number, number, number, number] {
  const v = Math.max(0, Math.min(1, attention));

  let r: number, g: number, b: number, a: number;

  if (v <= 0.3) {
    // < 0.3: Baseline Healthy tissue (Emerald)
    const t = v / 0.3;
    r = 34;
    g = 197;
    b = 94;
    a = 0.08 + 0.12 * t; // Smoothly reaches 0.20 at v = 0.3
  } else if (v <= 0.6) {
    // 0.3 - 0.6: Early Chlorotic Halo (Emerald -> Amber)
    const t = (v - 0.3) / 0.3;
    r = Math.round(34 + t * (245 - 34));
    g = Math.round(197 + t * (158 - 197));
    b = Math.round(94 + t * (11 - 94));
    a = 0.2 + t * (0.6 - 0.2);
  } else {
    // > 0.6: Necrotic Core Lesion (Amber -> Crimson)
    const t = (v - 0.6) / 0.4;
    r = Math.round(245 + t * (239 - 245));
    g = Math.round(158 + t * (68 - 158));
    b = Math.round(11 + t * (68 - 11));
    a = 0.6 + t * (0.85 - 0.6);
  }

  return [r, g, b, a];
}

/**
 * Hardware-Accelerated Foliar Saliency HTML5 Canvas & Split-Curtain Controller (Ticket #26).
 * 
 * Projects DINOv3 ViT-B spatial attention activations onto 512x512 leaf specimens
 * with an interactive 50/50 draggable split-curtain, opacity alpha blending,
 * and botanical colormap color grading.
 */
export function FoliarSaliencyCurtain({
  imageUrl,
  condition,
  crop,
  saliencyMatrix,
  className,
  initialSplit = 50,
  initialOpacity = 75,
}: FoliarSaliencyCurtainProps) {
  const { t, language } = useLanguage();

  const [splitPosition, setSplitPosition] = useState<number>(initialSplit);
  const [opacity, setOpacity] = useState<number>(initialOpacity);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const heatmapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active saliency grid: use provided matrix or synthesize an authentic foliar grid
  const activeGrid = useRef<number[][]>([]);

  useEffect(() => {
    if (saliencyMatrix && saliencyMatrix.length > 0) {
      activeGrid.current = saliencyMatrix;
    } else {
      activeGrid.current = generateFoliarSaliencyGrid(condition, 32);
    }

    // Build the 512x512 offscreen heatmap canvas from attention grid
    const matrix = activeGrid.current;
    const rows = matrix.length;
    const cols = matrix[0]?.length || 32;

    const smallCanvas = document.createElement("canvas");
    smallCanvas.width = cols;
    smallCanvas.height = rows;
    const smallCtx = smallCanvas.getContext("2d");

    if (smallCtx) {
      const imgData = smallCtx.createImageData(cols, rows);
      let ptr = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const val = matrix[r][c];
          const [cr, cg, cb, ca] = getBotanicalColor(val);
          imgData.data[ptr] = cr;
          imgData.data[ptr + 1] = cg;
          imgData.data[ptr + 2] = cb;
          imgData.data[ptr + 3] = Math.round(ca * 255);
          ptr += 4;
        }
      }
      smallCtx.putImageData(imgData, 0, 0);

      // Interpolate smoothly to 512x512 using hardware-accelerated bilinear filtering
      const fullCanvas = document.createElement("canvas");
      fullCanvas.width = 512;
      fullCanvas.height = 512;
      const fullCtx = fullCanvas.getContext("2d");

      if (fullCtx) {
        fullCtx.imageSmoothingEnabled = true;
        fullCtx.imageSmoothingQuality = "high";
        fullCtx.drawImage(smallCanvas, 0, 0, 512, 512);
        heatmapCanvasRef.current = fullCanvas;
      }
    }
  }, [saliencyMatrix, condition]);

  // Load leaf specimen image
  useEffect(() => {
    setImageLoaded(false);
    if (!imageUrl) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;

    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
    };

    img.onerror = () => {
      console.warn("Failed to load specimen image for foliar saliency curtain:", imageUrl);
    };
  }, [imageUrl]);

  // Composite canvas rendering routine
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const img = imageRef.current;
    const heatmap = heatmapCanvasRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high-DPI displays without blur
    const dpr = typeof window !== "undefined" ? Math.max(1, Math.min(3, window.devicePixelRatio || 1)) : 1;
    const displayWidth = container.clientWidth || 512;
    const displayHeight = container.clientHeight || displayWidth;

    const targetWidth = Math.round(displayWidth * dpr);
    const targetHeight = Math.round(displayHeight * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    // Reset transform & clear
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Coordinate system normalized to 512x512
    const scaleX = (displayWidth * dpr) / 512;
    const scaleY = (displayHeight * dpr) / 512;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // 1. Render clean foliar leaf blade across 512x512
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, 512, 512);
    } else {
      ctx.fillStyle = "#09130d";
      ctx.fillRect(0, 0, 512, 512);
    }

    // 2. Render activation heatmap overlay on the right side of the split divider
    if (heatmap && splitPosition < 100 && opacity > 0) {
      const splitX = (splitPosition / 100) * 512;
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, 512 - splitX, 512);
      ctx.clip();

      ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100));
      ctx.drawImage(heatmap, 0, 0, 512, 512);
      ctx.restore();
    }

    // 3. Render subtle split guide line on canvas
    const splitX = (splitPosition / 100) * 512;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, 512);
    ctx.stroke();

    ctx.restore();
  }, [splitPosition, opacity, imageLoaded]);

  // Re-render canvas whenever split, opacity, or image state changes
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  // Observe container resize for responsive canvas scaling without blur
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      renderCanvas();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [renderCanvas]);

  // Update split position from pointer coordinates
  const updateSplitFromClientX = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relativeX = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    setSplitPosition(Math.round(pct * 10) / 10);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      updateSplitFromClientX(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  // Keyboard navigation support: Arrow keys in 5% increments, Home, End
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setSplitPosition((prev) => Math.max(0, Math.round(prev - 5)));
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setSplitPosition((prev) => Math.min(100, Math.round(prev + 5)));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSplitPosition(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setSplitPosition(100);
    }
  };

  return (
    <Card className={cn("overflow-hidden border-border bg-card shadow-md space-y-4 p-4", className)}>
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <span>{t("saliency.title", "Foliar Saliency & Lesion Activation Map")}</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(
              "saliency.subtitle",
              "Interactive DINOv3 ViT-B attention projection highlighting symptomatic foliar regions."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            data-testid="split-position-indicator"
            className="font-mono text-[11px] font-bold border-emerald-500/40 text-emerald-600 dark:text-emerald-300 bg-emerald-950/20"
          >
            {Math.round(splitPosition)}% Split
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSplitPosition(50)}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            title={t("saliency.resetView", "Reset 50/50 View")}
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">{t("saliency.resetView", "Reset 50/50")}</span>
          </Button>
        </div>
      </div>

      {/* Interactive 50/50 Split-Curtain Canvas Frame */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full aspect-square max-w-[512px] mx-auto rounded-2xl overflow-hidden bg-slate-950 border border-border shadow-inner cursor-ew-resize select-none touch-none"
      >
        {/* Hardware-Accelerated Canvas Element */}
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain block aspect-square"
          aria-label="Foliar Saliency Projection Canvas"
        />

        {/* Top-Left Overlay: Raw Leaf Blade Label */}
        <div className="absolute top-3 left-3 pointer-events-none z-10">
          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-black/75 text-white/90 border border-white/20 backdrop-blur-sm shadow-sm">
            {t("saliency.originalLeaf", "Original Leaf")}
          </span>
        </div>

        {/* Top-Right Overlay: Saliency Activation Heatmap Label */}
        <div className="absolute top-3 right-3 pointer-events-none z-10">
          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-black/75 text-emerald-300 border border-emerald-500/30 backdrop-blur-sm shadow-sm flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {t("saliency.heatmapOverlay", "Saliency Activation")}
          </span>
        </div>

        {/* Bottom-Left Overlay: 512x512 DINOv3 Alignment Badge */}
        <div className="absolute bottom-3 left-3 pointer-events-none z-10">
          <div className="bg-black/80 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] text-emerald-300 border border-emerald-500/30 font-mono flex items-center gap-1.5 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>
              {t("saliency.resolutionBadge", "512x512 Spatial Alignment")}
              {crop ? ` • ${crop}` : ""}
            </span>
          </div>
        </div>

        {/* Interactive Draggable Split-Curtain Slider Divider */}
        <div
          ref={dividerRef}
          role="slider"
          aria-label="Foliar Saliency Curtain"
          aria-valuenow={Math.round(splitPosition)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-orientation="horizontal"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          style={{ left: `${splitPosition}%` }}
          className="absolute top-0 bottom-0 -translate-x-1/2 w-9 flex items-center justify-center cursor-ew-resize group focus:outline-none z-20 touch-none select-none"
        >
          {/* Vertical Divider Line with Glow */}
          <div className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.8)] group-hover:bg-emerald-400 group-focus-visible:bg-emerald-400 transition-colors" />

          {/* Ergonomic Circular Thumb Handle */}
          <div className="relative w-8 h-8 rounded-full bg-slate-900/95 border-2 border-emerald-400 text-emerald-300 shadow-xl flex items-center justify-center backdrop-blur-sm group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-emerald-400 group-hover:border-white transition-all">
            <ChevronsLeftRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Interactive Heatmap Opacity Alpha Slider */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-secondary/30 rounded-xl border border-border/80">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-500" />
          <label htmlFor="heatmap-opacity-range" className="text-xs font-bold text-foreground">
            {t("saliency.opacityLabel", "Heatmap Opacity")}:
          </label>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {opacity}%
          </span>
        </div>

        <div className="w-full sm:w-56 flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground font-mono">0%</span>
          <input
            id="heatmap-opacity-range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            aria-label={t("saliency.opacityLabel", "Heatmap Opacity")}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-emerald-500 field-touch-target min-h-[32px]"
          />
          <span className="text-[10px] text-muted-foreground font-mono">100%</span>
        </div>
      </div>

      {/* Botanical Activation Colormap Legend */}
      <div
        data-testid="botanical-colormap-legend"
        className="space-y-2 p-3.5 bg-card/60 rounded-xl border border-border/80"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            <span>{t("saliency.legendTitle", "Botanical Activation Gradient")}</span>
          </span>
          <span className="text-[10px] text-muted-foreground font-mono">DINOv3 Attention Range</span>
        </div>

        {/* Continuous Colormap Gradient Bar */}
        <div
          className="h-2.5 w-full rounded-full border border-border/60 shadow-inner"
          style={{
            background:
              "linear-gradient(to right, rgba(34, 197, 94, 0.3) 0%, rgba(34, 197, 94, 0.5) 30%, rgba(245, 158, 11, 0.75) 60%, rgba(239, 68, 68, 0.95) 100%)",
          }}
        />

        {/* Legend Stop Labels */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80 border border-emerald-600 shrink-0" />
            <span className="text-muted-foreground text-[10px] sm:text-xs">
              {t("saliency.legendHealthy", "<0.3 Baseline / Healthy")}
            </span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80 border border-amber-600 shrink-0" />
            <span className="text-muted-foreground text-[10px] sm:text-xs text-center">
              {t("saliency.legendEarly", "0.3–0.6 Chlorotic Halo")}
            </span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600/90 border border-red-700 shrink-0" />
            <span className="text-muted-foreground text-[10px] sm:text-xs text-right">
              {t("saliency.legendNecrotic", ">0.6 Necrotic Core")}
            </span>
          </div>
        </div>
      </div>

      {/* Accessible User Keyboard & Drag Directive */}
      <p className="text-[11px] text-muted-foreground text-center italic">
        {t(
          "saliency.dragHint",
          "Drag slider or use Arrow keys (5% steps) to compare raw blade and activation map"
        )}
      </p>
    </Card>
  );
}

export default FoliarSaliencyCurtain;
