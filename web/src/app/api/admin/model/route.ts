import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { normalizeAcceptanceGates } from "@/lib/admin-domain";
import { getFastApiBaseUrl, getFastApiHeaders } from "@/lib/fastapi";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

function loadMetricsArtifact(): Record<string, any> | null {
  const candidates = [
    path.resolve(process.cwd(), "reports/metrics.json"),
    path.resolve(process.cwd(), "../reports/metrics.json"),
    path.resolve(__dirname, "../../../../../../reports/metrics.json"),
    path.resolve(__dirname, "../../../../../../../reports/metrics.json"),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, "utf-8"));
      }
    } catch {
      // keep searching
    }
  }
  return null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    // 1. Poll live FastAPI /api/health
    let runtime: Record<string, any> = {
      status: "offline",
      model_ready: false,
      verifier_ready: false,
      device: "unknown",
      classes_loaded: 0,
      artifact_path: "croplens_dinov3_vitb16_512.pt",
    };

    const fastApiBaseUrl = getFastApiBaseUrl();

    try {
      const healthRes = await fetch(`${fastApiBaseUrl}/api/health`, {
        method: "GET",
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      });
      if (healthRes.ok) {
        const healthJson = await healthRes.json().catch(() => null);
        if (healthJson && typeof healthJson === "object") {
          runtime = {
            status: healthJson.status || "ok",
            model_ready: Boolean(healthJson.model_ready),
            verifier_ready: Boolean(healthJson.verifier_ready),
            device: healthJson.device || "cpu",
            classes_loaded: Number(healthJson.classes_loaded || 0),
            artifact_path:
              healthJson.artifact_path || "croplens_dinov3_vitb16_512.pt",
          };
        }
      }
    } catch {
      // FastAPI service unreachable -> retain offline status
    }

    // 2. Read held-out Model Acceptance Gate metrics.json (live from FastAPI when online)
    let metricsData: Record<string, any> | null = null;
    let metricsStatus: "live" | "local_fallback" | "offline" | "unavailable" =
      "offline";

    if (runtime.status !== "offline") {
      try {
        const metricsRes = await fetch(`${fastApiBaseUrl}/api/metrics`, {
          method: "GET",
          headers: getFastApiHeaders(),
          signal: AbortSignal.timeout(4000),
          cache: "no-store",
        });
        if (metricsRes.ok) {
          const liveMetrics = await metricsRes.json().catch(() => null);
          if (liveMetrics && typeof liveMetrics === "object") {
            metricsData = liveMetrics;
            metricsStatus = "live";
          }
        }
      } catch {
        // Fall through to local fallback if available (local dev or unit tests)
      }

      if (!metricsData) {
        metricsData = loadMetricsArtifact();
        metricsStatus = metricsData ? "local_fallback" : "unavailable";
      }
    }

    const acceptanceGates = metricsData
      ? {
          totalSamples: metricsData.total_samples ?? 0,
          top1Accuracy: metricsData.top1_accuracy ?? null,
          macroF1: metricsData.macro_f1 ?? null,
          recallFloor: metricsData.recall_floor ?? null,
          gates: metricsData.gates ? normalizeAcceptanceGates(metricsData.gates) : null,
        }
      : null;

    const perClassMetrics = Array.isArray(metricsData?.per_class)
      ? metricsData.per_class
      : [];

    const benchmark = metricsData?.tri_modal_benchmark ?? null;

    // 3. Field review agreement & cascade status distribution from DB
    const [reviewGroups, statusGroups, totalScans] = await Promise.all([
      prisma.adminScanReview?.groupBy
        ? prisma.adminScanReview.groupBy({
            by: ["verdict"],
            _count: { id: true },
          })
        : Promise.resolve([]),
      prisma.diagnosticScan.groupBy({
        by: ["verificationStatus"],
        _count: { id: true },
      }),
      prisma.diagnosticScan.count(),
    ]);

    const verdictCounts: Record<string, number> = {};
    for (const grp of reviewGroups as Array<{ verdict: string; _count: { id: number } }>) {
      verdictCounts[grp.verdict] = grp._count.id;
    }
    const confirmed = verdictCounts["confirmed"] || 0;
    const disputed = verdictCounts["disputed"] || 0;
    const unusable = verdictCounts["unusable_specimen"] || 0;
    const gradableReviews = confirmed + disputed;

    const fieldValidation = {
      totalScans,
      totalReviewed: confirmed + disputed + unusable,
      confirmed,
      disputed,
      unusable,
      fieldAgreementRate:
        gradableReviews > 0 ? confirmed / gradableReviews : null,
      verificationStatusDistribution: (
        statusGroups as Array<{
          verificationStatus: string;
          _count: { id: number };
        }>
      ).map((g) => ({
        status: g.verificationStatus,
        count: g._count.id,
      })),
    };

    return NextResponse.json({
      runtime,
      metricsStatus,
      acceptanceGates,
      perClassMetrics,
      benchmark,
      fieldValidation,
    });
  } catch (err: any) {
    console.error("Admin model health error:", err);
    return NextResponse.json(
      { error: "Failed to load model health telemetry" },
      { status: 500 }
    );
  }
}
