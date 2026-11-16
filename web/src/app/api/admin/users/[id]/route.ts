import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = new Set(["urban_farmer", "admin"]);
const ALLOWED_STATUSES = new Set(["active", "suspended"]);

export async function PATCH(
  request: Request,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { id: targetId } = await Promise.resolve(context.params);
    if (!targetId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const nextRole =
      body.role !== undefined ? String(body.role).trim() : undefined;
    const nextStatus =
      body.status !== undefined ? String(body.status).trim() : undefined;

    if (nextRole !== undefined && !ALLOWED_ROLES.has(nextRole)) {
      return NextResponse.json(
        { error: "Role must be 'urban_farmer' or 'admin'." },
        { status: 400 }
      );
    }

    if (nextStatus !== undefined && !ALLOWED_STATUSES.has(nextStatus)) {
      return NextResponse.json(
        { error: "Status must be 'active' or 'suspended'." },
        { status: 400 }
      );
    }

    if (nextRole === undefined && nextStatus === undefined) {
      return NextResponse.json(
        { error: "Provide role or status to update." },
        { status: 400 }
      );
    }

    const target = await prisma.profile.findUnique({
      where: { id: targetId },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Prevent an admin from suspending their own signed-in account
    if (target.id === auth.profile.id && nextStatus === "suspended") {
      return NextResponse.json(
        { error: "You cannot suspend your own active session." },
        { status: 400 }
      );
    }

    const resultingRole = nextRole ?? target.role;
    const resultingStatus = nextStatus ?? target.status;

    const wasActiveAdmin =
      target.role === "admin" && target.status !== "suspended";
    const willBeActiveAdmin =
      resultingRole === "admin" && resultingStatus === "active";

    // Last-Admin Guardrail: never demote or suspend the last active campus administrator
    if (wasActiveAdmin && !willBeActiveAdmin) {
      const remainingAdmins = await prisma.profile.count({
        where: {
          role: "admin",
          status: "active",
          id: { not: target.id },
        },
      });

      if (remainingAdmins < 1) {
        return NextResponse.json(
          {
            error:
              "Cannot demote or suspend the last active campus administrator.",
          },
          { status: 400 }
        );
      }
    }

    const updatedUser = await prisma.profile.update({
      where: { id: target.id },
      data: {
        role: resultingRole,
        status: resultingStatus,
      },
      include: {
        _count: {
          select: {
            scans: true,
            reviewsAuthored: true,
          },
        },
      },
    });

    if (nextRole !== undefined && nextRole !== target.role) {
      await prisma.adminAuditLog.create({
        data: {
          actorId: auth.profile.id,
          action: "user.role_changed",
          targetType: "user",
          targetId: target.id,
          summary: `Changed role for ${target.email} from ${target.role} to ${resultingRole}`,
          metadata: {
            email: target.email,
            previousRole: target.role,
            newRole: resultingRole,
          },
        },
      });
    }

    if (nextStatus !== undefined && nextStatus !== target.status) {
      await prisma.adminAuditLog.create({
        data: {
          actorId: auth.profile.id,
          action:
            resultingStatus === "suspended"
              ? "user.suspended"
              : "user.reactivated",
          targetType: "user",
          targetId: target.id,
          summary:
            resultingStatus === "suspended"
              ? `Suspended account ${target.email}`
              : `Reactivated account ${target.email}`,
          metadata: {
            email: target.email,
            previousStatus: target.status,
            newStatus: resultingStatus,
          },
        },
      });
    }

    return NextResponse.json({ user: updatedUser });
  } catch (err: any) {
    console.error("Admin user update error:", err);
    return NextResponse.json(
      { error: "Failed to update user account", details: err.message },
      { status: 500 }
    );
  }
}
