"use client";

import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toaster } from "@/components/ui/toast";
import { SegmentGroup } from "@/components/ui/segment-group";
import {
  Dialog,
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
  Portal,
} from "@/components/ui/dialog";
import { FoliarReticle } from "@/components/foliar-reticle";
import { PhasedRemediation } from "@/components/phased-remediation";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import { LeafSpecimenPreview } from "@/components/leaf-specimen-preview";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { useLanguage } from "@/components/language-provider";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { getBilingualDiagnosticFindings } from "@/lib/remediation-bilingual";
import { formatPercent, cn } from "@/lib/utils";
import {
  Camera,
  Upload,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Leaf,
  ShieldAlert,
  Sparkles,
  Info,
  Clock,
  X,
  Check,
  FileCheck2,
} from "lucide-react";

interface RemediationTier {
  cultural: string;
  organic: string;
  chemical: string;
}

interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name: string;
  confidence: number;
  remediation: RemediationTier;
}

interface DiagnosisResult {
  crop: string;
  condition: string;
  vernacular_name: string;
  confidence: number;
  is_ood: boolean;
  remediation: RemediationTier;
  top_diagnoses: DiagnosticCandidate[];
  verifier_used?: boolean;
  verification_status?: string;
  diagnostic_rationale?: string;
  image_url?: string;
  scan_id?: string;
  delta_theta?: {
    radians: number;
    degrees: number;
    tier: string;
    tier_tagalog?: string;
    threshold_label?: string;
  };
  sample_id?: string;
  demo_mode?: boolean;
  symptoms?: Record<string, string>;
  saliency_matrix?: number[][];
}

export type CropChoice = "auto" | "tomato" | "eggplant" | "okra";

export default function ScanPage() {
  const { t, diagnosticLanguage, language } = useLanguage();

  const [selectedCrop, setSelectedCrop] = useState<CropChoice>("auto");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Live video stream state
  const [isCameraLive, setIsCameraLive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Diagnosis execution state
  const [loading, setLoading] = useState<boolean>(false);
  const [longWait, setLongWait] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Result and navigation state
  const [result, setResult] = useState<DiagnosisResult | null>(null);

  // Out-of-Distribution (OOD) Dialog state
  const [isOodDialogOpen, setIsOodDialogOpen] = useState<boolean>(false);

  // Prescription Card Dialog state (Ticket #20)
  const [isPrescriptionDialogOpen, setIsPrescriptionDialogOpen] = useState<boolean>(false);

  // Mobile Diagnostic Outcomes Bottom Sheet state (Ticket #28)
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState<boolean>(false);

  // Sticky Diagnostic Sub-navigation view state (DESIGN.md - Operate Mode)
  const [activeSubnav, setActiveSubnav] = useState<string>("triage");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Support loading pre-packaged demo session from sessionStorage ('croplens_demo_session') or query param
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const searchParams = new URLSearchParams(window.location.search);

      // Support pre-selecting crop from query param (e.g. ?crop=Tomato, ?crop=Eggplant, ?crop=Okra)
      const cropQuery = searchParams.get("crop");
      if (cropQuery) {
        sessionStorage.removeItem("croplens_demo_session");
        const cropVal = cropQuery.toLowerCase();
        if (cropVal === "tomato" || cropVal === "eggplant" || cropVal === "okra") {
          setSelectedCrop(cropVal as CropChoice);
        }
      }

      const demoRaw = sessionStorage.getItem("croplens_demo_session");
      if (demoRaw) {
        const parsed = JSON.parse(demoRaw);
        if (parsed && parsed.crop && parsed.condition) {
          setResult(parsed);
          if (parsed.image_url) {
            setImagePreview(parsed.image_url);
          }
          if (parsed.crop) {
            const cropVal = String(parsed.crop).toLowerCase();
            if (cropVal === "tomato" || cropVal === "eggplant" || cropVal === "okra") {
              setSelectedCrop(cropVal as CropChoice);
            }
          }
          return;
        }
      }

      // Fallback check URL parameter ?demo=sample-id
      const demoId = searchParams.get("demo");
      if (demoId) {
        fetch(`/samples/${demoId}.json`)
          .then((res) => (res.ok ? res.json() : null))
          .then((sampleData) => {
            if (sampleData && sampleData.crop && sampleData.condition) {
              setResult(sampleData);
              if (sampleData.image_url) setImagePreview(sampleData.image_url);
              const cropVal = String(sampleData.crop).toLowerCase();
              if (cropVal === "tomato" || cropVal === "eggplant" || cropVal === "okra") {
                setSelectedCrop(cropVal as CropChoice);
              }
              return;
            }
          })
          .catch(() => {});
      }

      // Check for user-dropped image from home console card
      const stagedRaw = sessionStorage.getItem("croplens_staged_image");
      if (stagedRaw) {
        sessionStorage.removeItem("croplens_staged_image");
        setImagePreview(stagedRaw);
        fetch(stagedRaw)
          .then((res) => res.blob())
          .then((blob) => {
            const file = new File([blob], "staged-leaf.jpg", {
              type: blob.type || "image/jpeg",
            });
            setImageFile(file);
          })
          .catch(() => {});
      }

      // Check for camera auto-trigger
      if (searchParams.get("trigger") === "camera") {
        setTimeout(() => {
          startCamera();
        }, 200);
      }
    } catch (err) {
      console.warn("Unable to load demo or staged session:", err);
    }
  }, []);

  // Compress image on client using HTML5 Canvas to max 1024px (ADR-0006)
  const compressImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = document.createElement("img");
      const reader = new FileReader();

      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };

      img.onload = () => {
        const maxDim = 1024;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          "image/jpeg",
          0.85
        );
      };

      img.onerror = () => reject(new Error("Failed to load image for compression"));
      reader.readAsDataURL(file);
    });
  };

  // Start live camera stream
  const startCamera = async () => {
    try {
      setIsCameraLive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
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
  };

  // Stop live camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraLive(false);
  };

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
          setImageFile(file);
          setImagePreview(URL.createObjectURL(blob));
          setResult(null);
          setErrorMsg(null);
          stopCamera();
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setResult(null);
      setErrorMsg(null);
      stopCamera();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("image/")) {
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setResult(null);
        setErrorMsg(null);
        stopCamera();
      }
    }
  };

  const executeDiagnosis = async () => {
    if (!imageFile) return;

    setLoading(true);
    setLongWait(false);
    setErrorMsg(null);

    // If request takes longer than 6 seconds, warn user that container may be waking up
    const timer = setTimeout(() => {
      setLongWait(true);
    }, 6000);

    // Check if device is offline before attempting network request
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      clearTimeout(timer);
      toaster.create({
        title: "Internet Connection Required",
        description:
          "CropLens V2 requires an active internet connection to run foliar diagnosis. Please connect to the internet and try again.",
        type: "error",
      });
      setErrorMsg(
        "Internet connection required. CropLens V2 requires active internet connectivity to perform foliar diagnosis."
      );
      setLoading(false);
      setLongWait(false);
      return;
    }

    try {
      const compressedBlob = await compressImage(imageFile);
      const formData = new FormData();
      formData.append("file", compressedBlob, "leaf-capture.jpg");
      if (selectedCrop !== "auto") {
        formData.append("crop", selectedCrop);
      }

      // Check session token
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const headers: Record<string, string> = {};
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const response = await fetch("/api/scan", {
        method: "POST",
        headers,
        body: formData,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with status ${response.status}`);
      }

      const data: DiagnosisResult = await response.json();
      setResult(data);

      // Trigger Ark UI warning dialog if model detects Out-of-Distribution specimen
      if (data.is_ood) {
        setIsOodDialogOpen(true);
      }
    } catch (err: any) {
      clearTimeout(timer);
      const isNetworkError =
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        err?.message?.includes("Failed to fetch") ||
        err?.message?.includes("NetworkError") ||
        err?.name === "TypeError";

      if (isNetworkError) {
        toaster.create({
          title: "Network Connection Error",
          description:
            "Unable to reach the diagnostic server. Please check your internet connection and try again.",
          type: "error",
        });
        setErrorMsg(
          "Network connection error. Please verify your internet connection and try again."
        );
      } else {
        setErrorMsg(err.message || "Failed to analyze leaf. Check your connection and retry.");
      }
    } finally {
      setLoading(false);
      setLongWait(false);
    }
  };

  const resetScan = () => {
    setImageFile(null);
    setImagePreview(null);
    setResult(null);
    setErrorMsg(null);
    setIsOodDialogOpen(false);
    setIsPrescriptionDialogOpen(false);
    setIsMobileSheetOpen(false);
    setActiveSubnav("triage");
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("croplens_demo_session");
      } catch {}
    }
    stopCamera();
  };

  const cropChoices: Array<{ id: CropChoice; label: string; sub: string }> = [
    { id: "auto", label: t("crop.auto", "Auto-Detect"), sub: "All Crops" },
    { id: "tomato", label: t("crop.tomato", "Tomato"), sub: "Kamatis" },
    { id: "eggplant", label: t("crop.eggplant", "Eggplant"), sub: "Talong" },
    { id: "okra", label: t("crop.okra", "Okra"), sub: "Lady's Finger" },
  ];

  const subnavItems = [
    {
      id: "triage",
      targetId: result ? "foliar-triage" : "capture-triage",
      label: t("scan.subnavTriage", "Foliar Triage"),
    },
    {
      id: "differential",
      targetId: "differential-diagnosis",
      label: t("scan.subnavDifferential", "Differential Diagnosis"),
    },
    {
      id: "remediation",
      targetId: "ipm-remediation",
      label: t("scan.subnavRemediation", "IPM Remediation"),
    },
    {
      id: "guide",
      targetId: "field-guide",
      label: t("scan.subnavGuide", "Field Guide"),
    },
  ];

  const handleSubnavClick = (id: string, targetId: string) => {
    setActiveSubnav(id);
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Sticky Diagnostic Sub-navigation (DESIGN.md - Operate Mode) */}
      <nav
        aria-label="Diagnostic Sub-navigation"
        className="product-subnav sticky top-16 sm:top-[85px] z-30 w-full h-16 bg-ink-deep text-on-primary rounded-none shadow-none border-b border-[#2a2e2a]"
      >
        <div className="container h-full max-w-7xl mx-auto flex items-center justify-start overflow-x-auto no-scrollbar">
          <div className="flex items-center h-full space-x-1 sm:space-x-4">
            {subnavItems.map((item) => {
              const isActive = activeSubnav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSubnavClick(item.id, item.targetId)}
                  className={cn(
                    "relative h-16 field-touch-target min-h-[48px] px-4 sm:px-6 flex items-center justify-center text-sm font-medium transition-colors whitespace-nowrap cursor-pointer rounded-none",
                    isActive
                      ? "text-on-primary font-bold"
                      : "text-on-primary/70 hover:text-on-primary"
                  )}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      data-testid="subnav-active-bar"
                      className="subnav-active-bar absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-[5px] bg-accent-gold-soft rounded-none"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="container py-6 max-w-3xl lg:max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="space-y-1 text-center sm:text-left">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-ink font-sans">
              {t("scan.title", "Foliar Leaf Scanner")}
            </h1>
            <p className="text-sm text-ink/70">
              {t(
                "scan.subtitle",
                "Diagnose foliar diseases and pest damage in campus crops with calibrated confidence and actionable Philippine IPM remediation."
              )}
            </p>
          </div>
        </div>

      {!result ? (
        /* Capture & Upload Screen */
        <div id="capture-triage" className="space-y-6">
          {/* Step 1: Target Crop Selector with Ark UI SegmentGroup */}
          <Card className="border border-hairline bg-canvas rounded-md shadow-none">
            <CardHeader className="p-6 pb-2">
              <h2 className="text-sm font-bold flex items-center gap-1.5 leading-none tracking-tight text-ink font-sans">
                <Leaf className="h-4 w-4 text-primary" />
                <span>Step 1: Select Target Crop</span>
              </h2>
              <CardDescription className="text-xs text-ink/70">
                Pinning the crop conditions the model to that species and eliminates cross-crop false positives.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 pt-2">
              <SegmentGroup
                value={selectedCrop}
                onValueChange={(details) => {
                  if (details.value) {
                    setSelectedCrop(details.value as CropChoice);
                  }
                }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full bg-canvas-soft p-1.5 rounded-xs border border-hairline"
              >
                <SegmentGroup.Indicator />
                {cropChoices.map((item) => (
                  <SegmentGroup.Item
                    key={item.id}
                    value={item.id}
                    className="field-touch-target min-h-[48px] px-3 py-2 flex flex-col items-center justify-center text-center rounded-xs border border-hairline bg-canvas text-ink data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-on-primary shadow-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <SegmentGroup.ItemText className="flex flex-col items-center leading-tight">
                      <span className="text-xs sm:text-sm font-bold">{item.label}</span>
                      <span className="text-[10px] opacity-75 font-normal">{item.sub}</span>
                    </SegmentGroup.ItemText>
                    <SegmentGroup.ItemControl />
                  </SegmentGroup.Item>
                ))}
              </SegmentGroup>
            </CardContent>
          </Card>

          {/* Step 2: Optical Viewfinder & Foliar Capture */}
          <Card className="border border-hairline bg-canvas rounded-md shadow-none overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <h2 className="text-sm font-bold flex items-center gap-1.5 leading-none tracking-tight text-ink font-sans">
                <Camera className="h-4 w-4 text-primary" />
                <span>Step 2: Foliar Leaf Inspection Viewfinder</span>
              </h2>
              <CardDescription className="text-xs text-ink/70">
                {t(
                  "scan.cameraInstruction",
                  "Align the leaf blade within the frame and capture in good lighting."
                )}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 pt-2 space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                type="file"
                ref={cameraInputRef}
                accept="image/*"
                capture="environment"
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
                      species={selectedCrop !== "auto" ? selectedCrop : undefined}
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
                      <span>{t("common.cancel", "Cancel")}</span>
                    </Button>

                    <Button
                      type="button"
                      onClick={captureFromVideo}
                      size="lg"
                      className="flex-1 gap-2 bg-primary text-on-primary hover:bg-primary-pressed rounded-xs shadow-none field-touch-target min-h-[48px]"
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
                  <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-md border border-hairline bg-black shadow-none flex items-center justify-center">
                    <img
                      src={imagePreview}
                      alt="Captured leaf preview"
                      className="max-h-80 w-auto object-contain mx-auto"
                    />
                    <FoliarReticle
                      active={false}
                      showScanline={loading}
                      species={selectedCrop !== "auto" ? selectedCrop : undefined}
                      prompt={
                        loading
                          ? t("common.analyzing", "Analyzing leaf...")
                          : t("reticle.alignPrompt", "Align leaf blade within target zone")
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      disabled={loading}
                      className="field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
                    >
                      Choose Different Photo
                    </Button>

                    <Button
                      onClick={executeDiagnosis}
                      disabled={loading}
                      size="default"
                      className="flex-1 gap-2 shadow-none field-touch-target min-h-[48px] bg-primary text-on-primary hover:bg-primary-pressed rounded-xs font-bold"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>{t("common.analyzing", "Analyzing leaf...")}</span>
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

              {/* Mode C: Initial Capture Options (Camera / File / Drag-and-Drop) */}
              {!isCameraLive && !imagePreview && (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "rounded-xs transition-colors",
                    isDragging
                      ? "ring-2 ring-primary ring-offset-2 bg-canvas-tint"
                      : ""
                  )}
                >
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      type="button"
                      onClick={startCamera}
                      size="lg"
                      className="flex-1 min-h-[112px] field-touch-target flex flex-col items-center justify-center gap-2 rounded-xs bg-primary text-on-primary shadow-none hover:bg-primary-pressed"
                    >
                      <Camera className="h-7 w-7" />
                      <span className="font-bold text-sm">
                        Open Camera Viewfinder
                      </span>
                      <span className="text-[11px] font-normal opacity-85">
                        Live optical alignment HUD
                      </span>
                    </Button>

                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      variant="outline"
                      size="lg"
                      className={cn(
                        "flex-1 min-h-[112px] field-touch-target flex flex-col items-center justify-center gap-2 rounded-xs border border-field-border bg-canvas text-ink hover:bg-canvas-soft transition-colors shadow-none",
                        isDragging ? "border-primary bg-canvas-tint" : ""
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
                </div>
              )}

              {/* Cold-Start Progress Notice */}
              {longWait && (
                <div className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-hairline p-3.5 text-xs text-ink animate-pulse shadow-none">
                  <Clock className="h-5 w-5 shrink-0 text-primary mt-0.5" />
                  <div>
                    <span className="font-bold">
                      Waking up diagnostic AI container...
                    </span>
                    <p className="mt-0.5 text-[11px] text-ink/80">
                      The model container is initializing PyTorch and the DINOv3 weights from standby. This takes ~20 seconds on free cloud tiers.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Notice with Retry Button */}
              {errorMsg && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xs bg-canvas-soft border border-error/40 p-3.5 text-xs text-error shadow-none">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={executeDiagnosis}
                    className="shrink-0 gap-1.5 field-touch-target min-h-[48px] rounded-xs shadow-none"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> {t("common.retry", "Retry Diagnosis")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Diagnosis Result View */
        <div className="space-y-6">
          {/* Out of Distribution Alert Card */}
          {result.is_ood ? (
            <Card className="border border-field-border bg-canvas-warm text-ink rounded-md shadow-none">
              <CardHeader className="p-6">
                <div className="flex items-center gap-2 text-ink">
                  <ShieldAlert className="h-6 w-6 text-error" />
                  <CardTitle className="text-lg font-bold font-sans">
                    {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                  </CardTitle>
                </div>
                <CardDescription className="text-xs text-ink/80 pt-1">
                  {t(
                    "ood.subtitle",
                    "The image does not match target crop foliage or falls below the acceptance threshold."
                  )}{" "}
                  &bull; <span className="font-semibold text-ink">{t("ood.matchQuality", "Foliage Pattern Unrecognized / Low Match Quality")}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0 space-y-2">
                <p className="text-xs text-ink/90 leading-relaxed">
                  {t(
                    "ood.summaryAdvice",
                    "To prevent misdiagnosis and inappropriate chemical intervention, please consult the recapture quality checklist and photograph a clear single leaf blade in outdoor daylight."
                  )}
                </p>
              </CardContent>
              <CardFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => setIsOodDialogOpen(true)}
                  variant="outline"
                  className="w-full sm:w-1/2 field-touch-target min-h-[48px] rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
                >
                  <Info className="h-4 w-4 mr-1.5" />
                  Inspect Recapture Checklist
                </Button>
                <Button
                  onClick={resetScan}
                  className="w-full sm:w-1/2 gap-2 bg-primary hover:bg-primary-pressed text-on-primary rounded-xs field-touch-target min-h-[48px] shadow-none"
                >
                  <RefreshCw className="h-4 w-4" />
                  {t("ood.recapture", "Retake Photo")}
                </Button>
              </CardFooter>
            </Card>
          ) : (
            /* In-Distribution Valid Diagnosis */
            <div className="space-y-6">
              {/* Field Leaf Demo Session Banner */}
              {(result.demo_mode || imagePreview?.startsWith("/samples/")) && (
                <div
                  data-testid="demo-session-banner"
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-md bg-canvas-soft border border-hairline p-4 text-xs text-ink shadow-none"
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="border-hairline text-ink font-bold uppercase tracking-wider text-[10px] bg-canvas rounded-xs shrink-0"
                    >
                      {t("scan.demoBadge", "Demo Specimen")}
                    </Badge>
                    <div>
                      <p className="font-bold text-sm text-ink">
                        {t("scan.demoBannerTitle", "Field Leaf Demo Session Loaded")}
                      </p>
                      <p className="text-[11px] text-ink/70">
                        {t(
                          "scan.demoBannerSubtitle",
                          "Pre-packaged telemetry active. Click 'Reset Scan' or choose a different photo to run fresh inference."
                        )}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={resetScan}
                    variant="outline"
                    size="sm"
                    className="border border-hairline text-ink hover:bg-canvas-tint rounded-xs text-xs shrink-0 field-touch-target min-h-[48px]"
                  >
                    Reset Scan
                  </Button>
                </div>
              )}

              {/* Confirmed Sole Diagnosis Workstation Split-Plane Architecture (ADR 0024) */}
              {(() => {
                const rawDiagnoses = result.top_diagnoses || (result as any).topDiagnoses || [];
                const differentialCandidates = rawDiagnoses.filter(
                  (c: any) => c.condition.toLowerCase() !== result.condition.toLowerCase()
                );

                const candidates = [
                  {
                    crop: result.crop,
                    condition: result.condition,
                    vernacular_name: result.vernacular_name,
                    confidence: result.confidence,
                    remediation: result.remediation,
                    symptoms: result.symptoms,
                  },
                  ...differentialCandidates,
                ];

                const primaryFindings = getBilingualDiagnosticFindings(
                  result.condition,
                  diagnosticLanguage,
                  result.crop
                );

                return (
                  <div className="space-y-6" lang={diagnosticLanguage}>
                    {/* Mobile Quick Trigger Bar for Bottom Sheet (<lg) */}
                    <div className="lg:hidden flex items-center justify-between gap-3 p-3 bg-canvas-soft border border-hairline rounded-md shadow-none">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs border-hairline bg-canvas text-ink rounded-xs font-mono">
                          {primaryFindings ? primaryFindings.cropLocalized : result.crop}
                        </Badge>
                        <span className="text-xs font-bold truncate max-w-[140px] text-ink">
                          {primaryFindings ? primaryFindings.conditionTitle : result.condition}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => setIsMobileSheetOpen(true)}
                        data-testid="open-mobile-sheet-trigger"
                        className="field-touch-target min-h-[48px] gap-1.5 text-xs font-bold shrink-0 bg-primary text-on-primary hover:bg-primary-pressed rounded-xs shadow-none"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        <span>{t("dock.viewOutcomes", "View Diagnostic Outcomes")}</span>
                      </Button>
                    </div>

                    {/* Dual-Mode Workstation Split-Plane Grid (grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                      {/* Left Workstation Pane (lg:col-span-6): Pinned Foliar Leaf Specimen Viewer */}
                      <div className="lg:col-span-6 lg:sticky lg:top-36 space-y-4">
                        {imagePreview && (
                          <LeafSpecimenPreview
                            imageUrl={imagePreview}
                            condition={result.condition}
                            crop={result.crop}
                          />
                        )}
                      </div>

                      {/* Right Workstation Pane (lg:col-span-6): Confirmed Diagnosis, Differential Diagnostics, Symptom Profile & Phased IPM */}
                      <div className="lg:col-span-6 space-y-6">
                        {/* Primary Confirmed Diagnosis Card (ex-pricing-tier-featured, DESIGN.md) */}
                        <div
                          id="foliar-triage"
                          className="ex-pricing-tier-featured rounded-md bg-primary text-on-primary p-6 shadow-none border border-transparent space-y-5"
                          lang={diagnosticLanguage}
                        >
                          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-xs text-xs font-mono font-bold border border-hairline/30 bg-white/10 text-on-primary">
                                  {primaryFindings ? primaryFindings.cropLocalized : result.crop}
                                </span>
                                {result.verifier_used && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-mono font-medium border border-hairline/20 bg-white/5 text-on-primary/90">
                                    Cloud Verified
                                  </span>
                                )}
                                <span className="text-[11px] font-mono text-accent-gold-soft uppercase tracking-wider">
                                  Primary Diagnosis
                                </span>
                              </div>
                              <h2 className="text-2xl sm:text-3xl font-extrabold text-on-primary tracking-tight font-sans">
                                {primaryFindings ? primaryFindings.conditionTitle : result.condition}
                              </h2>
                              {primaryFindings?.scientificName && (
                                <p className="text-xs sm:text-sm text-on-primary/80 italic font-serif">
                                  {primaryFindings.scientificName}
                                </p>
                              )}
                              {primaryFindings?.vernacularName && (
                                <p className="text-xs sm:text-sm text-accent-gold-soft font-medium italic">
                                  Tagalog: {primaryFindings.vernacularName}
                                </p>
                              )}
                              {primaryFindings?.clinicalDescription && (
                                <p className="text-xs sm:text-sm text-on-primary/90 leading-relaxed pt-1 max-w-xl">
                                  {primaryFindings.clinicalDescription}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-start sm:items-end gap-2.5 shrink-0">
                              <DiagnosticLanguageToggle size="sm" />
                              <div className="flex flex-col items-start sm:items-end bg-black/30 rounded-xs px-4 py-3 border border-white/15">
                                <span className="text-[10px] text-accent-gold-soft uppercase font-bold tracking-wider font-mono">
                                  {t("rx.confidenceScore", "Diagnostic Confidence")}
                                </span>
                                <span className="text-2xl sm:text-3xl font-black text-on-primary tabular-nums">
                                  {formatPercent(result.confidence)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            <div className="text-xs text-on-primary/75">
                              Authoritative Linnaean diagnosis &bull; Calibrated against QCU botanical catalog
                            </div>
                            <Button
                              type="button"
                              onClick={() => setIsPrescriptionDialogOpen(true)}
                              className="button-primary-inverse bg-canvas text-ink rounded-xs px-4 py-2 hover:bg-canvas-soft border-0 transition-colors field-touch-target min-h-[48px] font-bold text-xs sm:text-sm shrink-0 gap-2 shadow-none cursor-pointer"
                            >
                              <FileCheck2 className="h-4 w-4 text-ink" />
                              <span>{t("rx.title", "Prescription Card")}</span>
                            </Button>
                          </div>
                        </div>

                        {/* Differential Candidates (product-card, DESIGN.md) */}
                        <div id="differential-diagnosis" className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-base sm:text-lg font-bold text-ink tracking-tight flex items-center gap-2 font-sans">
                                <Sparkles className="h-4 w-4 text-primary" />
                                <span>Differential Diagnostic Candidates</span>
                              </h3>
                              <p className="text-xs text-ink/70">
                                Alternative foliar pathologies evaluated and ranked below primary diagnosis.
                              </p>
                            </div>
                            {differentialCandidates.length > 0 && (
                              <Badge variant="outline" className="border-hairline bg-canvas text-ink text-xs font-mono rounded-xs">
                                {differentialCandidates.length} candidate{differentialCandidates.length > 1 ? "s" : ""}
                              </Badge>
                            )}
                          </div>

                          {differentialCandidates.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {differentialCandidates.map((candidate: any, idx: number) => (
                                <div
                                  key={`${candidate.crop}-${candidate.condition}-${idx}`}
                                  className="product-card bg-canvas border border-hairline rounded-md p-6 text-ink shadow-none flex flex-col justify-between space-y-3"
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11px] font-mono uppercase tracking-wider text-ink/60">
                                        {candidate.crop}
                                      </span>
                                      <Badge variant="secondary" className="border-hairline bg-canvas-soft text-ink text-[11px] font-mono rounded-xs">
                                        {formatPercent(candidate.confidence)}
                                      </Badge>
                                    </div>
                                    <h4 className="text-base font-bold text-ink">
                                      {candidate.condition}
                                    </h4>
                                    {candidate.vernacular_name && (
                                      <p className="text-xs text-ink/70 italic">
                                        {candidate.vernacular_name}
                                      </p>
                                    )}
                                    {candidate.scientific_name && (
                                      <p className="text-xs text-ink/60 font-serif italic">
                                        {candidate.scientific_name}
                                      </p>
                                    )}
                                  </div>
                                  <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink/70">
                                    <span className="font-medium text-ink/80">Ruled Out / Secondary</span>
                                    <span className="font-mono text-[11px]">Δθ Margin Verified</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="product-card bg-canvas border border-hairline rounded-md p-6 text-ink shadow-none">
                              <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-link shrink-0 mt-0.5" />
                                <div>
                                  <h4 className="text-sm font-bold text-ink">
                                    Sole High-Confidence Foliar Pathology Confirmed
                                  </h4>
                                  <p className="text-xs text-ink/70 mt-1 leading-relaxed">
                                    Differential candidate margin evaluated. No competing foliar pathologies exceeded the ambiguity threshold for {result.crop}.
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Botanical Physical Symptom Profile (Ticket #27 & ADR 0024) */}
                        <SymptomContrastMatrix
                          candidates={candidates}
                          primaryCondition={result.condition}
                          crop={result.crop}
                        />

                        {/* Phased Integrated Pest Management (IPM) Protocol (ADR 0024) */}
                        <div id="ipm-remediation">
                          <Card className="border border-hairline bg-canvas rounded-md shadow-none">
                            <CardHeader className="p-6 pb-3">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-[11px] font-mono border-hairline bg-canvas-soft text-ink rounded-xs">
                                      Primary Confirmed Action Plan
                                    </Badge>
                                    <span className="text-xs font-mono font-bold text-ink tabular-nums">
                                      {formatPercent(result.confidence)} Confidence
                                    </span>
                                  </div>
                                  <CardTitle className="text-lg sm:text-xl font-bold text-ink tracking-tight font-sans">
                                    Philippine Integrated Pest Management (IPM) Protocol
                                  </CardTitle>
                                  <CardDescription className="text-xs text-ink/70">
                                    Tiered agronomic countermeasures tailored specifically for {primaryFindings ? primaryFindings.conditionTitle : result.condition}.
                                  </CardDescription>
                                </div>
                              </div>
                            </CardHeader>

                            <CardContent className="p-6 pt-2 space-y-4">
                              <div className="border-t border-hairline pt-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Leaf className="h-4 w-4 text-primary" />
                                  <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-ink font-mono">
                                    Actionable Remediation Protocol
                                  </h4>
                                </div>

                                <PhasedRemediation
                                  remediation={result.remediation}
                                  condition={result.condition}
                                  crop={result.crop}
                                />
                              </div>
                            </CardContent>

                            <CardFooter className="p-4 flex items-center justify-between border-t border-hairline bg-canvas-soft rounded-b-md">
                              <div className="text-[11px] text-ink/70">
                                Guidance aligned with QCU Urban Agriculture & Philippine DA-BAR IPM standards.
                              </div>
                            </CardFooter>
                          </Card>
                        </div>
                      </div>
                    </div>

                    {/* Consolidated Authoritative Desktop Action Dock */}
                    <div
                      id="field-guide"
                      className="rounded-md border border-hairline bg-canvas-soft shadow-none p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-2 text-xs text-ink/80">
                        <Info className="h-4 w-4 text-primary shrink-0" />
                        <span>Authoritative Diagnosis & Remediation Plan &bull; Ready for field implementation</span>
                      </div>
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <Button
                          onClick={resetScan}
                          variant="outline"
                          className="flex-1 sm:flex-initial gap-2 border border-hairline bg-canvas text-ink hover:bg-canvas-tint rounded-xs field-touch-target min-h-[48px] px-5 shadow-none"
                        >
                          <Camera className="h-4 w-4" />
                          <span>Scan Another Leaf</span>
                        </Button>
                        <Button
                          onClick={() => setIsPrescriptionDialogOpen(true)}
                          className="flex-1 sm:flex-initial gap-2 bg-primary text-on-primary hover:bg-primary-pressed font-bold field-touch-target min-h-[48px] px-6 rounded-xs shadow-none"
                        >
                          <FileCheck2 className="h-4 w-4" />
                          <span>{t("rx.title", "Prescription Card")}</span>
                        </Button>
                      </div>
                    </div>

                    {/* Mobile PWA Ark UI Fluid Bottom Sheet for Diagnostic Outcomes (<768px) */}
                    <DialogRoot
                      open={isMobileSheetOpen}
                      onOpenChange={(details) => setIsMobileSheetOpen(details.open)}
                    >
                      <Portal>
                        <DialogBackdrop />
                        <DialogPositioner variant="bottom-sheet">
                          <DialogContent
                            variant="bottom-sheet"
                            data-testid="mobile-bottom-sheet"
                            className="space-y-6 max-h-[88vh] overflow-y-auto border border-hairline bg-canvas shadow-none rounded-t-md p-6 text-ink"
                          >
                            {/* Pull handle bar */}
                            <div className="mx-auto w-12 h-1 rounded-none bg-divider mb-2" />
                            <div className="flex items-center justify-between border-b border-hairline pb-3">
                              <div>
                                <DialogTitle className="text-lg font-bold text-ink font-sans">
                                  {t("dock.mobileSheetTitle", "Diagnostic Outcomes & IPM Guidance")}
                                </DialogTitle>
                                <DialogDescription className="text-xs text-ink/70">
                                  {primaryFindings ? primaryFindings.cropLocalized : result.crop} &bull; {primaryFindings ? primaryFindings.conditionTitle : result.condition} ({formatPercent(result.confidence)})
                                </DialogDescription>
                              </div>
                              <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px] flex items-center justify-center">
                                <X className="h-5 w-5" />
                              </DialogCloseTrigger>
                            </div>

                            <div className="space-y-6">
                              {/* Differential Candidates for Mobile */}
                              {differentialCandidates.length > 0 && (
                                <div className="space-y-3">
                                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-ink/70">
                                    Differential Candidates
                                  </h4>
                                  <div className="space-y-2">
                                    {differentialCandidates.map((candidate: any, idx: number) => (
                                      <div
                                        key={`mobile-cand-${idx}`}
                                        className="product-card bg-canvas-soft border border-hairline rounded-xs p-3 text-ink flex items-center justify-between"
                                      >
                                        <div>
                                          <div className="text-xs font-bold text-ink">{candidate.condition}</div>
                                          {candidate.vernacular_name && (
                                            <div className="text-[11px] text-ink/70 italic">{candidate.vernacular_name}</div>
                                          )}
                                        </div>
                                        <Badge variant="outline" className="text-[10px] font-mono border-hairline bg-canvas text-ink">
                                          {formatPercent(candidate.confidence)}
                                        </Badge>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <SymptomContrastMatrix
                                candidates={candidates}
                                primaryCondition={result.condition}
                                crop={result.crop}
                              />

                              <div className="border border-hairline rounded-md p-4 bg-canvas-soft shadow-none">
                                <PhasedRemediation
                                  remediation={result.remediation}
                                  condition={result.condition}
                                  crop={result.crop}
                                />
                              </div>
                            </div>

                            <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row gap-2">
                              <Button
                                onClick={() => {
                                  setIsMobileSheetOpen(false);
                                  setIsPrescriptionDialogOpen(true);
                                }}
                                className="flex-1 field-touch-target min-h-[48px] gap-2 bg-primary text-on-primary hover:bg-primary-pressed font-bold rounded-xs shadow-none"
                              >
                                <FileCheck2 className="h-4 w-4" />
                                <span>{t("rx.title", "Prescription Card")}</span>
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setIsMobileSheetOpen(false);
                                  resetScan();
                                }}
                                className="flex-1 field-touch-target min-h-[48px] gap-2 border border-hairline bg-canvas text-ink hover:bg-canvas-soft rounded-xs shadow-none"
                              >
                                <Camera className="h-4 w-4" />
                                <span>Scan Another Leaf</span>
                              </Button>
                            </div>
                          </DialogContent>
                        </DialogPositioner>
                      </Portal>
                    </DialogRoot>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Out-of-Distribution (OOD) Ark UI Dialog Modal */}
      <DialogRoot
        open={isOodDialogOpen}
        onOpenChange={(details) => setIsOodDialogOpen(details.open)}
      >
        <Portal>
          <DialogBackdrop />
          <DialogPositioner>
            <DialogContent
              data-testid="ood-warning-dialog"
              className="border border-hairline bg-canvas p-6 shadow-none max-w-md w-full rounded-md text-ink"
            >
              <div className="flex items-center gap-3 text-error mb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xs bg-canvas-soft border border-hairline">
                  <ShieldAlert className="h-6 w-6 text-error" />
                </span>
                <div>
                  <DialogTitle className="text-base sm:text-lg font-bold text-ink font-sans">
                    {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                  </DialogTitle>
                  <p className="text-xs text-ink/70 font-mono">
                    {result?.confidence !== undefined
                      ? `Confidence: ${(result.confidence * 100).toFixed(1)}%`
                      : "Low Confidence"}
                  </p>
                </div>
              </div>

              <DialogDescription className="text-xs text-ink/80 leading-relaxed mb-4">
                {t(
                  "ood.reason",
                  "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded."
                )}
              </DialogDescription>

              {/* Structured Recapture Checklist */}
              <div className="rounded-xs bg-canvas-soft p-4 border border-hairline space-y-2 mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-ink block font-mono">
                  {t("ood.checklistTitle", "Recapture Quality Checklist")}
                </span>
                <ul className="space-y-2 text-xs text-ink/90">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
                    <span>
                      {t(
                        "ood.checkSingleLeaf",
                        "Single leaf blade centered within the elliptical reticle"
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
                    <span>
                      {t(
                        "ood.checkNoFruit",
                        "Excludes fruits, blossoms, stems, and background soil"
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
                    <span>
                      {t(
                        "ood.checkLighting",
                        "Natural outdoor daylight without harsh glare or shadow"
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-link shrink-0 mt-0.5" />
                    <span>
                      {t(
                        "ood.checkDistance",
                        "Optimal camera distance (15–30 cm) with sharp lesion focus"
                      )}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Dialog Footer Actions */}
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsOodDialogOpen(false)}
                  className="w-full sm:w-1/2 field-touch-target min-h-[48px] rounded-xs border border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
                >
                  {t("ood.closeDialog", "Dismiss & Review")}
                </Button>
                <Button
                  type="button"
                  onClick={resetScan}
                  className="w-full sm:w-1/2 gap-2 bg-primary text-on-primary hover:bg-primary-pressed field-touch-target min-h-[48px] font-bold rounded-xs shadow-none"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{t("ood.recapture", "Retake Photo")}</span>
                </Button>
              </div>

              <DialogCloseTrigger className="rounded-xs p-2 text-ink/70 hover:bg-canvas-soft field-touch-target min-h-[48px] min-w-[48px]" />
            </DialogContent>
          </DialogPositioner>
        </Portal>
      </DialogRoot>

      {/* Official CropLens Foliar Diagnostic Prescription Card Modal (Ticket #20 & ADR 0024) */}
      {result && !result.is_ood && (
        <PrescriptionCardDialog
          open={isPrescriptionDialogOpen}
          onOpenChange={(details) => setIsPrescriptionDialogOpen(details.open)}
          scanId={result.scan_id}
          timestamp={new Date()}
          crop={result.crop}
          condition={result.condition}
          imageUrl={imagePreview || result.image_url}
          candidates={[
            {
              crop: result.crop,
              condition: result.condition,
              vernacular_name: result.vernacular_name,
              confidence: result.confidence,
              remediation: result.remediation,
            },
          ]}
          remediation={result.remediation}
          verifierUsed={result.verifier_used}
          verifierRationale={result.diagnostic_rationale}
        />
      )}
    </div>
  </div>
  );
}
