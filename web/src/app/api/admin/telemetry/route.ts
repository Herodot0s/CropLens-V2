import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  computeLatencyPercentiles,
  computeOutbreakSignals,
  sanitizeCropLabel,
} from "@/lib/admin-domain";

export const dynamic = "force-dynamic";

interface TelemetryAggregateRow {
  totalUsers: number;
  totalFarmers: number;
  totalAdmins: number;
  suspendedUsers: number;
  totalScans: number;
  verifierEscalations: number;
  cropMismatchCount: number;
  oodRejectedCount: number;
  integrityRejectedCount?: number;
  cloudOverriddenCount: number;
  cloudVerifiedCount?: number;
  verifierDissentCount: number;
  confirmedReviews: number;
  disputedReviews: number;
  unusableReviews: number;
}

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

    const [aggregateRows, conditionGroups, windowScans, recentScans] =
      await Promise.all([
        prisma.$queryRaw<TelemetryAggregateRow[]>`
          SELECT
            (SELECT COUNT(*)::int FROM public.profiles) AS "totalUsers",
            (SELECT COUNT(*)::int FROM public.profiles WHERE role = 'urban_farmer') AS "totalFarmers",
            (SELECT COUNT(*)::int FROM public.profiles WHERE role = 'admin') AS "totalAdmins",
            (SELECT COUNT(*)::int FROM public.profiles WHERE status = 'suspended') AS "suspendedUsers",
            COUNT(*)::int AS "totalScans",
            COUNT(*) FILTER (WHERE verifier_used = true AND verification_status IS DISTINCT FROM 'integrity_rejected' AND rejection_reason IS NULL)::int AS "verifierEscalations",
            COUNT(*) FILTER (WHERE (crop_mismatch = true OR verification_status = 'crop_mismatch') AND verification_status IS DISTINCT FROM 'integrity_rejected' AND rejection_reason IS NULL)::int AS "cropMismatchCount",
            COUNT(*) FILTER (WHERE is_ood = true AND crop_mismatch = false AND verification_status IS DISTINCT FROM 'crop_mismatch' AND verification_status IS DISTINCT FROM 'integrity_rejected' AND rejection_reason IS NULL)::int AS "oodRejectedCount",
            COUNT(*) FILTER (WHERE verification_status = 'integrity_rejected' OR rejection_reason IS NOT NULL)::int AS "integrityRejectedCount",
            COUNT(*) FILTER (WHERE verification_status = 'cloud_overridden')::int AS "cloudOverriddenCount",
            COUNT(*) FILTER (WHERE verifier_used = true AND is_ood = false AND crop_mismatch = false AND verification_status NOT IN ('cloud_overridden', 'crop_mismatch', 'integrity_rejected', 'ood_rejected') AND rejection_reason IS NULL)::int AS "cloudVerifiedCount",
            COUNT(*) FILTER (WHERE verifier_dissent IS NOT NULL AND verifier_dissent::text <> 'null')::int AS "verifierDissentCount",
            (SELECT COUNT(*)::int FROM public.admin_scan_reviews WHERE verdict = 'confirmed') AS "confirmedReviews",
            (SELECT COUNT(*)::int FROM public.admin_scan_reviews WHERE verdict = 'disputed') AS "disputedReviews",
            (SELECT COUNT(*)::int FROM public.admin_scan_reviews WHERE verdict = 'unusable_specimen') AS "unusableReviews"
          FROM public.diagnostic_scans
        `,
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
            verificationStatus: true,
            rejectionReason: true,
            createdAt: true,
            inferenceLatencyMs: true,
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
          select: {
            id: true,
            userId: true,
            imageUrl: true,
            cropContext: true,
            predictedCrop: true,
            predictedCondition: true,
            confidence: true,
            isOod: true,
            cropMismatch: true,
            detectedCrop: true,
            verifierUsed: true,
            verificationStatus: true,
            rejectionReason: true,
            diagnosticRationale: true,
            advisorySource: true,
            verifierDissent: true,
            inferenceLatencyMs: true,
            archivedByUser: true,
            createdAt: true,
            user: {
              select: {
                fullName: true,
                email: true,
              },
            },
            review: {
              select: {
                id: true,
                scanId: true,
                reviewerId: true,
                verdict: true,
                correctedCrop: true,
                correctedCondition: true,
                notes: true,
                createdAt: true,
                updatedAt: true,
                reviewer: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                  },
                },
              },
            },
          },
        }),
      ]);

    const agg = aggregateRows?.[0];
    const totalUsers = Number(agg?.totalUsers ?? 0);
    const totalFarmers = Number(agg?.totalFarmers ?? 0);
    const totalAdmins = Number(agg?.totalAdmins ?? 0);
    const suspendedUsers = Number(agg?.suspendedUsers ?? 0);
    const totalScans = Number(agg?.totalScans ?? 0);
    const verifierEscalations = Number(agg?.verifierEscalations ?? 0);
    const cropMismatchCount = Number(agg?.cropMismatchCount ?? 0);
    const oodRejectedCount = Number(agg?.oodRejectedCount ?? 0);
    const integrityRejectedCount = Number(agg?.integrityRejectedCount ?? 0);
    const cloudOverriddenCount = Number(agg?.cloudOverriddenCount ?? 0);

    const verifierEscalationRate =
      totalScans > 0 ? verifierEscalations / totalScans : 0;

    const sanitizedRecentScans = recentScans.map((scan) => ({
      ...scan,
      predictedCrop: sanitizeCropLabel(scan.predictedCrop, scan.cropContext),
      user: scan.user ?? null,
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

    const cloudVerifiedCount =
      agg?.cloudVerifiedCount !== undefined && agg?.cloudVerifiedCount !== null
        ? Number(agg.cloudVerifiedCount)
        : Math.max(
            0,
            verifierEscalations - cloudOverriddenCount - cropMismatchCount
          );
    const localResolvedCount = Math.max(
      0,
      totalScans -
        cloudVerifiedCount -
        cloudOverriddenCount -
        oodRejectedCount -
        cropMismatchCount -
        integrityRejectedCount
    );
    const verifierDissentCount =
      agg?.verifierDissentCount !== undefined && agg?.verifierDissentCount !== null
        ? Number(agg.verifierDissentCount)
        : recentScans.filter(
            (s) => s.verifierDissent !== null && s.verifierDissent !== undefined
          ).length;

    const cascadeBreakdown = {
      localResolved: localResolvedCount,
      cloudVerified: cloudVerifiedCount,
      cloudOverridden: cloudOverriddenCount,
      verifierDissent: verifierDissentCount,
      cropMismatch: cropMismatchCount,
      oodRejected: oodRejectedCount,
      integrityRejected: integrityRejectedCount,
    };

    const confirmedCount = Number(agg?.confirmedReviews ?? 0);
    const disputedCount = Number(agg?.disputedReviews ?? 0);
    const unusableCount = Number(agg?.unusableReviews ?? 0);
    const totalReviewed = confirmedCount + disputedCount + unusableCount;

    const reviewSummary = {
      totalReviewed,
      confirmed: confirmedCount,
      disputed: disputedCount,
      unusable: unusableCount,
      pendingReview: Math.max(0, totalScans - totalReviewed),
    };

    const cropCounts = new Map<string, number>();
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
      const count = g._count.id;
      cropCounts.set(crop, (cropCounts.get(crop) || 0) + count);

      const condition = g.predictedCondition;
      const key = `${crop.toLowerCase()}:::${condition.trim().toLowerCase()}`;
      const existing = conditionCounts.get(key);
      if (existing) {
        existing.count += count;
      } else {
        conditionCounts.set(key, { condition, crop, count });
      }
    }

    const cropDistribution = Array.from(cropCounts.entries())
      .map(([crop, count]) => ({ crop, count }))
      .sort((a, b) => b.count - a.count);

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
      { error: "Failed to generate admin telemetry" },
      { status: 500 }
    );
  }
}
