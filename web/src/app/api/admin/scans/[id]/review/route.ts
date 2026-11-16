import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_VERDICTS = new Set(["confirmed", "disputed", "unusable_specimen"]);

export async function PUT(
  request: Request,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { id: scanId } = await Promise.resolve(context.params);
    if (!scanId) {
      return NextResponse.json({ error: "Scan ID is required" }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const verdict = typeof body.verdict === "string" ? body.verdict.trim() : "";
    if (!ALLOWED_VERDICTS.has(verdict)) {
      return NextResponse.json(
        { error: "Verdict must be 'confirmed', 'disputed', or 'unusable_specimen'." },
        { status: 400 }
      );
    }

    const scan = await prisma.diagnosticScan.findUnique({
      where: { id: scanId },
    });

    if (!scan) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    let correctedCrop: string | null =
      typeof body.correctedCrop === "string" && body.correctedCrop.trim()
        ? body.correctedCrop.trim()
        : null;
    let correctedCondition: string | null =
      typeof body.correctedCondition === "string" && body.correctedCondition.trim()
        ? body.correctedCondition.trim()
        : null;
    const notes: string | null =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;

    if (verdict === "disputed") {
      if (!correctedCrop || !correctedCondition) {
        return NextResponse.json(
          { error: "Disputed reviews require correctedCrop and correctedCondition." },
          { status: 400 }
        );
      }
    } else if (verdict === "confirmed") {
      correctedCrop = scan.predictedCrop;
      correctedCondition = scan.predictedCondition;
    } else {
      correctedCrop = null;
      correctedCondition = null;
    }

    const review = await prisma.adminScanReview.upsert({
      where: { scanId },
      create: {
        scanId,
        reviewerId: auth.profile.id,
        verdict,
        correctedCrop,
        correctedCondition,
        notes,
      },
      update: {
        reviewerId: auth.profile.id,
        verdict,
        correctedCrop,
        correctedCondition,
        notes,
      },
      include: {
        reviewer: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    const summary =
      verdict === "confirmed"
        ? `Confirmed diagnosis ${scan.predictedCrop} — ${scan.predictedCondition} on scan ${scanId.slice(0, 8)}`
        : verdict === "disputed"
        ? `Disputed ${scan.predictedCrop} — ${scan.predictedCondition}; corrected to ${correctedCrop} — ${correctedCondition}`
        : `Marked scan ${scanId.slice(0, 8)} as unusable specimen`;

    await prisma.adminAuditLog.create({
      data: {
        actorId: auth.profile.id,
        action: "scan.reviewed",
        targetType: "scan",
        targetId: scanId,
        summary,
        metadata: {
          verdict,
          correctedCrop,
          correctedCondition,
          previousCrop: scan.predictedCrop,
          previousPrediction: scan.predictedCondition,
          notes,
        },
      },
    });

    return NextResponse.json({ review });
  } catch (err: any) {
    console.error("Admin scan review error:", err);
    return NextResponse.json(
      { error: "Failed to save scan review", details: err.message },
      { status: 500 }
    );
  }
}
