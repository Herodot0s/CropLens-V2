import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
    });

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Admin privileges required" },
        { status: 403 }
      );
    }

    // 1. Total counts
    const totalScans = await prisma.diagnosticScan.count();
    const totalUsers = await prisma.profile.count();
    const totalFarmers = await prisma.profile.count({
      where: { role: "urban_farmer" },
    });

    // 2. Crop breakdown
    const cropGroups = await prisma.diagnosticScan.groupBy({
      by: ["predictedCrop"],
      _count: {
        id: true,
      },
    });

    // 3. Top conditions
    const conditionGroups = await prisma.diagnosticScan.groupBy({
      by: ["predictedCondition", "predictedCrop"],
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: "desc",
        },
      },
      take: 8,
    });

    // 4. Recent campus scans
    const recentScans = await prisma.diagnosticScan.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      telemetry: {
        totalScans,
        totalUsers,
        totalFarmers,
        cropDistribution: cropGroups.map((g) => ({
          crop: g.predictedCrop,
          count: g._count.id,
        })),
        conditionFrequency: conditionGroups.map((g) => ({
          condition: g.predictedCondition,
          crop: g.predictedCrop,
          count: g._count.id,
        })),
        recentScans,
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
