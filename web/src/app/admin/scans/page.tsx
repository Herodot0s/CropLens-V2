"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useAdminSession } from "@/components/admin/admin-shell";
import {
  AdminScanRecord,
  AdminScanReviewRecord,
  ScanDetailDrawer,
} from "@/components/admin/scan-detail-drawer";
import {
  formatLatencyDisplay,
  getResolutionStageMeta,
  getScanFarmerDisplay,
  sanitizeCropLabel,
} from "@/lib/admin-domain";
import {
  formatReviewedManifestCsv,
  formatTelemetryCsv,
  getReviewedManifestFilename,
  getTelemetryFilename,
  ReviewedManifestExportRow,
  TelemetryExportRow,
  triggerCsvDownload,
} from "@/lib/telemetry-export";
import { formatDate, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
  TableProperties,
} from "lucide-react";

interface PaginationState {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

const FILTER_SELECT_CLASS =
  "w-full min-w-[140px] min-h-[48px] px-3 pr-8 rounded-xs border border-field-border bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/20";

function getVerifierModeValue(scan: AdminScanRecord): string {
  if (scan.verificationStatus === "cloud_overridden") return "cloud_overridden";
  if (scan.verificationStatus === "crop_mismatch") return "crop_mismatch";
  if (scan.verifierUsed) return "cloud_verified";
  return "local_dinov3";
}

function ReviewVerdictBadge({ review }: { review?: AdminScanReviewRecord | null }) {
  if (!review) {
    return (
      <Badge variant="outline" className="font-mono text-xs px-1.5 whitespace-nowrap border-hairline text-ink/70">
        Pending
      </Badge>
    );
  }
  if (review.verdict === "confirmed") {
    return (
      <Badge variant="success" className="font-mono text-xs px-1.5 whitespace-nowrap">
        Confirmed
      </Badge>
    );
  }
  if (review.verdict === "disputed") {
    return (
      <Badge variant="warning" className="font-mono text-xs px-1.5 whitespace-nowrap">
        Disputed
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="font-mono text-xs px-1.5 whitespace-nowrap">
      Unusable
    </Badge>
  );
}

export default function AdminScansPage() {
  const { accessToken } = useAdminSession();

  const [crop, setCrop] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [reviewStatus, setReviewStatus] = useState("all");
  const [days, setDays] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  const [scans, setScans] = useState<AdminScanRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    pageSize: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingMode, setExportingMode] = useState<"none" | "telemetry" | "reviewed_manifest">("none");
  const [selectedScan, setSelectedScan] = useState<AdminScanRecord | null>(null);
  const [queryInitialized, setQueryInitialized] = useState(false);

  // Sync optional initial query params (e.g. ?reviewStatus=unreviewed or ?crop=Tomato)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qCrop = params.get("crop");
      const qOutcome = params.get("outcome");
      const qReview = params.get("reviewStatus");
      const qDays = params.get("days");
      const qSearch = params.get("q");
      if (qCrop) setCrop(qCrop);
      if (qOutcome) setOutcome(qOutcome);
      if (qReview) setReviewStatus(qReview);
      if (qDays) setDays(qDays);
      if (qSearch) {
        setSearchInput(qSearch);
        setDebouncedQuery(qSearch);
      }
    }
    setQueryInitialized(true);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(
    (targetPage: number, mode: "none" | "telemetry" | "reviewed_manifest" = "none") => {
      const params = new URLSearchParams();
      params.set("page", String(targetPage));
      params.set("pageSize", "25");
      params.set("crop", crop);
      params.set("outcome", outcome);
      params.set("reviewStatus", reviewStatus);
      params.set("days", days);
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (mode !== "none") params.set("exportMode", mode);
      return params.toString();
    },
    [crop, outcome, reviewStatus, days, debouncedQuery]
  );

  const loadScans = useCallback(async () => {
    if (!accessToken || !queryInitialized) return;
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString(page, "none");
      const res = await fetch(`/api/admin/scans?${qs}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load campus diagnostic scans.");
      }
      setScans(data.scans || []);
      setPagination(
        data.pagination || {
          page,
          pageSize: 25,
          totalCount: (data.scans || []).length,
          totalPages: 1,
        }
      );
    } catch (err: any) {
      setError(err.message || "Failed to load campus diagnostic scans.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, queryInitialized, buildQueryString, page]);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  const handleExport = async (mode: "telemetry" | "reviewed_manifest") => {
    if (!accessToken) return;
    setExportingMode(mode);
    try {
      const qs = buildQueryString(1, mode);
      const res = await fetch(`/api/admin/scans?${qs}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to export CSV.");
      }
      const rows: AdminScanRecord[] = data.scans || [];
      if (rows.length === 0) {
        toaster.create({
          title: "No matching records",
          description:
            mode === "reviewed_manifest"
              ? "No confirmed or disputed Admin Reviews match the active filters yet."
              : "No scans match the active filters.",
          type: "info",
        });
        return;
      }

      if (mode === "telemetry") {
        const csvRows: TelemetryExportRow[] = rows.map((scan) => ({
          scan_id: scan.id,
          timestamp: scan.createdAt,
          crop: sanitizeCropLabel(scan.predictedCrop, scan.cropContext),
          condition: scan.predictedCondition,
          confidence: scan.confidence,
          verifier_mode: getVerifierModeValue(scan),
          is_ood: scan.isOod,
          latency_ms: scan.inferenceLatencyMs ?? "",
          review_verdict: scan.review?.verdict ?? "",
          corrected_crop: scan.review?.correctedCrop ?? "",
          corrected_condition: scan.review?.correctedCondition ?? "",
        }));
        triggerCsvDownload(formatTelemetryCsv(csvRows), getTelemetryFilename(new Date()));
        toaster.create({
          title: "Telemetry CSV exported",
          description: `Exported ${rows.length} campus diagnostic records.`,
          type: "success",
        });
      } else {
        const manifestRows: ReviewedManifestExportRow[] = rows.map((scan) => {
          const isDisputed = scan.review?.verdict === "disputed";
          const sanitizedCrop = sanitizeCropLabel(scan.predictedCrop, scan.cropContext);
          return {
            image_path: scan.storagePath || scan.imageUrl,
            crop:
              isDisputed && scan.review?.correctedCrop
                ? sanitizeCropLabel(scan.review.correctedCrop)
                : sanitizedCrop,
            class_name:
              isDisputed && scan.review?.correctedCondition
                ? scan.review.correctedCondition
                : scan.predictedCondition,
            split: "field_val",
            scan_id: scan.id,
            review_verdict: scan.review?.verdict || "",
            original_prediction: `${sanitizedCrop}::${scan.predictedCondition}`,
            original_confidence: scan.confidence,
            reviewer_notes: scan.review?.notes || "",
            reviewed_at: scan.review?.updatedAt || "",
          };
        });
        triggerCsvDownload(
          formatReviewedManifestCsv(manifestRows),
          getReviewedManifestFilename(new Date())
        );
        toaster.create({
          title: "Field Ground-Truth CSV exported",
          description: `Exported ${rows.length} reviewed field labels for dataset curation.`,
          type: "success",
        });
      }
    } catch (err: any) {
      toaster.create({
        title: "Export failed",
        description: err.message || "Unable to export records.",
        type: "error",
      });
    } finally {
      setExportingMode("none");
    }
  };

  const handleReviewSaved = (scanId: string, review: AdminScanReviewRecord) => {
    setScans((prev) =>
      prev.map((item) => (item.id === scanId ? { ...item, review } : item))
    );
    setSelectedScan((prev) => (prev && prev.id === scanId ? { ...prev, review } : prev));
    loadScans();
  };

  return (
    <section className="space-y-6">
      {/* Header & Export Toolbar */}
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink/70">
            <TableProperties className="h-4 w-4" />
            <span>Scan Explorer & Review</span>
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Campus Diagnostic Records
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Search and inspect field scans, submit non-destructive pathology reviews, or export field ground truth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleExport("reviewed_manifest")}
            disabled={exportingMode !== "none"}
            className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft text-ink rounded-xs shadow-none"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>
              {exportingMode === "reviewed_manifest"
                ? "Exporting..."
                : "Export Reviewed Ground-Truth CSV"}
            </span>
          </Button>

          <Button
            type="button"
            onClick={() => handleExport("telemetry")}
            disabled={exportingMode !== "none"}
            className="gap-2 min-h-[48px] px-5 bg-[#2a2e2a] hover:bg-[#1e211e] text-white font-semibold rounded-xs shadow-none"
          >
            <Download className="h-4 w-4" />
            <span>
              {exportingMode === "telemetry" ? "Exporting..." : "Export Telemetry CSV"}
            </span>
          </Button>
        </div>
      </div>

      {/* Server-Backed Filter Bar */}
      <div className="rounded-xs border border-hairline bg-canvas p-4 sm:p-5 space-y-4">
        <div className="relative w-full">
          <Search className="h-4 w-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search condition, farmer name/email, or scan ID..."
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xs border border-field-border bg-canvas text-sm text-ink placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-ink/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Filter Crop Species"
            value={crop}
            onChange={(e) => {
              setCrop(e.target.value);
              setPage(1);
            }}
            className={FILTER_SELECT_CLASS}
          >
            <option value="all">All Crops</option>
            <option value="Tomato">Tomato</option>
            <option value="Eggplant">Eggplant</option>
            <option value="Okra">Okra</option>
          </select>

          <select
            aria-label="Filter Resolution Outcome"
            value={outcome}
            onChange={(e) => {
              setOutcome(e.target.value);
              setPage(1);
            }}
            className={FILTER_SELECT_CLASS}
          >
            <option value="all">All Outcomes</option>
            <option value="diseased">Pathology Detected</option>
            <option value="healthy">Healthy Leaf</option>
            <option value="escalated">Cloud Verifier Escalated</option>
            <option value="crop_mismatch">Crop Mismatch Guardrail</option>
            <option value="ood">Unrecognized Leaf (OOD)</option>
          </select>

          <select
            aria-label="Filter Review Status"
            value={reviewStatus}
            onChange={(e) => {
              setReviewStatus(e.target.value);
              setPage(1);
            }}
            className={FILTER_SELECT_CLASS}
          >
            <option value="all">All Reviews</option>
            <option value="unreviewed">Unreviewed</option>
            <option value="confirmed">Confirmed</option>
            <option value="disputed">Disputed</option>
            <option value="unusable_specimen">Unusable</option>
          </select>

          <select
            aria-label="Filter Date Range"
            value={days}
            onChange={(e) => {
              setDays(e.target.value);
              setPage(1);
            }}
            className={FILTER_SELECT_CLASS}
          >
            <option value="all">All Time</option>
            <option value="7">Last 7d</option>
            <option value="30">Last 30d</option>
            <option value="90">Last 90d</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink/70">
          <span>
            Showing {scans.length} of {pagination.totalCount} total matching scans
          </span>
          {(crop !== "all" ||
            outcome !== "all" ||
            reviewStatus !== "all" ||
            days !== "all" ||
            searchInput) && (
              <button
                type="button"
                onClick={() => {
                  setCrop("all");
                  setOutcome("all");
                  setReviewStatus("all");
                  setDays("all");
                  setSearchInput("");
                  setDebouncedQuery("");
                  setPage(1);
                }}
                className="underline underline-offset-4 text-ink font-semibold"
              >
                Reset all filters
              </button>
            )}
        </div>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={loadScans}
            className="min-h-[48px] border-hairline bg-canvas rounded-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Server-Paginated Table */}
      <div className="rounded-xs border border-hairline bg-canvas overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas-soft font-mono text-xs uppercase text-ink/75">
                <th className="py-2.5 px-1.5">Leaf</th>
                <th className="py-2.5 px-1.5">Timestamp & ID</th>
                <th className="py-2.5 px-1.5">Farmer</th>
                <th className="py-2.5 px-1.5">Predicted Diagnosis</th>
                <th className="py-2.5 px-1.5">Confidence</th>
                <th className="py-2.5 px-1.5">Resolution</th>
                <th className="py-2.5 px-1.5">Latency</th>
                <th className="py-2.5 px-1.5">Admin Review</th>
                <th className="py-2.5 px-1.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-ink/70">
                    Loading campus diagnostic records...
                  </td>
                </tr>
              ) : scans.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-ink/70">
                    No diagnostic records match the current filters.
                  </td>
                </tr>
              ) : (
                scans.map((scan) => {
                  const stage = getResolutionStageMeta(scan);
                  const cropLabel = sanitizeCropLabel(scan.predictedCrop, scan.cropContext);
                  const farmer = getScanFarmerDisplay(scan);
                  return (
                    <tr
                      key={scan.id}
                      onClick={() => setSelectedScan(scan)}
                      className="hover:bg-canvas-tint/60 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-1.5">
                        <img
                          src={scan.imageUrl}
                          alt={`${cropLabel} leaf`}
                          className="h-9 w-9 shrink-0 object-cover rounded-xs border border-hairline bg-canvas-soft"
                        />
                      </td>
                      <td className="py-2.5 px-1.5 max-w-[104px] leading-tight">
                        <div className="font-mono text-xs text-ink">
                          {formatDate(scan.createdAt)}
                        </div>
                        <div className="font-mono text-xs text-ink/60">
                          {scan.id.slice(0, 8)}…
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5 text-xs text-ink/85 max-w-[100px]">
                        <div
                          title={farmer.primaryLabel}
                          className={
                            farmer.isAnonymized
                              ? "font-medium text-ink/70 italic truncate"
                              : "font-medium text-ink truncate"
                          }
                        >
                          {farmer.primaryLabel}
                        </div>
                        <div
                          title={farmer.secondaryLabel}
                          className={
                            farmer.isAnonymized
                              ? "text-ink/55 truncate"
                              : "text-ink/65 truncate"
                          }
                        >
                          {farmer.secondaryLabel}
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5 max-w-[136px] leading-snug">
                        <div className="font-medium text-ink text-xs">
                          {cropLabel} — {scan.predictedCondition}
                        </div>
                        {scan.review?.verdict === "disputed" && scan.review.correctedCondition && (
                          <div className="font-mono text-xs text-amber-800 mt-0.5">
                            Corrected:{" "}
                            {scan.review.correctedCrop
                              ? sanitizeCropLabel(scan.review.correctedCrop)
                              : cropLabel}{" "}
                            — {scan.review.correctedCondition}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-1.5 font-mono text-xs tabular-nums text-ink whitespace-nowrap">
                        {formatPercent(scan.confidence)}
                      </td>
                      <td className="py-2.5 px-1.5">
                        <Badge variant={stage.tone} className="font-mono text-xs px-1.5 whitespace-nowrap">
                          {stage.label}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-1.5 font-mono text-xs tabular-nums text-ink/80 whitespace-nowrap">
                        {formatLatencyDisplay(scan.inferenceLatencyMs)}
                      </td>
                      <td className="py-2.5 px-1.5">
                        <ReviewVerdictBadge review={scan.review} />
                      </td>
                      <td className="py-2.5 px-1.5 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedScan(scan);
                          }}
                          className="min-h-[48px] px-2 gap-1 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Review</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="border-t border-hairline bg-canvas-soft px-4 py-3 flex items-center justify-between gap-4">
          <span className="font-mono text-xs text-ink/75">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-3.5 gap-1 border-hairline bg-canvas rounded-xs text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[44px] px-3.5 gap-1 border-hairline bg-canvas rounded-xs text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <ScanDetailDrawer
        scan={selectedScan}
        open={Boolean(selectedScan)}
        onOpenChange={(open) => {
          if (!open) setSelectedScan(null);
        }}
        accessToken={accessToken}
        onReviewSaved={handleReviewSaved}
      />
    </section>
  );
}
