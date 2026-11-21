"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { useOptionalAuthProfile } from "@/components/auth-provider";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import { SegmentGroup } from "@/components/ui/segment-group";
import { resolveActiveAdvisory } from "@/lib/advisory";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import {
  AlertCircle,
  Archive,
  Camera,
  Filter,
  Leaf,
  LogIn,
  User,
} from "lucide-react";
import "./_components/history.css";
import { HistoryHeroTrio } from "./_components/HistoryHeroTrio";
import { HistoryRecordCard } from "./_components/HistoryRecordCard";
import { HistoryInspectionDialog } from "./_components/HistoryInspectionDialog";
import {
  CROP_THEME,
  sanitizeScanCrop,
  withSanitizedCrop,
  type ScanRecord,
} from "./_components/types";

export type { HistoryScanRecord } from "./_components/types";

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
  const sharedAuth = useOptionalAuthProfile();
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
        label: tDiag("history.allCrops", "All Crops"),
      },
      {
        id: "tomato",
        label: tDiag("history.tomato", "Tomato"),
        cropKey: "Tomato" as const,
      },
      {
        id: "eggplant",
        label: tDiag("history.eggplant", "Eggplant"),
        cropKey: "Eggplant" as const,
      },
      {
        id: "okra",
        label: tDiag("history.okra", "Okra"),
        cropKey: "Okra" as const,
      },
    ],
    [tDiag]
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
        throw new Error(tDiag("history.loading", "Loading saved leaf scans..."));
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
    const confirmPrompt = tDiag(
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
        setIsPrescriptionOpen(false);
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

  const handleSelectModalScan = (scan: ScanRecord) => {
    setActiveModalScan(scan);
    setIsZoomed(false);
  };

  const isGuestView = isAuthenticated === false && scans.length === 0;
  const showProfileAction =
    isAuthenticated === true ||
    (isAuthenticated !== false && Boolean(sharedAuth?.profile));
  const hasHeroPlates = filteredScans.some((scan) => Boolean(scan.imageUrl));

  const eyebrowContent = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-xs text-ink/75 font-semibold inline-flex items-center gap-1.5">
        <Archive className="h-3.5 w-3.5 text-brand-mark shrink-0" aria-hidden="true" />
        <span>{tDiag("history.archiveEyebrow", "Saved Leaf Scans")}</span>
      </span>
      <span className="text-hairline" aria-hidden="true">•</span>
      <span className="font-mono text-xs text-ink/70">
        QCU Urban Agriculture
      </span>
    </div>
  );

  const headingBlock = (
    <div className="space-y-3">
      <h1 className="history-enter-1 font-serif text-[32px] sm:text-4xl lg:text-[44px] font-normal text-ink leading-[1.12]">
        {tDiag("history.title", "Scan History")}
      </h1>
      <div
        className="history-enter-2 w-10 h-1 bg-accent-gold rounded-none"
        aria-hidden="true"
      />
      <p className="history-enter-3 font-sans text-sm sm:text-base text-ink/80 leading-[1.55] max-w-[54ch]">
        {tDiag(
          "history.subtitle",
          "Review your past leaf scans, disease details, and recommended care steps."
        )}
      </p>
    </div>
  );

  const profileActionLink = showProfileAction ? (
    <Link
      href="/profile"
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "history-btn-step min-h-[48px] px-4 rounded-xs border border-field-border bg-canvas hover:bg-canvas-soft hover:border-ink text-ink text-xs sm:text-sm font-semibold gap-2 shadow-none field-touch-target"
      )}
    >
      <User className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{tDiag("history.myProfile", "My Profile")}</span>
    </Link>
  ) : null;

  const newScanActionLink = (
    <Link
      href="/scan"
      className={cn(
        buttonVariants({ size: "lg" }),
        "history-btn-step w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs text-xs sm:text-sm font-semibold gap-2 shadow-none field-touch-target"
      )}
    >
      <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{tDiag("history.newScan", "New Scan")}</span>
    </Link>
  );

  return (
    <div
      className="min-h-screen bg-canvas text-ink antialiased overflow-x-hidden selection:bg-accent-gold-soft selection:text-ink"
      lang={diagnosticLanguage}
    >
      {/* =====================================================================
          BAND 1: Specimen-Led Opening Archive Band (Warm Linen Rung 4)
          ===================================================================== */}
      <section
        aria-label={tDiag("history.title", "Scan History")}
        className="w-full bg-canvas-warm border-b border-hairline pt-5 pb-7 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12"
      >
        <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-8">
          {hasHeroPlates ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {eyebrowContent}
                  <DiagnosticLanguageToggle size="sm" />
                </div>

                {headingBlock}

                <div className="history-enter-4 flex flex-wrap items-center gap-3 pt-1">
                  {profileActionLink}
                  {newScanActionLink}
                </div>
              </div>

              <div className="lg:col-span-6 min-w-0">
                <HistoryHeroTrio
                  scans={filteredScans}
                  diagnosticLanguage={diagnosticLanguage}
                  tDiag={tDiag}
                  onInspect={handleOpenInspection}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
              <div className="space-y-3 max-w-2xl min-w-0">
                {eyebrowContent}
                {headingBlock}
              </div>

              <div className="history-enter-4 flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                <DiagnosticLanguageToggle size="sm" />
                {profileActionLink}
                {newScanActionLink}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          BAND 2: Full-Bleed In-Flow Crop Filter Console (Rung 2: bg-canvas-soft)
          ===================================================================== */}
      {!isGuestView && (
        <section
          aria-label={tDiag("history.filterCrop", "Crop Filter")}
          className="w-full bg-canvas-soft border-b border-hairline py-4 sm:py-5"
        >
          <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink/75 inline-flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-ink shrink-0" aria-hidden="true" />
                <span>{tDiag("history.filterCrop", "Crop Filter")}</span>
              </span>
              <span className="font-mono text-xs text-ink/75 tabular-nums">
                {filteredScans.length} {tDiag("history.recordsCount", "saved scans")}
              </span>
            </div>

            <SegmentGroup
              value={selectedCrop}
              onValueChange={(details) => {
                if (details.value) {
                  setSelectedCrop(details.value);
                }
              }}
              className="history-segment-group grid grid-cols-2 sm:grid-cols-4 gap-2 w-full bg-canvas p-1.5 rounded-xs border border-hairline shadow-none"
            >
              <SegmentGroup.Indicator className="pointer-events-none rounded-xs bg-[#2a2e2a] border border-[#2a2e2a] shadow-none transition-[transform,left,top,width,height] duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]" />
              {cropOptions.map((opt) => {
                const cropTheme = opt.cropKey ? CROP_THEME[opt.cropKey] : null;
                const isChecked = selectedCrop === opt.id;

                return (
                  <SegmentGroup.Item
                    key={opt.id}
                    value={opt.id}
                    className="field-touch-target min-h-[48px] px-3 py-2 flex items-center justify-center gap-2 text-center rounded-xs border border-transparent data-[state=checked]:bg-[#2a2e2a] data-[state=checked]:border-[#2a2e2a] data-[state=checked]:text-white text-ink/80 data-[state=unchecked]:hover:text-ink data-[state=unchecked]:hover:bg-canvas-tint transition-colors cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {cropTheme && (
                      <span
                        className={cn(
                          "relative z-10 h-2 w-2 rounded-full shrink-0",
                          isChecked ? cropTheme.activeDotClass : cropTheme.dotClass
                        )}
                        aria-hidden="true"
                      />
                    )}
                    <SegmentGroup.ItemText className="relative z-10 font-sans text-xs sm:text-sm font-semibold leading-tight">
                      {opt.label}
                    </SegmentGroup.ItemText>
                    <SegmentGroup.ItemControl />
                  </SegmentGroup.Item>
                );
              })}
            </SegmentGroup>
          </div>
        </section>
      )}

      {/* =====================================================================
          BAND 3: Saved Leaf Scans Archive Grid & States (Rung 1: bg-canvas)
          ===================================================================== */}
      <section
        aria-label={tDiag("history.archiveEyebrow", "Saved Leaf Scans")}
        className="w-full bg-canvas pt-7 sm:pt-10 lg:pt-12 pb-24 md:pb-8"
      >
        <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-8">
          {loading ? (
            <div className="space-y-5" role="status" aria-live="polite">
              <p className="font-mono text-xs text-ink/70">
                {tDiag("history.loading", "Loading saved leaf scans...")}
              </p>

              {/* Mobile Row Skeletons (<640px) */}
              <div className="space-y-2.5 sm:hidden" aria-hidden="true">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3.5 p-3 min-h-[84px] rounded-md border border-hairline bg-canvas shadow-none"
                  >
                    <div className="h-[72px] w-[72px] shrink-0 rounded-xs bg-canvas-warm animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 rounded-xs bg-canvas-warm animate-pulse" />
                      <div className="flex gap-1.5">
                        <div className="h-5 w-16 rounded-xs bg-canvas-soft animate-pulse" />
                        <div className="h-5 w-24 rounded-xs bg-canvas-soft animate-pulse" />
                      </div>
                      <div className="h-3 w-28 rounded-xs bg-canvas-tint animate-pulse" />
                    </div>
                    <div className="h-11 w-11 shrink-0 rounded-xs bg-canvas-soft animate-pulse" />
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet Herbarium Card Skeletons (sm:+) */}
              <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-hidden="true">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between overflow-hidden rounded-md border border-hairline bg-canvas shadow-none"
                  >
                    <div>
                      <div className="h-[2px] w-full bg-canvas-warm" />
                      <div className="aspect-[4/3] w-full bg-canvas-warm animate-pulse border-b border-hairline" />
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="h-5 w-20 rounded-xs bg-canvas-warm animate-pulse" />
                          <div className="h-5 w-24 rounded-xs bg-canvas-soft animate-pulse" />
                        </div>
                        <div className="h-5 w-4/5 rounded-xs bg-canvas-warm animate-pulse" />
                        <div className="h-1.5 w-full bg-canvas-warm animate-pulse" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between px-5 py-3 border-t border-hairline bg-canvas-soft">
                      <div className="h-3.5 w-24 rounded-xs bg-canvas-warm animate-pulse" />
                      <div className="flex items-center gap-2">
                        <div className="h-12 w-12 rounded-xs bg-canvas-warm animate-pulse" />
                        <div className="h-12 w-24 rounded-xs bg-canvas-warm animate-pulse" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : errorMsg ? (
            <div
              role="alert"
              className="border border-error/40 bg-canvas-soft rounded-md p-4 text-xs sm:text-sm text-error flex items-center gap-2.5 shadow-none"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : isGuestView ? (
            <div
              data-testid="history-guest-callout"
              className="rounded-md border border-hairline bg-canvas-soft overflow-hidden shadow-none"
            >
              <div className="h-[3px] w-full bg-band-forest" aria-hidden="true" />
              <div className="p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xs bg-canvas border border-hairline text-ink">
                    <LogIn className="h-5 w-5 text-brand-mark" aria-hidden="true" />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink leading-[1.24]">
                      {diagnosticLanguage === "fil"
                        ? "Mag-sign in para ma-save ang mga Scan"
                        : "Sign in to save Diagnostic Scan Records"}
                    </h2>
                    <p className="font-sans text-xs sm:text-sm text-ink/75 leading-relaxed">
                      {diagnosticLanguage === "fil" ? (
                        <>
                          Ang mga guest scan sa <span className="font-mono">/scan</span> ay pansamantala lang at nawawala pagkatapos ng session.{" "}
                          Ang mga <span className="font-semibold text-ink">Diagnostic Scan Record</span> ay naka-save sa bawat naka-sign in na{" "}
                          <span className="font-semibold text-ink">Urban Farmer</span> account.
                        </>
                      ) : (
                        <>
                          Guest scans on <span className="font-mono">/scan</span> are ephemeral and cleared after your session.{" "}
                          <span className="font-semibold text-ink">Diagnostic Scan Records</span> are saved per signed-in{" "}
                          <span className="font-semibold text-ink">Urban Farmer</span> account.
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <Link
                    href="/auth/login?next=/history"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "history-btn-step w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs text-xs sm:text-sm font-semibold gap-2 shadow-none field-touch-target"
                    )}
                  >
                    <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{diagnosticLanguage === "fil" ? "Mag-sign In" : "Sign In"}</span>
                  </Link>
                  <Link
                    href="/scan"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "history-btn-step w-full sm:w-auto min-h-[48px] px-6 rounded-xs border border-field-border bg-canvas hover:bg-canvas-tint hover:border-ink text-ink text-xs sm:text-sm font-semibold gap-2 shadow-none field-touch-target"
                    )}
                  >
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{diagnosticLanguage === "fil" ? "Mag-scan ng Dahon" : "Scan a Leaf"}</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : filteredScans.length === 0 ? (
            <div className="rounded-md border border-hairline bg-canvas-soft overflow-hidden shadow-none">
              <div className="h-[3px] w-full bg-accent-gold" aria-hidden="true" />
              <div className="p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xs bg-canvas border border-hairline text-ink">
                    <Leaf className="h-5 w-5 text-brand-mark" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="font-serif text-xl sm:text-2xl font-normal text-ink leading-[1.24]">
                      {tDiag("history.emptyTitle", "No Saved Scans Yet")}
                    </h2>
                    <p className="font-sans text-xs sm:text-sm text-ink/75 leading-relaxed">
                      {selectedCrop === "all"
                        ? tDiag(
                            "history.emptyDesc",
                            "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf."
                          )
                        : tDiag("history.emptyFiltered", "No saved scans found for the selected crop.")}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <Link
                    href="/scan"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "history-btn-step w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs text-xs sm:text-sm font-semibold gap-2 shadow-none field-touch-target"
                    )}
                  >
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tDiag("history.newScan", "New Scan")}</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
              {filteredScans.map((scan) => (
                <HistoryRecordCard
                  key={scan.id}
                  scan={scan}
                  diagnosticLanguage={diagnosticLanguage}
                  tDiag={tDiag}
                  deletingId={deletingId}
                  onInspect={handleOpenInspection}
                  onDelete={handleDeleteScan}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <HistoryInspectionDialog
        scan={activeModalScan}
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) {
            setActiveModalScan(null);
            setIsZoomed(false);
            setIsPrescriptionOpen(false);
          }
        }}
        filteredScans={filteredScans}
        onSelectScan={handleSelectModalScan}
        diagnosticLanguage={diagnosticLanguage}
        tDiag={tDiag}
        isZoomed={isZoomed}
        onToggleZoom={() => setIsZoomed((prev) => !prev)}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        isPrescriptionOpen={isPrescriptionOpen}
      />

      {activeModalScan && (() => {
        const modalSanitizedScan = withSanitizedCrop(activeModalScan);
        const modalSanitizedCrop = modalSanitizedScan.predictedCrop;
        const modalAdv = resolveActiveAdvisory(modalSanitizedScan, diagnosticLanguage);

        return (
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
        );
      })()}
    </div>
  );
}
