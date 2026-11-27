import { NextResponse } from "next/server";
import { getAuthenticatedUser, supabase, getAdminClient } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { buildStandardAdvisory, enrichStandardAdvisory } from "@/lib/advisory-server";
import { getFastApiBaseUrl, getFastApiHeaders } from "@/lib/fastapi";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    // 1. Auth check
    let user = null;
    try {
      user = await getAuthenticatedUser(request);
    } catch (authErr) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (prisma.profile?.findUnique) {
      const profile = await prisma.profile.findUnique({
        where: { id: user.id },
      });
      if (profile?.status === "suspended") {
        return NextResponse.json(
          {
            error: "Your account has been suspended by a QCU administrator.",
            code: "ACCOUNT_SUSPENDED",
          },
          { status: 403 }
        );
      }
    }

    const { id: scanId } = await Promise.resolve(context.params);
    if (!scanId) {
      return NextResponse.json({ error: "Scan ID is required" }, { status: 400 });
    }

    // 2. Lookup & ownership check
    const scan = await prisma.diagnosticScan.findUnique({
      where: { id: scanId },
    });

    if (!scan || scan.userId !== user.id) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    // 3. Already-resolved check
    if (scan.specimenAdvisory !== null || scan.advisorySource !== "pending") {
      return NextResponse.json(
        { error: "Advisory already resolved for this scan" },
        { status: 409 }
      );
    }

    // 4. Retrieve stored image from Supabase Storage
    let imageData: Blob | null = null;
    if (scan.storagePath) {
      try {
        let clientToUse = supabase;
        try {
          clientToUse = getAdminClient();
        } catch {
          // fallback to supabase
        }

        const { data, error } = await clientToUse.storage
          .from("scan-images")
          .download(scan.storagePath);

        if (!error && data) {
          imageData = data;
        }
      } catch (storageErr) {
        console.warn("Storage download failed:", storageErr);
      }
    }

    if (!imageData) {
      // Missing stored image or download failure -> persist standard advisory permanently
      const standardAdvisory = buildStandardAdvisory(
        scan.predictedCrop,
        scan.predictedCondition
      );

      const updated = await prisma.diagnosticScan.updateMany({
        where: {
          id: scanId,
          userId: user.id,
          advisorySource: "pending",
        },
        data: {
          advisorySource: "standard",
          specimenAdvisory: Prisma.JsonNull,
        },
      });

      if (updated.count === 0) {
        return NextResponse.json(
          { error: "Advisory already resolved for this scan" },
          { status: 409 }
        );
      }

      return NextResponse.json({
        scan_id: scanId,
        crop: scan.predictedCrop,
        condition: scan.predictedCondition,
        advisory_source: "standard",
        specimen_advisory: null,
        standard_advisory: standardAdvisory,
        verifier_dissent: null,
      });
    }

    // 5. Call FastAPI POST /api/advisory
    const formData = new FormData();
    formData.append("file", imageData, "specimen.jpg");
    formData.append("crop", scan.predictedCrop);
    formData.append("condition", scan.predictedCondition);
    formData.append("candidates", JSON.stringify(scan.topDiagnoses ?? []));

    let advisoryRes: Response;
    try {
      // 50-second upstream timeout inside Vercel Hobby's 60s maxDuration (ADR-0035, ADR-0033)
      advisoryRes = await fetch(`${getFastApiBaseUrl()}/api/advisory`, {
        method: "POST",
        headers: getFastApiHeaders(),
        body: formData,
        signal: AbortSignal.timeout(50000),
      });
    } catch (fetchErr: any) {
      console.error("FastAPI advisory fetch error:", fetchErr);
      const standardAdvisory = buildStandardAdvisory(
        scan.predictedCrop,
        scan.predictedCondition
      );

      const updated = await prisma.diagnosticScan.updateMany({
        where: {
          id: scanId,
          userId: user.id,
          advisorySource: "pending",
        },
        data: {
          advisorySource: "standard",
          specimenAdvisory: Prisma.JsonNull,
        },
      });

      if (updated.count === 0) {
        return NextResponse.json(
          { error: "Advisory already resolved for this scan" },
          { status: 409 }
        );
      }

      return NextResponse.json({
        scan_id: scanId,
        crop: scan.predictedCrop,
        condition: scan.predictedCondition,
        advisory_source: "standard",
        specimen_advisory: null,
        standard_advisory: standardAdvisory,
        verifier_dissent: null,
      });
    }

    if (!advisoryRes.ok) {
      console.error("FastAPI advisory response not ok:", advisoryRes.status);
      const standardAdvisory = buildStandardAdvisory(
        scan.predictedCrop,
        scan.predictedCondition
      );

      const updated = await prisma.diagnosticScan.updateMany({
        where: {
          id: scanId,
          userId: user.id,
          advisorySource: "pending",
        },
        data: {
          advisorySource: "standard",
          specimenAdvisory: Prisma.JsonNull,
        },
      });

      if (updated.count === 0) {
        return NextResponse.json(
          { error: "Advisory already resolved for this scan" },
          { status: 409 }
        );
      }

      return NextResponse.json({
        scan_id: scanId,
        crop: scan.predictedCrop,
        condition: scan.predictedCondition,
        advisory_source: "standard",
        specimen_advisory: null,
        standard_advisory: standardAdvisory,
        verifier_dissent: null,
      });
    }

    // 6. Persist FastAPI result once via conditional update
    const advisoryData = await advisoryRes.json();
    const resolvedSource =
      advisoryData.advisory_source === "specimen" && advisoryData.specimen_advisory
        ? "specimen"
        : "standard";
    const standardAdvisory = enrichStandardAdvisory(
      advisoryData.standard_advisory,
      scan.predictedCrop,
      scan.predictedCondition
    );

    const updated = await prisma.diagnosticScan.updateMany({
      where: {
        id: scanId,
        userId: user.id,
        advisorySource: "pending",
      },
      data: {
        advisorySource: resolvedSource,
        specimenAdvisory:
          resolvedSource === "specimen"
            ? advisoryData.specimen_advisory
            : Prisma.JsonNull,
        verifierDissent: advisoryData.verifier_dissent ?? Prisma.JsonNull,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: "Advisory already resolved for this scan" },
        { status: 409 }
      );
    }

    return NextResponse.json({
      scan_id: scanId,
      crop: scan.predictedCrop,
      condition: scan.predictedCondition,
      advisory_source: resolvedSource,
      specimen_advisory:
        resolvedSource === "specimen" ? advisoryData.specimen_advisory : null,
      standard_advisory: standardAdvisory,
      verifier_dissent: advisoryData.verifier_dissent ?? null,
      validator_removed_count: advisoryData.validator_removed_count ?? 0,
    });
  } catch (err: any) {
    console.error("Advisory route error:", err);
    return NextResponse.json(
      { error: "Internal server error resolving advisory" },
      { status: 500 }
    );
  }
}
