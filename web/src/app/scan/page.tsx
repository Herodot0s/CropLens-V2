"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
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
import { Progress } from "@/components/ui/progress";
import { toaster } from "@/components/ui/toast";
import { SegmentGroup } from "@/components/ui/segment-group";
import {
  Tabs,
  TabsRoot,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
} from "@/components/ui/dialog";
import { FoliarReticle } from "@/components/foliar-reticle";
import { PhotographyGuidelines } from "@/components/photography-guidelines";
import { PhasedRemediation } from "@/components/phased-remediation";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import { FoliarSaliencyCurtain } from "@/components/foliar-saliency-curtain";
import { ArcMarginMeter, DifferentialBars } from "@/components/arcmargin-meter";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { useLanguage } from "@/components/language-provider";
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
  ArrowRight,
  X,
  Check,
  Video,
  FileCheck2,
  Printer,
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
  const { t, language } = useLanguage();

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
  const [activeCandidateIndex, setActiveCandidateIndex] = useState<number>(0);
  const [activeRemediationTab, setActiveRemediationTab] = useState<
    "cultural" | "organic" | "chemical"
  >("cultural");

  // Out-of-Distribution (OOD) Dialog state
  const [isOodDialogOpen, setIsOodDialogOpen] = useState<boolean>(false);

  // Prescription Card Dialog state (Ticket #20)
  const [isPrescriptionDialogOpen, setIsPrescriptionDialogOpen] = useState<boolean>(false);

  // Mobile Diagnostic Outcomes Bottom Sheet state (Ticket #28)
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState<boolean>(false);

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
          setActiveCandidateIndex(0);
          setActiveRemediationTab("cultural");
          return;
        }
      }

      // Fallback check URL parameter ?demo=sample-id
      const searchParams = new URLSearchParams(window.location.search);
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
              setActiveCandidateIndex(0);
              setActiveRemediationTab("cultural");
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
        title: language === "fil" ? "Kailangan ng Internet Connection" : "Internet Connection Required",
        description:
          language === "fil"
            ? "Ang CropLens V2 ay nangangailangan ng aktibong internet upang masuri ang dahon. Pakisubukang muli kapag may koneksyon na."
            : "CropLens V2 requires an active internet connection to run foliar diagnosis. Please connect to the internet and try again.",
        type: "error",
      });
      setErrorMsg(
        language === "fil"
          ? "Walang koneksyon sa internet. Kailangan ng online access para sa pagsusuri ng CropLens V2."
          : "Internet connection required. CropLens V2 requires active internet connectivity to perform foliar diagnosis."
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
      setActiveCandidateIndex(0);
      setActiveRemediationTab("cultural");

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
          title: language === "fil" ? "Problema sa Koneksyon" : "Network Connection Error",
          description:
            language === "fil"
              ? "Hindi maabot ang diagnostic server. Pakisuri ang iyong koneksyon sa internet at subukan muli."
              : "Unable to reach the diagnostic server. Please check your internet connection and try again.",
          type: "error",
        });
        setErrorMsg(
          language === "fil"
            ? "Problema sa koneksyon sa internet. Pakisubukang muli kapag matatag na ang network."
            : "Network connection error. Please verify your internet connection and try again."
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
    setActiveCandidateIndex(0);
    setIsOodDialogOpen(false);
    setIsPrescriptionDialogOpen(false);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("croplens_demo_session");
      } catch {}
    }
    stopCamera();
  };

  // Get current active candidate for differential diagnosis switching
  const currentCandidate: DiagnosticCandidate | null =
    result && result.top_diagnoses && result.top_diagnoses.length > 0
      ? result.top_diagnoses[activeCandidateIndex] || result.top_diagnoses[0]
      : result
      ? {
          crop: result.crop,
          condition: result.condition,
          vernacular_name: result.vernacular_name,
          confidence: result.confidence,
          remediation: result.remediation,
        }
      : null;

  const cropChoices: Array<{ id: CropChoice; label: string; sub: string }> = [
    { id: "auto", label: t("crop.auto", "Auto-Detect"), sub: language === "fil" ? "Lahat ng Pananim" : "All Crops" },
    { id: "tomato", label: t("crop.tomato", "Tomato"), sub: "Kamatis" },
    { id: "eggplant", label: t("crop.eggplant", "Eggplant"), sub: "Talong" },
    { id: "okra", label: t("crop.okra", "Okra"), sub: "Lady's Finger" },
  ];

  return (
    <div className="container py-6 max-w-3xl lg:max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 space-y-1 text-center sm:text-left">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground">
          {t("scan.title", "Foliar Leaf Scanner")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t(
            "scan.subtitle",
            "Diagnose leaf diseases and pest damage in campus crops with calibrated Top-3 confidence."
          )}
        </p>
      </div>

      {!result ? (
        /* Capture & Upload Screen */
        <div className="space-y-6">
          {/* Step 1: Target Crop Selector with Ark UI SegmentGroup */}
          <Card className="border-border shadow-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Leaf className="h-4 w-4 text-primary" />
                <span>
                  {language === "fil" ? "Hakbang 1: Piliin ang Pananim" : "Step 1: Select Target Crop"}
                </span>
              </CardTitle>
              <CardDescription className="text-xs">
                {language === "fil"
                  ? "Ang pagpili ng uri ng halaman ay nag-aalis ng maling pagkilala sa ibang pananim."
                  : "Pinning the crop conditions the model to that species and eliminates cross-crop false positives."}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <SegmentGroup
                value={selectedCrop}
                onValueChange={(details) => {
                  if (details.value) {
                    setSelectedCrop(details.value as CropChoice);
                  }
                }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full bg-secondary/30 p-1.5 rounded-xl border border-border/80"
              >
                <SegmentGroup.Indicator />
                {cropChoices.map((item) => (
                  <SegmentGroup.Item
                    key={item.id}
                    value={item.id}
                    className="field-touch-target min-h-[48px] px-3 py-2 flex flex-col items-center justify-center text-center rounded-lg border border-transparent data-[state=checked]:border-primary/50 data-[state=checked]:bg-background data-[state=checked]:text-primary data-[state=checked]:shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          <Card className="border-border shadow-sm overflow-hidden">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-primary" />
                <span>
                  {language === "fil"
                    ? "Hakbang 2: Kumuha ng Larawan ng Dahon"
                    : "Step 2: Capture or Upload Leaf Image"}
                </span>
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  "scan.cameraInstruction",
                  "Align the leaf blade within the frame and capture in good lighting."
                )}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-4 pt-2 space-y-4">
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
                  <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-2xl border border-emerald-500/50 bg-black shadow-inner flex items-center justify-center">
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
                      className="gap-1.5 field-touch-target min-h-[48px]"
                    >
                      <X className="h-4 w-4" />
                      <span>{t("common.cancel", "Cancel")}</span>
                    </Button>

                    <Button
                      type="button"
                      onClick={captureFromVideo}
                      size="lg"
                      className="flex-1 gap-2 bg-primary text-white shadow-md hover:bg-primary/90 field-touch-target min-h-[48px]"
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
                  <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black shadow-inner flex items-center justify-center">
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
                      className="field-touch-target min-h-[48px]"
                    >
                      {language === "fil" ? "Pumili ng Iba" : "Choose Different Photo"}
                    </Button>

                    <Button
                      onClick={executeDiagnosis}
                      disabled={loading}
                      size="default"
                      className="flex-1 gap-2 shadow-md field-touch-target min-h-[48px] bg-primary text-white hover:bg-primary/90 font-bold"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>{t("common.analyzing", "Analyzing leaf...")}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>{language === "fil" ? "Suriin ang Dahon" : "Diagnose Leaf"}</span>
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
                    "rounded-2xl transition-all duration-200",
                    isDragging
                      ? "ring-2 ring-emerald-500 ring-offset-2 bg-emerald-50/50 dark:bg-emerald-950/20"
                      : ""
                  )}
                >
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      type="button"
                      onClick={startCamera}
                      size="lg"
                      className="flex-1 min-h-[112px] field-touch-target flex flex-col items-center justify-center gap-2 rounded-2xl bg-primary text-white shadow-md hover:bg-primary/90"
                    >
                      <Camera className="h-7 w-7" />
                      <span className="font-bold text-sm">
                        {language === "fil" ? "Buksan ang Camera" : "Open Camera Viewfinder"}
                      </span>
                      <span className="text-[11px] font-normal opacity-85">
                        {language === "fil" ? "Kunan nang direkta ang dahon" : "Live optical alignment HUD"}
                      </span>
                    </Button>

                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      variant="outline"
                      size="lg"
                      className={cn(
                        "flex-1 min-h-[112px] field-touch-target flex flex-col items-center justify-center gap-2 rounded-2xl border-dashed border-2 hover:bg-accent transition-colors",
                        isDragging ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30" : ""
                      )}
                    >
                      <Upload className="h-7 w-7 text-muted-foreground" />
                      <span className="font-bold text-sm text-foreground">
                        {t("scan.upload", "Upload from Gallery")}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-normal">
                        {language === "fil" ? "Pumili o i-drag ang larawan" : "Choose file or drag & drop leaf photo"}
                      </span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Cold-Start Progress Notice */}
              {longWait && (
                <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 animate-pulse">
                  <Clock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <span className="font-semibold">
                      {language === "fil" ? "Sinisimulan ang AI model..." : "Waking up diagnostic AI container..."}
                    </span>
                    <p className="mt-0.5 text-[11px] opacity-90">
                      {language === "fil"
                        ? "Ang container ay naglo-load ng PyTorch at DINOv3 weights mula sa standby. Tumatagal ito nang ~20 segundo sa libreng cloud tiers."
                        : "The model container is initializing PyTorch and the DINOv3 weights from standby. This takes ~20 seconds on free cloud tiers."}
                    </p>
                  </div>
                </div>
              )}

              {/* Error Notice with Retry Button */}
              {errorMsg && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-3.5 text-xs text-destructive">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={executeDiagnosis}
                    className="shrink-0 gap-1.5 field-touch-target min-h-[48px]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> {t("common.retry", "Retry Diagnosis")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Photography Guidelines Accordion below viewfinder */}
          <PhotographyGuidelines />
        </div>
      ) : (
        /* Diagnosis Result View */
        <div className="space-y-6">
          {/* Out of Distribution Alert Card */}
          {result.is_ood ? (
            <Card className="border-amber-400 bg-amber-50/70 dark:bg-amber-950/20 shadow-sm">
              <CardHeader className="p-5">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                  <CardTitle className="text-lg">
                    {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                  </CardTitle>
                </div>
                <CardDescription className="text-xs text-amber-900/80 dark:text-amber-200/80 pt-1">
                  {t(
                    "ood.subtitle",
                    "The image does not match target crop foliage or falls below the acceptance threshold."
                  )}{" "}
                  (Cosine similarity: {result.confidence.toFixed(3)})
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-3">
                <div className="rounded-lg bg-card p-4 text-xs text-foreground border border-amber-300 dark:border-amber-700 space-y-2">
                  <p className="font-bold text-amber-800 dark:text-amber-300">
                    {t("ood.checklistTitle", "Recapture Quality Checklist")}:
                  </p>
                  <ul className="space-y-1.5">
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{t("ood.checkSingleLeaf", "Single leaf blade centered within the elliptical reticle")}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{t("ood.checkNoFruit", "Excludes fruits, blossoms, stems, and background soil")}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{t("ood.checkLighting", "Natural outdoor daylight without harsh glare or shadow")}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{t("ood.checkDistance", "Optimal camera distance (15–30 cm) with sharp lesion focus")}</span>
                    </li>
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="p-5 pt-0 flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => setIsOodDialogOpen(true)}
                  variant="outline"
                  className="w-full sm:w-1/2 field-touch-target min-h-[48px]"
                >
                  <Info className="h-4 w-4 mr-1.5" />
                  {language === "fil" ? "Suriin ang Gabay" : "Inspect Recapture Checklist"}
                </Button>
                <Button
                  onClick={resetScan}
                  className="w-full sm:w-1/2 gap-2 bg-amber-600 hover:bg-amber-700 text-white field-touch-target min-h-[48px]"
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
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 p-4 text-xs text-emerald-100 shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="border-emerald-400 text-emerald-300 font-bold uppercase tracking-wider text-[10px] bg-emerald-900/60 shrink-0"
                    >
                      {t("scan.demoBadge", "Demo Specimen")}
                    </Badge>
                    <div>
                      <p className="font-bold text-sm text-white">
                        {t("scan.demoBannerTitle", "Field Leaf Demo Session Loaded")}
                      </p>
                      <p className="text-[11px] text-emerald-300/80">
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
                    className="border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/50 text-xs shrink-0"
                  >
                    {language === "fil" ? "I-reset ang Scan" : "Reset Scan"}
                  </Button>
                </div>
              )}

              {/* Top-3 Differential Candidates & Workstation Split-Plane Architecture (Ticket #28) */}
              {(() => {
                const candidates =
                  result.top_diagnoses && result.top_diagnoses.length > 0
                    ? result.top_diagnoses.slice(0, 3)
                    : [
                        {
                          crop: result.crop,
                          condition: result.condition,
                          vernacular_name: result.vernacular_name,
                          confidence: result.confidence,
                          remediation: result.remediation,
                        },
                      ];

                return (
                  <div className="space-y-6">
                    {/* Mobile Quick Trigger Bar for Bottom Sheet (<lg) */}
                    <div className="lg:hidden flex items-center justify-between gap-3 p-3 bg-secondary/60 border border-border rounded-xl">
                      <div className="flex items-center gap-2">
                        <Badge variant="success" className="text-xs">
                          {result.crop}
                        </Badge>
                        <span className="text-xs font-bold truncate max-w-[140px]">
                          {result.condition}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => setIsMobileSheetOpen(true)}
                        data-testid="open-mobile-sheet-trigger"
                        className="field-touch-target min-h-[48px] gap-1.5 text-xs font-bold shrink-0"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        <span>{t("dock.viewOutcomes", "View Diagnostic Outcomes")}</span>
                      </Button>
                    </div>

                    {/* Dual-Mode Workstation Split-Plane Grid (grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                      {/* Left Workstation Pane (lg:col-span-6): Pinned Foliar Leaf Viewer & Saliency Slider */}
                      <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-4">
                        {imagePreview && (
                          <FoliarSaliencyCurtain
                            imageUrl={imagePreview}
                            condition={result.condition}
                            crop={result.crop}
                            saliencyMatrix={result.saliency_matrix}
                          />
                        )}

                        {/* Workstation Controls below Left Pinned Leaf */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          <Button
                            onClick={resetScan}
                            variant="outline"
                            className="flex-1 gap-2 field-touch-target min-h-[48px]"
                          >
                            <Camera className="h-4 w-4" />
                            <span>{language === "fil" ? "Kumuha ng Isa Pa" : "Scan Another Leaf"}</span>
                          </Button>
                          <Button
                            onClick={() => setIsPrescriptionDialogOpen(true)}
                            className="flex-1 gap-2 bg-primary text-white hover:bg-primary/90 font-bold field-touch-target min-h-[48px]"
                          >
                            <FileCheck2 className="h-4 w-4" />
                            <span>{t("rx.title", "Prescription Card")}</span>
                          </Button>
                        </div>
                      </div>

                      {/* Right Workstation Pane (lg:col-span-6): Telemetry, ArcMargin Meter, Symptom Matrix & Phased IPM */}
                      <div className="lg:col-span-6 space-y-6">
                    {/* ArcMargin Delta Theta Angular Separation Meter (Ticket #27) */}
                    <div data-testid="arcmargin-telemetry-badge">
                      <ArcMarginMeter
                        deltaTheta={result.delta_theta}
                        candidateA={candidates[0]}
                        candidateB={candidates[1]}
                      />
                    </div>

                    {/* Primary Header Summary Card */}
                    <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-sm overflow-hidden">
                      <div className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-emerald-100 dark:border-emerald-900 bg-card">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="success" className="text-xs font-bold">
                              {result.crop}
                            </Badge>
                            {result.verifier_used && (
                              <Badge variant="secondary" className="text-[10px] font-bold">
                                Cloud Verified
                              </Badge>
                            )}
                          </div>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                            {result.condition}
                          </h2>
                          {result.vernacular_name && (
                            <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium italic">
                              Tagalog: {result.vernacular_name}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                          <div className="flex flex-col items-start sm:items-end bg-emerald-100/60 dark:bg-emerald-900/40 rounded-xl px-4 py-2 border border-emerald-200/60 dark:border-emerald-800">
                            <span className="text-[10px] text-emerald-800 dark:text-emerald-300 uppercase font-bold tracking-wider">
                              {t("rx.confidenceScore", "Diagnostic Confidence")}
                            </span>
                            <span className="text-2xl font-black text-emerald-900 dark:text-emerald-100 tabular-nums">
                              {formatPercent(result.confidence)}
                            </span>
                          </div>

                          <Button
                            type="button"
                            onClick={() => setIsPrescriptionDialogOpen(true)}
                            size="default"
                            className="gap-2 bg-primary text-white hover:bg-primary/90 font-bold field-touch-target min-h-[48px] shadow-md"
                          >
                            <FileCheck2 className="h-4 w-4" />
                            <span>{t("rx.title", "Prescription Card")}</span>
                          </Button>
                        </div>
                      </div>
                    </Card>

                    {/* Top-3 Differential Confidence Telemetry Bars (Ticket #27) */}
                    <DifferentialBars
                      candidates={candidates}
                      selectedIndex={activeCandidateIndex}
                      onSelectCandidate={(idx) => setActiveCandidateIndex(idx)}
                    />

                    {/* Botanical Symptom Contrast Matrix (Ticket #27) */}
                    <SymptomContrastMatrix
                      candidates={candidates}
                      primaryCondition={result.condition}
                    />

                    {/* Top-3 Differential Diagnosis Candidates via Accessible Ark UI Tabs */}
                    <TabsRoot
                      value={String(activeCandidateIndex)}
                      onValueChange={(details) => setActiveCandidateIndex(Number(details.value))}
                      className="w-full space-y-4"
                    >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-primary" /> Top-3 Differential Diagnosis Candidates
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {language === "fil"
                            ? "Pindutin ang tab ng kandidato para suriin ang kumpiyansa at remediation."
                            : "Select a candidate tab to inspect calibrated confidence and phased IPM remediation."}
                        </p>
                      </div>

                      <span className="text-[11px] text-muted-foreground font-medium">
                        {candidates.length} {candidates.length === 1 ? "candidate" : "candidates"} evaluated
                      </span>
                    </div>

                    {/* Ark UI Tabs List */}
                    <TabsList className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-1.5 bg-muted/40 rounded-2xl border border-border/80 h-auto">
                      {candidates.map((cand, idx) => {
                        const isPrimary = idx === 0;
                        const percentVal = Math.round(cand.confidence * 100);

                        return (
                          <TabsTrigger
                            key={idx}
                            value={String(idx)}
                            className="flex flex-col items-start text-left p-3.5 h-auto rounded-xl border border-transparent data-[selected]:border-primary data-[selected]:bg-card data-[selected]:shadow-md transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between w-full mb-1">
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border/50">
                                #{idx + 1} {isPrimary ? "Primary" : "Differential"}
                              </span>
                              <span className="text-xs font-black text-foreground tabular-nums">
                                {formatPercent(cand.confidence)}
                              </span>
                            </div>

                            <p className="text-xs font-bold text-foreground leading-snug line-clamp-1 group-data-[selected]:text-primary transition-colors">
                              {cand.condition}
                            </p>
                            {cand.vernacular_name && (
                              <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                                {cand.vernacular_name}
                              </p>
                            )}

                            {/* Animated Ark UI Progress Confidence Meter */}
                            <div className="w-full mt-2.5">
                              <Progress
                                value={percentVal}
                                indicatorColor={isPrimary ? "bg-primary" : "bg-teal-500"}
                                className="h-1.5"
                              />
                            </div>
                          </TabsTrigger>
                        );
                      })}
                    </TabsList>

                    {/* Ark UI Tabs Content with PhasedRemediation */}
                    {candidates.map((cand, idx) => (
                      <TabsContent key={idx} value={String(idx)} className="mt-4 space-y-4">
                        <Card className="border-border shadow-sm">
                          <CardHeader className="p-5 pb-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant={idx === 0 ? "success" : "secondary"}
                                    className="text-[11px] font-bold"
                                  >
                                    #{idx + 1} {idx === 0 ? "Primary Diagnosis" : "Differential Candidate"}
                                  </Badge>
                                  <span className="text-xs font-bold text-foreground tabular-nums">
                                    {formatPercent(cand.confidence)} Confidence
                                  </span>
                                </div>
                                <CardTitle className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight">
                                  {cand.condition}
                                </CardTitle>
                                {cand.vernacular_name && (
                                  <CardDescription className="text-xs text-emerald-800 dark:text-emerald-400 font-medium italic">
                                    Tagalog: {cand.vernacular_name}
                                  </CardDescription>
                                )}
                              </div>

                              <Button
                                type="button"
                                onClick={() => setIsPrescriptionDialogOpen(true)}
                                variant="outline"
                                size="sm"
                                className="gap-2 border-primary/40 text-primary hover:bg-primary/10 font-bold field-touch-target min-h-[48px] shrink-0 self-start sm:self-auto"
                              >
                                <FileCheck2 className="h-4 w-4" />
                                <span>{t("rx.title", "Prescription Card")}</span>
                              </Button>
                            </div>
                          </CardHeader>

                          <CardContent className="p-5 pt-2 space-y-4">
                            <div className="border-t border-border pt-4">
                              <div className="flex items-center gap-2 mb-3">
                                <Leaf className="h-4 w-4 text-primary" />
                                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                                  Philippine Integrated Pest Management (IPM) Protocol
                                </h4>
                              </div>

                              {/* Integrated PhasedRemediation with 3 IPM phases & interactive checkboxes */}
                              <PhasedRemediation
                                remediation={cand.remediation || result.remediation}
                                condition={cand.condition}
                                crop={result.crop}
                              />
                            </div>
                          </CardContent>

                          <CardFooter className="p-5 pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t bg-muted/20">
                            <div className="text-[11px] text-muted-foreground">
                              Guidance aligned with QCU Urban Agriculture & Philippine DA-BAR IPM standards.
                            </div>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <Button
                                onClick={() => setIsPrescriptionDialogOpen(true)}
                                size="sm"
                                className="flex-1 sm:flex-initial gap-2 bg-primary text-white hover:bg-primary/90 font-bold field-touch-target min-h-[48px]"
                              >
                                <FileCheck2 className="h-4 w-4" />
                                <span>{t("rx.title", "Prescription Card")}</span>
                              </Button>
                              <Button
                                onClick={resetScan}
                                variant="outline"
                                size="sm"
                                className="flex-1 sm:flex-initial gap-2 field-touch-target min-h-[48px]"
                              >
                                <Camera className="h-4 w-4" />
                                <span>{language === "fil" ? "Kumuha ng Isa Pa" : "Scan Another Leaf"}</span>
                              </Button>
                            </div>
                          </CardFooter>
                        </Card>
                      </TabsContent>
                    ))}
                  </TabsRoot>
                      </div>
                    </div>

                    {/* Mobile PWA Ark UI Fluid Bottom Sheet for Diagnostic Outcomes (<768px) */}
                    <DialogRoot
                      open={isMobileSheetOpen}
                      onOpenChange={(details) => setIsMobileSheetOpen(details.open)}
                    >
                      <DialogBackdrop />
                      <DialogPositioner variant="bottom-sheet">
                        <DialogContent
                          variant="bottom-sheet"
                          data-testid="mobile-bottom-sheet"
                          className="space-y-6 max-h-[88vh] overflow-y-auto"
                        >
                          {/* Pull handle bar */}
                          <div className="mx-auto w-12 h-1.5 rounded-full bg-muted-foreground/30 mb-2" />
                          <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                              <DialogTitle className="text-lg font-bold">
                                {t("dock.mobileSheetTitle", "Diagnostic Outcomes & IPM Guidance")}
                              </DialogTitle>
                              <DialogDescription className="text-xs text-muted-foreground">
                                {result.crop} &bull; {result.condition} ({formatPercent(result.confidence)})
                              </DialogDescription>
                            </div>
                            <DialogCloseTrigger className="rounded-lg p-1 text-muted-foreground hover:bg-muted">
                              <X className="h-5 w-5" />
                            </DialogCloseTrigger>
                          </div>

                          <div className="space-y-6">
                            <ArcMarginMeter
                              deltaTheta={result.delta_theta}
                              candidateA={candidates[0]}
                              candidateB={candidates[1]}
                            />

                            <DifferentialBars
                              candidates={candidates}
                              selectedIndex={activeCandidateIndex}
                              onSelectCandidate={(idx) => setActiveCandidateIndex(idx)}
                            />

                            <SymptomContrastMatrix
                              candidates={candidates}
                              primaryCondition={result.condition}
                            />

                            <div className="border border-border rounded-xl p-4 bg-muted/20">
                              <PhasedRemediation
                                remediation={candidates[activeCandidateIndex]?.remediation || result.remediation}
                                condition={candidates[activeCandidateIndex]?.condition || result.condition}
                                crop={result.crop}
                              />
                            </div>
                          </div>

                          <div className="pt-3 border-t border-border flex gap-2">
                            <Button
                              onClick={() => {
                                setIsMobileSheetOpen(false);
                                setIsPrescriptionDialogOpen(true);
                              }}
                              className="flex-1 field-touch-target min-h-[48px] gap-2 bg-primary text-white font-bold"
                            >
                              <FileCheck2 className="h-4 w-4" />
                              <span>{t("rx.title", "Prescription Card")}</span>
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setIsMobileSheetOpen(false)}
                              className="field-touch-target min-h-[48px]"
                            >
                              {t("dock.closeSheet", "Close")}
                            </Button>
                          </div>
                        </DialogContent>
                      </DialogPositioner>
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
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent
            data-testid="ood-warning-dialog"
            className="border-amber-400 dark:border-amber-600 bg-card p-6 shadow-2xl max-w-md w-full"
          >
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400 mb-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/15">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                  {t("ood.title", "Unrecognized Foliage / Recapture Advised")}
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {result?.confidence !== undefined
                    ? `Confidence: ${(result.confidence * 100).toFixed(1)}%`
                    : "Low Confidence"}
                </p>
              </div>
            </div>

            <DialogDescription className="text-xs text-muted-foreground mb-4">
              {t(
                "ood.reason",
                "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded."
              )}
            </DialogDescription>

            {/* Structured Recapture Checklist */}
            <div className="rounded-xl bg-secondary/50 p-4 border border-border space-y-2 mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground block">
                {t("ood.checklistTitle", "Recapture Quality Checklist")}
              </span>
              <ul className="space-y-2 text-xs text-foreground/90">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {t(
                      "ood.checkSingleLeaf",
                      "Single leaf blade centered within the elliptical reticle"
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {t(
                      "ood.checkNoFruit",
                      "Excludes fruits, blossoms, stems, and background soil"
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {t(
                      "ood.checkLighting",
                      "Natural outdoor daylight without harsh glare or shadow"
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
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
                className="w-full sm:w-1/2 field-touch-target min-h-[48px]"
              >
                {t("ood.closeDialog", "Dismiss & Review")}
              </Button>
              <Button
                type="button"
                onClick={resetScan}
                className="w-full sm:w-1/2 gap-2 bg-primary text-white hover:bg-primary/90 field-touch-target min-h-[48px] font-bold"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{t("ood.recapture", "Retake Photo")}</span>
              </Button>
            </div>

            <DialogCloseTrigger />
          </DialogContent>
        </DialogPositioner>
      </DialogRoot>

      {/* Official CropLens Foliar Diagnostic Prescription Card Modal (Ticket #20) */}
      {result && !result.is_ood && (
        <PrescriptionCardDialog
          open={isPrescriptionDialogOpen}
          onOpenChange={(details) => setIsPrescriptionDialogOpen(details.open)}
          scanId={result.scan_id}
          timestamp={new Date()}
          crop={result.crop}
          condition={currentCandidate?.condition || result.condition}
          imageUrl={imagePreview || result.image_url}
          candidates={
            result.top_diagnoses && result.top_diagnoses.length > 0
              ? result.top_diagnoses.slice(0, 3)
              : [
                  {
                    crop: result.crop,
                    condition: result.condition,
                    vernacular_name: result.vernacular_name,
                    confidence: result.confidence,
                    remediation: result.remediation,
                  },
                ]
          }
          remediation={currentCandidate?.remediation || result.remediation}
          verifierUsed={result.verifier_used}
          verifierRationale={result.diagnostic_rationale}
        />
      )}
    </div>
  );
}
