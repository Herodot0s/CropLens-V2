"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminSession } from "@/components/admin/admin-shell";
import {
  normalizeAcceptanceGates,
  type NormalizedAcceptanceGates,
} from "@/lib/admin-domain";
import { formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Server,
  ShieldAlert,
} from "lucide-react";

interface PerClassRow {
  class_id: number;
  crop: string;
  condition: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

interface ModelHealthPayload {
  runtime: {
    status: string;
    model_ready: boolean;
    verifier_ready: boolean;
    device: string;
    classes_loaded: number;
    artifact_path: string;
  };
  metricsStatus?: "live" | "local_fallback" | "offline" | "unavailable";
  acceptanceGates: {
    totalSamples: number;
    top1Accuracy: number | null;
    macroF1: number | null;
    recallFloor: number | null;
    gates: Partial<NormalizedAcceptanceGates> | Record<string, unknown> | null;
  } | null;
  perClassMetrics: PerClassRow[];
  benchmark: any;
  fieldValidation: {
    totalScans: number;
    totalReviewed: number;
    confirmed: number;
    disputed: number;
    unusable: number;
    fieldAgreementRate: number | null;
    verificationStatusDistribution: Array<{ status: string; count: number }>;
  };
}

export default function AdminModelHealthPage() {
  const { accessToken } = useAdminSession();

  const [data, setData] = useState<ModelHealthPayload | null>(null);
  const [cropFilter, setCropFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadModelHealth = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/model", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load model health telemetry.");
      }
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to load model health telemetry.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadModelHealth();
  }, [loadModelHealth]);

  const filteredClasses = useMemo(() => {
    const rows = data?.perClassMetrics || [];
    if (cropFilter === "all") return rows;
    return rows.filter(
      (row) => row.crop.toLowerCase() === cropFilter.toLowerCase()
    );
  }, [data?.perClassMetrics, cropFilter]);

  const gates = useMemo(
    () =>
      data?.acceptanceGates
        ? normalizeAcceptanceGates(data.acceptanceGates.gates as Record<string, unknown> | null)
        : null,
    [data?.acceptanceGates]
  );

  const failingGateSummary = useMemo(() => {
    if (!gates || gates.all_passed) return "";
    const failing: string[] = [];
    if (!gates.top1_accuracy_met) {
      failing.push(`Top-1 Accuracy Below ${Math.round(gates.top1_accuracy_target * 100)}% Target`);
    }
    if (!gates.macro_f1_met) {
      failing.push(`Macro F1 Below ${Math.round(gates.macro_f1_target * 100)}% Target`);
    }
    if (!gates.recall_floor_met) {
      failing.push(
        `Recall Floor Gate Below ${Math.round(gates.recall_floor_target * 100)}% Target`
      );
    }
    return failing.length > 0 ? failing.join(" • ") : "Acceptance Gate Check Failed";
  }, [gates]);

  const isBackendOffline =
    data?.runtime.status === "offline" || data?.metricsStatus === "offline";

  return (
    <section className="space-y-6">
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink/70">
            <Cpu className="h-4 w-4" />
            <span>Engine & Acceptance Gates</span>
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Model Health & Held-Out Benchmark
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Live FastAPI inference readiness, production Admin Review agreement, and 24-class acceptance gate tracking.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={loadModelHealth}
          disabled={loading}
          className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Probe</span>
        </Button>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          {/* Runtime & Field Agreement Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live FastAPI Probe */}
            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-ink/70" />
                  <h3 className="font-serif text-xl text-ink">
                    Live Inference Service
                  </h3>
                </div>
                <Badge
                  variant={data.runtime.model_ready ? "success" : "destructive"}
                  className="font-mono text-xs"
                >
                  {data.runtime.status === "offline"
                    ? "Offline / Unreachable"
                    : data.runtime.model_ready
                    ? "Online & Loaded"
                    : "Degraded"}
                </Badge>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">DINOv3 ViT-B/16</dt>
                  <dd className="font-mono text-base font-semibold text-ink mt-1">
                    {data.runtime.model_ready ? "Ready" : "Unavailable"}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Cloud Verifier</dt>
                  <dd className="font-mono text-base font-semibold text-ink mt-1">
                    {data.runtime.verifier_ready ? "Ready" : "Offline / Disabled"}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Execution Device</dt>
                  <dd className="font-mono text-base font-semibold text-ink mt-1">
                    {data.runtime.device}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Loaded Classes</dt>
                  <dd className="font-mono text-base font-semibold text-ink mt-1 tabular-nums">
                    {data.runtime.classes_loaded}
                  </dd>
                </div>
              </dl>

              <p className="font-mono text-xs text-ink/70 break-all">
                Artifact: {data.runtime.artifact_path}
              </p>
            </div>

            {/* Production Field Review Agreement */}
            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl text-ink">
                  Production Field Validation
                </h3>
                <Badge variant="outline" className="font-mono text-xs border-hairline">
                  {data.fieldValidation.totalReviewed} Reviewed
                </Badge>
              </div>

              <div className="rounded-xs border border-hairline bg-canvas-soft p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-sans text-xs text-ink/70 uppercase tracking-wider font-mono">
                    Admin Agreement Rate
                  </p>
                  <p className="font-mono text-3xl font-bold text-ink tabular-nums mt-1">
                    {data.fieldValidation.fieldAgreementRate !== null
                      ? formatPercent(data.fieldValidation.fieldAgreementRate)
                      : "—"}
                  </p>
                  <p className="font-sans text-xs text-ink/70 mt-1">
                    Confirmed / (Confirmed + Disputed) across field scans
                  </p>
                </div>
                <dl className="text-right font-mono text-xs space-y-1 text-ink/80">
                  <div>Confirmed: {data.fieldValidation.confirmed}</div>
                  <div>Disputed: {data.fieldValidation.disputed}</div>
                  <div>Unusable: {data.fieldValidation.unusable}</div>
                </dl>
              </div>

              <div className="space-y-1.5">
                <p className="font-mono text-xs uppercase tracking-wider text-ink/70">
                  Cascade Verification Status Counts
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.fieldValidation.verificationStatusDistribution.map((entry) => (
                    <Badge
                      key={entry.status}
                      variant="outline"
                      className="font-mono text-xs border-hairline"
                    >
                      {entry.status}: {entry.count}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Model Acceptance Gates Card */}
          {!data.acceptanceGates && isBackendOffline && (
            <div
              data-testid="admin-model-offline-card"
              className="rounded-xs border border-amber-500/40 bg-amber-500/5 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-serif text-xl text-ink">
                    Inference Server Offline
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-ink/80 leading-relaxed">
                    The local/campus GPU inference server (Cloudflare Tunnel) is currently offline or unreachable. Held-out validation acceptance gates and the 24-class benchmark from{" "}
                    <code className="font-mono text-xs">reports/metrics.json</code>{" "}
                    are unavailable until the server reconnects, while Production Field Validation from Supabase remains live above.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={loadModelHealth}
                disabled={loading}
                className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs shrink-0"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                <span>Retry Connection</span>
              </Button>
            </div>
          )}

          {data.acceptanceGates && gates && (
            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl text-ink">
                    Held-Out Validation Acceptance Gates
                  </h3>
                  <p className="font-sans text-xs text-ink/75 mt-1">
                    Evaluated on {data.acceptanceGates.totalSamples} held-out test specimens from `reports/metrics.json`.
                  </p>
                </div>
                {gates.all_passed ? (
                  <Badge variant="success" className="font-mono text-xs">
                    All Acceptance Gates Passed
                  </Badge>
                ) : (
                  <Badge variant="warning" className="font-mono text-xs gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>{failingGateSummary}</span>
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xs border border-hairline bg-canvas-soft p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase text-ink/70">
                      Top-1 Accuracy
                    </span>
                    <Badge
                      variant={gates.top1_accuracy_met ? "success" : "destructive"}
                      className="font-mono text-xs"
                    >
                      {gates.top1_accuracy_met ? "Pass" : "Fail"}
                    </Badge>
                  </div>
                  <p className="font-mono text-2xl font-bold text-ink tabular-nums">
                    {data.acceptanceGates.top1Accuracy !== null
                      ? formatPercent(data.acceptanceGates.top1Accuracy)
                      : "—"}
                  </p>
                  <p className="font-mono text-xs text-ink/70">
                    Target: &ge; {formatPercent(gates.top1_accuracy_target)}
                  </p>
                </div>

                <div className="rounded-xs border border-hairline bg-canvas-soft p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase text-ink/70">
                      Macro F1 Score
                    </span>
                    <Badge
                      variant={gates.macro_f1_met ? "success" : "destructive"}
                      className="font-mono text-xs"
                    >
                      {gates.macro_f1_met ? "Pass" : "Fail"}
                    </Badge>
                  </div>
                  <p className="font-mono text-2xl font-bold text-ink tabular-nums">
                    {data.acceptanceGates.macroF1 !== null
                      ? formatPercent(data.acceptanceGates.macroF1)
                      : "—"}
                  </p>
                  <p className="font-mono text-xs text-ink/70">
                    Target: &ge; {formatPercent(gates.macro_f1_target)}
                  </p>
                </div>

                <div
                  className={
                    gates.recall_floor_met
                      ? "rounded-xs border border-hairline bg-canvas-soft p-4 space-y-2"
                      : "rounded-xs border border-amber-500/40 bg-amber-500/5 p-4 space-y-2"
                  }
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase text-ink/70">
                      Per-Class Recall Floor
                    </span>
                    <Badge
                      variant={gates.recall_floor_met ? "success" : "warning"}
                      className="font-mono text-xs"
                    >
                      {gates.recall_floor_met ? "Pass" : "Below Target"}
                    </Badge>
                  </div>
                  <p className="font-mono text-2xl font-bold text-ink tabular-nums">
                    {data.acceptanceGates.recallFloor !== null
                      ? formatPercent(data.acceptanceGates.recallFloor)
                      : "—"}
                  </p>
                  <p className="font-mono text-xs text-ink/75">
                    Target: &ge; {formatPercent(gates.recall_floor_target)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 24-Class Per-Class Breakdown Table */}
          <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl text-ink">
                  24-Class Evaluation Breakdown
                </h3>
                <p className="font-sans text-xs text-ink/75 mt-1">
                  Classes below the 80% recall floor are highlighted so admins prioritize field specimen curation for them.
                </p>
              </div>
              <select
                aria-label="Filter Class Crop"
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="min-h-[48px] px-3.5 rounded-xs border border-field-border bg-canvas text-sm text-ink"
              >
                <option value="all">All 24 Classes</option>
                <option value="Tomato">Tomato (10)</option>
                <option value="Eggplant">Eggplant (8)</option>
                <option value="Okra">Okra (6)</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-hairline rounded-xs">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas-soft font-mono text-xs uppercase tracking-wider text-ink/75">
                    <th className="py-3 px-3">ID</th>
                    <th className="py-3 px-3">Crop</th>
                    <th className="py-3 px-3">Condition</th>
                    <th className="py-3 px-3">Precision</th>
                    <th className="py-3 px-3">Recall</th>
                    <th className="py-3 px-3">F1</th>
                    <th className="py-3 px-3">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredClasses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-ink/70">
                        {isBackendOffline
                          ? "Inference server is offline — 24-class evaluation breakdown will load once the server reconnects."
                          : "No metrics artifact entries loaded."}
                      </td>
                    </tr>
                  ) : (
                    filteredClasses.map((row) => {
                      const belowRecallFloor = row.recall < 0.8;
                      return (
                        <tr
                          key={`${row.class_id}-${row.condition}`}
                          className={belowRecallFloor ? "bg-amber-500/5" : ""}
                        >
                          <td className="py-2.5 px-3 font-mono text-xs text-ink/70">
                            {row.class_id}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-ink">
                            {row.crop}
                          </td>
                          <td className="py-2.5 px-3 text-ink">{row.condition}</td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">
                            {formatPercent(row.precision)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">
                            <span
                              className={
                                belowRecallFloor
                                  ? "font-bold text-amber-800"
                                  : "text-ink"
                              }
                            >
                              {formatPercent(row.recall)}
                            </span>
                            {belowRecallFloor && (
                              <CheckCircle2 className="hidden" />
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">
                            {formatPercent(row.f1)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-ink/75">
                            {row.support}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
