"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Camera, Upload, RefreshCw, AlertTriangle, Sparkles, Clock, X, FlipHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FoliarReticle } from "@/components/foliar-reticle";
import { LeafSpecimenPreview } from "@/components/leaf-specimen-preview";
import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import type { CropChoice } from "./CropSelectorCard";

export interface ViewfinderConsoleProps {
  selectedCrop: CropChoice | null;
  imagePreview: string | null;
  loading: boolean;
  longWait?: boolean;
  errorMsg?: string | null;
  backendErrorCode?: "BACKEND_UNAVAILABLE" | "BACKEND_TIMEOUT" | null;
  isBackendOffline?: boolean;
  checkingHealth?: boolean;
  onCheckBackendHealth?: () => void;
  onLoadDemoFallback?: () => void;
  onLoadDemoSpecimen?: () => void;
  onImageCaptured: (file: File, previewUrl: string) => void;
  onClearImage: () => void;
  onDiagnose: () => void;
  autoTriggerCamera?: boolean;
  onCameraTriggered?: () => void;
  embedded?: boolean;
  specimenResult?: {
    condition: string;
    crop: string;
  } | null;
}

export function ViewfinderConsole({
  selectedCrop,
  imagePreview,
  loading,
  longWait = false,
  errorMsg = null,
  backendErrorCode = null,
  isBackendOffline = false,
  checkingHealth = false,
  onCheckBackendHealth,
  onLoadDemoFallback,
  onLoadDemoSpecimen,
  onImageCaptured,
  onClearImage,
  onDiagnose,
  autoTriggerCamera = false,
  onCameraTriggered,
  embedded = false,
  specimenResult = null,
}: ViewfinderConsoleProps) {
  const { t, tDiagnostic } = useLanguage();

  const [isCameraLive, setIsCameraLive] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Stop camera helper with strict track cleanup
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraLive(false);
  }, []);

  // Cleanup media stream tracks on unmount to prevent camera resource leaks
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Start live camera stream (always available without waiting on crop selection)
  const startCamera = useCallback(async (mode: "environment" | "user" = facingMode) => {
    try {
      // Clean previous stream if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setIsCameraLive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.warn("Unable to start live camera stream:", err);
      setIsCameraLive(false);
      // Fallback to native camera input dialog
      cameraInputRef.current?.click();
    }
  }, [facingMode]);

  // Toggle between environment (rear) and user (front) facing modes
  const toggleFacingMode = async () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    if (isCameraLive) {
      await startCamera(nextMode);
    }
  };

  // Auto trigger camera immediately when requested via query param or prop
  useEffect(() => {
    if (autoTriggerCamera && !imagePreview && !isCameraLive) {
      const timer = setTimeout(() => {
        onCameraTriggered?.();
        startCamera();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [autoTriggerCamera, imagePreview, isCameraLive, startCamera, onCameraTriggered]);

  // Capture frame from active live video stream
  const captureFromVideo = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `leaf-capture-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });
          const previewUrl = URL.createObjectURL(blob);
          stopCamera();
          onImageCaptured(file, previewUrl);
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      stopCamera();
      onImageCaptured(file, previewUrl);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (loading) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("image/")) {
        const previewUrl = URL.createObjectURL(file);
        stopCamera();
        onImageCaptured(file, previewUrl);
      }
    }
  };

  const innerContent = (
    <div className="space-y-4">
      {!embedded && (
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold font-serif flex items-center gap-2 leading-none tracking-tight text-ink">
            <Camera className="h-4 w-4 text-ink shrink-0" />
            <span>Snap or Upload a Leaf Photo</span>
          </h2>
          <p className="text-xs text-ink/70">
            {t(
              "scan.cameraInstruction",
              "Align the leaf blade within the frame and capture in good lighting."
            )}
          </p>
        </div>
      )}

      {/* Proactive Inference Server Offline Notice (ADR-0033) */}
      {isBackendOffline && !backendErrorCode && (
        <div
          data-testid="backend-offline-notice"
          role="status"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-md bg-amber-500/10 border border-amber-500/40 p-3.5 text-xs text-ink shadow-none"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold text-sm block text-ink">
                {tDiagnostic(
                  "error.analyzerOfflineTitle",
                  "Leaf Analyzer Server is Offline"
                )}
              </span>
              <p className="text-[11px] text-ink/80 leading-relaxed">
                {tDiagnostic(
                  "error.analyzerOfflineDesc",
                  "Live leaf scanning is unavailable while the campus server is turned off. Try a verified sample leaf or browse the Guide while you wait."
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto shrink-0">
            {onCheckBackendHealth && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="check-backend-health-button"
                onClick={onCheckBackendHealth}
                disabled={checkingHealth}
                className="gap-1.5 field-touch-target min-h-[44px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none whitespace-nowrap"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", checkingHealth && "animate-spin")}
                />
                <span>
                  {checkingHealth
                    ? tDiagnostic("error.checkingConnection", "Checking...")
                    : tDiagnostic("error.checkConnection", "Check Again")}
                </span>
              </Button>
            )}
            {(onLoadDemoFallback || onLoadDemoSpecimen) && (
              <Button
                type="button"
                size="sm"
                data-testid="offline-notice-demo-button"
                onClick={onLoadDemoFallback || onLoadDemoSpecimen}
                className="gap-1.5 field-touch-target min-h-[44px] bg-[#2a2e2a] text-white hover:bg-[#3e443e] rounded-xs font-bold shadow-none whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent-gold-soft" />
                <span>
                  {tDiagnostic(
                    "error.loadDemoFallback",
                    "Test with Demo Leaf Instead"
                  )}
                </span>
              </Button>
            )}
          </div>
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        disabled={loading}
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={cameraInputRef}
        accept="image/*"
        capture="environment"
        disabled={loading}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Mode A: Live Video Stream Active */}
      {isCameraLive && (
        <div className="space-y-3">
          <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-md border border-hairline bg-black shadow-none flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <FoliarReticle
              active={true}
              showScanline={true}
              species={selectedCrop ?? undefined}
              prompt={t("reticle.alignPrompt", "Align leaf blade within target zone")}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={stopCamera}
              className="gap-1.5 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
            >
              <X className="h-4 w-4" />
              <span>{tDiagnostic("common.cancel", "Cancel")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleFacingMode}
              className="gap-1.5 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
              title="Switch Camera"
            >
              <FlipHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Flip</span>
            </Button>

            <Button
              type="button"
              onClick={captureFromVideo}
              disabled={loading}
              size="lg"
              className="flex-1 gap-2 bg-[#2a2e2a] text-white hover:bg-[#3e443e] rounded-xs shadow-none field-touch-target min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Camera className="h-5 w-5" />
              <span className="font-bold">{t("scan.shutter", "Snap Photo")}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Mode B: Captured / Selected Image Preview */}
      {!isCameraLive && imagePreview && (
        <div className="space-y-3">
          {specimenResult ? (
            <LeafSpecimenPreview
              imageUrl={imagePreview}
              condition={specimenResult.condition}
              crop={specimenResult.crop}
            />
          ) : (
            <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-md border border-hairline bg-black shadow-none flex items-center justify-center">
              <img
                src={imagePreview}
                alt="Captured leaf preview"
                className="max-h-80 w-auto object-contain mx-auto"
              />
              <FoliarReticle
                active={false}
                showScanline={loading}
                species={selectedCrop ?? undefined}
                prompt={
                  loading
                    ? tDiagnostic("common.analyzing", "Analyzing leaf...")
                    : t("reticle.alignPrompt", "Align leaf blade within target zone")
                }
              />
            </div>
          )}

          {!selectedCrop && (
            <div
              data-testid="staged-crop-required-prompt"
              className="flex items-center gap-2 p-2.5 rounded-xs border border-accent-gold bg-accent-gold/15 text-xs text-ink font-medium shadow-none"
            >
              <AlertTriangle className="h-4 w-4 text-accent-gold shrink-0" />
              <span>
                {tDiagnostic(
                  "crop.selectPrompt",
                  "Tap Tomato, Eggplant, or Okra above to analyze this leaf."
                )}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearImage}
              disabled={loading}
              className="field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
            >
              Choose Different Photo
            </Button>

            <Button
              type="button"
              onClick={() => onDiagnose()}
              disabled={!selectedCrop || loading}
              size="default"
              className="flex-1 gap-2 shadow-none field-touch-target min-h-[48px] bg-[#2a2e2a] text-white hover:bg-[#3e443e] rounded-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>{tDiagnostic("common.analyzing", "Analyzing leaf...")}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Diagnose Leaf</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Mode C: Initial Capture Options (Always Enabled Camera / File / Drag-and-Drop) */}
      {!isCameraLive && !imagePreview && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "rounded-xs transition-colors space-y-3",
            isDragging
              ? "ring-2 ring-[#2a2e2a] ring-offset-2 bg-canvas-tint"
              : ""
          )}
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              type="button"
              onClick={() => startCamera()}
              disabled={loading}
              size="lg"
              className="flex-1 h-auto min-h-[124px] py-4 whitespace-normal text-center field-touch-target flex flex-col items-center justify-center gap-2 rounded-xs bg-[#2a2e2a] text-white shadow-none hover:bg-[#3e443e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Camera className="h-7 w-7 text-white" />
              <span className="font-bold text-sm text-white">
                Open Camera Viewfinder
              </span>
              <span className="text-[11px] font-normal text-white/80">
                Snap a clear photo of one leaf
              </span>
            </Button>

            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              variant="outline"
              size="lg"
              className={cn(
                "flex-1 h-auto min-h-[124px] py-4 whitespace-normal text-center field-touch-target flex flex-col items-center justify-center gap-2 rounded-xs border-2 border-dashed border-field-border bg-canvas-soft text-ink hover:bg-canvas-tint hover:border-ink transition-colors shadow-none disabled:opacity-50 disabled:cursor-not-allowed",
                isDragging ? "border-ink bg-canvas-tint" : ""
              )}
            >
              <Upload className="h-7 w-7 text-ink/60" />
              <span className="font-bold text-sm text-ink">
                {t("scan.upload", "Upload from Gallery")}
              </span>
              <span className="text-[11px] text-ink/70 font-normal">
                Choose file or drag & drop leaf photo
              </span>
            </Button>
          </div>

          {/* Inline 3-Pill Foliar Framing Reminder */}
          <div className="flex flex-wrap items-center gap-2">
            {["1 Single Leaf", "Natural Daylight", "Fill 70–80% Frame"].map((rule) => (
              <span
                key={rule}
                className="inline-flex items-center px-2 py-0.5 rounded-xs bg-canvas-warm border border-hairline text-[11px] font-mono text-ink"
              >
                {rule}
              </span>
            ))}
          </div>

          {/* Quick-Sample Demo Specimen Strip */}
          {(onLoadDemoSpecimen || onLoadDemoFallback) && (
            <button
              type="button"
              data-testid="quick-demo-specimen-trigger"
              onClick={onLoadDemoSpecimen || onLoadDemoFallback}
              className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-left px-3.5 py-2.5 rounded-xs bg-canvas-soft hover:bg-canvas-tint border border-hairline text-ink text-xs transition-colors field-touch-target min-h-[48px] shadow-none group"
            >
              <span className="flex items-center gap-2 font-medium min-w-0">
                <Sparkles className="h-4 w-4 text-accent-gold shrink-0" />
                <span>No leaf on hand? Try a verified sample leaf</span>
              </span>
              <span className="font-mono text-[11px] text-ink/60 group-hover:text-ink font-semibold uppercase tracking-wider whitespace-nowrap shrink-0">
                One-Click Test &rarr;
              </span>
            </button>
          )}
        </div>
      )}

      {/* Cold-Start Progress Notice */}
      {longWait && (
        <div className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-hairline p-3.5 text-xs text-ink animate-pulse shadow-none">
          <Clock className="h-5 w-5 shrink-0 text-ink/70 mt-0.5" />
          <div>
            <span className="font-bold">
              Leaf Analyzer Warming Up
            </span>
            <p className="mt-0.5 text-[11px] text-ink/80">
              Starting the leaf analyzer. This takes about 20 seconds...
            </p>
          </div>
        </div>
      )}

      {/* Backend Graceful Degradation & Fallback Banner */}
      {backendErrorCode && (
        <div
          data-testid="backend-error-banner"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-md bg-amber-500/10 border border-amber-500/40 p-4 text-xs text-ink shadow-none"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-sm block text-ink">
                {backendErrorCode === "BACKEND_TIMEOUT"
                  ? tDiagnostic("error.backendTimeoutTitle", "Diagnostic Engine Cold-Starting")
                  : tDiagnostic("error.backendUnavailableTitle", "Diagnostic Engine Offline / Unreachable")}
              </span>
              <p className="text-[11px] text-ink/80 leading-relaxed">
                {backendErrorCode === "BACKEND_TIMEOUT"
                  ? tDiagnostic(
                      "error.backendTimeoutDesc",
                      "The diagnostic backend timed out while starting up. Test with a verified demo specimen instead."
                    )
                  : tDiagnostic(
                      "error.backendUnavailableDesc",
                      "The inference backend is currently offline or warming up. Test with a verified demo specimen instead."
                    )}
              </p>
            </div>
          </div>
          {(onLoadDemoFallback || onLoadDemoSpecimen) && (
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <Button
                type="button"
                data-testid="load-demo-fallback-button"
                onClick={onLoadDemoFallback || onLoadDemoSpecimen}
                size="sm"
                className="w-full sm:w-auto gap-1.5 field-touch-target min-h-[48px] bg-[#2a2e2a] text-white hover:bg-[#3e443e] rounded-xs font-bold shadow-none whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-accent-gold-soft" />
                <span>{tDiagnostic("error.loadDemoFallback", "Test with Demo Leaf Instead")}</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Error Notice with Retry Button */}
      {errorMsg && !backendErrorCode && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xs bg-canvas-soft border border-error/40 p-3.5 text-xs text-error shadow-none">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => onDiagnose()}
            className="shrink-0 gap-1.5 field-touch-target min-h-[48px] rounded-xs shadow-none"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {tDiagnostic("common.retry", "Retry Diagnosis")}
          </Button>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return innerContent;
  }

  return (
    <Card className="border border-hairline bg-canvas rounded-md shadow-none overflow-hidden">
      <CardContent className="p-4 sm:p-6">{innerContent}</CardContent>
    </Card>
  );
}

export default ViewfinderConsole;
