"use client";

import React, { useEffect, useState } from "react";
import { formatDate, formatPercent } from "@/lib/utils";
import {
  ALL_CANONICAL_CROPS,
  CANONICAL_CROP_CONDITIONS,
  CanonicalCrop,
  formatLatencyDisplay,
  formatRejectionReasonLabel,
  getResolutionStageMeta,
  getScanFarmerDisplay,
} from "@/lib/admin-domain";

export { getScanFarmerDisplay } from "@/lib/admin-domain";
import { normalizeCropName } from "@/lib/taxonomy";
import { type RejectionReason } from "@/lib/specimen-integrity";
import { resolveActiveAdvisory } from "@/lib/advisory";
import {
  DialogRoot,
  DialogPortal,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toaster } from "@/components/ui/toast";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileWarning,
  Leaf,
  Loader2,
  Sparkles,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export interface AdminScanReviewRecord {
  id: string;
  verdict: "confirmed" | "disputed" | "unusable_specimen";
  correctedCrop: string | null;
  correctedCondition: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer?: {
    id: string;
    fullName: string | null;
    email: string;
  };
}

export interface AdminScanRecord {
  id: string;
  userId: string | null;
  imageUrl: string;
  storagePath?: string | null;
  cropContext: string;
  predictedCrop: string;
  predictedCondition: string;
  confidence: number;
  isOod: boolean;
  cropMismatch?: boolean;
  detectedCrop?: string | null;
  topDiagnoses?: Array<{
    crop: string;
    condition: string;
    confidence: number;
  }> | null;
  verifierUsed: boolean;
  verificationStatus: string;
  rejectionReason?: RejectionReason | null;
  diagnosticRationale?: string | null;
  advisorySource?: string | null;
  specimenAdvisory?: any;
  standardAdvisory?: any;
  remediation?: any;
  verifierDissent?: {
    suggested_crop?: string;
    suggested_condition?: string;
    rationale?: string;
  } | null;
  inferenceLatencyMs?: number | null;
  archivedByUser?: boolean;
  createdAt: string;
  user?: {
    id?: string;
    fullName: string | null;
    email: string;
  } | null;
  review?: AdminScanReviewRecord | null;
}

interface ScanDetailDrawerProps {
  scan: AdminScanRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accessToken: string | null;
  onReviewSaved: (scanId: string, review: AdminScanReviewRecord) => void;
}

export function ScanDetailDrawer({
  scan,
  open,
  onOpenChange,
  accessToken,
  onReviewSaved,
}: ScanDetailDrawerProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [hydratedScan, setHydratedScan] = useState<AdminScanRecord | null>(null);
  const [hydrating, setHydrating] = useState(false);
  const [verdict, setVerdict] = useState<"confirmed" | "disputed" | "unusable_specimen">(
    "confirmed"
  );
  const [correctedCrop, setCorrectedCrop] = useState<CanonicalCrop>("Tomato");
  const [correctedCondition, setCorrectedCondition] = useState<string>("Healthy");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !scan || scan.topDiagnoses !== undefined || !accessToken) {
      setHydratedScan(null);
      setHydrating(false);
      return;
    }

    if (typeof fetch !== "function") {
      return;
    }

    let active = true;
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;

    setHydratedScan(null);
    setHydrating(true);

    (async () => {
      try {
        const res = await fetch(
          `/api/admin/scans?q=${encodeURIComponent(scan.id)}&pageSize=1`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            signal: controller?.signal,
          }
        );

        if (!active || !res?.ok) {
          return;
        }

        const json = await res.json().catch(() => null);
        if (!active || !json || !Array.isArray(json.scans)) {
          return;
        }

        const matched = json.scans.find(
          (item: AdminScanRecord) => item?.id === scan.id
        );
        if (matched && active) {
          setHydratedScan(matched);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          return;
        }
      } finally {
        if (active) {
          setHydrating(false);
        }
      }
    })();

    return () => {
      active = false;
      controller?.abort();
      setHydrating(false);
    };
  }, [open, scan?.id, scan?.topDiagnoses, accessToken]);

  useEffect(() => {
    if (!scan) return;
    setIsZoomed(false);

    if (scan.review) {
      setVerdict(scan.review.verdict);
      const crop =
        normalizeCropName(scan.review.correctedCrop || scan.predictedCrop) ??
        "Tomato";
      setCorrectedCrop(crop);
      const cropOptions = CANONICAL_CROP_CONDITIONS[crop];
      setCorrectedCondition(
        scan.review.correctedCondition &&
          cropOptions.includes(scan.review.correctedCondition)
          ? scan.review.correctedCondition
          : cropOptions[0]
      );
      setNotes(scan.review.notes || "");
    } else {
      setVerdict("confirmed");
      const crop = normalizeCropName(scan.predictedCrop) ?? "Tomato";
      setCorrectedCrop(crop);
      const cropOptions = CANONICAL_CROP_CONDITIONS[crop];
      setCorrectedCondition(
        cropOptions.includes(scan.predictedCondition)
          ? scan.predictedCondition
          : cropOptions[0]
      );
      setNotes("");
    }
  }, [scan]);

  if (!scan) {
    return null;
  }

  const activeScan: AdminScanRecord =
    hydratedScan && hydratedScan.id === scan.id
      ? {
          ...hydratedScan,
          review: scan.review ?? hydratedScan.review,
        }
      : scan;

  const stage = getResolutionStageMeta(activeScan);
  const candidates = Array.isArray(activeScan.topDiagnoses)
    ? activeScan.topDiagnoses
    : [];
  const advisory = resolveActiveAdvisory(activeScan, "en");
  const farmer = getScanFarmerDisplay(activeScan);
  const conditionChoices = CANONICAL_CROP_CONDITIONS[correctedCrop];

  const handleCropChange = (nextCrop: CanonicalCrop) => {
    setCorrectedCrop(nextCrop);
    const nextChoices = CANONICAL_CROP_CONDITIONS[nextCrop];
    if (!nextChoices.includes(correctedCondition)) {
      setCorrectedCondition(nextChoices[0]);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/scans/${activeScan.id}/review`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          verdict,
          correctedCrop: verdict === "disputed" ? correctedCrop : undefined,
          correctedCondition:
            verdict === "disputed" ? correctedCondition : undefined,
          notes,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save Admin Review");
      }

      setHydratedScan((prev) =>
        prev && prev.id === activeScan.id ? { ...prev, review: json.review } : prev
      );
      onReviewSaved(activeScan.id, json.review);
      toaster.create({
        title: "Admin Review Saved",
        description: `Scan ${activeScan.id.slice(0, 8)} marked as ${verdict.replace("_", " ")}.`,
        type: "success",
      });
    } catch (err: any) {
      toaster.create({
        title: "Review Failed",
        description: err.message || "Could not save Admin Review.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogRoot open={open} onOpenChange={(details) => onOpenChange(details.open)}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPositioner variant="drawer">
          <DialogContent
            variant="drawer"
            className="sm:max-w-2xl p-0 overflow-hidden bg-canvas"
          >
            {/* Pinned Drawer Header */}
            <div className="p-6 border-b border-hairline bg-canvas-soft pr-14">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge variant="outline" className="font-mono text-xs">
                  {activeScan.predictedCrop}
                </Badge>
                <Badge
                  variant={stage.tone === "destructive" ? "destructive" : stage.tone === "warning" ? "warning" : "outline"}
                  className="font-mono text-xs gap-1"
                >
                  {activeScan.verifierUsed ? (
                    <Sparkles className="h-3 w-3" />
                  ) : (
                    <Cpu className="h-3 w-3" />
                  )}
                  <span>{stage.label}</span>
                </Badge>
                {activeScan.archivedByUser && (
                  <Badge variant="secondary" className="font-mono text-xs">
                    Archived by Farmer
                  </Badge>
                )}
              </div>
              <DialogTitle className="font-serif text-2xl font-normal text-ink">
                {activeScan.predictedCondition}
              </DialogTitle>
              <DialogDescription className="font-mono text-xs text-ink/70 mt-1">
                Scan {activeScan.id.slice(0, 8)} • {formatDate(activeScan.createdAt)} •{" "}
                {farmer.primaryLabel}
              </DialogDescription>
              <DialogCloseTrigger />
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 1. Leaf Image & Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div className="relative rounded-xs border border-hairline bg-canvas-tint overflow-hidden">
                  {activeScan.imageUrl ? (
                    <div className="relative">
                      <img
                        src={activeScan.imageUrl}
                        alt={activeScan.predictedCondition}
                        className={`w-full transition-transform duration-200 object-cover ${
                          isZoomed ? "h-72 scale-125 cursor-zoom-out" : "h-48 cursor-zoom-in"
                        }`}
                        onClick={() => setIsZoomed((z) => !z)}
                      />
                      <button
                        type="button"
                        onClick={() => setIsZoomed((z) => !z)}
                        className="absolute bottom-2 right-2 bg-canvas/90 border border-hairline rounded-xs px-2.5 py-1.5 text-xs font-sans font-medium text-ink inline-flex items-center gap-1"
                      >
                        {isZoomed ? (
                          <>
                            <ZoomOut className="h-3.5 w-3.5" />
                            <span>Reset</span>
                          </>
                        ) : (
                          <>
                            <ZoomIn className="h-3.5 w-3.5" />
                            <span>Zoom</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="h-48 flex items-center justify-center text-ink/40">
                      <Leaf className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <dl className="rounded-xs border border-hairline bg-canvas-warm p-4 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink/70 font-sans">Selected Crop</dt>
                    <dd className="font-mono font-semibold text-ink capitalize">
                      {activeScan.cropContext || "auto"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink/70 font-sans">Predicted Crop</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {activeScan.predictedCrop}
                    </dd>
                  </div>
                  {activeScan.cropMismatch && activeScan.detectedCrop && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-ink/70 font-sans">Detected Species</dt>
                      <dd className="font-mono font-semibold text-amber-800">
                        {activeScan.detectedCrop}
                      </dd>
                    </div>
                  )}
                  {activeScan.rejectionReason && (
                    <div
                      data-testid="drawer-rejection-reason"
                      className="flex justify-between gap-2"
                    >
                      <dt className="text-ink/70 font-sans">Rejection Reason</dt>
                      <dd className="font-mono font-semibold text-error text-right">
                        {formatRejectionReasonLabel(activeScan.rejectionReason)}{" "}
                        <span className="text-ink/60 font-normal">
                          ({activeScan.rejectionReason})
                        </span>
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink/70 font-sans">Confidence</dt>
                    <dd className="font-mono font-bold text-ink tabular-nums">
                      {formatPercent(activeScan.confidence)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink/70 font-sans">Response Time</dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums">
                      {formatLatencyDisplay(activeScan.inferenceLatencyMs)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink/70 font-sans">Advisory Source</dt>
                    <dd className="font-mono font-semibold text-ink capitalize">
                      {advisory.advisorySource}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* 2. Top-3 Differential Diagnosis Candidates */}
              <section className="rounded-xs border border-hairline bg-canvas p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-sans text-sm font-semibold text-ink">
                    Differential Diagnosis Candidates
                  </h3>
                  <span className="font-mono text-xs text-ink/60 inline-flex items-center gap-1.5">
                    {hydrating && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {hydrating
                        ? "Loading details..."
                        : `Top ${candidates.length || 0} recorded`}
                    </span>
                  </span>
                </div>
                {candidates.length > 0 ? (
                  <div className="space-y-3">
                    {candidates.map((cand, idx) => (
                      <div key={`${cand.condition}-${idx}`} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-sans font-medium text-ink">
                            #{idx + 1} {cand.crop} — {cand.condition}
                          </span>
                          <span className="font-mono font-semibold text-ink tabular-nums">
                            {formatPercent(cand.confidence)}
                          </span>
                        </div>
                        <Progress
                          value={Math.round(cand.confidence * 100)}
                          className="h-2 bg-canvas-tint"
                          indicatorColor={idx === 0 ? "bg-[#2a2e2a]" : "bg-ink/40"}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-sans text-xs text-ink/60">
                    No ranked differential candidates were recorded for this scan.
                  </p>
                )}
              </section>

              {/* 3. Cascade Rationale & Verifier Dissent */}
              {(activeScan.diagnosticRationale || activeScan.verifierDissent) && (
                <section className="rounded-xs border border-hairline bg-canvas p-4 space-y-3">
                  <h3 className="font-sans text-sm font-semibold text-ink">
                    Cloud Verifier Inspection
                  </h3>
                  {activeScan.diagnosticRationale && (
                    <p className="font-sans text-xs text-ink/80 leading-relaxed">
                      {activeScan.diagnosticRationale}
                    </p>
                  )}
                  {activeScan.verifierDissent && (
                    <div className="rounded-xs border border-amber-600/30 bg-canvas-warm p-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Verifier Dissent Recorded (Local Diagnosis Kept)</span>
                      </div>
                      <p className="font-sans text-xs text-ink/80">
                        Suggested:{" "}
                        <span className="font-semibold">
                          {activeScan.verifierDissent.suggested_crop}{" "}
                          {activeScan.verifierDissent.suggested_condition}
                        </span>
                      </p>
                      {activeScan.verifierDissent.rationale && (
                        <p className="font-sans text-xs text-ink/70">
                          {activeScan.verifierDissent.rationale}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* 4. Advisory Grounding Summary */}
              {advisory.activeLangBlock && (
                <section className="rounded-xs border border-hairline bg-canvas p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-sans text-sm font-semibold text-ink">
                      Farmer Advisory Summary
                    </h3>
                    {advisory.isSpecimen && (
                      <div className="flex items-center gap-2 font-mono text-xs text-ink/70">
                        {advisory.foliarSeverityPct !== null && (
                          <span>Severity: {advisory.foliarSeverityPct}%</span>
                        )}
                        {advisory.diseaseStage && (
                          <span>Stage: {advisory.diseaseStage}</span>
                        )}
                      </div>
                    )}
                  </div>
                  {advisory.activeLangBlock.clinical_description && (
                    <p className="font-sans text-xs text-ink/75 leading-relaxed">
                      {advisory.activeLangBlock.clinical_description}
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-2 text-xs">
                    {(["cultural", "organic", "chemical"] as const).map((tier) => {
                      const items =
                        advisory.activeLangBlock?.remediation?.[tier] || [];
                      if (!items.length) return null;
                      return (
                        <div
                          key={tier}
                          className="rounded-xs bg-canvas-soft border border-hairline p-2.5"
                        >
                          <div className="font-mono text-[11px] uppercase font-semibold text-ink/70 mb-1">
                            {tier} IPM
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 font-sans text-ink/80">
                            {items.slice(0, 3).map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 5. Non-Destructive Admin Review Panel */}
              <form
                onSubmit={handleSaveReview}
                className="rounded-xs border border-hairline bg-canvas-warm p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-normal text-ink">
                      Admin Review
                    </h3>
                    <p className="font-sans text-xs text-ink/70">
                      Record your agronomic verdict without altering the original scan log.
                    </p>
                  </div>
                  {activeScan.review && (
                    <Badge variant="outline" className="font-mono text-xs capitalize">
                      Reviewed: {activeScan.review.verdict.replace("_", " ")}
                    </Badge>
                  )}
                </div>

                {/* Verdict Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setVerdict("confirmed")}
                    className={`min-h-[48px] px-3 py-2 rounded-xs border text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      verdict === "confirmed"
                        ? "bg-[#2a2e2a] text-white border-[#2a2e2a]"
                        : "bg-canvas text-ink border-hairline hover:bg-canvas-tint"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Diagnosis</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerdict("disputed")}
                    className={`min-h-[48px] px-3 py-2 rounded-xs border text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      verdict === "disputed"
                        ? "bg-[#2a2e2a] text-white border-[#2a2e2a]"
                        : "bg-canvas text-ink border-hairline hover:bg-canvas-tint"
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Dispute & Correct</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerdict("unusable_specimen")}
                    className={`min-h-[48px] px-3 py-2 rounded-xs border text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      verdict === "unusable_specimen"
                        ? "bg-[#2a2e2a] text-white border-[#2a2e2a]"
                        : "bg-canvas text-ink border-hairline hover:bg-canvas-tint"
                    }`}
                  >
                    <FileWarning className="h-4 w-4" />
                    <span>Unusable Photo</span>
                  </button>
                </div>

                {/* Disputed Correction Picker */}
                {verdict === "disputed" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label
                        htmlFor="review-crop"
                        className="block font-sans text-xs font-semibold text-ink"
                      >
                        Verified Crop
                      </label>
                      <select
                        id="review-crop"
                        value={correctedCrop}
                        onChange={(e) =>
                          handleCropChange(e.target.value as CanonicalCrop)
                        }
                        className="w-full min-h-[48px] rounded-xs border border-field-border bg-canvas px-3 text-sm font-sans text-ink"
                      >
                        {ALL_CANONICAL_CROPS.map((crop) => (
                          <option key={crop} value={crop}>
                            {crop}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="review-condition"
                        className="block font-sans text-xs font-semibold text-ink"
                      >
                        Verified Condition
                      </label>
                      <select
                        id="review-condition"
                        value={correctedCondition}
                        onChange={(e) => setCorrectedCondition(e.target.value)}
                        className="w-full min-h-[48px] rounded-xs border border-field-border bg-canvas px-3 text-sm font-sans text-ink"
                      >
                        {conditionChoices.map((cond) => (
                          <option key={cond} value={cond}>
                            {cond}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Agronomic Notes */}
                <div className="space-y-1">
                  <label
                    htmlFor="review-notes"
                    className="block font-sans text-xs font-semibold text-ink"
                  >
                    Agronomic Notes (Optional)
                  </label>
                  <textarea
                    id="review-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record plot location, leaf symptom confirmation, or image quality observations..."
                    className="w-full rounded-xs border border-field-border bg-canvas px-3 py-2 text-sm font-sans text-ink placeholder:text-ink/40 focus:outline-none focus:ring-1 focus:ring-focus"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-sans text-xs text-ink/60">
                    {activeScan.review?.reviewer?.email
                      ? `Last reviewed by ${activeScan.review.reviewer.email}`
                      : "Logged to Admin Action Log on save"}
                  </span>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="min-h-[48px] px-5 bg-[#2a2e2a] hover:bg-primary-pressed text-white rounded-xs font-sans text-sm font-semibold"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Saving...
                      </>
                    ) : (
                      "Save Admin Review"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </DialogPositioner>
      </DialogPortal>
    </DialogRoot>
  );
}
