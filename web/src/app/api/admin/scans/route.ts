import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { HEALTHY_CONDITIONS, sanitizeCropLabel } from "@/lib/admin-domain";
import { OOD_RECAPTURE_METADATA, normalizeCropName } from "@/lib/taxonomy";
import { resolveAdvisorySource } from "@/lib/advisory";
import { buildStandardAdvisory } from "@/lib/advisory-server";

const baseScanSelect = {
  id: true,
  userId: true,
  imageUrl: true,
  storagePath: true,
  cropContext: true,
  predictedCrop: true,
  predictedCondition: true,
  confidence: true,
  isOod: true,
  cropMismatch: true,
  verifierUsed: true,
  verificationStatus: true,
  rejectionReason: true,
  inferenceLatencyMs: true,
  createdAt: true,
} as const;

const listSelect = {
  ...baseScanSelect,
  detectedCrop: true,
  topDiagnoses: true,
  diagnosticRationale: true,
  advisorySource: true,
  specimenAdvisory: true,
  verifierDissent: true,
  archivedByUser: true,
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
    },
  },
  review: {
    include: {
      reviewer: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  },
} as const;

const exportSelect = {
  ...baseScanSelect,
  review: {
    select: {
      verdict: true,
      correctedCrop: true,
      correctedCondition: true,
      notes: true,
      updatedAt: true,
    },
  },
} as const;

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const rawPage = Number(searchParams.get("page") || "1");
    const rawPageSize = Number(searchParams.get("pageSize") || "25");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize >= 1
        ? Math.min(100, Math.floor(rawPageSize))
        : 25;

    const crop = (searchParams.get("crop") || "all").trim();
    const outcome = (searchParams.get("outcome") || "all").trim();
    const reviewStatus = (searchParams.get("reviewStatus") || "all").trim();
    const daysParam = (searchParams.get("days") || "all").trim();
    const q = (searchParams.get("q") || "").trim();
    const exportMode = (searchParams.get("exportMode") || "none").trim();

    const andFilters: any[] = [];

    if (crop !== "all" && crop !== "") {
      const normalizedCrop = normalizeCropName(crop) ?? crop;
      andFilters.push({
        predictedCrop: { equals: normalizedCrop, mode: "insensitive" },
      });
    }

    if (daysParam !== "all") {
      const days = Number(daysParam);
      if (Number.isFinite(days) && days > 0) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        andFilters.push({ createdAt: { gte: since } });
      }
    }

    if (outcome === "healthy") {
      andFilters.push({
        isOod: false,
        cropMismatch: false,
        predictedCondition: { in: [...HEALTHY_CONDITIONS] },
      });
    } else if (outcome === "diseased") {
      andFilters.push({
        isOod: false,
        cropMismatch: false,
        predictedCondition: {
          notIn: [
            ...HEALTHY_CONDITIONS,
            "Out of Distribution",
            OOD_RECAPTURE_METADATA.condition,
            "Crop Mismatch",
            "Specimen Integrity Rejected",
          ],
        },
      });
    } else if (outcome === "escalated") {
      andFilters.push({
        verifierUsed: true,
        rejectionReason: null,
        NOT: { verificationStatus: "integrity_rejected" },
      });
    } else if (outcome === "crop_mismatch") {
      andFilters.push({
        OR: [{ cropMismatch: true }, { verificationStatus: "crop_mismatch" }],
      });
    } else if (outcome === "integrity_rejected") {
      andFilters.push({
        OR: [
          { verificationStatus: "integrity_rejected" },
          { rejectionReason: { not: null } },
        ],
      });
    } else if (outcome === "ood") {
      andFilters.push({
        isOod: true,
        cropMismatch: false,
        rejectionReason: null,
        NOT: {
          verificationStatus: { in: ["crop_mismatch", "integrity_rejected"] },
        },
      });
    }

    if (exportMode === "reviewed_manifest") {
      andFilters.push({
        review: { is: { verdict: { in: ["confirmed", "disputed"] } } },
      });
    } else if (reviewStatus === "unreviewed") {
      andFilters.push({ review: { is: null } });
    } else if (
      reviewStatus === "confirmed" ||
      reviewStatus === "disputed" ||
      reviewStatus === "unusable_specimen"
    ) {
      andFilters.push({ review: { is: { verdict: reviewStatus } } });
    }

    if (q) {
      const isUuidQuery =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q);
      andFilters.push({
        OR: [
          ...(isUuidQuery ? [{ id: { equals: q } }] : []),
          { predictedCondition: { contains: q, mode: "insensitive" } },
          { predictedCrop: { contains: q, mode: "insensitive" } },
          { rejectionReason: { contains: q, mode: "insensitive" } },
          { user: { is: { email: { contains: q, mode: "insensitive" } } } },
          { user: { is: { fullName: { contains: q, mode: "insensitive" } } } },
        ],
      });
    }

    const whereClause = andFilters.length > 0 ? { AND: andFilters } : {};
    const isExport = exportMode === "telemetry" || exportMode === "reviewed_manifest";

    const [totalCount, scans] = await Promise.all([
      prisma.diagnosticScan.count({ where: whereClause }),
      isExport
        ? prisma.diagnosticScan.findMany({
            where: whereClause,
            orderBy: { createdAt: "desc" },
            skip: 0,
            take: 5000,
            select: exportSelect,
          })
        : prisma.diagnosticScan.findMany({
            where: whereClause,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: listSelect,
          }),
    ]);

    const enrichedScans = scans.map((scan: Record<string, any>) => {
      const predictedCrop = sanitizeCropLabel(scan.predictedCrop, scan.cropContext);
      if (isExport) {
        return {
          ...scan,
          predictedCrop,
          user: null,
        };
      }

      const advisorySource = resolveAdvisorySource(scan);
      const standardAdvisory = scan.isOod
        ? null
        : buildStandardAdvisory(predictedCrop, scan.predictedCondition);

      return {
        ...scan,
        predictedCrop,
        user: scan.user ?? null,
        advisorySource,
        standardAdvisory,
      };
    });

    return NextResponse.json({
      scans: enrichedScans,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
      },
    });
  } catch (err: any) {
    console.error("Admin scans fetch error:", err);
    return NextResponse.json(
      { error: "Failed to load campus diagnostic scans" },
      { status: 500 }
    );
  }
}
