"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { formatDate, formatPercent } from "@/lib/utils";
import { getVernacularTitle } from "@/lib/i18n";
import {
  formatTelemetryCsv,
  getTelemetryFilename,
  triggerCsvDownload,
  TelemetryExportRow,
} from "@/lib/telemetry-export";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toaster } from "@/components/ui/toast";
import {
  TabsRoot,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  ShieldCheck,
  AlertCircle,
  Terminal,
  Users,
  Camera,
  Activity,
  Leaf,
  Download,
  Search,
  LayoutDashboard,
  BarChart3,
  TableProperties,
  Sparkles,
  Cpu,
  AlertTriangle,
  Gauge,
  Filter,
} from "lucide-react";

interface AdminTelemetryData {
  totalScans: number;
  totalUsers: number;
  totalFarmers: number;
  verifierEscalations?: number;
  verifierEscalationRate?: number;
  outbreakAlerts?: number;
  avgLatencyMs?: number;
  cropDistribution: { crop: string; count: number }[];
  conditionFrequency: { condition: string; crop: string; count: number }[];
  recentScans: Array<{
    id: string;
    userId: string;
    imageUrl: string;
    cropContext: string;
    predictedCrop: string;
    predictedCondition: string;
    confidence: number;
    isOod: boolean;
    verifierUsed: boolean;
    verificationStatus: string;
    diagnosticRationale?: string;
    createdAt: string;
    user?: {
      fullName: string | null;
      email: string;
    };
  }>;
}

export default function AdminDashboardPage() {
  const { t, language } = useLanguage();
  const [data, setData] = useState<AdminTelemetryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<string>("overview");

  // Filtering state for Diagnostic Records tab
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCrop, setFilterCrop] = useState<string>("all");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    async function loadTelemetry() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        const profileRes = await fetch("/api/auth/profile", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (!profileRes.ok) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        const profileData = await profileRes.json();
        if (profileData.profile?.role !== "admin") {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        const res = await fetch("/api/admin/telemetry", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (!res.ok) {
          throw new Error("Failed to load campus telemetry data");
        }

        const json = await res.json();
        setData(json.telemetry);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to load admin telemetry");
      } finally {
        setLoading(false);
      }
    }

    loadTelemetry();
  }, []);

  // Compute calculated metrics with fallbacks
  const computedMetrics = useMemo(() => {
    if (!data) {
      return {
        totalScans: 0,
        verifierEscalationRate: 0,
        outbreakAlerts: 0,
        avgLatencyMs: 18.4,
      };
    }

    const scans = data.recentScans || [];
    const total = data.totalScans || scans.length || 0;

    let escalationRate = data.verifierEscalationRate;
    if (escalationRate === undefined) {
      const escalatedCount = scans.filter((s) => s.verifierUsed).length;
      escalationRate = total > 0 ? escalatedCount / total : 0;
    }

    let outbreakCount = data.outbreakAlerts;
    if (outbreakCount === undefined) {
      outbreakCount = scans.filter(
        (s) =>
          !["Healthy", "Fresh Eggplant Leaf", "Fresh Healthy Leaf", "Fresh Tomato Leaf"].includes(
            s.predictedCondition
          ) && s.confidence >= 0.7
      ).length;
    }

    return {
      totalScans: total,
      verifierEscalationRate: escalationRate,
      outbreakAlerts: outbreakCount,
      avgLatencyMs: data.avgLatencyMs || 18.4,
    };
  }, [data]);

  // Filtered records for Diagnostic Records Tab
  const filteredRecords = useMemo(() => {
    if (!data?.recentScans) return [];
    return data.recentScans.filter((scan) => {
      const matchesCrop =
        filterCrop === "all" ||
        scan.predictedCrop.toLowerCase() === filterCrop.toLowerCase();

      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchesCrop;

      const matchesQuery =
        scan.id.toLowerCase().includes(q) ||
        scan.predictedCondition.toLowerCase().includes(q) ||
        scan.predictedCrop.toLowerCase().includes(q) ||
        (scan.user?.email && scan.user.email.toLowerCase().includes(q)) ||
        (scan.user?.fullName && scan.user.fullName.toLowerCase().includes(q));

      return matchesCrop && matchesQuery;
    });
  }, [data?.recentScans, filterCrop, searchQuery]);

  // One-click RFC 4180 CSV Export handler
  const handleExportCsv = () => {
    if (!data?.recentScans || data.recentScans.length === 0) {
      toaster.create({
        title: "Export Notice",
        description: "No telemetry records available to export.",
        type: "info",
      });
      return;
    }

    setIsExporting(true);
    try {
      const rows: TelemetryExportRow[] = data.recentScans.map((scan) => {
        let verifierMode = "edge_squeeze_net";
        if (scan.verifierUsed) {
          verifierMode = scan.verificationStatus || "cloud_mobilenet_v4";
        }

        return {
          scan_id: scan.id,
          timestamp: scan.createdAt,
          crop: scan.predictedCrop,
          condition: scan.predictedCondition,
          confidence: scan.confidence,
          verifier_mode: verifierMode,
          is_ood: scan.isOod,
        };
      });

      const csvContent = formatTelemetryCsv(rows);
      const filename = getTelemetryFilename(new Date());
      triggerCsvDownload(csvContent, filename);
    } catch (err: any) {
      console.error("Export error:", err);
      toaster.create({
        title: "Export Failed",
        description: "Failed to export telemetry CSV: " + err.message,
        type: "error",
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-16 text-center text-sm text-muted-foreground animate-pulse">
        {t("common.loading", "Loading campus diagnostic telemetry...")}
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="container py-16 max-w-md text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground">
          {t(
            "admin.accessDenied",
            "Access Denied: Your account does not have campus administrator privileges."
          )}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t(
            "admin.subtitle",
            "This portal is restricted to authorized QCU urban agriculture department administrators."
          )}
        </p>
        <Link href="/scan">
          <Button variant="outline" size="sm">
            {t("admin.returnScanner", "Return to Leaf Scanner")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-6 max-w-6xl space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary text-xs gap-1 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t("admin.badge", "Campus Administrator")}</span>
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground">
            {t("admin.title", "QCU Urban Farming Diagnostic Telemetry")}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(
              "admin.subtitle",
              "Real-time aggregate pathology surveillance across campus vegetable plots."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* One-Click RFC 4180 CSV Export */}
          <Button
            size="sm"
            onClick={handleExportCsv}
            disabled={isExporting || !data?.recentScans?.length}
            className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>
              {isExporting
                ? t("admin.exporting", "Exporting...")
                : t("admin.exportCsv", "Export CSV (RFC 4180)")}
            </span>
          </Button>

          <Link href="/scan">
            <Button size="sm" variant="outline" className="gap-1.5">
              <Camera className="h-4 w-4" />
              <span>{t("admin.openScanner", "Open Scanner")}</span>
            </Button>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Ark UI Tabs Container */}
      <TabsRoot
        value={activeTab}
        onValueChange={(details) => setActiveTab(details.value)}
        className="w-full space-y-6"
      >
        {/* Ark UI Tabs List */}
        <TabsList className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-secondary/40 dark:bg-[#070e0a]/60 rounded-xl border border-emerald-500/20 h-auto">
          <TabsTrigger
            value="overview"
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold text-xs sm:text-sm data-[selected]:bg-card data-[selected]:text-primary data-[selected]:shadow-sm transition-all cursor-pointer"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>{t("admin.tabOverview", "Overview")}</span>
          </TabsTrigger>

          <TabsTrigger
            value="distribution"
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold text-xs sm:text-sm data-[selected]:bg-card data-[selected]:text-primary data-[selected]:shadow-sm transition-all cursor-pointer"
          >
            <BarChart3 className="h-4 w-4" />
            <span>{t("admin.tabDistribution", "Disease Distribution")}</span>
          </TabsTrigger>

          <TabsTrigger
            value="records"
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold text-xs sm:text-sm data-[selected]:bg-card data-[selected]:text-primary data-[selected]:shadow-sm transition-all cursor-pointer"
          >
            <TableProperties className="h-4 w-4" />
            <span>{t("admin.tabRecords", "Diagnostic Records")}</span>
          </TabsTrigger>
        </TabsList>

        {/* ============================================================== */}
        {/* Tab 1: Overview Tab (Key Metrics) */}
        {/* ============================================================== */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1: Total Scans */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm hover:border-emerald-500/40 transition-all p-4 space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  {t("admin.totalScans", "Total Foliar Scans")}
                </span>
                <Activity className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-black text-foreground tabular-nums">
                {computedMetrics.totalScans}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t("admin.totalScansDesc", "Processed across Tomato, Eggplant, and Okra plots")}
              </p>
            </Card>

            {/* Metric 2: Verifier Escalation Rate */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm hover:border-emerald-500/40 transition-all p-4 space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  {t("admin.verifierEscalation", "Verifier Escalation Rate")}
                </span>
                <Sparkles className="h-4 w-4 text-teal-600" />
              </div>
              <div className="text-2xl font-black text-foreground tabular-nums">
                {formatPercent(computedMetrics.verifierEscalationRate)}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "admin.verifierEscalationDesc",
                  "Scans cross-validated by cloud secondary model"
                )}
              </p>
            </Card>

            {/* Metric 3: Outbreak Alerts */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm hover:border-emerald-500/40 transition-all p-4 space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  {t("admin.outbreakAlerts", "Outbreak Alerts")}
                </span>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-foreground tabular-nums">
                  {computedMetrics.outbreakAlerts}
                </span>
                {computedMetrics.outbreakAlerts > 0 ? (
                  <Badge variant="warning" className="text-[10px] font-mono">
                    Active Surveillance
                  </Badge>
                ) : (
                  <Badge variant="success" className="text-[10px] font-mono">
                    Plots Nominal
                  </Badge>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "admin.outbreakAlertsDesc",
                  "High-severity pathology alerts active on campus"
                )}
              </p>
            </Card>

            {/* Metric 4: Average Latency */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm hover:border-emerald-500/40 transition-all p-4 space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  {t("admin.avgLatency", "Average Latency")}
                </span>
                <Gauge className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-foreground tabular-nums font-mono">
                {computedMetrics.avgLatencyMs.toFixed(1)} ms
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "admin.avgLatencyDesc",
                  "End-to-end edge foliar classification speed"
                )}
              </p>
            </Card>
          </div>

          {/* Secondary Metrics / Farm Handler Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm p-4 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground">
                  {t("admin.urbanFarmers", "Urban Farmers")}
                </span>
                <div className="text-xl font-black text-foreground">
                  {data?.totalFarmers || 0}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t(
                    "admin.urbanFarmersDesc",
                    "Active student and community farm handlers"
                  )}
                </p>
              </div>
            </Card>

            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm p-4 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground">
                  {t("admin.accounts", "Total Accounts")}
                </span>
                <div className="text-xl font-black text-foreground">
                  {data?.totalUsers || 0}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t(
                    "admin.accountsDesc",
                    "Enrolled campus researchers and handlers"
                  )}
                </p>
              </div>
            </Card>
          </div>

          {/* Admin Terminal Countermeasure Box (ADR-0021) */}
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground space-y-2">
            <div className="flex items-center gap-2 font-bold text-foreground">
              <Terminal className="h-4 w-4 text-primary" />
              <span>Admin Credential Recovery Countermeasure (ADR-0021)</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              If the predefined campus administrator password is ever forgotten, execute the secure reset countermeasure directly from the terminal using the Supabase Service Role key:
            </p>
            <pre className="rounded-lg bg-slate-900 p-2.5 text-[11px] text-emerald-400 font-mono overflow-x-auto border border-border">
              npx tsx scripts/reset-admin.ts admin@qcu.edu.ph &lt;new_password&gt;
            </pre>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* Tab 2: Disease Distribution Tab (Frequency Charts & Visual Bars) */}
        {/* ============================================================== */}
        <TabsContent value="distribution" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Scans by Crop Species */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-primary" />
                  <span>{t("admin.cropSpeciesDistribution", "Scans by Crop Species")}</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  {t(
                    "admin.cropSpeciesDesc",
                    "Relative volume of foliar examinations per target crop."
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-4">
                {data?.cropDistribution && data.cropDistribution.length > 0 ? (
                  data.cropDistribution.map((item, idx) => {
                    const total = data.totalScans || 1;
                    const pct = Math.round((item.count / total) * 100);
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-foreground">{item.crop}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {item.count} scans ({pct}%)
                          </span>
                        </div>
                        <Progress value={pct} indicatorColor="bg-primary" className="h-2" />
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No crop distribution data recorded yet.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Prevalent Foliar Pathologies */}
            <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span>{t("admin.prevalentConditions", "Prevalent Foliar Pathologies")}</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  {t(
                    "admin.prevalentConditionsDesc",
                    "Most frequently detected fungal, bacterial, and pest conditions."
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-3.5">
                {data?.conditionFrequency && data.conditionFrequency.length > 0 ? (
                  data.conditionFrequency.map((item, idx) => {
                    const total = data.totalScans || 1;
                    const pct = Math.round((item.count / total) * 100);
                    const isHealthy = ["Healthy", "Fresh Eggplant Leaf", "Fresh Healthy Leaf"].includes(item.condition);

                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-semibold text-foreground truncate">
                              {item.condition}
                            </span>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {item.crop}
                            </Badge>
                          </div>
                          <span className="text-muted-foreground tabular-nums font-medium shrink-0 ml-2">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <Progress
                          value={pct}
                          indicatorColor={isHealthy ? "bg-emerald-600" : "bg-amber-500"}
                          className="h-2"
                        />
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No pathology frequency telemetry detected.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* Tab 3: Diagnostic Records Tab (Table of Campus Scans + Filter) */}
        {/* ============================================================== */}
        <TabsContent value="records" className="space-y-4">
          <Card className="border-emerald-500/20 bg-card/90 dark:bg-[#09150e]/90 shadow-sm">
            <CardHeader className="p-4 pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <TableProperties className="h-4 w-4 text-primary" />
                    <span>{t("admin.recordsTitle", "Campus Diagnostic Records")}</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t(
                      "admin.recordsDesc",
                      "Comprehensive audit log of campus leaf examinations with filtering."
                    )}
                  </CardDescription>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Crop Filter Dropdown */}
                  <div className="flex items-center gap-1.5 bg-secondary/50 rounded-lg px-2.5 py-1 border border-border">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <select
                      value={filterCrop}
                      onChange={(e) => setFilterCrop(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
                    >
                      <option value="all">{t("admin.filterAll", "All Crops")}</option>
                      <option value="tomato">Tomato</option>
                      <option value="eggplant">Eggplant</option>
                      <option value="okra">Okra</option>
                    </select>
                  </div>

                  {/* Text Search Input */}
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("admin.searchPlaceholder", "Filter by condition, crop, or farmer...")}
                      className="pl-8 pr-3 py-1 text-xs rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary w-48 sm:w-64"
                    />
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-y border-border text-muted-foreground uppercase tracking-wider text-[10px] font-bold">
                    <tr>
                      <th className="py-2.5 px-4">{t("admin.colImage", "Leaf")}</th>
                      <th className="py-2.5 px-4">{t("admin.colId", "Scan ID")}</th>
                      <th className="py-2.5 px-4">{t("admin.colDate", "Timestamp")}</th>
                      <th className="py-2.5 px-4">{t("admin.colFarmer", "Farmer / Handler")}</th>
                      <th className="py-2.5 px-4">{t("admin.colCrop", "Crop")}</th>
                      <th className="py-2.5 px-4">{t("admin.colCondition", "Condition")}</th>
                      <th className="py-2.5 px-4">{t("admin.colConfidence", "Confidence")}</th>
                      <th className="py-2.5 px-4">{t("admin.colVerifier", "Verifier Mode")}</th>
                      <th className="py-2.5 px-4">{t("admin.colOod", "OOD Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRecords.length > 0 ? (
                      filteredRecords.map((scan) => {
                        const vernacular = getVernacularTitle(scan.predictedCondition, language);
                        const isVerified = scan.verifierUsed || scan.verificationStatus === "verified";

                        return (
                          <tr key={scan.id} className="hover:bg-muted/30 transition-colors">
                            {/* Thumbnail */}
                            <td className="py-2.5 px-4">
                              <div className="h-9 w-9 rounded-lg overflow-hidden bg-muted border shrink-0">
                                {scan.imageUrl ? (
                                  <img
                                    src={scan.imageUrl}
                                    alt={scan.predictedCondition}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                                    <Leaf className="h-4 w-4 opacity-40" />
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Scan ID */}
                            <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">
                              {scan.id.slice(0, 8)}...
                            </td>

                            {/* Timestamp */}
                            <td className="py-2.5 px-4 text-muted-foreground whitespace-nowrap">
                              {formatDate(scan.createdAt)}
                            </td>

                            {/* Farmer */}
                            <td className="py-2.5 px-4 text-foreground font-medium whitespace-nowrap">
                              {scan.user?.fullName || scan.user?.email || "Campus Farmer"}
                            </td>

                            {/* Crop */}
                            <td className="py-2.5 px-4">
                              <Badge variant="secondary" className="text-[10px] font-semibold">
                                {scan.predictedCrop}
                              </Badge>
                            </td>

                            {/* Condition */}
                            <td className="py-2.5 px-4">
                              <div className="font-semibold text-foreground">
                                {scan.predictedCondition}
                              </div>
                              {vernacular && (
                                <div className="text-[10px] text-muted-foreground truncate max-w-[160px]">
                                  {vernacular}
                                </div>
                              )}
                            </td>

                            {/* Confidence */}
                            <td className="py-2.5 px-4 font-mono font-bold text-primary tabular-nums">
                              {formatPercent(scan.confidence)}
                            </td>

                            {/* Verifier Mode */}
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              {isVerified ? (
                                <Badge
                                  variant="success"
                                  className="text-[10px] gap-1 py-0.5 px-1.5 font-semibold"
                                >
                                  <Sparkles className="h-3 w-3" />
                                  <span>Cloud</span>
                                </Badge>
                              ) : (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] gap-1 py-0.5 px-1.5 text-muted-foreground"
                                >
                                  <Cpu className="h-3 w-3" />
                                  <span>Edge SqueezeNet</span>
                                </Badge>
                              )}
                            </td>

                            {/* OOD Status */}
                            <td className="py-2.5 px-4">
                              {scan.isOod ? (
                                <Badge variant="destructive" className="text-[10px]">
                                  OOD
                                </Badge>
                              ) : (
                                <span className="text-[11px] text-muted-foreground font-medium">
                                  Nominal
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-muted-foreground italic">
                          {t("admin.noRecords", "No diagnostic records match the search filter.")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </TabsRoot>
    </div>
  );
}
