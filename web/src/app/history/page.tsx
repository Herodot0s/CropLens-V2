"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { cn, formatDate, formatPercent } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toaster } from "@/components/ui/toast";
import { SegmentGroup } from "@/components/ui/segment-group";
import {
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
  Portal,
} from "@/components/ui/dialog";
import { PhasedRemediation, RemediationDirectives } from "@/components/phased-remediation";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { AdvisorySourcesSection } from "@/components/advisory-sources-section";
import {
  resolveActiveAdvisory,
  type AdvisoryRecord,
} from "@/lib/advisory";
import { normalizeCropName } from "@/lib/taxonomy";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import {
  Trash2,
  ExternalLink,
  Filter,
  Camera,
  AlertCircle,
  Leaf,
  Sparkles,
  Cpu,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ShieldCheck,
  FileCheck2,
  Archive,
  LogIn,
} from "lucide-react";

interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: RemediationDirectives;
}

interface ScanRecord extends AdvisoryRecord {
  id: string;
  userId: string;
  imageUrl: string;
  storagePath?: string;
  cropContext: string;
  predictedCrop: string;
  predictedCondition: string;
  vernacularName?: string;
  confidence: number;
  isOod: boolean;
  topDiagnoses: DiagnosticCandidate[];
  remediation: RemediationDirectives;
  verifierUsed: boolean;
  verificationStatus: string;
  diagnosticRationale?: string;
  createdAt: string;
}

export type HistoryScanRecord = ScanRecord;

function sanitizeScanCrop(
  predictedCrop?: string | null,
  cropContext?: string | null
): string {
  return normalizeCropName(predictedCrop) ?? normalizeCropName(cropContext) ?? "Unknown";
}

function withSanitizedCrop(scan: ScanRecord): ScanRecord {
  const sanitizedCrop = sanitizeScanCrop(scan.predictedCrop, scan.cropContext);
  const rawSnakeCrop = (scan as any).predicted_crop;
  if (
    sanitizedCrop === scan.predictedCrop &&
    (!rawSnakeCrop || rawSnakeCrop === sanitizedCrop)
  ) {
    return scan;
  }
  return {
    ...scan,
    predictedCrop: sanitizedCrop,
    ...(rawSnakeCrop ? { predicted_crop: sanitizedCrop } : {}),
  };
}

function shouldShowVernacularSubtitle(
  vernacularName: string | null | undefined,
  conditionTitle: string,
  diagnosticLanguage: string,
  hasLocalizedDisplayTitle: boolean
): boolean {
  const trimmedVernacular = (vernacularName ?? "").trim();
  if (!trimmedVernacular) {
    return false;
  }
  if (trimmedVernacular.toLowerCase() === conditionTitle.trim().toLowerCase()) {
    return false;
  }
  if (diagnosticLanguage === "fil" && hasLocalizedDisplayTitle) {
    return false;
  }
  return true;
}

interface HistoryPageInputProps {
  initialScans?: ScanRecord[];
  initialModalScan?: ScanRecord | null;
  initialIsAuthenticated?: boolean;
}

export default function HistoryPage(props: any = {}) {
  const {
    initialScans = [],
    initialModalScan = null,
    initialIsAuthenticated,
  } = (props ?? {}) as HistoryPageInputProps;
  const { t, tDiagnostic, diagnosticLanguage } = useLanguage();
  const tDiag = tDiagnostic ?? t;
  const resolvedInitialAuth: boolean | null =
    typeof initialIsAuthenticated === "boolean"
      ? initialIsAuthenticated
      : initialScans.length > 0 || Boolean(initialModalScan)
      ? true
      : null;
  const [scans, setScans] = useState<ScanRecord[]>(initialScans);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(resolvedInitialAuth);
  const [loading, setLoading] = useState(
    typeof initialIsAuthenticated === "boolean"
      ? false
      : initialScans.length === 0 && !initialModalScan
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>("all");
  const [activeModalScan, setActiveModalScan] = useState<ScanRecord | null>(initialModalScan);
  const [isModalOpen, setIsModalOpen] = useState(Boolean(initialModalScan));
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cropOptions = useMemo(
    () => [
      {
        id: "all",
        label: t("history.allCrops", "All Crops"),
        sub: t("history.allCropsSub", "All Campus Plots"),
      },
      {
        id: "tomato",
        label: t("history.tomato", "Tomato (Kamatis)"),
        sub: t("history.tomatoSub", "Solanum lycopersicum"),
      },
      {
        id: "eggplant",
        label: t("history.eggplant", "Eggplant (Talong)"),
        sub: t("history.eggplantSub", "Solanum melongena"),
      },
      {
        id: "okra",
        label: t("history.okra", "Okra (Lady's Finger)"),
        sub: t("history.okraSub", "Abelmoschus esculentus"),
      },
    ],
    [t]
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  const fetchScans = async (cropFilter: string = "all") => {
    const seq = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setErrorMsg(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (seq !== requestSeqRef.current || controller.signal.aborted) {
        return;
      }

      if (!session) {
        setIsAuthenticated(false);
        setScans([]);
        setLoading(false);
        return;
      }

      setIsAuthenticated(true);

      const queryParam = cropFilter !== "all" ? `?crop=${encodeURIComponent(cropFilter)}` : "";
      const res = await fetch(`/api/scans${queryParam}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        signal: controller.signal,
      });

      if (seq !== requestSeqRef.current) {
        return;
      }

      if (!res.ok) {
        throw new Error(t("history.loading", "Failed to load diagnostic scan history"));
      }

      const data = await res.json();
      if (seq !== requestSeqRef.current) {
        return;
      }
      setScans(data.scans || []);
      setLoading(false);
    } catch (err: any) {
      if (err?.name === "AbortError" || controller.signal.aborted || seq !== requestSeqRef.current) {
        return;
      }
      setErrorMsg(err.message || "Failed to load history");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans(selectedCrop);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [selectedCrop]);

  const filteredScans = useMemo(() => {
    if (selectedCrop === "all") return scans;
    return scans.filter(
      (s) => sanitizeScanCrop(s.predictedCrop, s.cropContext).toLowerCase() === selectedCrop.toLowerCase()
    );
  }, [scans, selectedCrop]);

  const handleDeleteScan = async (scanId: string) => {
    const confirmPrompt = t(
      "history.deleteConfirm",
      "Are you sure you want to delete this scan record? The associated leaf image will also be removed."
    );
    if (!confirm(confirmPrompt)) {
      return;
    }

    setDeletingId(scanId);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch(`/api/scans?id=${scanId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to delete scan record");
      }

      setScans((prev) => prev.filter((s) => s.id !== scanId));
      if (activeModalScan?.id === scanId) {
        setIsModalOpen(false);
        setActiveModalScan(null);
      }
    } catch (err: any) {
      toaster.create({
        title: "Delete Error",
        description: err.message || "Could not delete scan",
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenInspection = (scan: ScanRecord) => {
    setActiveModalScan(scan);
    setIsZoomed(false);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-canvas-soft text-ink">
      <div className="container max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Archive Header Band */}
        <div className="rounded-xs border border-hairline bg-canvas p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 shadow-none">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold flex items-center gap-1.5">
                <Archive className="h-3.5 w-3.5" />
                <span>{t("history.archiveEyebrow", "Herbarium Diagnostic Archives")}</span>
              </span>
              <span className="text-hairline">•</span>
              <span className="font-mono text-xs text-ink/60">
                QCU Urban Agriculture
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-ink leading-tight tracking-tight">
              {t("history.title", "Diagnostic Scan History")}
            </h1>
            <p className="font-sans text-sm sm:text-base text-ink/70 leading-relaxed pt-1">
              {t(
                "history.subtitle",
                "Review previously diagnosed foliage, advisory sources, and suggested IPM guidance."
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href="/scan"
              className={cn(
                buttonVariants({ size: "lg" }),
                "self-stretch sm:self-auto w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none field-touch-target"
              )}
            >
              <Camera className="h-4 w-4" />
              <span>{t("history.newScan", "New Scan")}</span>
            </Link>
          </div>
        </div>

        {/* Ark UI SegmentGroup Linnaean Specimen Filter */}
        <div className="rounded-xs border border-hairline bg-canvas p-4 sm:p-5 space-y-3 shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/70 flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-ink" />
              <span>{t("history.filterCrop", "Crop Filter")}</span>
            </span>
            <span className="font-mono text-xs text-ink/60 tabular-nums">
              {filteredScans.length} {t("history.recordsCount", "campus diagnostic examinations")}
            </span>
          </div>

          <SegmentGroup
            value={selectedCrop}
            onValueChange={(details) => {
              if (details.value) {
                setSelectedCrop(details.value);
              }
            }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full bg-canvas-soft p-1.5 rounded-xs border border-hairline shadow-none"
          >
            <SegmentGroup.Indicator className="rounded-xs border border-hairline bg-canvas-warm shadow-none" />
            {cropOptions.map((opt) => (
              <SegmentGroup.Item
                key={opt.id}
                value={opt.id}
                className="field-touch-target min-h-[48px] px-3 py-2.5 flex flex-col items-center justify-center text-center rounded-xs border border-transparent data-[state=checked]:border-hairline data-[state=checked]:bg-canvas-warm data-[state=checked]:text-ink text-ink/75 hover:text-ink hover:bg-canvas-tint transition-all cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <SegmentGroup.ItemText className="flex flex-col items-center leading-tight">
                  <span className="font-sans text-xs sm:text-sm font-semibold">{opt.label}</span>
                  <span className="font-serif italic text-[11px] text-ink/60 mt-0.5">{opt.sub}</span>
                </SegmentGroup.ItemText>
                <SegmentGroup.ItemControl />
              </SegmentGroup.Item>
            ))}
          </SegmentGroup>
        </div>

        {/* Herbarium Archive Grid / States */}
        {loading ? (
          <div className="rounded-xs border border-hairline bg-canvas p-16 text-center text-sm font-mono text-ink/60 animate-pulse shadow-none">
            {t("history.loading", "Loading diagnostic scan records...")}
          </div>
        ) : errorMsg ? (
          <div className="rounded-xs border border-error/30 bg-canvas p-4 text-xs sm:text-sm text-error flex items-center gap-2 shadow-none">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : isAuthenticated === false && scans.length === 0 ? (
          <div
            data-testid="history-guest-callout"
            className="rounded-xs border border-dashed border-field-border bg-canvas p-10 sm:p-14 text-center shadow-none space-y-5"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xs bg-canvas-soft border border-hairline text-ink">
              <LogIn className="h-6 w-6 opacity-75" />
            </div>
            <div className="space-y-2 max-w-lg mx-auto">
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                Sign in to save Diagnostic Scan Records
              </h3>
              <p className="font-sans text-xs sm:text-sm text-ink/75 leading-relaxed">
                Guest scans on <span className="font-mono">/scan</span> are ephemeral and cleared after your session.{" "}
                <span className="font-semibold text-ink">Diagnostic Scan Records</span> are saved per signed-in{" "}
                <span className="font-semibold text-ink">Urban Farmer</span> account.
              </p>
            </div>
            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/auth/login?next=/history"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none field-touch-target"
                )}
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
              <Link
                href="/scan"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full sm:w-auto min-h-[48px] px-6 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-semibold gap-2 shadow-none field-touch-target"
                )}
              >
                <Camera className="h-4 w-4" />
                <span>Scan a Leaf</span>
              </Link>
            </div>
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="rounded-xs border border-dashed border-field-border bg-canvas p-12 sm:p-16 text-center shadow-none space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xs bg-canvas-soft border border-hairline text-ink">
              <Leaf className="h-7 w-7 opacity-50" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-ink">
                {t("history.emptyTitle", "No Diagnostic Scans Found")}
              </h3>
              <p className="font-sans text-xs sm:text-sm text-ink/70 leading-relaxed">
                {selectedCrop === "all"
                  ? t(
                      "history.emptyDesc",
                      "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf."
                    )
                  : t("history.emptyFiltered", "No diagnostic records found for selected crop.")}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/scan"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none field-touch-target"
                )}
              >
                <Camera className="h-4 w-4" />
                <span>{t("history.newScan", "Scan a Leaf Now")}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredScans.map((scan) => {
              const sanitizedScan = withSanitizedCrop(scan);
              const adv = resolveActiveAdvisory(sanitizedScan, diagnosticLanguage);
              const isVerified =
                scan.verifierUsed || scan.verificationStatus === "verified";

              return (
                <article
                  key={scan.id}
                  className="herbarium-plate group flex flex-col justify-between overflow-hidden rounded-xs border border-hairline bg-canvas hover:border-field-border transition-colors shadow-none"
                >
                  <div>
                    {/* Thumbnail Image Container with Archival Specimen Plate Mounting */}
                    <div
                      onClick={() => handleOpenInspection(scan)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-canvas-tint cursor-pointer border-b border-hairline"
                    >
                      {scan.imageUrl ? (
                        <img
                          src={scan.imageUrl}
                          alt={adv.conditionTitle}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-ink/30">
                          <Leaf className="h-10 w-10 opacity-30" />
                        </div>
                      )}

                      {/* Hover Inspection Overlay */}
                      <div className="absolute inset-0 bg-ink/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-sans font-medium text-xs backdrop-blur-[1px]">
                        <Maximize2 className="h-4 w-4" />
                        <span>{t("history.zoomImage", "Inspect & Zoom")}</span>
                      </div>

                      {/* Linnaean Accession Tags (Badges) */}
                      <div className="absolute top-3 left-3">
                        <Badge
                          variant="secondary"
                          className="bg-canvas-warm text-ink border border-hairline rounded-xs font-mono text-[10px] px-2 py-0.5 shadow-none"
                        >
                          {adv.cropDisplay}
                        </Badge>
                      </div>

                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        {adv.isSpecimen ? (
                          <Badge
                            variant="outline"
                            className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-[10px] px-2 py-0.5 shadow-none"
                          >
                            {tDiag("rx.specimenAdvisory", "Specimen Advisory")}
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-canvas-tint text-ink/75 border border-hairline rounded-xs font-mono text-[10px] px-2 py-0.5 shadow-none"
                          >
                            {tDiag("rx.standardAdvisory", "Standard advisory")}
                          </Badge>
                        )}
                        {isVerified ? (
                          <Badge
                            variant="outline"
                            className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-[10px] gap-1 px-2 py-0.5 shadow-none"
                          >
                            <Sparkles className="h-3 w-3 text-ink" />
                            <span>{t("history.cloudVerified", "Cloud Verified")}</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-canvas-tint text-ink/75 border border-hairline rounded-xs font-mono text-[10px] gap-1 px-2 py-0.5 shadow-none"
                          >
                            <Cpu className="h-3 w-3 text-ink/75" />
                            <span>{t("history.edgeResolved", "On-Device DINOv3")}</span>
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Specimen Identification Details */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <h3 className="font-serif text-base sm:text-lg font-normal text-ink leading-snug truncate">
                            {adv.conditionTitle}
                          </h3>
                          {shouldShowVernacularSubtitle(
                            adv.vernacularName,
                            adv.conditionTitle,
                            diagnosticLanguage,
                            Boolean(adv.displayTitle)
                          ) && (
                            <p className="font-sans text-xs text-ink/75 truncate">
                              {adv.vernacularName}
                            </p>
                          )}
                          {adv.scientificName && (
                            <p className="font-serif italic text-xs text-ink/60 truncate">
                              {adv.scientificName}
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0 pt-0.5 space-y-0.5">
                          <span className="font-sans text-xs font-semibold text-ink block">
                            {adv.confidenceBandCopy.label}
                          </span>
                          <span className="font-mono text-xs text-ink/75 tabular-nums block">
                            {formatPercent(adv.confidence)}
                          </span>
                        </div>
                      </div>

                      {/* Confidence Meter Bar */}
                      <div className="w-full pt-1">
                        <Progress
                          value={adv.confidencePercent}
                          indicatorColor="bg-[#2a2e2a]"
                          className="h-1.5 rounded-none bg-canvas-warm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Herbarium Plate Footer */}
                  <div className="flex items-center justify-between p-4 pt-3 border-t border-hairline bg-canvas-soft text-[11px] font-mono text-ink/60">
                    <span>{formatDate(scan.createdAt)}</span>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="field-touch-target min-h-[48px] min-w-[48px] rounded-xs border border-hairline bg-canvas text-ink/60 hover:text-error hover:bg-canvas-soft shadow-none"
                        onClick={() => handleDeleteScan(scan.id)}
                        disabled={deletingId === scan.id}
                        title={t("history.delete", "Delete Scan")}
                        aria-label={t("history.delete", "Delete Scan")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        className="field-touch-target min-h-[48px] px-4 rounded-xs border border-ink bg-canvas text-ink hover:bg-canvas-soft font-sans text-xs font-semibold gap-1.5 shadow-none"
                        onClick={() => handleOpenInspection(scan)}
                      >
                        <span>{t("history.details", "Details")}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Ark UI Dialog Modal for High-Resolution Leaf Zoom & Complete Diagnostic Inspection */}
        {activeModalScan && (() => {
          const modalSanitizedScan = withSanitizedCrop(activeModalScan);
          const modalSanitizedCrop = modalSanitizedScan.predictedCrop;
          const modalAdv = resolveActiveAdvisory(modalSanitizedScan, diagnosticLanguage);
          const showModalVernacular = shouldShowVernacularSubtitle(
            modalAdv.vernacularName,
            modalAdv.conditionTitle,
            diagnosticLanguage,
            Boolean(modalAdv.displayTitle)
          );

          return (
            <>
            <DialogRoot
              open={isModalOpen}
              onOpenChange={(details) => {
                setIsModalOpen(details.open);
                if (!details.open) {
                  setActiveModalScan(null);
                  setIsZoomed(false);
                }
              }}
            >
              <Portal>
                <DialogBackdrop className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm pointer-events-auto" />
                <DialogPositioner className="fixed inset-0 z-50 p-3 sm:p-6 flex items-center justify-center overflow-y-auto pointer-events-auto">
                  <DialogContent
                    className="relative max-w-3xl w-full max-h-[92vh] overflow-y-auto rounded-md bg-canvas border border-hairline shadow-none p-6 sm:p-8 space-y-6"
                    lang={diagnosticLanguage}
                  >
                    {/* Modal Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pr-10 border-b border-hairline pb-5">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="bg-canvas-warm text-ink border border-hairline rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none"
                          >
                            {modalAdv.cropDisplay}
                          </Badge>

                          {modalAdv.isSpecimen ? (
                            <Badge
                              variant="outline"
                              className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none"
                            >
                              {tDiag("rx.specimenAdvisory", "Specimen Advisory")}
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              data-testid="standard-advisory-badge"
                              className="bg-canvas-tint text-ink/80 border border-hairline rounded-xs font-mono text-xs px-2.5 py-0.5 shadow-none"
                            >
                              {tDiag("rx.standardAdvisory", "Standard advisory")}
                            </Badge>
                          )}

                          {activeModalScan.verifierUsed ? (
                            <Badge
                              variant="outline"
                              className="bg-canvas text-ink border border-hairline rounded-xs font-mono text-xs gap-1.5 px-2.5 py-0.5 shadow-none"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-ink" />
                              <span>
                                {diagnosticLanguage === "fil"
                                  ? "Sinuri ng Cloud Verifier"
                                  : t("history.cloudVerified", "Cloud Verified")}
                              </span>
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="bg-canvas-tint text-ink/75 border border-hairline rounded-xs font-mono text-xs gap-1.5 px-2.5 py-0.5 shadow-none"
                            >
                              <Cpu className="h-3.5 w-3.5 text-ink/75" />
                              <span>{t("history.edgeResolved", "On-Device DINOv3")}</span>
                            </Badge>
                          )}

                          {activeModalScan.isOod && (
                            <Badge
                              variant="destructive"
                              className="bg-canvas text-error border border-error/40 rounded-xs font-mono text-xs shadow-none"
                            >
                              Out-of-Distribution
                            </Badge>
                          )}

                          <span className="font-mono text-xs text-ink/60 ml-auto">
                            {formatDate(activeModalScan.createdAt)}
                          </span>
                        </div>

                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink/70 font-semibold pt-0.5">
                          {tDiag("rx.mostLikelyCondition", "Most Likely Condition")} &bull;{" "}
                          {tDiag("rx.primaryDiagnosis", "Primary Diagnosis")}
                        </p>

                        <DialogTitle className="font-serif text-2xl sm:text-3xl font-normal text-ink leading-tight">
                          {modalAdv.conditionTitle}
                        </DialogTitle>

                        {(showModalVernacular || modalAdv.scientificName) && (
                          <DialogDescription className="font-sans text-xs sm:text-sm text-ink/75 space-y-1">
                            {showModalVernacular && <span>{modalAdv.vernacularName}</span>}
                            {showModalVernacular && modalAdv.scientificName && (
                              <span className="text-hairline mx-1.5">•</span>
                            )}
                            {modalAdv.scientificName && (
                              <span className="font-serif italic text-ink/80">{modalAdv.scientificName}</span>
                            )}
                          </DialogDescription>
                        )}

                        {/* Specimen Leaf Assessment or Standard Provenance */}
                        {modalAdv.isSpecimen ? (
                          <div className="space-y-2 pt-2">
                            <p className="text-[11px] font-mono uppercase tracking-wider text-ink/75 font-semibold">
                              {modalAdv.provenanceLabel}
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              <div className="rounded-xs border border-hairline bg-canvas-soft p-2.5">
                                <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 block">
                                  {diagnosticLanguage === "fil"
                                    ? "Lala ng Sakit sa Dahon"
                                    : "Foliar Severity"}
                                </span>
                                <span className="font-mono font-bold text-sm text-ink tabular-nums">
                                  {modalAdv.foliarSeverityDisplay ?? "N/A"}
                                </span>
                              </div>
                              <div className="rounded-xs border border-hairline bg-canvas-soft p-2.5">
                                <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 block">
                                  {diagnosticLanguage === "fil"
                                    ? "Stage ng Sakit"
                                    : "Disease Stage"}
                                </span>
                                <span className="font-mono font-bold text-sm text-ink capitalize">
                                  {modalAdv.diseaseStageDisplay || "N/A"}
                                </span>
                              </div>
                              {modalAdv.lesionDistribution && (
                                <div className="col-span-2 sm:col-span-1 rounded-xs border border-hairline bg-canvas-soft p-2.5">
                                  <span className="text-[10px] font-mono uppercase font-semibold text-ink/60 block">
                                    {diagnosticLanguage === "fil"
                                      ? "Kalat ng mga Batik"
                                      : "Lesion Distribution"}
                                  </span>
                                  <span className="font-sans text-xs text-ink line-clamp-2">
                                    {modalAdv.lesionDistribution}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] font-mono uppercase tracking-wider text-ink/75 font-semibold pt-1">
                            {modalAdv.provenanceLabel}
                          </p>
                        )}

                        {modalAdv.clinicalDescription && (
                          <div className="rounded-xs border border-hairline bg-canvas-soft p-3 mt-2 shadow-none">
                            <p className="font-sans text-xs sm:text-sm text-ink/85 leading-relaxed">
                              {modalAdv.clinicalDescription}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 self-start">
                        <DiagnosticLanguageToggle size="sm" />
                      </div>
                    </div>

                    {/* High-Resolution Leaf Specimen Inspection Viewport */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/70 flex items-center gap-1.5">
                          <Maximize2 className="h-3.5 w-3.5 text-ink" />
                          <span>{t("history.highResPreview", "High-Resolution Leaf Inspection")}</span>
                        </span>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsZoomed(!isZoomed)}
                          className="field-touch-target min-h-[48px] px-4 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-sans text-xs font-semibold gap-1.5 shadow-none"
                        >
                          {isZoomed ? (
                            <>
                              <ZoomOut className="h-4 w-4" />
                              <span>{t("history.zoomOut", "Fit 1x")}</span>
                            </>
                          ) : (
                            <>
                              <ZoomIn className="h-4 w-4" />
                              <span>{t("history.zoomIn", "Zoom 2x")}</span>
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="relative aspect-video w-full overflow-hidden rounded-xs bg-canvas-soft border border-hairline flex items-center justify-center p-2 shadow-none">
                        {activeModalScan.imageUrl ? (
                          <div className="w-full h-full overflow-auto flex items-center justify-center cursor-zoom-in">
                            <img
                              src={activeModalScan.imageUrl}
                              alt={activeModalScan.predictedCondition}
                              className={`max-h-72 w-auto object-contain transition-transform duration-300 ${
                                isZoomed ? "scale-150 sm:scale-[1.8] transform-gpu my-8" : "scale-100"
                              }`}
                              onClick={() => setIsZoomed(!isZoomed)}
                            />
                          </div>
                        ) : (
                          <div className="h-48 w-full flex items-center justify-center text-ink/30">
                            <Leaf className="h-12 w-12 opacity-30" />
                          </div>
                        )}

                        <div className="absolute bottom-3 right-3">
                          <Badge
                            variant="secondary"
                            className="bg-canvas/90 text-ink border border-hairline rounded-xs font-mono text-[10px] shadow-none"
                          >
                            {isZoomed ? "200% Zoom" : "1080p Optical"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Calibrated Confidence Band & Meter Panel */}
                    <div className="rounded-xs border border-hairline bg-canvas-soft p-4 sm:p-5 space-y-2 shadow-none">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                        <span className="font-mono uppercase tracking-wider text-ink/70 flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-ink" />
                          <span>{t("history.confidenceMeter", "Calibrated Confidence Meter")}</span>
                        </span>
                        <div className="text-right">
                          <span className="font-sans text-sm font-bold text-ink">
                            {modalAdv.confidenceBandCopy.label}
                          </span>
                          <span className="font-mono text-xs text-ink/70 tabular-nums ml-2">
                            {formatPercent(modalAdv.confidence)}
                          </span>
                        </div>
                      </div>
                      <Progress
                        value={modalAdv.confidencePercent}
                        indicatorColor="bg-[#2a2e2a]"
                        className="h-2 rounded-none bg-canvas-warm"
                      />
                      <p className="text-xs text-ink/80 font-sans">
                        {modalAdv.confidenceBandCopy.guidance}
                      </p>
                    </div>

                    {/* Diagnostic Model & Cloud Verifier Rationale */}
                    <div className="rounded-xs border border-hairline bg-canvas-soft p-4 sm:p-5 space-y-2 shadow-none">
                      <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink/70 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-ink" />
                        <span>{t("history.verifierRationale", "Cloud Verifier Rationale")}</span>
                      </h4>
                      <p className="font-sans text-xs sm:text-sm text-ink/90 leading-relaxed">
                        {activeModalScan.diagnosticRationale ||
                          (activeModalScan.verifierUsed
                            ? "Cloud secondary verifier reviewed foliar lesion pattern."
                            : t(
                                "history.noRationale",
                                "Local model resolved diagnosis with high margin; escalation threshold not triggered."
                              ))}
                      </p>
                    </div>

                    {/* Botanical Physical Symptom Profile */}
                    <SymptomContrastMatrix advisory={modalAdv} />

                    {/* Suggested IPM Actions */}
                    <div className="space-y-3">
                      <h4 className="font-serif text-lg font-normal text-ink flex items-center gap-2">
                        <Leaf className="h-4 w-4 text-ink" />
                        <span>{t("history.phasedIpmSummary", "Suggested IPM Actions")}</span>
                      </h4>

                      <PhasedRemediation advisory={modalAdv} />
                    </div>

                    {/* Sources & Review (Resolved at read time from corpus via /api/scans) */}
                    <AdvisorySourcesSection advisory={modalAdv} />

                    {/* Modal Actions Footer */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-hairline">
                      <Button
                        variant="outline"
                        onClick={() => setIsPrescriptionOpen(true)}
                        className="field-touch-target min-h-[48px] px-4 rounded-xs border border-ink bg-canvas text-ink hover:bg-canvas-soft font-sans text-xs font-semibold gap-2 shadow-none"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        <span>{tDiag("rx.title", "Diagnostic Summary Card")}</span>
                      </Button>

                      <Button
                        onClick={() => {
                          setIsModalOpen(false);
                          setActiveModalScan(null);
                        }}
                        className="min-h-[48px] px-6 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] text-white font-semibold text-xs field-touch-target shadow-none"
                      >
                        {t("common.close", "Close")}
                      </Button>
                    </div>

                    <DialogCloseTrigger className="field-touch-target min-h-[48px] min-w-[48px] h-12 w-12 flex items-center justify-center rounded-xs hover:bg-canvas-soft text-ink/60 hover:text-ink absolute top-4 right-4" />
                  </DialogContent>
                </DialogPositioner>
              </Portal>
            </DialogRoot>

            {/* Official CropLens Diagnostic Summary Card Modal */}
            <PrescriptionCardDialog
              open={isPrescriptionOpen}
              onOpenChange={(details) => setIsPrescriptionOpen(details.open)}
              scanId={activeModalScan.id}
              timestamp={activeModalScan.createdAt}
              crop={modalSanitizedCrop}
              condition={activeModalScan.predictedCondition}
              confidence={activeModalScan.confidence}
              imageUrl={activeModalScan.imageUrl}
              candidates={[
                {
                  crop: modalSanitizedCrop,
                  condition: activeModalScan.predictedCondition,
                  vernacular_name: activeModalScan.vernacularName || "",
                  confidence: activeModalScan.confidence,
                  remediation: activeModalScan.remediation,
                },
              ]}
              remediation={activeModalScan.remediation}
              verifierUsed={activeModalScan.verifierUsed}
              verifierRationale={activeModalScan.diagnosticRationale}
              advisory={modalAdv}
              advisorySource={modalAdv.advisorySource}
              specimenAdvisory={modalAdv.specimenAdvisory}
              standardAdvisory={modalAdv.standardAdvisory}
            />
            </>
          );
        })()}
      </div>
    </div>
  );
}
