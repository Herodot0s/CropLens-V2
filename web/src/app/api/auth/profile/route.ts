import { NextResponse } from "next/server";
import * as supabaseModule from "@/lib/supabase";
import { requireActiveUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { normalizeCropName } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

const FORBIDDEN_PROFILE_KEYS = new Set([
  "id",
  "email",
  "role",
  "status",
  "createdAt",
  "updatedAt",
]);
const ALLOWED_PROFILE_KEYS = new Set(["fullName"]);
const MIN_FULL_NAME_LENGTH = 2;
const MAX_FULL_NAME_LENGTH = 100;

async function buildUserScanSummary(userId: string) {
  const groups = await prisma.diagnosticScan.groupBy({
    by: ["predictedCrop", "cropContext"],
    where: {
      userId,
      archivedByUser: false,
    },
    _count: { id: true },
    _max: { createdAt: true },
  });

  const byCrop = {
    Tomato: 0,
    Eggplant: 0,
    Okra: 0,
  };
  let totalScans = 0;
  let latestMs: number | null = null;

  for (const group of groups) {
    const count = group._count?.id ?? 0;
    totalScans += count;

    const canonicalCrop =
      normalizeCropName(group.predictedCrop) ??
      normalizeCropName(group.cropContext);
    if (canonicalCrop === "Tomato" || canonicalCrop === "Eggplant" || canonicalCrop === "Okra") {
      byCrop[canonicalCrop] += count;
    }

    const maxCreatedAt = group._max?.createdAt;
    if (maxCreatedAt) {
      const ms = new Date(maxCreatedAt).getTime();
      if (Number.isFinite(ms) && (latestMs === null || ms > latestMs)) {
        latestMs = ms;
      }
    }
  }

  return {
    totalScans,
    lastScanAt: latestMs !== null ? new Date(latestMs).toISOString() : null,
    byCrop,
  };
}

export async function GET(request: Request) {
  try {
    const user = await supabaseModule.getAuthenticatedUser(request);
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

    const { searchParams } = new URL(request.url);
    const includeValues = (searchParams.get("include") || "")
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);

    if (includeValues.includes("summary")) {
      const scanSummary = await buildUserScanSummary(user.id);
      return NextResponse.json({ profile, scanSummary });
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

export async function PATCH(request: Request) {
  try {
    const auth = await requireActiveUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const keys = Object.keys(body);
    if (keys.length === 0) {
      return NextResponse.json(
        { error: "At least one updatable field (fullName) is required." },
        { status: 400 }
      );
    }

    for (const key of keys) {
      if (FORBIDDEN_PROFILE_KEYS.has(key)) {
        return NextResponse.json(
          { error: `Field '${key}' is immutable and cannot be modified.` },
          { status: 400 }
        );
      }
      if (!ALLOWED_PROFILE_KEYS.has(key)) {
        return NextResponse.json(
          { error: `Unsupported field '${key}'. Only fullName may be updated.` },
          { status: 400 }
        );
      }
    }

    const rawFullName = (body as Record<string, unknown>).fullName;
    if (typeof rawFullName !== "string") {
      return NextResponse.json(
        { error: "fullName must be a string." },
        { status: 400 }
      );
    }

    const trimmedName = rawFullName.trim();
    if (
      trimmedName.length < MIN_FULL_NAME_LENGTH ||
      trimmedName.length > MAX_FULL_NAME_LENGTH
    ) {
      return NextResponse.json(
        {
          error: `Full name must be between ${MIN_FULL_NAME_LENGTH} and ${MAX_FULL_NAME_LENGTH} characters.`,
        },
        { status: 400 }
      );
    }

    const profile = await prisma.profile.update({
      where: { id: auth.profile.id },
      data: { fullName: trimmedName },
    });

    // Best-effort sync to Supabase Auth user_metadata without failing the saved profile update
    // when SUPABASE_SERVICE_ROLE_KEY is absent or mocked.
    try {
      const getAdminClientFn = (
        supabaseModule as {
          getAdminClient?: () => {
            auth?: {
              admin?: {
                updateUserById?: (
                  id: string,
                  attrs: { user_metadata: Record<string, unknown> }
                ) => Promise<unknown>;
              };
            };
          };
        }
      ).getAdminClient;

      if (typeof getAdminClientFn === "function") {
        const adminClient = getAdminClientFn();
        if (typeof adminClient?.auth?.admin?.updateUserById === "function") {
          const existingMeta =
            auth.user.user_metadata && typeof auth.user.user_metadata === "object"
              ? auth.user.user_metadata
              : {};
          await adminClient.auth.admin.updateUserById(auth.user.id, {
            user_metadata: {
              ...existingMeta,
              full_name: trimmedName,
            },
          });
        }
      }
    } catch (syncErr) {
      console.warn("Best-effort Supabase user_metadata sync failed:", syncErr);
    }

    return NextResponse.json({ profile });
  } catch (err: any) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "Failed to update profile", details: err.message },
      { status: 500 }
    );
  }
}
