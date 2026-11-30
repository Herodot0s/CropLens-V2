"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import { PhasedRemediation } from "@/components/phased-remediation";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { AdvisorySourcesSection } from "@/components/advisory-sources-section";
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
  OodWarningDialog,
  OodAlertCard,
  DiagnosisResultData,
} from "./_components";
import { resolveActiveAdvisory } from "@/lib/advisory";
import { toCropChoice } from "@/lib/taxonomy";

export type { CropChoice };
export type DiagnosisResult = DiagnosisResultData;

interface ScanPageInputProps {
  initialResult?: DiagnosisResultData | null;
  initialIsAuthenticated?: boolean;
  initialImagePreview?: string | null;
}

export default function ScanPage(props: any = {}) {
  const {
    initialResult = null,
    initialIsAuthenticated = false,
    initialImagePreview = null,
  } = (props ?? {}) as ScanPageInputProps;
  const { t, tDiagnostic, diagnosticLanguage } = useLanguage();
  const [selectedCrop, setSelectedCrop] = useState<CropChoice | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(
    initialImagePreview ?? initialResult?.image_url ?? null
  );
  const [loading, setLoading] = useState(false);
  const [isAdvisoryLoading, setIsAdvisoryLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initialIsAuthenticated);
  const [longWait, setLongWait] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backendErrorCode, setBackendErrorCode] = useState<"BACKEND_UNAVAILABLE" | "BACKEND_TIMEOUT" | null>(null);
  const [backendHealthStatus, setBackendHealthStatus] = useState<"online" | "offline">("online");
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [result, setResult] = useState<DiagnosisResultData | null>(initialResult);
  const [isOodDialogOpen, setIsOodDialogOpen] = useState(false);
  const [isPrescriptionDialogOpen, setIsPrescriptionDialogOpen] = useState(false);

  const [autoTriggerCamera, setAutoTriggerCamera] = useState(false);
  const mountedRef = useRef(true);
  const scanRequestIdRef = useRef(0);
  const advisoryRequestIdRef = useRef(0);
  const advisoryAbortControllerRef = useRef<AbortController | null>(null);

  const cancelPendingAdvisory = useCallback(() => {
    advisoryRequestIdRef.current += 1;
    if (advisoryAbortControllerRef.current) {
      advisoryAbortControllerRef.current.abort();
      advisoryAbortControllerRef.current = null;
    }
    if (mountedRef.current) {
      setIsAdvisoryLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      scanRequestIdRef.current += 1;
      advisoryRequestIdRef.current += 1;
      if (advisoryAbortControllerRef.current) {
        advisoryAbortControllerRef.current.abort();
        advisoryAbortControllerRef.current = null;
      }
    };
  }, []);

  const checkBackendHealth = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      if (mountedRef.current) setBackendHealthStatus("offline");
      return;
    }
    if (mountedRef.current) setCheckingHealth(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!mountedRef.current) return;
      if (!res.ok) {
        setBackendHealthStatus("offline");
        return;
      }
      const json = await res.json().catch(() => null);
      if (!mountedRef.current) return;
      if (!json || json.status === "offline" || json.ok === false) {
        setBackendHealthStatus("offline");
      } else {
        setBackendHealthStatus("online");
      }
    } catch {
      if (mountedRef.current && (typeof navigator === "undefined" || navigator.onLine)) {
        setBackendHealthStatus("offline");
      }
    } finally {
      if (mountedRef.current) setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void checkBackendHealth();
  }, [checkBackendHealth]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session?.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const cropQuery = searchParams.get("crop");
      if (cropQuery) {
        sessionStorage.removeItem("croplens_demo_session");
        const parsedCrop = toCropChoice(cropQuery);
        if (parsedCrop) setSelectedCrop(parsedCrop);
      }
      const demoRaw = sessionStorage.getItem("croplens_demo_session");
      if (demoRaw) {
        const parsed = JSON.parse(demoRaw);
        if (parsed?.crop && parsed?.condition) {
          setResult(parsed);
          if (parsed.image_url) setImagePreview(parsed.image_url);
          const parsedCrop = toCropChoice(parsed.crop);
          if (parsedCrop) setSelectedCrop(parsedCrop);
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
            symptoms: localSpecimen.symptoms,
            sample_id: localSpecimen.id,
            demo_mode: true,
            advisory_source: localSpecimen.advisory_source || "specimen",
            specimen_advisory: localSpecimen.specimen_advisory ?? null,
            standard_advisory: localSpecimen.standard_advisory ?? null,
            saliency_matrix: localSpecimen.saliency_matrix || generateFoliarSaliencyGrid(localSpecimen.condition, 32),
          };
          sessionStorage.setItem("croplens_demo_session", JSON.stringify(sampleData));
          setResult(sampleData);
          if (localSpecimen.image_url) setImagePreview(localSpecimen.image_url);
          const parsedCrop = toCropChoice(localSpecimen.crop);
          if (parsedCrop) setSelectedCrop(parsedCrop);
        } else {
          fetch(`/samples/${demoId}.json`).then((r) => (r.ok ? r.json() : null)).then((data) => {
            if (data?.crop && data?.condition) {
              setResult(data);
              if (data.image_url) setImagePreview(data.image_url);
              const parsedCrop = toCropChoice(data.crop);
              if (parsedCrop) setSelectedCrop(parsedCrop);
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
      if (!cropQuery && !demoId) {
        const storedCrop = toCropChoice(sessionStorage.getItem("croplens_selected_crop"));
        if (storedCrop) {
          setSelectedCrop(storedCrop);
        }
      }
      if (searchParams.get("trigger") === "camera" && !stagedRaw && !demoId) {
        setAutoTriggerCamera(true);
      }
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

  const executeDiagnosis = async (cropOverride?: CropChoice) => {
    const effectiveCrop = toCropChoice(cropOverride) ?? toCropChoice(selectedCrop);
    let activeFile = imageFile;
    if (!activeFile && imagePreview) {
      try {
        const res = await fetch(imagePreview);
        const blob = await res.blob();
        activeFile = new File([blob], "staged-leaf.jpg", { type: blob.type || "image/jpeg" });
        setImageFile(activeFile);
      } catch (e) {
        console.warn("Failed to fetch imageFile from imagePreview:", e);
      }
    }
    if (!activeFile || !effectiveCrop) return;
    cancelPendingAdvisory();
    const scanRequestToken = ++scanRequestIdRef.current;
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
      const compressedBlob = await compressImage(activeFile);
      const formData = new FormData();
      formData.append("file", compressedBlob, "leaf-capture.jpg");
      // Mandatory target crop context; supports one-tap switch override
      formData.append("crop", effectiveCrop);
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
          if (code === "BACKEND_UNAVAILABLE") {
            setBackendHealthStatus("offline");
          }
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
      if (!mountedRef.current || scanRequestIdRef.current !== scanRequestToken) {
        return;
      }
      setBackendHealthStatus("online");
      setResult(data);
      if (data.is_ood) setIsOodDialogOpen(true);

      if (data.advisory_source === "pending" && data.scan_id) {
        const advToken = ++advisoryRequestIdRef.current;
        const controller = new AbortController();
        advisoryAbortControllerRef.current = controller;
        setIsAdvisoryLoading(true);
        (async () => {
          const isCancelled = () =>
            !mountedRef.current ||
            advisoryRequestIdRef.current !== advToken ||
            controller.signal.aborted;
          try {
            const { data: { session: advSession } } = await supabase.auth.getSession();
            if (isCancelled()) {
              return;
            }
            const advHeaders: Record<string, string> = advSession?.access_token
              ? { Authorization: `Bearer ${advSession.access_token}` }
              : {};
            const advRes = await fetch(`/api/scan/${data.scan_id}/advisory`, {
              method: "POST",
              headers: advHeaders,
              signal: controller.signal,
            });
            if (isCancelled()) {
              return;
            }
            if (advRes.ok) {
              const advData = await advRes.json();
              if (isCancelled()) {
                return;
              }
              setResult((prev) => {
                if (!prev || prev.scan_id !== data.scan_id) return prev;
                return {
                  ...prev,
                  advisory_source: advData.advisory_source,
                  specimen_advisory: advData.specimen_advisory ?? null,
                  standard_advisory: advData.standard_advisory ?? prev.standard_advisory,
                  verifier_dissent: advData.verifier_dissent ?? prev.verifier_dissent,
                  validator_removed_count: advData.validator_removed_count ?? prev.validator_removed_count,
                };
              });
            } else {
              setResult((prev) =>
                prev && prev.scan_id === data.scan_id
                  ? { ...prev, advisory_source: "standard" }
                  : prev
              );
            }
          } catch (advErr: any) {
            if (advErr?.name === "AbortError" || isCancelled()) {
              return;
            }
            console.warn("Async advisory fetch error:", advErr);
            setResult((prev) =>
              prev && prev.scan_id === data.scan_id
                ? { ...prev, advisory_source: "standard" }
                : prev
            );
          } finally {
            if (advisoryAbortControllerRef.current === controller) {
              advisoryAbortControllerRef.current = null;
            }
            if (mountedRef.current && advisoryRequestIdRef.current === advToken) {
              setIsAdvisoryLoading(false);
            }
          }
        })();
      }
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
      if (mountedRef.current && scanRequestIdRef.current === scanRequestToken) {
        setLoading(false); setLongWait(false);
      }
    }
  };

  const handleLoadDemoFallback = () => {
    scanRequestIdRef.current += 1;
    cancelPendingAdvisory();
    setAutoTriggerCamera(false);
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
      symptoms: voucher.symptoms,
      sample_id: voucher.id,
      demo_mode: true,
      advisory_source: voucher.advisory_source || "specimen",
      specimen_advisory: voucher.specimen_advisory ?? null,
      standard_advisory: voucher.standard_advisory ?? null,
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
    const parsedCrop = toCropChoice(voucher.crop);
    if (parsedCrop) {
      setSelectedCrop(parsedCrop);
    }
  };

  const resetScan = () => {
    scanRequestIdRef.current += 1;
    cancelPendingAdvisory();
    setSelectedCrop(null);
    setAutoTriggerCamera(false);
    setImageFile(null); setImagePreview(null); setResult(null); setErrorMsg(null);
    setBackendErrorCode(null);
    setIsOodDialogOpen(false); setIsPrescriptionDialogOpen(false);

    try {
      sessionStorage.removeItem("croplens_demo_session");
      sessionStorage.removeItem("croplens_staged_image");
      sessionStorage.removeItem("croplens_selected_crop");
    } catch {}
  };

  const handleCropChange = (crop: CropChoice) => {
    setSelectedCrop(crop);
    if (imageFile || imagePreview) {
      void executeDiagnosis(crop);
    }
  };

  const handleSwitchAndDiagnose = async (targetCrop?: string) => {
    const newCrop = toCropChoice(targetCrop) ?? toCropChoice(result?.detected_crop);
    if (newCrop) {
      setSelectedCrop(newCrop);
      setIsOodDialogOpen(false);
      await executeDiagnosis(newCrop);
    }
  };

  const isMismatch = Boolean(result?.crop_mismatch || result?.verification_status === "crop_mismatch");

  const candidates = result ? (result.top_diagnoses || result.topDiagnoses || [
    { crop: result.crop, condition: result.condition, vernacular_name: result.vernacular_name, confidence: result.confidence, remediation: result.remediation },
  ]) : [];

  const advisory = resolveActiveAdvisory(
    result ? { ...result, isAdvisoryLoading } : null,
    diagnosticLanguage
  );

  return (
    <div className="min-h-screen bg-canvas-soft text-ink">
      <div className={cn("container py-5 pb-24 sm:py-10 mx-auto px-4 sm:px-6", !result ? "max-w-4xl" : "max-w-6xl lg:max-w-7xl")}>
        <header className={cn("space-y-2.5 sm:space-y-3", !result ? "mb-5 sm:mb-8" : "mb-6 sm:mb-8")}>
          <div className="flex items-center gap-2 text-ink/70">
            <Camera className="h-3.5 w-3.5 text-ink/60 shrink-0" />
            <span className="font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold">
              QCU Urban Agriculture
            </span>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-ink font-serif leading-[1.15]">
              {t("scan.title", "Scan a Leaf")}
            </h1>
            <div className="w-10 h-1 bg-accent-gold rounded-none" />
          </div>
          <p className="text-sm sm:text-base text-ink/75 font-sans leading-relaxed max-w-2xl">
            {t("scan.subtitle", "Check tomato, eggplant, and okra leaves for diseases or pests and get practical 3-step IPM care.")}
          </p>
          <div
            data-testid="gemini-disclosure"
            data-disclosure-audience={isAuthenticated ? "authenticated" : "guest"}
            className="flex items-center gap-2 p-2.5 rounded-xs border border-hairline bg-canvas text-xs text-ink/75 shadow-none"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-gold shrink-0" />
            <span>
              {isAuthenticated
                ? t(
                    "scan.geminiDisclosureSignedIn",
                    "Leaf photos are checked by Google Gemini for image integrity, verification, and your Specimen Advisory."
                  )
                : t(
                    "scan.geminiDisclosureGuest",
                    "Leaf photos are checked by Google Gemini for image integrity and species verification."
                  )}
            </span>
          </div>
        </header>

        {!result ? (
          <div
            id="capture-triage"
            className="rounded-md border border-hairline bg-canvas p-4 sm:p-6 shadow-none space-y-4"
          >
            <CropSelectorCard
              selectedCrop={selectedCrop}
              onCropChange={handleCropChange}
              disabled={loading}
              hasStagedImage={Boolean(imageFile || imagePreview)}
              embedded
            />
            <div className="border-t border-hairline pt-4">
              <ViewfinderConsole
                embedded
                selectedCrop={selectedCrop}
                imagePreview={imagePreview}
                loading={loading}
                longWait={longWait}
                errorMsg={errorMsg}
                backendErrorCode={backendErrorCode}
                isBackendOffline={backendHealthStatus === "offline"}
                checkingHealth={checkingHealth}
                onCheckBackendHealth={checkBackendHealth}
                onLoadDemoFallback={handleLoadDemoFallback}
                onLoadDemoSpecimen={handleLoadDemoFallback}
                onImageCaptured={(file, preview) => {
                  scanRequestIdRef.current += 1;
                  cancelPendingAdvisory();
                  setAutoTriggerCamera(false);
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
                onDiagnose={() => executeDiagnosis()}
                autoTriggerCamera={autoTriggerCamera}
                onCameraTriggered={() => setAutoTriggerCamera(false)}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {result.demo_mode && (
              <div
                data-testid="demo-session-banner"
                className="demo-session-banner flex items-center gap-2 px-4 py-2.5 bg-action-charcoal text-on-primary border border-hairline rounded-md shadow-none"
              >
                <Sparkles className="h-4 w-4 text-accent-gold-soft shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-accent-gold-soft">
                  {tDiagnostic("rx.demoSpecimen", "Demo specimen")}
                </span>
              </div>
            )}

            {result.is_ood ? (
              <OodAlertCard
                isMismatch={isMismatch}
                selectedCrop={result.crop || selectedCrop}
                detectedCrop={result.detected_crop}
                confidence={result.confidence}
                rejectionReason={result.rejection_reason ?? null}
                diagnosticRationale={result.diagnostic_rationale ?? null}
                onSwitchAndDiagnose={() => handleSwitchAndDiagnose()}
                onOpenChecklist={() => setIsOodDialogOpen(true)}
                onRetake={resetScan}
              />
            ) : (
              <div className="space-y-6">
                {!isAuthenticated && (
                  <div
                    data-testid="guest-signin-hint"
                    className="guest-signin-hint p-4 rounded-xs border border-accent-gold/40 bg-accent-gold/10 text-xs text-ink flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-none"
                  >
                    <p className="text-ink/85 leading-relaxed">
                      {tDiagnostic(
                        "rx.guestHintBody",
                        "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf."
                      )}
                    </p>
                    <Link
                      href="/auth/login"
                      className="inline-flex items-center justify-center px-3 py-1.5 rounded-xs bg-action-charcoal hover:bg-action-charcoal-pressed text-on-primary text-xs font-bold shrink-0 field-touch-target min-h-[48px]"
                    >
                      {tDiagnostic("rx.guestSignInCta", "Sign in")}
                    </Link>
                  </div>
                )}

                <div className="flex items-center justify-end">
                  <Button
                    type="button"
                    onClick={resetScan}
                    variant="outline"
                    data-testid="scan-another-leaf-btn"
                    className="field-touch-target min-h-[48px] gap-2 rounded-xs border-hairline bg-canvas text-ink hover:bg-canvas-soft shadow-none"
                  >
                    <Camera className="h-4 w-4" />
                    <span>{tDiagnostic("rx.scanAnotherLeaf", "Scan Another Leaf")}</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
                    {imagePreview && <LeafSpecimenPreview imageUrl={imagePreview} condition={result.condition} crop={result.crop} />}
                  </div>

                  <div className="lg:col-span-6 space-y-6">
                    <DiagnosisWorkstation
                      result={result}
                      advisory={advisory}
                      onOpenPrescription={() => setIsPrescriptionDialogOpen(true)}
                      isAdvisoryLoading={isAdvisoryLoading}
                      onSwitchAndDiagnose={() => handleSwitchAndDiagnose()}
                      onRetake={resetScan}
                    />

                    {isAdvisoryLoading || result.advisory_source === "pending" ? (
                      <div
                        data-testid="advisory-loading-skeleton"
                        className="advisory-loading-skeleton border border-hairline rounded-md p-6 bg-canvas shadow-none space-y-4 animate-pulse"
                      >
                        <div className="flex items-center justify-between">
                          <div className="space-y-2">
                            <div className="h-4 w-48 bg-canvas-soft rounded-xs" />
                            <div className="h-3 w-64 bg-canvas-soft/80 rounded-xs" />
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-[11px] font-mono border border-hairline bg-canvas-soft text-ink">
                            <span className="h-2 w-2 rounded-full bg-accent-gold animate-ping" />
                            {tDiagnostic(
                              "rx.generatingSpecimenAdvisory",
                              "Generating Specimen Advisory..."
                            )}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                          <div className="h-16 bg-canvas-soft rounded-xs" />
                          <div className="h-16 bg-canvas-soft rounded-xs" />
                          <div className="h-16 bg-canvas-soft rounded-xs" />
                        </div>
                        <div className="space-y-2 pt-2">
                          <div className="h-14 bg-canvas-soft rounded-xs" />
                          <div className="h-14 bg-canvas-soft rounded-xs" />
                        </div>
                      </div>
                    ) : (
                      <>
                        <SymptomContrastMatrix advisory={advisory} />
                        <div id="ipm-remediation" className="border border-hairline rounded-md p-6 bg-canvas shadow-none">
                          <PhasedRemediation advisory={advisory} />
                        </div>
                        <AdvisorySourcesSection advisory={advisory} />
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            <OodWarningDialog
              open={isOodDialogOpen}
              onOpenChange={setIsOodDialogOpen}
              confidence={result.confidence}
              verifierUsed={Boolean(result.verifier_used)}
              isMismatch={isMismatch}
              selectedCrop={result.crop || selectedCrop}
              detectedCrop={result.detected_crop}
              rejectionReason={result.rejection_reason ?? null}
              diagnosticRationale={result.diagnostic_rationale ?? null}
              onSwitchAndDiagnose={() => handleSwitchAndDiagnose()}
              onRetake={resetScan}
            />
            <PrescriptionCardDialog
              open={isPrescriptionDialogOpen} onOpenChange={(details) => setIsPrescriptionDialogOpen(details.open)}
              scanId={result.scan_id ?? undefined} timestamp={new Date()} crop={result.crop} condition={result.condition}
              confidence={result.confidence}
              imageUrl={imagePreview || result.image_url} candidates={candidates} remediation={result.remediation}
              verifierUsed={result.verifier_used} verifierRationale={result.diagnostic_rationale}
              advisory={advisory}
              advisorySource={(result.advisorySource ?? result.advisory_source) as any}
              specimenAdvisory={result.specimenAdvisory ?? result.specimen_advisory}
              standardAdvisory={result.standardAdvisory ?? result.standard_advisory}
            />
          </div>
        )}
      </div>
    </div>
  );
}
