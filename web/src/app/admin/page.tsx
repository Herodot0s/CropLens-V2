"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAdminSession } from "@/components/admin/admin-shell";
import {
  AdminScanRecord,
  AdminScanReviewRecord,
  ScanDetailDrawer,
} from "@/components/admin/scan-detail-drawer";
import { useLanguage } from "@/components/language-provider";
import {
  classifyConditionTier,
  formatLatencyDisplay,
  getResolutionStageMeta,
  getScanFarmerDisplay,
  getVerifierModeValue,
  OutbreakSignal,
  sanitizeCropLabel,
} from "@/lib/admin-domain";
import {
  formatTelemetryCsv,
  getTelemetryFilename,
  TelemetryExportRow,
  triggerCsvDownload,
} from "@/lib/telemetry-export";
import { cn, formatDate, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from "@/components/ui/tabs";
import { toaster } from "@/components/ui/toast";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Cpu,
  Download,
  Eye,
  Gauge,
  Leaf,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";

interface TelemetryPayload {
  totalScans: number;
  totalUsers: number;
  totalFarmers: number;
  totalAdmins: number;
  suspendedUsers: number;
  verifierEscalations: number;
  verifierEscalationRate: number;
  outbreakAlerts: number;
  outbreakSignals: OutbreakSignal[];
  windowDays: number;
  minCount: number;
  avgLatencyMs: number | null;
  latency: {
    p50Ms: number | null;
    p95Ms: number | null;
    meanMs: number | null;
    sampleCount: number;
  };
  cascadeBreakdown: {
    localResolved: number;
    cloudVerified: number;
    cloudOverridden: number;
    verifierDissent: number;
    cropMismatch: number;
    oodRejected: number;
    integrityRejected?: number;
  };
  reviewSummary: {
    totalReviewed: number;
    confirmed: number;
    disputed: number;
    unusable: number;
    pendingReview: number;
  };
  cropDistribution: Array<{ crop: string; count: number }>;
  conditionFrequency: Array<{ condition: string; crop: string; count: number }>;
  recentScans: AdminScanRecord[];
}

function ReviewVerdictBadge({ review }: { review?: AdminScanReviewRecord | null }) {
  if (!review) {
    return (
      <Badge variant="outline" className="font-mono text-xs border-hairline text-ink/70">
        Pending Review
      </Badge>
    );
  }
  if (review.verdict === "confirmed") {
    return (
      <Badge variant="success" className="font-mono text-xs">
        Confirmed
      </Badge>
    );
  }
  if (review.verdict === "disputed") {
    return (
      <Badge variant="warning" className="font-mono text-xs">
        Disputed
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="font-mono text-xs">
      Unusable Specimen
    </Badge>
  );
}

export default function AdminOverviewPage() {
  const { accessToken } = useAdminSession();
  const { t } = useLanguage();

  const [telemetry, setTelemetry] = useState<TelemetryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCrop, setFilterCrop] = useState("all");
  const [isExporting, setIsExporting] = useState(false);
  const [selectedScan, setSelectedScan] = useState<AdminScanRecord | null>(null);

  const loadTelemetry = useCallback(
    async (silent = false) => {
      if (!accessToken) return;
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const res = await fetch("/api/admin/telemetry?windowDays=7&minCount=3", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load campus telemetry.");
        }
        setTelemetry(data.telemetry);
      } catch (err: any) {
        setError(err.message || "Failed to load campus telemetry.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken]
  );

  useEffect(() => {
    loadTelemetry(false);
  }, [loadTelemetry]);

  const filteredRecords = useMemo(() => {
    const records = telemetry?.recentScans || [];
    const q = searchQuery.trim().toLowerCase();
    return records.filter((scan) => {
      const cropLabel = sanitizeCropLabel(scan.predictedCrop, scan.cropContext);
      if (filterCrop !== "all" && cropLabel.toLowerCase() !== filterCrop.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        scan.id.toLowerCase().includes(q) ||
        cropLabel.toLowerCase().includes(q) ||
        scan.predictedCondition.toLowerCase().includes(q) ||
        (scan.user?.fullName || "").toLowerCase().includes(q) ||
        (scan.user?.email || "").toLowerCase().includes(q)
      );
    });
  }, [telemetry?.recentScans, searchQuery, filterCrop]);

  const handleExportCsv = () => {
    if (!filteredRecords.length) {
      toaster.create({
        title: "No rows to export",
        description: "Adjust your search or crop filter first.",
        type: "info",
      });
      return;
    }

    setIsExporting(true);
    try {
      const rows: TelemetryExportRow[] = filteredRecords.map((scan) => ({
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
        rejection_reason: scan.rejectionReason ?? "",
      }));

      const csvContent = formatTelemetryCsv(rows);
      triggerCsvDownload(csvContent, getTelemetryFilename(new Date()));
      toaster.create({
        title: "Export complete",
        description: t("admin.exportSuccess", "Telemetry CSV exported successfully."),
        type: "success",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleReviewSaved = (scanId: string, review: AdminScanReviewRecord) => {
    setTelemetry((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recentScans: prev.recentScans.map((item) =>
          item.id === scanId ? { ...item, review } : item
        ),
      };
    });
    setSelectedScan((prev) => (prev && prev.id === scanId ? { ...prev, review } : prev));
    loadTelemetry(true);
  };

  if (loading && !telemetry) {
    return (
      <div className="space-y-6">
        <div className="rounded-xs border border-hairline bg-canvas p-8 space-y-4">
          <div className="h-6 w-56 rounded-xs bg-canvas-warm animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-32 rounded-xs border border-hairline bg-canvas-soft animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const maxCropCount = Math.max(
    1,
    ...(telemetry?.cropDistribution.map((c) => c.count) || [1])
  );
  const maxConditionCount = Math.max(
    1,
    ...(telemetry?.conditionFrequency.map((c) => c.count) || [1])
  );

  return (
    <section
      aria-label={t("admin.title", "QCU Urban Farming Admin Console")}
      className="space-y-6"
    >
      {/* Overview Action Header */}
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-normal text-ink">
            Campus Overview
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Live summary across Tomato, Eggplant, and Okra diagnostics, review queue, and outbreak triggers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => loadTelemetry(true)}
            disabled={refreshing}
            className="gap-2 min-h-[48px] px-4 border border-hairline bg-canvas hover:bg-canvas-soft text-ink rounded-xs shadow-none"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </Button>

          <Button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting || !filteredRecords.length}
            className="gap-2 min-h-[48px] px-5 bg-[#2a2e2a] hover:bg-[#1e211e] text-white font-semibold rounded-xs shadow-none"
          >
            <Download className="h-4 w-4" />
            <span>
              {isExporting
                ? t("admin.exporting", "Exporting...")
                : t("admin.exportCsv", "Export Telemetry CSV")}
            </span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-destructive font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => loadTelemetry(false)}
            className="min-h-[48px] border-hairline bg-canvas rounded-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Outbreak Signals Strip */}
      {telemetry && telemetry.outbreakSignals.length > 0 ? (
        <div className="rounded-xs border border-amber-500/40 bg-amber-500/5 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0" />
              <div>
                <h3 className="font-serif text-lg text-ink">
                  {telemetry.outbreakSignals.length} Active Outbreak{" "}
                  {telemetry.outbreakSignals.length === 1 ? "Signal" : "Signals"} (Last{" "}
                  {telemetry.windowDays} Days)
                </h3>
                <p className="font-sans text-xs text-ink/75">
                  Triggered when {telemetry.minCount}+ non-healthy campus scans confirm the same crop pathology inside {telemetry.windowDays} days.
                </p>
              </div>
            </div>
            <Link
              href="/admin/surveillance"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[48px] border-hairline bg-canvas hover:bg-canvas-soft rounded-xs gap-2"
              )}
            >
              <span>Open Surveillance</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {telemetry.outbreakSignals.slice(0, 3).map((signal) => {
              const signalCrop = sanitizeCropLabel(signal.crop);
              return (
                <div
                  key={`${signalCrop}-${signal.condition}`}
                  className="rounded-xs border border-amber-500/30 bg-canvas p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider font-semibold text-amber-800">
                      {signalCrop}
                    </span>
                    <Badge variant="warning" className="font-mono text-xs">
                      {signal.count} cases
                    </Badge>
                  </div>
                  <p className="font-sans text-sm font-semibold text-ink">
                    {signal.condition}
                  </p>
                  <p className="font-mono text-xs text-ink/70">
                    {signal.uniqueFarmers} {signal.uniqueFarmers === 1 ? "farmer" : "farmers"} • Avg conf{" "}
                    {formatPercent(signal.avgConfidence)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : telemetry ? (
        <div className="rounded-xs border border-hairline bg-canvas px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
            <p className="font-sans text-sm text-ink/85">
              No active outbreak clusters detected over the last {telemetry.windowDays} days (threshold: {telemetry.minCount}+ cases per condition).
            </p>
          </div>
          <Link href="/admin/surveillance" className="text-sm font-medium text-ink underline underline-offset-4">
            Configure thresholds
          </Link>
        </div>
      ) : null}

      {/* Ark UI Tabs Workspace */}
      {telemetry && (
        <TabsRoot value={activeTab} onValueChange={(details) => setActiveTab(details.value)} className="space-y-5">
          <TabsList className="w-full sm:w-auto flex flex-wrap gap-1 rounded-xs border border-hairline bg-canvas p-1.5 h-auto">
            <TabsTrigger value="overview" className="min-h-[44px] px-4 rounded-xs text-sm">
              {t("admin.tabOverview", "Overview")}
            </TabsTrigger>
            <TabsTrigger value="distribution" className="min-h-[44px] px-4 rounded-xs text-sm">
              {t("admin.tabDistribution", "Disease Distribution")}
            </TabsTrigger>
            <TabsTrigger value="records" className="min-h-[44px] px-4 rounded-xs text-sm">
              {t("admin.tabRecords", "Diagnostic Records")}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="space-y-6 mt-0">
            {/* 4 Primary KPI Wells */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-ink/70">
                  <span>{t("admin.totalScans", "Total Campus Scans")}</span>
                  <Activity className="h-4 w-4 text-ink/60" />
                </div>
                <p className="font-mono text-3xl font-bold text-ink tabular-nums">
                  {telemetry.totalScans}
                </p>
                <p className="font-sans text-xs text-ink/75 leading-relaxed">
                  {t(
                    "admin.totalScansDesc",
                    "Processed across Tomato, Eggplant, and Okra plots"
                  )}
                </p>
              </div>

              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-ink/70">
                  <span>{t("admin.verifierEscalation", "Cloud Verifier Escalations")}</span>
                  <Sparkles className="h-4 w-4 text-ink/60" />
                </div>
                <p className="font-mono text-3xl font-bold text-ink tabular-nums">
                  {formatPercent(telemetry.verifierEscalationRate)}
                </p>
                <p className="font-sans text-xs text-ink/75 leading-relaxed">
                  {telemetry.verifierEscalations} scans escalated •{" "}
                  {t(
                    "admin.verifierEscalationDesc",
                    "Scans escalated to multimodal cloud verification"
                  )}
                </p>
              </div>

              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-ink/70">
                  <span>{t("admin.outbreakAlerts", "Outbreak Signals (7d)")}</span>
                  <ShieldAlert className="h-4 w-4 text-ink/60" />
                </div>
                <p className="font-mono text-3xl font-bold text-ink tabular-nums">
                  {telemetry.outbreakAlerts}
                </p>
                <p className="font-sans text-xs text-ink/75 leading-relaxed">
                  {t(
                    "admin.outbreakAlertsDesc",
                    "Conditions with 3+ confirmed campus scans in the past 7 days"
                  )}
                </p>
              </div>

              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-ink/70">
                  <span>{t("admin.avgLatency", "Median Inference Speed")}</span>
                  <Gauge className="h-4 w-4 text-ink/60" />
                </div>
                <p className="font-mono text-3xl font-bold text-ink tabular-nums">
                  {formatLatencyDisplay(telemetry.avgLatencyMs)}
                </p>
                <p className="font-sans text-xs text-ink/75 leading-relaxed">
                  {telemetry.latency?.p95Ms
                    ? `p95: ${formatLatencyDisplay(telemetry.latency.p95Ms)} across ${telemetry.latency.sampleCount} timed scans`
                    : t("admin.avgLatencyDesc", "Measured p50 / p95 diagnostic response time")}
                </p>
              </div>
            </div>

            {/* Governance, Cascade & Action Hub */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Campus Accounts & Review Summary */}
              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg text-ink">Campus Governance</h3>
                  <Users className="h-4 w-4 text-ink/60" />
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-3">
                    <dt className="font-sans text-xs text-ink/70">
                      {t("admin.urbanFarmers", "Urban Farmers")}
                    </dt>
                    <dd className="font-mono text-xl font-semibold text-ink tabular-nums mt-0.5">
                      {telemetry.totalFarmers}
                    </dd>
                  </div>
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-3">
                    <dt className="font-sans text-xs text-ink/70">
                      {t("admin.accounts", "Total Accounts")}
                    </dt>
                    <dd className="font-mono text-xl font-semibold text-ink tabular-nums mt-0.5">
                      {telemetry.totalUsers}
                    </dd>
                  </div>
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-3">
                    <dt className="font-sans text-xs text-ink/70">Pending Review</dt>
                    <dd className="font-mono text-xl font-semibold text-ink tabular-nums mt-0.5">
                      {telemetry.reviewSummary.pendingReview}
                    </dd>
                  </div>
                  <div className="rounded-xs border border-hairline bg-canvas-soft p-3">
                    <dt className="font-sans text-xs text-ink/70">Reviewed Scans</dt>
                    <dd className="font-mono text-xl font-semibold text-ink tabular-nums mt-0.5">
                      {telemetry.reviewSummary.totalReviewed}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href="/admin/users" className="text-xs font-semibold text-ink underline underline-offset-4">
                    Manage Users ({telemetry.suspendedUsers} suspended) →
                  </Link>
                </div>
              </div>

              {/* Cascade Resolution Mix */}
              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg text-ink">Cascade Resolution</h3>
                  <Leaf className="h-4 w-4 text-ink/60" />
                </div>
                <ul className="space-y-2.5 text-sm">
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Local DINOv3 Resolved</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {telemetry.cascadeBreakdown.localResolved}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Cloud Verifier Confirmed</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {telemetry.cascadeBreakdown.cloudVerified}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Cloud Verifier Overridden</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {telemetry.cascadeBreakdown.cloudOverridden}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Crop Mismatch Guardrail</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {telemetry.cascadeBreakdown.cropMismatch}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Unrecognized Leaf (OOD)</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {telemetry.cascadeBreakdown.oodRejected}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ink/80">Integrity Rejected</span>
                    <span
                      data-testid="overview-integrity-rejected-count"
                      className="font-mono font-semibold text-ink tabular-nums"
                    >
                      {telemetry.cascadeBreakdown.integrityRejected ?? 0}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Dedicated Workspaces */}
              <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg text-ink">Admin Workspaces</h3>
                  <ClipboardList className="h-4 w-4 text-ink/60" />
                </div>
                <div className="space-y-2.5">
                  <Link
                    href="/admin/scans"
                    className="flex items-center justify-between rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint px-4 py-3 min-h-[48px] transition-colors"
                  >
                    <span className="text-sm font-medium text-ink">
                      Scan Explorer & Ground-Truth Export
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink/70" />
                  </Link>
                  <Link
                    href="/admin/model"
                    className="flex items-center justify-between rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint px-4 py-3 min-h-[48px] transition-colors"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-ink">
                      <Cpu className="h-4 w-4 text-ink/70" />
                      Model Health & Acceptance Gates
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink/70" />
                  </Link>
                  <Link
                    href="/admin/audit"
                    className="flex items-center justify-between rounded-xs border border-hairline bg-canvas-soft hover:bg-canvas-tint px-4 py-3 min-h-[48px] transition-colors"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-ink">
                      <ClipboardList className="h-4 w-4 text-ink/70" />
                      Admin Action Log
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink/70" />
                  </Link>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: DISEASE DISTRIBUTION */}
          <TabsContent value="distribution" className="space-y-6 mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Crop Species Breakdown */}
              <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-ink">
                      {t("admin.cropSpeciesDistribution", "Scans by Crop Species")}
                    </h3>
                    <p className="font-sans text-xs text-ink/75 mt-1">
                      {t(
                        "admin.cropSpeciesDesc",
                        "Share of campus leaf examinations by crop species."
                      )}
                    </p>
                  </div>
                  <Link href="/admin/surveillance" className="text-xs font-semibold text-ink underline underline-offset-4 shrink-0">
                    Full Analytics →
                  </Link>
                </div>

                {telemetry.cropDistribution.length === 0 ? (
                  <p className="font-sans text-sm text-ink/70 py-4">
                    {t("admin.noRecords", "No diagnostic records match the current filters.")}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {telemetry.cropDistribution.map((item, idx) => {
                      const cropLabel = sanitizeCropLabel(item.crop);
                      const pct = telemetry.totalScans
                        ? (item.count / telemetry.totalScans) * 100
                        : 0;
                      return (
                        <div key={`${cropLabel}-${idx}`} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-ink">{cropLabel}</span>
                            <span className="font-mono text-xs text-ink/80 tabular-nums">
                              {item.count} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <Progress
                            value={Math.round((item.count / maxCropCount) * 100)}
                            className="h-2.5 bg-canvas-warm"
                            indicatorColor="bg-[#2a2e2a]"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Prevalent Foliar Conditions */}
              <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
                <div>
                  <h3 className="font-serif text-xl text-ink">
                    {t("admin.prevalentConditions", "Prevalent Foliar Pathologies")}
                  </h3>
                  <p className="font-sans text-xs text-ink/75 mt-1">
                    {t(
                      "admin.prevalentConditionsDesc",
                      "Most frequently detected diseases, pests, and healthy leaves."
                    )}
                  </p>
                </div>

                {telemetry.conditionFrequency.length === 0 ? (
                  <p className="font-sans text-sm text-ink/70 py-4">
                    {t("admin.noRecords", "No diagnostic records match the current filters.")}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {telemetry.conditionFrequency.slice(0, 8).map((item, idx) => {
                      const tier = classifyConditionTier(item.condition);
                      const cropLabel = sanitizeCropLabel(item.crop);
                      return (
                        <div
                          key={`${cropLabel}-${item.condition}-${idx}`}
                          className="space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-medium text-ink truncate">
                                {cropLabel} — {item.condition}
                              </span>
                              <Badge
                                variant={tier.badgeVariant}
                                className="font-mono text-xs shrink-0"
                              >
                                {tier.label}
                              </Badge>
                            </div>
                            <span className="font-mono text-xs text-ink/80 tabular-nums shrink-0">
                              {item.count}
                            </span>
                          </div>
                          <Progress
                            value={Math.round((item.count / maxConditionCount) * 100)}
                            className="h-2 bg-canvas-warm"
                            indicatorColor={tier.barColor}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* TAB 3: DIAGNOSTIC RECORDS QUICK VIEW */}
          <TabsContent value="records" className="space-y-4 mt-0">
            <div className="rounded-xs border border-hairline bg-canvas p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl text-ink">
                    {t("admin.recordsTitle", "Campus Diagnostic Records")}
                  </h3>
                  <p className="font-sans text-xs text-ink/75 mt-1">
                    {t(
                      "admin.recordsDesc",
                      "Audit log of campus leaf examinations with server-side filters and review status."
                    )}
                  </p>
                </div>
                <Link
                  href="/admin/scans"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-[48px] border-hairline bg-canvas hover:bg-canvas-soft rounded-xs gap-2"
                  )}
                >
                  <span>Open Full Paginated Explorer</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(
                      "admin.searchPlaceholder",
                      "Filter by condition, farmer, or scan ID..."
                    )}
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xs border border-field-border bg-canvas text-sm text-ink placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-ink/20"
                  />
                </div>

                <select
                  aria-label={t("admin.filterCrop", "Filter Crop")}
                  value={filterCrop}
                  onChange={(e) => setFilterCrop(e.target.value)}
                  className="min-h-[48px] px-4 rounded-xs border border-field-border bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/20"
                >
                  <option value="all">{t("admin.filterAll", "All Crops")}</option>
                  <option value="Tomato">Tomato</option>
                  <option value="Eggplant">Eggplant</option>
                  <option value="Okra">Okra</option>
                </select>
              </div>

              {/* Records Table */}
              <div className="overflow-x-auto border border-hairline rounded-xs">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-hairline bg-canvas-soft font-mono text-xs uppercase tracking-wider text-ink/75">
                      <th className="py-3 px-3">{t("admin.colImage", "Leaf")}</th>
                      <th className="py-3 px-3">{t("admin.colId", "Scan ID")}</th>
                      <th className="py-3 px-3">{t("admin.colFarmer", "Farmer")}</th>
                      <th className="py-3 px-3">{t("admin.colCrop", "Crop")}</th>
                      <th className="py-3 px-3">{t("admin.colCondition", "Condition")}</th>
                      <th className="py-3 px-3">{t("admin.colConfidence", "Confidence")}</th>
                      <th className="py-3 px-3">{t("admin.colVerifier", "Resolution")}</th>
                      <th className="py-3 px-3">{t("admin.colOod", "Leaf Check")}</th>
                      <th className="py-3 px-3">Review</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-8 px-4 text-center text-sm text-ink/70">
                          {t(
                            "admin.noRecords",
                            "No diagnostic records match the current filters."
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.slice(0, 25).map((scan) => {
                        const stage = getResolutionStageMeta(scan);
                        const cropLabel = sanitizeCropLabel(scan.predictedCrop, scan.cropContext);
                        const farmer = getScanFarmerDisplay(scan);
                        return (
                          <tr
                            key={scan.id}
                            className="hover:bg-canvas-tint/60 transition-colors"
                          >
                            <td className="py-2.5 px-3">
                              <img
                                src={scan.imageUrl}
                                alt={`${cropLabel} leaf specimen`}
                                className="h-11 w-11 object-cover rounded-xs border border-hairline bg-canvas-soft"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-mono text-xs text-ink">
                                {scan.id.slice(0, 8)}…
                              </div>
                              <div className="font-mono text-xs text-ink/60">
                                {formatDate(scan.createdAt)}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-xs text-ink/85">
                              <span className={farmer.isAnonymized ? "text-ink/60 italic" : undefined}>
                                {farmer.primaryLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-ink">
                              {cropLabel}
                            </td>
                            <td className="py-2.5 px-3 text-ink">
                              {scan.predictedCondition}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-ink">
                              {formatPercent(scan.confidence)}
                            </td>
                            <td className="py-2.5 px-3">
                              <Badge
                                variant={stage.tone}
                                data-verification-status={scan.verificationStatus}
                                className="font-mono text-xs"
                              >
                                {stage.label}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-3">
                              <Badge
                                variant={scan.isOod ? "destructive" : "outline"}
                                className="font-mono text-xs"
                              >
                                {stage.key === "integrity_rejected"
                                  ? "Integrity Rejected"
                                  : scan.isOod
                                  ? "Unrecognized"
                                  : "In-Distribution"}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-3">
                              <ReviewVerdictBadge review={scan.review} />
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSelectedScan(scan)}
                                className="min-h-[40px] px-3 gap-1.5 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs text-xs"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>
        </TabsRoot>
      )}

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
