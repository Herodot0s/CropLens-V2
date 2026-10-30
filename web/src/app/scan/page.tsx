"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toaster } from "@/components/ui/toast";
import { enqueueScan } from "@/lib/offline-queue";
import { formatPercent } from "@/lib/utils";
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
}

type CropChoice = "auto" | "Tomato" | "Eggplant" | "Okra";

export default function ScanPage() {
  const [selectedCrop, setSelectedCrop] = useState<CropChoice>("auto");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [longWait, setLongWait] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [activeCandidateIndex, setActiveCandidateIndex] = useState<number>(0);
  const [activeRemediationTab, setActiveRemediationTab] = useState<"cultural" | "organic" | "chemical">("cultural");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Compress image on client using HTML5 Canvas to max 1024px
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setResult(null);
      setErrorMsg(null);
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
      try {
        const compressedBlob = await compressImage(imageFile);
        await enqueueScan({
          imageBlob: compressedBlob,
          cropContext: selectedCrop,
          previewUrl: imagePreview || undefined,
        });
        toaster.create({
          title: "Saved to Offline Queue",
          description: "Leaf capture saved locally in IndexedDB. Will sync when reconnected.",
          type: "info",
        });
        setErrorMsg("You are currently offline. Your scan has been saved to the offline queue and will automatically synchronize when connection is restored.");
      } catch (e: any) {
        setErrorMsg("Failed to stage scan locally: " + e.message);
      } finally {
        setLoading(false);
        setLongWait(false);
      }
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
      const { data: { session } } = await supabase.auth.getSession();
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
    } catch (err: any) {
      clearTimeout(timer);
      const isNetworkError =
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        err?.message?.includes("Failed to fetch") ||
        err?.message?.includes("NetworkError") ||
        err?.name === "TypeError";

      if (isNetworkError && imageFile) {
        try {
          const compressedBlob = await compressImage(imageFile);
          await enqueueScan({
            imageBlob: compressedBlob,
            cropContext: selectedCrop,
            previewUrl: imagePreview || undefined,
            errorMessage: err?.message,
          });
          toaster.create({
            title: "Network Error - Queued Offline",
            description: "Diagnostic scan staged in local IndexedDB queue.",
            type: "warning",
          });
          setErrorMsg("Network error encountered. Your scan has been preserved in the offline queue for auto-sync.");
        } catch {
          setErrorMsg(err.message || "Failed to analyze leaf. Check your connection and retry.");
        }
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

  return (
    <div className="container py-6 max-w-3xl">
      <div className="mb-6 space-y-1 text-center sm:text-left">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground">
          Foliar Leaf Scanner
        </h1>
        <p className="text-sm text-muted-foreground">
          Diagnose leaf diseases and pest damage in campus crops with calibrated Top-3 confidence.
        </p>
      </div>

      {!result ? (
        /* Capture & Upload Screen */
        <div className="space-y-6">
          {/* Step 1: Crop Taxonomy Gating */}
          <Card className="border-emerald-100 shadow-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Leaf className="h-4 w-4 text-primary" /> Step 1: Select Target Crop
              </CardTitle>
              <CardDescription className="text-xs">
                Pinning the crop conditions the model to that species and eliminates cross-crop false positives.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: "auto", label: "Auto-Detect", sub: "All Crops" },
                  { id: "Tomato", label: "Tomato", sub: "Kamatis" },
                  { id: "Eggplant", label: "Eggplant", sub: "Talong" },
                  { id: "Okra", label: "Okra", sub: "Lady's Finger" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedCrop(item.id as CropChoice)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                      selectedCrop === item.id
                        ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                        : "border-input bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <span className="text-sm">{item.label}</span>
                    <span className="text-[10px] opacity-75 font-normal">{item.sub}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Leaf Capture or File Selection */}
          <Card className="border-emerald-100 shadow-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-primary" /> Step 2: Capture or Upload Leaf Image
              </CardTitle>
              <CardDescription className="text-xs">
                Photograph a single leaf in clear natural lighting, focusing closely on spots or feeding lesions.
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

              {!imagePreview ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    size="lg"
                    className="flex-1 h-28 flex flex-col items-center justify-center gap-2 rounded-2xl bg-primary text-white shadow-md hover:bg-primary/90"
                  >
                    <Camera className="h-7 w-7" />
                    <span className="font-semibold text-sm">Open Camera</span>
                    <span className="text-[11px] font-normal opacity-80">Snap leaf photo directly</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    variant="outline"
                    size="lg"
                    className="flex-1 h-28 flex flex-col items-center justify-center gap-2 rounded-2xl border-dashed border-2 hover:bg-accent"
                  >
                    <Upload className="h-7 w-7 text-muted-foreground" />
                    <span className="font-semibold text-sm text-foreground">Upload from Gallery</span>
                    <span className="text-[11px] text-muted-foreground font-normal">Choose existing photo</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl border bg-black/5 shadow-inner flex items-center justify-center">
                    <img
                      src={imagePreview}
                      alt="Captured leaf preview"
                      className="max-h-80 w-auto object-contain mx-auto"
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
                    >
                      Choose Different Photo
                    </Button>
                    <Button
                      onClick={executeDiagnosis}
                      disabled={loading}
                      size="default"
                      className="gap-2 shadow-md"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Analyzing...</span>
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

              {/* Cold-Start Progress Notice */}
              {longWait && (
                <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-900 animate-pulse">
                  <Clock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <span className="font-semibold">Waking up diagnostic AI container...</span>
                    <p className="mt-0.5 text-[11px] text-amber-800">
                      The model container is initializing PyTorch and the DINOv3 weights from standby. This takes ~20 seconds on free cloud tiers.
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
                    className="shrink-0 gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry Diagnosis
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Diagnosis Result View */
        <div className="space-y-6">
          {/* Out of Distribution Alert */}
          {result.is_ood ? (
            <Card className="border-amber-300 bg-amber-50/70 shadow-sm">
              <CardHeader className="p-5">
                <div className="flex items-center gap-2 text-amber-800">
                  <ShieldAlert className="h-6 w-6 text-amber-600" />
                  <CardTitle className="text-lg">Unrecognized Foliage / Recapture Advised</CardTitle>
                </div>
                <CardDescription className="text-xs text-amber-900/80 pt-1">
                  The model confidence fell below the acceptance threshold (Cosine similarity: {result.confidence}). The image might be blurry, off-target, or showing non-foliar tissue.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-3">
                <div className="rounded-lg bg-white/80 p-3 text-xs text-amber-900 border border-amber-200">
                  <p className="font-semibold mb-1">📸 Recapture Guidelines for QCU Farmers:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>{result.remediation.cultural}</li>
                    <li>{result.remediation.organic}</li>
                    <li>{result.remediation.chemical}</li>
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="p-5 pt-0">
                <Button onClick={resetScan} className="w-full gap-2">
                  <RefreshCw className="h-4 w-4" /> Scan Another Leaf
                </Button>
              </CardFooter>
            </Card>
          ) : (
            /* In-Distribution Valid Diagnosis */
            <>
              {/* Primary Header Summary Card */}
              <Card className="border-emerald-200 bg-emerald-50/50 shadow-sm overflow-hidden">
                <div className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-emerald-100 bg-white">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="success" className="text-xs">
                        {result.crop}
                      </Badge>
                      {result.verifier_used && (
                        <Badge variant="secondary" className="text-[10px]">
                          Cloud Verified
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                      {result.condition}
                    </h2>
                    {result.vernacular_name && (
                      <p className="text-xs text-emerald-800 font-medium italic">
                        Tagalog: {result.vernacular_name}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-start sm:items-end bg-emerald-100/60 rounded-xl px-4 py-2 border border-emerald-200/60">
                    <span className="text-[10px] text-emerald-800 uppercase font-bold tracking-wider">
                      Model Confidence
                    </span>
                    <span className="text-2xl font-black text-emerald-900">
                      {formatPercent(result.confidence)}
                    </span>
                  </div>
                </div>

                {/* Differential Diagnosis Selection */}
                <div className="p-5 bg-slate-50/60">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-primary" /> Top-3 Differential Diagnosis Candidates
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      Tap any card to view its remedies
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {result.top_diagnoses && result.top_diagnoses.length > 0 ? (
                      result.top_diagnoses.map((cand, idx) => {
                        const isSelected = activeCandidateIndex === idx;
                        const isPrimary = idx === 0;

                        return (
                          <div
                            key={idx}
                            onClick={() => setActiveCandidateIndex(idx)}
                            className={`cursor-pointer rounded-xl p-3.5 border transition-all ${
                              isSelected
                                ? "bg-white border-primary ring-2 ring-primary/20 shadow-md"
                                : "bg-card border-border hover:border-primary/50 opacity-80 hover:opacity-100"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground">
                                #{idx + 1} {isPrimary ? "Primary" : "Candidate"}
                              </span>
                              <span className="text-xs font-black text-foreground">
                                {formatPercent(cand.confidence)}
                              </span>
                            </div>

                            <p className="text-xs font-bold text-foreground leading-snug line-clamp-2">
                              {cand.condition}
                            </p>
                            {cand.vernacular_name && (
                              <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                                {cand.vernacular_name}
                              </p>
                            )}

                            <div className="mt-2.5">
                              <Progress
                                value={cand.confidence * 100}
                                indicatorColor={isPrimary ? "bg-primary" : "bg-teal-500"}
                                className="h-1.5"
                              />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-xs text-muted-foreground">No differential candidates available.</div>
                    )}
                  </div>
                </div>
              </Card>

              {/* 3-Tier Remediation Protocol (Switches based on active candidate) */}
              {currentCandidate && (
                <Card className="border-emerald-100 shadow-sm">
                  <CardHeader className="p-5 pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                          <Leaf className="h-4 w-4 text-primary" /> Remediation Protocol
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Actionable Philippine Integrated Pest Management (IPM) guidelines for{" "}
                          <strong>{currentCandidate.condition}</strong>
                        </CardDescription>
                      </div>

                      {/* Remediation Tier Tabs */}
                      <div className="flex items-center gap-1 bg-muted p-1 rounded-xl self-start">
                        {(["cultural", "organic", "chemical"] as const).map((tier) => (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => setActiveRemediationTab(tier)}
                            className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all ${
                              activeRemediationTab === tier
                                ? "bg-white text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {tier}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 pt-2">
                    <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                      {activeRemediationTab === "cultural" && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                            🌱 Cultural & Sanitation Practice
                          </div>
                          <p className="text-xs text-foreground leading-relaxed">
                            {currentCandidate.remediation.cultural ||
                              "Practice field sanitation, proper spacing, and crop rotation with non-solanaceous crops."}
                          </p>
                        </div>
                      )}

                      {activeRemediationTab === "organic" && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-teal-800 uppercase tracking-wider">
                            🌿 Organic & Biological Remedy
                          </div>
                          <p className="text-xs text-foreground leading-relaxed">
                            {currentCandidate.remediation.organic ||
                              "Apply neem oil solution, botanical sprays, or compost teas during early morning."}
                          </p>
                        </div>
                      )}

                      {activeRemediationTab === "chemical" && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                            🧪 Philippine DA Registered Chemical Control
                          </div>
                          <p className="text-xs text-foreground leading-relaxed">
                            {currentCandidate.remediation.chemical ||
                              "Consult Department of Agriculture registered selective controls according to label rates."}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>

                  <CardFooter className="p-5 pt-0 flex flex-col sm:flex-row items-center justify-between gap-3 border-t bg-slate-50/50">
                    <div className="text-[11px] text-muted-foreground">
                      Proof-of-concept guideline &bull; Always follow local safety recommendations
                    </div>
                    <Button onClick={resetScan} className="w-full sm:w-auto gap-2">
                      <Camera className="h-4 w-4" /> Scan Another Leaf
                    </Button>
                  </CardFooter>
                </Card>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
