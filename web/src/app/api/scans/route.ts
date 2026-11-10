import { NextResponse } from "next/server";
import { getAuthenticatedUser, getAdminClient, supabase } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { resolveAdvisorySource } from "@/lib/advisory";
import { buildStandardAdvisory } from "@/lib/advisory-server";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const cropFilter = searchParams.get("crop");

    // Check user role
    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
    });
    const isAdmin = profile?.role === "admin";

    const whereClause: any = {};
    if (!isAdmin) {
      whereClause.userId = user.id;
    }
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
    });

    const enrichedScans = scans.map((scan) => {
      const source = resolveAdvisorySource(scan);
      const standardAdv = scan.isOod
        ? null
        : buildStandardAdvisory(scan.predictedCrop, scan.predictedCondition);
      const specimenAdv = scan.specimenAdvisory ?? null;

      return {
        ...scan,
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
      { error: "Failed to fetch scan history", details: err.message },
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
    const isAdmin = profile?.role === "admin";

    // Find the scan
    const scan = await prisma.diagnosticScan.findUnique({
      where: { id: scanId },
    });

    if (!scan) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    if (!isAdmin && scan.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // 1. Delete image from Supabase Storage if storagePath exists (ADR-0021)
    if (scan.storagePath) {
      try {
        let storageClient = supabase;
        try {
          storageClient = getAdminClient();
        } catch {
          // fallback
        }
        await storageClient.storage.from("scan-images").remove([scan.storagePath]);
      } catch (storageErr) {
        console.warn("Storage deletion warning:", storageErr);
      }
    }

    // 2. Delete database record
    await prisma.diagnosticScan.delete({
      where: { id: scanId },
    });

    return NextResponse.json({ success: true, message: "Scan deleted successfully" });
  } catch (err: any) {
    console.error("Delete scan error:", err);
    return NextResponse.json(
      { error: "Failed to delete scan", details: err.message },
      { status: 500 }
    );
  }
}
