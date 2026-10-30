"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { getVernacularTitle, getScientificName } from "@/lib/i18n";
import { formatDate, formatPercent } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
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
} from "@/components/ui/dialog";
import { PhasedRemediation, RemediationDirectives } from "@/components/phased-remediation";
import {
  History,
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
  Search,
} from "lucide-react";

interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: RemediationDirectives;
}

interface ScanRecord {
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

export default function HistoryPage() {
  const { t, language } = useLanguage();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>("all");
  const [activeModalScan, setActiveModalScan] = useState<ScanRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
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

  const fetchScans = async (cropFilter: string = "all") => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      const queryParam = cropFilter !== "all" ? `?crop=${encodeURIComponent(cropFilter)}` : "";
      const res = await fetch(`/api/scans${queryParam}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        throw new Error(t("history.loading", "Failed to load diagnostic scan history"));
      }

      const data = await res.json();
      setScans(data.scans || []);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans(selectedCrop);
  }, [selectedCrop]);

  const filteredScans = useMemo(() => {
    if (selectedCrop === "all") return scans;
    return scans.filter(
      (s) => s.predictedCrop.toLowerCase() === selectedCrop.toLowerCase()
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
    <div className="container py-6 max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground flex items-center gap-2">
            <History className="h-6 w-6 text-primary" />
            <span>{t("history.title", "Diagnostic Scan History")}</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
            {t(
              "history.subtitle",
              "Review previously diagnosed foliage, differential candidates, and remediation guidance."
            )}
          </p>
        </div>

        <Link href="/scan">
          <Button size="sm" className="gap-1.5 self-start sm:self-auto">
            <Camera className="h-4 w-4" />
            <span>{t("history.newScan", "New Scan")}</span>
          </Button>
        </Link>
      </div>

      {/* Ark UI SegmentGroup Crop Filter with 48px hit areas */}
      <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm p-3 sm:p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-mono">
              <Filter className="h-3.5 w-3.5 text-primary" />
              <span>{t("history.filterCrop", "Crop Filter")}</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-mono">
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
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full bg-secondary/30 dark:bg-[#070e0a]/60 p-1.5 rounded-xl border border-emerald-500/20"
          >
            <SegmentGroup.Indicator />
            {cropOptions.map((opt) => (
              <SegmentGroup.Item
                key={opt.id}
                value={opt.id}
                className="field-touch-target min-h-[48px] px-3 py-2 flex flex-col items-center justify-center text-center rounded-lg border border-transparent data-[state=checked]:border-primary/50 data-[state=checked]:bg-background data-[state=checked]:text-primary data-[state=checked]:shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <SegmentGroup.ItemText className="flex flex-col items-center leading-tight">
                  <span className="text-xs sm:text-sm font-bold">{opt.label}</span>
                  <span className="text-[10px] opacity-75 font-normal">{opt.sub}</span>
                </SegmentGroup.ItemText>
                <SegmentGroup.ItemControl />
              </SegmentGroup.Item>
            ))}
          </SegmentGroup>
        </div>
      </Card>

      {/* Scans List / Responsive Thumbnail Card Grid */}
      {loading ? (
        <div className="p-16 text-center text-sm text-muted-foreground animate-pulse">
          {t("history.loading", "Loading diagnostic scan records...")}
        </div>
      ) : errorMsg ? (
        <div className="rounded-xl bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span>{errorMsg}</span>
        </div>
      ) : filteredScans.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
            <Leaf className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">
            {t("history.emptyTitle", "No Diagnostic Scans Found")}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {selectedCrop === "all"
              ? t(
                  "history.emptyDesc",
                  "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf."
                )
              : t("history.emptyFiltered", "No diagnostic records found for selected crop.")}
          </p>
          <Link href="/scan">
            <Button size="sm" className="gap-2">
              <Camera className="h-4 w-4" />
              <span>{t("history.newScan", "Scan a Leaf Now")}</span>
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredScans.map((scan) => {
            const vernacular =
              scan.vernacularName ||
              getVernacularTitle(scan.predictedCondition, language);
            const isVerified =
              scan.verifierUsed || scan.verificationStatus === "verified";

            return (
              <Card
                key={scan.id}
                className="group flex flex-col justify-between overflow-hidden hover:shadow-md transition-all border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 hover:border-emerald-500/40"
              >
                <div>
                  {/* Thumbnail Image Container with Quick Zoom Overlay */}
                  <div
                    onClick={() => handleOpenInspection(scan)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-muted cursor-pointer border-b"
                  >
                    {scan.imageUrl ? (
                      <img
                        src={scan.imageUrl}
                        alt={scan.predictedCondition}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                        <Leaf className="h-10 w-10 opacity-30" />
                      </div>
                    )}

                    {/* Quick Zoom Indicator Overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white font-semibold text-xs backdrop-blur-[2px]">
                      <Maximize2 className="h-4 w-4" />
                      <span>{t("history.zoomImage", "Inspect & Zoom")}</span>
                    </div>

                    {/* Crop Badge */}
                    <div className="absolute top-2.5 left-2.5">
                      <Badge variant="secondary" className="text-[10px] font-bold shadow-sm backdrop-blur bg-background/90">
                        {scan.predictedCrop}
                      </Badge>
                    </div>

                    {/* Verifier Badge */}
                    <div className="absolute top-2.5 right-2.5">
                      {isVerified ? (
                        <Badge
                          variant="success"
                          className="text-[10px] gap-1 py-0.5 px-2 shadow-sm font-semibold"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>{t("history.cloudVerified", "Cloud Verified")}</span>
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-[10px] gap-1 py-0.5 px-2 shadow-sm font-normal text-muted-foreground bg-background/90"
                        >
                          <Cpu className="h-3 w-3" />
                          <span>{t("history.edgeResolved", "On-Device")}</span>
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-foreground leading-tight truncate">
                          {scan.predictedCondition}
                        </h3>
                        {vernacular && (
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {vernacular}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-primary tabular-nums">
                          {formatPercent(scan.confidence)}
                        </span>
                      </div>
                    </div>

                    {/* Confidence Meter Bar */}
                    <div className="w-full pt-1">
                      <Progress
                        value={Math.round(scan.confidence * 100)}
                        indicatorColor={scan.confidence >= 0.75 ? "bg-primary" : "bg-amber-500"}
                        className="h-1.5"
                      />
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between p-4 pt-2 border-t border-border/60 text-[10px] text-muted-foreground">
                  <span>{formatDate(scan.createdAt)}</span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteScan(scan.id)}
                      disabled={deletingId === scan.id}
                      title={t("history.delete", "Delete Scan")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2.5 gap-1"
                      onClick={() => handleOpenInspection(scan)}
                    >
                      <span>{t("history.details", "Details")}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Ark UI Dialog Modal for High-Resolution Leaf Zoom & Complete Diagnostic Inspection */}
      {activeModalScan && (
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
          <DialogBackdrop />
          <DialogPositioner className="p-3 sm:p-6 overflow-y-auto">
            <DialogContent className="relative max-w-3xl w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-card dark:bg-[#09150e] border border-emerald-500/30 shadow-2xl p-6 space-y-5">
              {/* Modal Header */}
              <div className="space-y-1.5 pr-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" className="text-xs font-bold">
                    {activeModalScan.predictedCrop}
                  </Badge>

                  {activeModalScan.verifierUsed ? (
                    <Badge variant="secondary" className="gap-1 text-[11px] font-semibold text-primary border-primary/30">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t("history.cloudVerified", "Cloud Verified")}</span>
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="gap-1 text-[11px] text-muted-foreground">
                      <Cpu className="h-3.5 w-3.5" />
                      <span>{t("history.edgeResolved", "On-Device SqueezeNet")}</span>
                    </Badge>
                  )}

                  {activeModalScan.isOod && (
                    <Badge variant="destructive" className="text-[10px]">
                      Out-of-Distribution
                    </Badge>
                  )}

                  <span className="text-xs text-muted-foreground ml-auto">
                    {formatDate(activeModalScan.createdAt)}
                  </span>
                </div>

                <DialogTitle className="text-xl sm:text-2xl font-black text-foreground">
                  {activeModalScan.predictedCondition}
                </DialogTitle>

                <DialogDescription className="text-xs text-muted-foreground">
                  {getVernacularTitle(activeModalScan.predictedCondition, language)} &bull;{" "}
                  <span className="italic">{getScientificName(activeModalScan.predictedCondition)}</span>
                </DialogDescription>
              </div>

              {/* High-Resolution Leaf Image Zoom Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Maximize2 className="h-3.5 w-3.5 text-primary" />
                    <span>{t("history.highResPreview", "High-Resolution Leaf Inspection")}</span>
                  </span>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsZoomed(!isZoomed)}
                    className="h-7 px-2.5 text-xs gap-1.5 font-semibold"
                  >
                    {isZoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" />
                        <span>{t("history.zoomOut", "Fit 1x")}</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>{t("history.zoomIn", "Zoom 2x")}</span>
                      </>
                    )}
                  </Button>
                </div>

                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-950/5 dark:bg-slate-900/40 border border-border flex items-center justify-center p-2">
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
                    <div className="h-48 w-full flex items-center justify-center text-muted-foreground">
                      <Leaf className="h-12 w-12 opacity-30" />
                    </div>
                  )}

                  <div className="absolute bottom-2.5 right-2.5">
                    <Badge variant="secondary" className="text-[10px] bg-background/85 backdrop-blur shadow-sm">
                      {isZoomed ? "200% Zoom" : "1080p Optical"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Calibrated Confidence Meter */}
              <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    <span>{t("history.confidenceMeter", "Calibrated Confidence Meter")}</span>
                  </span>
                  <span className="text-sm font-black text-primary tabular-nums">
                    {formatPercent(activeModalScan.confidence)}
                  </span>
                </div>
                <Progress
                  value={Math.round(activeModalScan.confidence * 100)}
                  indicatorColor="bg-primary"
                  className="h-2"
                />
              </div>

              {/* Verifier Rationale */}
              <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>{t("history.verifierRationale", "Cloud Verifier Rationale")}</span>
                </h4>
                <p className="text-xs text-foreground leading-relaxed">
                  {activeModalScan.diagnosticRationale ||
                    (activeModalScan.verifierUsed
                      ? "Cloud secondary verifier validated foliar lesion pattern with high confidence."
                      : t(
                          "history.noRationale",
                          "Local model resolved diagnosis with high margin; escalation threshold not triggered."
                        ))}
                </p>
              </div>

              {/* Phased IPM Remediation Summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-primary" />
                  <span>{t("history.phasedIpmSummary", "Phased IPM Remediation Protocol")}</span>
                </h4>

                <PhasedRemediation
                  remediation={activeModalScan.remediation}
                  condition={activeModalScan.predictedCondition}
                  crop={activeModalScan.predictedCrop}
                  showProgressSummary={false}
                />
              </div>

              {/* Close Button Footer */}
              <div className="flex justify-end pt-2 border-t">
                <Button
                  onClick={() => {
                    setIsModalOpen(false);
                    setActiveModalScan(null);
                  }}
                  variant="outline"
                  size="sm"
                >
                  {t("common.close", "Close")}
                </Button>
              </div>

              <DialogCloseTrigger className="absolute top-4 right-4" />
            </DialogContent>
          </DialogPositioner>
        </DialogRoot>
      )}
    </div>
  );
}
