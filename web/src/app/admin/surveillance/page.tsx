"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAdminSession } from "@/components/admin/admin-shell";
import {
  classifyConditionTier,
  formatLatencyDisplay,
  OutbreakSignal,
  sanitizeCropLabel,
} from "@/lib/admin-domain";
import { formatDate, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

interface SurveillanceTelemetry {
  totalScans: number;
  verifierEscalations: number;
  verifierEscalationRate: number;
  outbreakAlerts: number;
  outbreakSignals: OutbreakSignal[];
  windowDays: number;
  minCount: number;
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
  cropDistribution: Array<{ crop: string; count: number }>;
  conditionFrequency: Array<{ condition: string; crop: string; count: number }>;
}

export default function AdminSurveillancePage() {
  const { accessToken } = useAdminSession();

  const [windowDays, setWindowDays] = useState("7");
  const [minCount, setMinCount] = useState("3");
  const [telemetry, setTelemetry] = useState<SurveillanceTelemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSurveillance = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/telemetry?windowDays=${windowDays}&minCount=${minCount}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load surveillance analytics.");
      }
      setTelemetry(data.telemetry);
    } catch (err: any) {
      setError(err.message || "Failed to load surveillance analytics.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, windowDays, minCount]);

  useEffect(() => {
    loadSurveillance();
  }, [loadSurveillance]);

  const maxCropCount = Math.max(
    1,
    ...(telemetry?.cropDistribution.map((c) => c.count) || [1])
  );
  const maxConditionCount = Math.max(
    1,
    ...(telemetry?.conditionFrequency.map((c) => c.count) || [1])
  );

  return (
    <section className="space-y-6">
      {/* Header & Window Config */}
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink/70">
            <ShieldAlert className="h-4 w-4" />
            <span>Epidemiological Surveillance</span>
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Outbreak Signals & Condition Prevalence
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Track rolling pathology clusters across campus urban farms and inspect tri-modal cascade resolution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-mono text-ink/80">
            <span>Window</span>
            <select
              aria-label="Rolling window days"
              value={windowDays}
              onChange={(e) => setWindowDays(e.target.value)}
              className="h-12 min-h-[48px] py-0 leading-none px-3 rounded-xs border border-field-border bg-canvas text-sm text-ink"
            >
              <option value="7">7 Days</option>
              <option value="14">14 Days</option>
              <option value="30">30 Days</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-mono text-ink/80">
            <span>Threshold</span>
            <select
              aria-label="Minimum cluster cases"
              value={minCount}
              onChange={(e) => setMinCount(e.target.value)}
              className="h-12 min-h-[48px] py-0 leading-none px-3 rounded-xs border border-field-border bg-canvas text-sm text-ink"
            >
              <option value="3">3+ Cases</option>
              <option value="5">5+ Cases</option>
              <option value="10">10+ Cases</option>
            </select>
          </label>

          <Button
            type="button"
            variant="outline"
            onClick={loadSurveillance}
            disabled={loading}
            className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Outbreak Signals Panel */}
      <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl text-ink">
              Rolling {windowDays}-Day Outbreak Signals
            </h3>
            <p className="font-sans text-xs text-ink/75 mt-1">
              Excludes healthy leaves and unusable specimens; honors confirmed Admin Review corrections.
            </p>
          </div>
          {telemetry && (
            <Badge
              variant={telemetry.outbreakSignals.length > 0 ? "warning" : "success"}
              className="font-mono text-xs"
            >
              {telemetry.outbreakSignals.length} Active{" "}
              {telemetry.outbreakSignals.length === 1 ? "Cluster" : "Clusters"}
            </Badge>
          )}
        </div>

        {loading && !telemetry ? (
          <p className="text-sm text-ink/70 py-4">Analyzing campus rolling windows...</p>
        ) : telemetry && telemetry.outbreakSignals.length === 0 ? (
          <div className="rounded-xs border border-hairline bg-canvas-soft p-5 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
            <p className="text-sm text-ink/85">
              No pathology reached {minCount}+ confirmed cases in the past {windowDays} days.
            </p>
          </div>
        ) : telemetry ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {telemetry.outbreakSignals.map((signal) => {
              const cropLabel = sanitizeCropLabel(signal.crop);
              return (
                <div
                  key={`${cropLabel}-${signal.condition}`}
                  className="rounded-xs border border-amber-500/40 bg-amber-500/5 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider font-semibold text-amber-900">
                      {cropLabel}
                    </span>
                    <Badge variant="warning" className="font-mono text-xs">
                      {signal.count} {signal.count === 1 ? "scan" : "scans"}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="font-serif text-lg text-ink">{signal.condition}</h4>
                    <p className="font-mono text-xs text-ink/75 mt-1">
                      {signal.uniqueFarmers}{" "}
                      {signal.uniqueFarmers === 1 ? "farmer plot" : "farmer plots"} • Avg conf{" "}
                      {formatPercent(signal.avgConfidence)}
                    </p>
                    <p className="font-mono text-xs text-ink/60 mt-0.5">
                      Latest: {formatDate(signal.latestAt)}
                    </p>
                  </div>

                  <Link
                    href={`/admin/scans?crop=${encodeURIComponent(cropLabel)}&q=${encodeURIComponent(signal.condition)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4"
                  >
                    <span>Inspect matching scans</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Prevalence & Cascade Grids */}
      {telemetry && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <h3 className="font-serif text-xl text-ink">Crop Species Distribution</h3>
              {telemetry.cropDistribution.length === 0 ? (
                <p className="text-sm text-ink/70">No campus scans recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {telemetry.cropDistribution.map((item, idx) => {
                    const cropLabel = sanitizeCropLabel(item.crop);
                    const share = telemetry.totalScans
                      ? (item.count / telemetry.totalScans) * 100
                      : 0;
                    return (
                      <div key={`${cropLabel}-${idx}`} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-ink">{cropLabel}</span>
                          <span className="font-mono text-xs text-ink/80 tabular-nums">
                            {item.count} {item.count === 1 ? "scan" : "scans"} ({share.toFixed(1)}%)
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

            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <h3 className="font-serif text-xl text-ink">Top Foliar Conditions</h3>
              {telemetry.conditionFrequency.length === 0 ? (
                <p className="text-sm text-ink/70">No condition records yet.</p>
              ) : (
                <div className="space-y-3.5">
                  {telemetry.conditionFrequency.map((item, idx) => {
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

          {/* Cascade Resolution & Measured Latency */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <h3 className="font-serif text-xl text-ink">Cascade Resolution Funnel</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Local DINOv3</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.localResolved}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Cloud Confirmed</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.cloudVerified}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Cloud Overridden</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.cloudOverridden}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Verifier Dissent</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.verifierDissent}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Crop Mismatch</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.cropMismatch}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Unrecognized (OOD)</dt>
                  <dd className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.cascadeBreakdown.oodRejected}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Integrity Rejected</dt>
                  <dd
                    data-testid="surveillance-integrity-rejected-count"
                    className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums"
                  >
                    {telemetry.cascadeBreakdown.integrityRejected ?? 0}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xs border border-hairline bg-canvas p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl text-ink">Measured Inference Latency</h3>
                <Gauge className="h-4 w-4 text-ink/60" />
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Median (p50)</dt>
                  <dd className="font-mono text-xl font-bold text-ink mt-1 tabular-nums">
                    {formatLatencyDisplay(telemetry.latency.p50Ms)}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">p95 Tail</dt>
                  <dd className="font-mono text-xl font-bold text-ink mt-1 tabular-nums">
                    {formatLatencyDisplay(telemetry.latency.p95Ms)}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Mean</dt>
                  <dd className="font-mono text-xl font-bold text-ink mt-1 tabular-nums">
                    {formatLatencyDisplay(telemetry.latency.meanMs)}
                  </dd>
                </div>
                <div className="rounded-xs border border-hairline bg-canvas-soft p-3.5">
                  <dt className="text-xs text-ink/70">Timed Scans</dt>
                  <dd className="font-mono text-xl font-bold text-ink mt-1 tabular-nums">
                    {telemetry.latency.sampleCount}
                  </dd>
                </div>
              </dl>
              <p className="font-sans text-xs text-ink/70 leading-relaxed">
                Recorded live per request inside the BFF `/api/scan` proxy; legacy pre-migration rows without timestamps display as &mdash;.
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
