import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { resolveAdvisorySource } from "@/lib/advisory";
import { buildStandardAdvisory } from "@/lib/advisory-server";
import { normalizeCropName } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
    });

    if (profile?.status === "suspended") {
      return NextResponse.json(
        {
          error: "Your account has been suspended by a QCU administrator.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const cropFilter = searchParams.get("crop");

    // Personal /history stays strictly scoped to the caller's own non-archived scans
    // even when signed in as an admin (ADR-0028). Campus-wide queries use /api/admin/scans.
    const whereClause: any = {
      userId: user.id,
      archivedByUser: false,
    };

    if (cropFilter && cropFilter !== "all" && cropFilter !== "All") {
      whereClause.predictedCrop = {
        equals: cropFilter,
        mode: "insensitive",
      };
    }

    const scans = await prisma.diagnosticScan.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        userId: true,
        imageUrl: true,
        cropContext: true,
        predictedCrop: true,
        predictedCondition: true,
        vernacularName: true,
        confidence: true,
        isOod: true,
        cropMismatch: true,
        detectedCrop: true,
        remediation: true,
        verifierUsed: true,
        verificationStatus: true,
        rejectionReason: true,
        diagnosticRationale: true,
        advisorySource: true,
        specimenAdvisory: true,
        createdAt: true,
      },
    });

    const enrichedScans = scans.map((scan) => {
      const sanitizedCrop =
        normalizeCropName(scan.predictedCrop) ??
        normalizeCropName(scan.cropContext) ??
        "Unknown";
      const source = resolveAdvisorySource(scan);
      const standardAdv = scan.isOod
        ? null
        : buildStandardAdvisory(sanitizedCrop, scan.predictedCondition);
      const specimenAdv = scan.specimenAdvisory ?? null;

      return {
        ...scan,
        predictedCrop: sanitizedCrop,
        rejectionReason: scan.rejectionReason ?? null,
        rejection_reason: scan.rejectionReason ?? null,
        advisorySource: source,
        advisory_source: source,
        specimenAdvisory: specimenAdv,
        specimen_advisory: specimenAdv,
        standardAdvisory: standardAdv,
        standard_advisory: standardAdv,
      };
    });

    return NextResponse.json({ scans: enrichedScans });
  } catch (err: any) {
    console.error("Fetch scans error:", err);
    return NextResponse.json(
      { error: "Failed to fetch scan history" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scanId = searchParams.get("id");
    if (!scanId) {
      return NextResponse.json({ error: "Scan ID is required" }, { status: 400 });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
    });

    if (profile?.status === "suspended") {
      return NextResponse.json(
        {
          error: "Your account has been suspended by a QCU administrator.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      );
    }

    const isAdmin = profile?.role === "admin";

    const scan = await prisma.diagnosticScan.findUnique({
      where: { id: scanId },
      select: { id: true, userId: true },
    });

    if (!scan) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    if (!isAdmin && scan.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Preserve immutable Diagnostic Scan Record & imagery for campus surveillance (ADR-0028);
    // soft-archive so the record leaves the Urban Farmer's personal history view.
    await prisma.diagnosticScan.update({
      where: { id: scanId },
      data: { archivedByUser: true },
    });

    return NextResponse.json({
      success: true,
      archived: true,
      message: "Scan archived from personal history",
    });
  } catch (err: any) {
    console.error("Archive scan error:", err);
    return NextResponse.json(
      { error: "Failed to archive scan" },
      { status: 500 }
    );
  }
}
