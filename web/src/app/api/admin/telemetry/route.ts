import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  computeLatencyPercentiles,
  computeOutbreakSignals,
  sanitizeCropLabel,
} from "@/lib/admin-domain";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const rawWindowDays = Number(searchParams.get("windowDays") || "7");
    const rawMinCount = Number(searchParams.get("minCount") || "3");
    const windowDays =
      Number.isFinite(rawWindowDays) && rawWindowDays >= 1 && rawWindowDays <= 90
        ? Math.round(rawWindowDays)
        : 7;
    const minCount =
      Number.isFinite(rawMinCount) && rawMinCount >= 1 && rawMinCount <= 50
        ? Math.round(rawMinCount)
        : 3;

    const windowCutoff = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);

    const [
      totalScans,
      totalUsers,
      totalFarmers,
      totalAdmins,
      suspendedUsers,
      verifierEscalations,
      cropMismatchCount,
      oodRejectedCount,
      cloudOverriddenCount,
      cropGroups,
      conditionGroups,
      windowScans,
      recentScans,
      reviewGroups,
    ] = await Promise.all([
      prisma.diagnosticScan.count(),
      prisma.profile.count(),
      prisma.profile.count({ where: { role: "urban_farmer" } }),
      prisma.profile.count({ where: { role: "admin" } }),
      prisma.profile.count({ where: { status: "suspended" } }),
      prisma.diagnosticScan.count({ where: { verifierUsed: true } }),
      prisma.diagnosticScan.count({
        where: {
          OR: [{ cropMismatch: true }, { verificationStatus: "crop_mismatch" }],
        },
      }),
      prisma.diagnosticScan.count({
        where: {
          isOod: true,
          cropMismatch: false,
          NOT: { verificationStatus: "crop_mismatch" },
        },
      }),
      prisma.diagnosticScan.count({
        where: { verificationStatus: "cloud_overridden" },
      }),
      prisma.diagnosticScan.groupBy({
        by: ["predictedCrop", "cropContext"],
        _count: { id: true },
      }),
      prisma.diagnosticScan.groupBy({
        by: ["predictedCondition", "predictedCrop", "cropContext"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      }),
      prisma.diagnosticScan.findMany({
        where: { createdAt: { gte: windowCutoff } },
        select: {
          id: true,
          userId: true,
          cropContext: true,
          predictedCrop: true,
          predictedCondition: true,
          confidence: true,
          isOod: true,
          cropMismatch: true,
          createdAt: true,
          inferenceLatencyMs: true,
          verifierDissent: true,
          review: {
            select: {
              verdict: true,
              correctedCrop: true,
              correctedCondition: true,
            },
          },
        },
      }),
      prisma.diagnosticScan.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
            },
          },
          review: true,
        },
      }),
      prisma.adminScanReview?.groupBy
        ? prisma.adminScanReview.groupBy({
            by: ["verdict"],
            _count: { id: true },
          })
        : Promise.resolve([]),
    ]);

    const verifierEscalationRate =
      totalScans > 0 ? verifierEscalations / totalScans : 0;

    const sanitizedRecentScans = recentScans.map((scan) => ({
      ...scan,
      predictedCrop: sanitizeCropLabel(scan.predictedCrop, scan.cropContext),
    }));

    const signalSourceScans = (
      windowScans.length > 0 ? windowScans : sanitizedRecentScans
    ).map((scan) => ({
      ...scan,
      predictedCrop: sanitizeCropLabel(scan.predictedCrop, (scan as any).cropContext),
    }));
    const outbreakSignals = computeOutbreakSignals(signalSourceScans, {
      windowDays,
      minCount,
      minConfidence: 0.7,
    });
    const outbreakAlerts = outbreakSignals.length;

    const latencyByScanId = new Map<string, number | null | undefined>();
    const unkeyedLatencies: Array<number | null | undefined> = [];
    for (const scan of [...windowScans, ...recentScans] as Array<{
      id?: string;
      inferenceLatencyMs?: number | null;
    }>) {
      if (scan.id) {
        if (!latencyByScanId.has(scan.id)) {
          latencyByScanId.set(scan.id, scan.inferenceLatencyMs);
        }
      } else {
        unkeyedLatencies.push(scan.inferenceLatencyMs);
      }
    }
    const latency = computeLatencyPercentiles([
      ...Array.from(latencyByScanId.values()),
      ...unkeyedLatencies,
    ]);
    const avgLatencyMs = latency.p50Ms;

    const cloudVerifiedCount = Math.max(0, verifierEscalations - cloudOverriddenCount - cropMismatchCount);
    const localResolvedCount = Math.max(
      0,
      totalScans - cloudVerifiedCount - cloudOverriddenCount - oodRejectedCount - cropMismatchCount
    );
    const verifierDissentCount = recentScans.filter(
      (s) => s.verifierDissent !== null && s.verifierDissent !== undefined
    ).length;

    const cascadeBreakdown = {
      localResolved: localResolvedCount,
      cloudVerified: cloudVerifiedCount,
      cloudOverridden: cloudOverriddenCount,
      verifierDissent: verifierDissentCount,
      cropMismatch: cropMismatchCount,
      oodRejected: oodRejectedCount,
    };

    const reviewCountsByVerdict: Record<string, number> = {};
    for (const grp of reviewGroups as Array<{ verdict: string; _count: { id: number } }>) {
      reviewCountsByVerdict[grp.verdict] = grp._count.id;
    }
    const confirmedCount = reviewCountsByVerdict["confirmed"] || 0;
    const disputedCount = reviewCountsByVerdict["disputed"] || 0;
    const unusableCount = reviewCountsByVerdict["unusable_specimen"] || 0;
    const totalReviewed = confirmedCount + disputedCount + unusableCount;

    const reviewSummary = {
      totalReviewed,
      confirmed: confirmedCount,
      disputed: disputedCount,
      unusable: unusableCount,
      pendingReview: Math.max(0, totalScans - totalReviewed),
    };

    const cropCounts = new Map<string, number>();
    for (const g of cropGroups as Array<{
      predictedCrop: string;
      cropContext?: string | null;
      _count: { id: number };
    }>) {
      const crop = sanitizeCropLabel(g.predictedCrop, g.cropContext);
      cropCounts.set(crop, (cropCounts.get(crop) || 0) + g._count.id);
    }
    const cropDistribution = Array.from(cropCounts.entries())
      .map(([crop, count]) => ({ crop, count }))
      .sort((a, b) => b.count - a.count);

    const conditionCounts = new Map<
      string,
      { condition: string; crop: string; count: number }
    >();
    for (const g of conditionGroups as Array<{
      predictedCondition: string;
      predictedCrop: string;
      cropContext?: string | null;
      _count: { id: number };
    }>) {
      const crop = sanitizeCropLabel(g.predictedCrop, g.cropContext);
      const condition = g.predictedCondition;
      const key = `${crop.toLowerCase()}:::${condition.trim().toLowerCase()}`;
      const existing = conditionCounts.get(key);
      if (existing) {
        existing.count += g._count.id;
      } else {
        conditionCounts.set(key, { condition, crop, count: g._count.id });
      }
    }
    const conditionFrequency = Array.from(conditionCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 16);

    return NextResponse.json({
      telemetry: {
        totalScans,
        totalUsers,
        totalFarmers,
        totalAdmins,
        suspendedUsers,
        verifierEscalations,
        verifierEscalationRate,
        outbreakAlerts,
        outbreakSignals,
        windowDays,
        minCount,
        avgLatencyMs,
        latency,
        cascadeBreakdown,
        reviewSummary,
        cropDistribution,
        conditionFrequency,
        recentScans: sanitizedRecentScans,
      },
    });
  } catch (err: any) {
    console.error("Telemetry error:", err);
    return NextResponse.json(
      { error: "Failed to generate admin telemetry", details: err.message },
      { status: 500 }
    );
  }
}
