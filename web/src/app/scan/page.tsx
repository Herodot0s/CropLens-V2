"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import { PhasedRemediation } from "@/components/phased-remediation";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import { LeafSpecimenPreview } from "@/components/leaf-specimen-preview";
import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { Camera, Sparkles } from "lucide-react";
import {
  FIELD_DEMO_SAMPLES,
  getDemoSampleById,
  generateFoliarSaliencyGrid,
} from "@/lib/demo-samples";
import {
  CropSelectorCard,
  CropChoice,
  ViewfinderConsole,
  DiagnosisWorkstation,
  DifferentialList,
  SymptomMatrixSection,
  OodWarningDialog,
  OodAlertCard,
  MobileOutcomesSheet,
  DiagnosisResultData,
} from "./_components";

export type { CropChoice };
export type DiagnosisResult = DiagnosisResultData;

export default function ScanPage() {
  const { t } = useLanguage();
  const [selectedCrop, setSelectedCrop] = useState<CropChoice>("auto");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [longWait, setLongWait] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backendErrorCode, setBackendErrorCode] = useState<"BACKEND_UNAVAILABLE" | "BACKEND_TIMEOUT" | null>(null);
  const [result, setResult] = useState<DiagnosisResultData | null>(null);
  const [isOodDialogOpen, setIsOodDialogOpen] = useState(false);
  const [isPrescriptionDialogOpen, setIsPrescriptionDialogOpen] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  const [autoTriggerCamera, setAutoTriggerCamera] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const cropQuery = searchParams.get("crop");
      if (cropQuery) {
        sessionStorage.removeItem("croplens_demo_session");
        const cropVal = cropQuery.toLowerCase();
        if (["tomato", "eggplant", "okra"].includes(cropVal)) setSelectedCrop(cropVal as CropChoice);
      }
      const demoRaw = sessionStorage.getItem("croplens_demo_session");
      if (demoRaw) {
        const parsed = JSON.parse(demoRaw);
        if (parsed?.crop && parsed?.condition) {
          setResult(parsed);
          if (parsed.image_url) setImagePreview(parsed.image_url);
          const cropVal = String(parsed.crop).toLowerCase();
          if (["tomato", "eggplant", "okra"].includes(cropVal)) setSelectedCrop(cropVal as CropChoice);
          return;
        }
      }
      const demoId = searchParams.get("demo");
      if (demoId) {
        const localSpecimen = getDemoSampleById(demoId);
        if (localSpecimen) {
          const sampleData: DiagnosisResultData = {
            crop: localSpecimen.crop,
            condition: localSpecimen.condition,
            vernacular_name: localSpecimen.vernacular_name,
            confidence: localSpecimen.confidence,
            is_ood: localSpecimen.is_ood,
            remediation: localSpecimen.remediation,
            top_diagnoses: localSpecimen.top_diagnoses,
            verifier_used: localSpecimen.verifier_used,
            verification_status: localSpecimen.verification_status,
            diagnostic_rationale: localSpecimen.diagnostic_rationale,
            image_url: localSpecimen.image_url,
            delta_theta: localSpecimen.delta_theta,
            symptoms: localSpecimen.symptoms,
            sample_id: localSpecimen.id,
            demo_mode: true,
            saliency_matrix: localSpecimen.saliency_matrix || generateFoliarSaliencyGrid(localSpecimen.condition, 32),
          };
          sessionStorage.setItem("croplens_demo_session", JSON.stringify(sampleData));
          setResult(sampleData);
          if (localSpecimen.image_url) setImagePreview(localSpecimen.image_url);
          const cropVal = String(localSpecimen.crop).toLowerCase();
          if (["tomato", "eggplant", "okra"].includes(cropVal)) setSelectedCrop(cropVal as CropChoice);
        } else {
          fetch(`/samples/${demoId}.json`).then((r) => (r.ok ? r.json() : null)).then((data) => {
            if (data?.crop && data?.condition) {
              setResult(data);
              if (data.image_url) setImagePreview(data.image_url);
              const cropVal = String(data.crop).toLowerCase();
              if (["tomato", "eggplant", "okra"].includes(cropVal)) setSelectedCrop(cropVal as CropChoice);
            }
          }).catch(() => {});
        }
      }
      const stagedRaw = sessionStorage.getItem("croplens_staged_image");
      if (stagedRaw) {
        sessionStorage.removeItem("croplens_staged_image");
        setImagePreview(stagedRaw);
        fetch(stagedRaw).then((res) => res.blob()).then((blob) => {
          setImageFile(new File([blob], "staged-leaf.jpg", { type: blob.type || "image/jpeg" }));
        }).catch(() => {});
      }
      if (searchParams.get("trigger") === "camera") setAutoTriggerCamera(true);
    } catch (err) {
      console.warn("Unable to load demo or staged session:", err);
    }
  }, []);

  const compressImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = document.createElement("img");
      const reader = new FileReader();
      reader.onload = (e) => { img.src = e.target?.result as string; };
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
          else { width = Math.round((width * maxDim) / height); height = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(file); return; }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", 0.85);
      };
      img.onerror = () => reject(new Error("Failed to load image for compression"));
      reader.readAsDataURL(file);
    });
  };

  const executeDiagnosis = async () => {
    if (!imageFile) return;
    setLoading(true); setLongWait(false); setErrorMsg(null); setBackendErrorCode(null);
    const timer = setTimeout(() => setLongWait(true), 6000);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      clearTimeout(timer);
      toaster.create({
        title: "Internet Connection Required",
        description: "CropLens V2 requires an active internet connection to run foliar diagnosis. Please connect to the internet and try again.",
        type: "error",
      });
      setErrorMsg("Internet connection required. CropLens V2 requires active internet connectivity to perform foliar diagnosis.");
      setLoading(false); setLongWait(false);
      return;
    }
    try {
      const compressedBlob = await compressImage(imageFile);
      const formData = new FormData();
      formData.append("file", compressedBlob, "leaf-capture.jpg");
      if (selectedCrop !== "auto") formData.append("crop", selectedCrop);
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const response = await fetch("/api/scan", { method: "POST", headers, body: formData });
      clearTimeout(timer);
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const rawCode = errData?.code;
        const code: "BACKEND_UNAVAILABLE" | "BACKEND_TIMEOUT" | null =
          rawCode === "BACKEND_UNAVAILABLE" || rawCode === "BACKEND_TIMEOUT"
            ? rawCode
            : response.status === 504
            ? "BACKEND_TIMEOUT"
            : response.status === 503
            ? "BACKEND_UNAVAILABLE"
            : null;

        if (code) {
          setBackendErrorCode(code);
          const isTimeout = code === "BACKEND_TIMEOUT";
          toaster.create({
            title: isTimeout
              ? t("error.backendTimeoutTitle", "Diagnostic Engine Cold-Starting")
              : t("error.backendUnavailableTitle", "Diagnostic Engine Offline / Unreachable"),
            description: isTimeout
              ? t(
                  "error.backendTimeoutDesc",
                  "The diagnostic backend timed out while starting up. Test with a verified demo specimen instead."
                )
              : t(
                  "error.backendUnavailableDesc",
                  "The inference backend is currently offline or warming up. Test with a verified demo specimen instead."
                ),
            type: "warning",
          });
          setErrorMsg(
            errData.error ||
              (isTimeout
                ? "Diagnostic backend timed out while starting up. Please retry or test with a sample leaf."
                : "Diagnostic backend is currently offline or unreachable. Please verify status or test with a sample leaf.")
          );
          return;
        }

        throw new Error(errData.error || `Server responded with status ${response.status}`);
      }
      const data: DiagnosisResultData = await response.json();
      setResult(data);
      if (data.is_ood) setIsOodDialogOpen(true);
    } catch (err: any) {
      clearTimeout(timer);
      const isNet = (typeof navigator !== "undefined" && !navigator.onLine) || err?.name === "TypeError";
      if (isNet) {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          toaster.create({
            title: "Network Connection Error",
            description: "Unable to reach the diagnostic server. Please check your internet connection and try again.",
            type: "error",
          });
          setErrorMsg("Network connection error. Please verify your internet connection and try again.");
        } else {
          setBackendErrorCode("BACKEND_UNAVAILABLE");
          toaster.create({
            title: t("error.backendUnavailableTitle", "Diagnostic Engine Offline / Unreachable"),
            description: t(
              "error.backendUnavailableDesc",
              "The inference backend is currently offline or warming up. Test with a verified demo specimen instead."
            ),
            type: "warning",
          });
          setErrorMsg("Diagnostic backend is currently offline or unreachable. Please verify status or test with a sample leaf.");
        }
      } else {
        setErrorMsg(err.message || "Failed to analyze leaf. Check your connection and retry.");
      }
    } finally {
      setLoading(false); setLongWait(false);
    }
  };

  const handleLoadDemoFallback = () => {
    const voucher = FIELD_DEMO_SAMPLES[0];
    if (!voucher) return;
    const sampleData: DiagnosisResultData = {
      crop: voucher.crop,
      condition: voucher.condition,
      vernacular_name: voucher.vernacular_name,
      confidence: voucher.confidence,
      is_ood: voucher.is_ood,
      remediation: voucher.remediation,
      top_diagnoses: voucher.top_diagnoses,
      verifier_used: voucher.verifier_used,
      verification_status: voucher.verification_status,
      diagnostic_rationale: voucher.diagnostic_rationale,
      image_url: voucher.image_url,
      delta_theta: voucher.delta_theta,
      symptoms: voucher.symptoms,
      sample_id: voucher.id,
      demo_mode: true,
      saliency_matrix: voucher.saliency_matrix || generateFoliarSaliencyGrid(voucher.condition, 32),
    };

    try {
      sessionStorage.setItem("croplens_demo_session", JSON.stringify(sampleData));
    } catch (e) {
      console.warn("Unable to write demo session to sessionStorage:", e);
    }

    setResult(sampleData);
    setImagePreview(voucher.image_url);
    setImageFile(null);
    setErrorMsg(null);
    setBackendErrorCode(null);
    setLoading(false);
    setLongWait(false);
    const cropVal = String(voucher.crop).toLowerCase();
    if (["tomato", "eggplant", "okra"].includes(cropVal)) {
      setSelectedCrop(cropVal as CropChoice);
    }
  };

  const resetScan = () => {
    setImageFile(null); setImagePreview(null); setResult(null); setErrorMsg(null);
    setBackendErrorCode(null);
    setIsOodDialogOpen(false); setIsPrescriptionDialogOpen(false); setIsMobileSheetOpen(false);

    try { sessionStorage.removeItem("croplens_demo_session"); } catch {}
  };

  const candidates = result ? (result.top_diagnoses || result.topDiagnoses || [
    { crop: result.crop, condition: result.condition, vernacular_name: result.vernacular_name, confidence: result.confidence, remediation: result.remediation },
  ]) : [];

  const differentialCandidates = candidates.filter((c) => result && c.condition.toLowerCase() !== result.condition.toLowerCase());  return (
    <div className="min-h-screen bg-canvas-soft text-ink">
      <div className={cn("container py-8 sm:py-10 mx-auto px-4 sm:px-6", !result ? "max-w-4xl" : "max-w-6xl lg:max-w-7xl")}>
        <header className="mb-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-ink/70">
              <span className="font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold">
                QCU Urban Agriculture &bull; Foliar Diagnostic Workstation
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-[11px] font-mono border border-hairline bg-canvas text-ink/80 shadow-none">
              <span className={cn("h-1.5 w-1.5 rounded-full", result ? "bg-[#15803d]" : "bg-accent-gold")} />
              <span>{result ? "Inspection Complete" : "DINOv3 Engine Ready"}</span>
            </span>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-ink font-serif leading-[1.15]">
              {t("scan.title", "Foliar Leaf Scanner")}
            </h1>
            <div className="w-10 h-1 bg-accent-gold rounded-none" />
          </div>
          <p className="text-sm sm:text-base text-ink/75 font-sans leading-relaxed max-w-2xl">
            {t("scan.subtitle", "Diagnose foliar diseases and pest damage in campus crops with calibrated confidence and actionable Philippine IPM remediation.")}
          </p>
        </header>

        {!result ? (
          <div id="capture-triage" className="space-y-6">
            <CropSelectorCard selectedCrop={selectedCrop} onCropChange={setSelectedCrop} />
            <ViewfinderConsole
              selectedCrop={selectedCrop}
              imagePreview={imagePreview}
              loading={loading}
              longWait={longWait}
              errorMsg={errorMsg}
              backendErrorCode={backendErrorCode}
              onLoadDemoFallback={handleLoadDemoFallback}
              onLoadDemoSpecimen={handleLoadDemoFallback}
              onImageCaptured={(file, preview) => {
                setImageFile(file);
                setImagePreview(preview);
                setResult(null);
                setErrorMsg(null);
                setBackendErrorCode(null);
              }}
              onClearImage={() => {
                setImageFile(null);
                setImagePreview(null);
                setErrorMsg(null);
                setBackendErrorCode(null);
              }}
              onDiagnose={executeDiagnosis}
              autoTriggerCamera={autoTriggerCamera}
            />
          </div>
        ) : (
          <div className="space-y-6">
            {result.demo_mode && (
              <div data-testid="demo-session-banner" className="demo-session-banner flex items-center justify-between gap-3 p-4 bg-[#2a2e2a] text-white border border-hairline rounded-md shadow-none">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-accent-gold-soft shrink-0" />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider font-mono text-accent-gold-soft block">{t("scan.demoBadge", "Demo Mode & Telemetry Active")}</span>
                    <span className="text-xs opacity-90">Pre-computed neural activations and ArcMargin embeddings loaded.</span>
                  </div>
                </div>
                {result.delta_theta && (
                  <div data-testid="arcmargin-telemetry-badge" className="text-xs font-mono bg-black/30 px-2.5 py-1 rounded-xs border border-white/20">
                    Δθ {result.delta_theta.degrees.toFixed(1)}°
                  </div>
                )}
              </div>
            )}

            {result.is_ood ? (
              <OodAlertCard onOpenChecklist={() => setIsOodDialogOpen(true)} onRetake={resetScan} />
            ) : (
              <div className="space-y-6">
                <div
                  data-testid="workstation-action-bar"
                  className="workstation-action-bar p-3 sm:p-4 bg-canvas border border-hairline rounded-md shadow-none flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-ink/60 px-1">
                      Jump to:
                    </span>
                    <a
                      href="#foliar-triage"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById("foliar-triage")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint text-xs font-medium text-ink transition-colors field-touch-target min-h-[36px]"
                    >
                      Primary Diagnosis
                    </a>
                    <a
                      href="#differential-diagnosis"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById("differential-diagnosis")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint text-xs font-medium text-ink transition-colors field-touch-target min-h-[36px]"
                    >
                      Differential
                    </a>
                    <a
                      href="#ipm-remediation"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById("ipm-remediation")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint text-xs font-medium text-ink transition-colors field-touch-target min-h-[36px]"
                    >
                      IPM Remediation
                    </a>
                  </div>
                  <Button
                    type="button"
                    onClick={resetScan}
                    variant="outline"
                    className="field-touch-target min-h-[48px] gap-2 rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Scan Another Leaf</span>
                  </Button>
                </div>

                <MobileOutcomesSheet
                  open={isMobileSheetOpen}
                  onOpenChange={setIsMobileSheetOpen}
                  result={result}
                  candidates={candidates}
                  onOpenPrescription={() => setIsPrescriptionDialogOpen(true)}
                  onResetScan={resetScan}
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
                    {imagePreview && <LeafSpecimenPreview imageUrl={imagePreview} condition={result.condition} crop={result.crop} />}
                  </div>

                  <div className="lg:col-span-6 space-y-6">
                    <DiagnosisWorkstation result={result} onOpenPrescription={() => setIsPrescriptionDialogOpen(true)} />
                    <DifferentialList candidates={differentialCandidates} crop={result.crop} deltaTheta={result.delta_theta} />
                    <SymptomMatrixSection candidates={candidates} primaryCondition={result.condition} crop={result.crop} />
                    <div id="ipm-remediation" className="border border-hairline rounded-md p-6 bg-canvas shadow-none">
                      <PhasedRemediation remediation={result.remediation} condition={result.condition} crop={result.crop} />
                    </div>
                  </div>
                </div>

                <div id="field-guide" className="p-6 bg-canvas-soft border border-hairline rounded-md shadow-none flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h3 className="text-sm font-bold text-ink font-serif">Field Inspection Completed</h3>
                    <p className="text-xs text-ink/70">Review the verified Linnaean taxonomy, differential candidates, and IPM remediation directives.</p>
                  </div>
                  <Button onClick={resetScan} variant="outline" className="field-touch-target min-h-[48px] gap-2 rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none">
                    <Camera className="h-4 w-4" />
                    <span>Scan Another Leaf</span>
                  </Button>
                </div>
              </div>
            )}

            <OodWarningDialog open={isOodDialogOpen} onOpenChange={setIsOodDialogOpen} confidence={result.confidence} onRetake={resetScan} />
            <PrescriptionCardDialog
              open={isPrescriptionDialogOpen} onOpenChange={(details) => setIsPrescriptionDialogOpen(details.open)}
              scanId={result.scan_id} timestamp={new Date()} crop={result.crop} condition={result.condition}
              imageUrl={imagePreview || result.image_url} candidates={candidates} remediation={result.remediation}
              verifierUsed={result.verifier_used} verifierRationale={result.diagnostic_rationale}
            />
          </div>
        )}
      </div>
    </div>
  );
}
