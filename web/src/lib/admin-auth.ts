import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

export type AuthCheckResult =
  | { ok: true; user: User; profile: Profile }
  | { ok: false; response: NextResponse };

/**
 * Verifies Bearer authentication and active (non-suspended) account status.
 */
export async function requireActiveUser(request: Request): Promise<AuthCheckResult> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });

  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Profile not found" },
        { status: 403 }
      ),
    };
  }

  if (profile.status === "suspended") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Your account has been suspended by a QCU administrator.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user, profile };
}

/**
 * Verifies Bearer authentication, active account status, and admin role.
 */
export async function requireAdminUser(request: Request): Promise<AuthCheckResult> {
  const active = await requireActiveUser(request);
  if (!active.ok) {
    return active;
  }

  if (active.profile.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: Admin privileges required" },
        { status: 403 }
      ),
    };
  }

  return active;
}
