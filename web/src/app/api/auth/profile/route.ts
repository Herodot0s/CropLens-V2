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
      // Auto-create fallback if trigger did not run
      profile = await prisma.profile.create({
        data: {
          id: user.id,
          email: user.email || "",
          fullName: user.user_metadata?.full_name || "",
          role: user.user_metadata?.role === "admin" ? "admin" : "urban_farmer",
        },
      });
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
