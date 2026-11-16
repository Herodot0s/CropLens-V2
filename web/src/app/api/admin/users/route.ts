import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const role = (searchParams.get("role") || "all").trim();
    const status = (searchParams.get("status") || "all").trim();
    const q = (searchParams.get("q") || "").trim();

    const andFilters: any[] = [];

    if (role === "urban_farmer" || role === "admin") {
      andFilters.push({ role });
    }
    if (status === "active" || status === "suspended") {
      andFilters.push({ status });
    }
    if (q) {
      andFilters.push({
        OR: [
          { email: { contains: q, mode: "insensitive" } },
          { fullName: { contains: q, mode: "insensitive" } },
        ],
      });
    }

    const whereClause = andFilters.length > 0 ? { AND: andFilters } : {};

    const [users, activeAdminCount] = await Promise.all([
      prisma.profile.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              scans: true,
              reviewsAuthored: true,
            },
          },
        },
      }),
      prisma.profile.count({
        where: { role: "admin", status: "active" },
      }),
    ]);

    return NextResponse.json({
      users,
      meta: {
        activeAdminCount,
        currentAdminId: auth.profile.id,
      },
    });
  } catch (err: any) {
    console.error("Admin users fetch error:", err);
    return NextResponse.json(
      { error: "Failed to load campus users", details: err.message },
      { status: 500 }
    );
  }
}
