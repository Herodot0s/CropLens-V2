import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Try finding profile in Prisma DB
    let profile = await prisma.profile.findUnique({
      where: { id: user.id },
    });

    if (!profile) {
      // Auto-create fallback if DB trigger did not run.
      // Never honor client-mutable user_metadata.role here (ADR-0028).
      profile = await prisma.profile.create({
        data: {
          id: user.id,
          email: user.email || "",
          fullName: user.user_metadata?.full_name || "",
          role: "urban_farmer",
          status: "active",
        },
      });
    }

    if (profile.status === "suspended") {
      return NextResponse.json(
        {
          error: "Your account has been suspended by a QCU administrator.",
          code: "ACCOUNT_SUSPENDED",
          profile,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ profile });
  } catch (err: any) {
    console.error("Profile fetch error:", err);
    return NextResponse.json(
      { error: "Failed to retrieve profile", details: err.message },
      { status: 500 }
    );
  }
}
