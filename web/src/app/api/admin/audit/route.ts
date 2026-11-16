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
    const action = (searchParams.get("action") || "all").trim();
    const q = (searchParams.get("q") || "").trim();
    const rawPage = Number(searchParams.get("page") || "1");
    const rawPageSize = Number(searchParams.get("pageSize") || "30");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize >= 1
        ? Math.min(100, Math.floor(rawPageSize))
        : 30;

    const andFilters: any[] = [];

    if (action !== "all" && action !== "") {
      if (action === "suspensions") {
        andFilters.push({
          action: { in: ["user.suspended", "user.reactivated"] },
        });
      } else {
        andFilters.push({ action });
      }
    }

    if (q) {
      andFilters.push({
        OR: [
          { summary: { contains: q, mode: "insensitive" } },
          { targetId: { contains: q, mode: "insensitive" } },
          { actor: { email: { contains: q, mode: "insensitive" } } },
          { actor: { fullName: { contains: q, mode: "insensitive" } } },
        ],
      });
    }

    const whereClause = andFilters.length > 0 ? { AND: andFilters } : {};

    const [totalCount, logs] = await Promise.all([
      prisma.adminAuditLog.count({ where: whereClause }),
      prisma.adminAuditLog.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          actor: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      logs,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
      },
    });
  } catch (err: any) {
    console.error("Admin audit log error:", err);
    return NextResponse.json(
      { error: "Failed to load admin action log", details: err.message },
      { status: 500 }
    );
  }
}
