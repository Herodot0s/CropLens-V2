import { NextResponse } from "next/server";
import { getAuthenticatedUser, supabase, getAdminClient } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { enrichStandardAdvisory } from "@/lib/advisory-server";
import {
  classifyFastApiUpstreamError,
  getFastApiBaseUrl,
  getFastApiHeaders,
} from "@/lib/fastapi";
import { parseScanCropInput } from "@/lib/taxonomy";
import { normalizeRejectionReason } from "@/lib/specimen-integrity";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    let user = null;
    try {
      user = await getAuthenticatedUser(request);
    } catch (authErr) {
      console.warn("Notice: Auth verification non-blocking error:", authErr);
    }

    if (user && prisma.profile?.findUnique) {
      const callerProfile = await prisma.profile.findUnique({
        where: { id: user.id },
      });
      if (callerProfile?.status === "suspended") {
        return NextResponse.json(
          {
            error: "Your account has been suspended by a QCU administrator.",
            code: "ACCOUNT_SUSPENDED",
          },
          { status: 403 }
        );
      }
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawCrop = formData.get("crop");
    const crop = typeof rawCrop === "string" ? rawCrop.trim() : null;
    const parsedCrop = parseScanCropInput(rawCrop);

    if (rawCrop !== null && !parsedCrop.isValid) {
      return NextResponse.json(
        {
          error: "Invalid target crop selected.",
          code: "INVALID_CROP_CONTEXT",
        },
        { status: 400 }
      );
    }

    if (!file || file.size === 0) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error:
            "Leaf image exceeds the 4 MB upload limit. Please retake or choose a smaller photo.",
          code: "PAYLOAD_TOO_LARGE",
        },
        { status: 413 }
      );
    }

    // 1. Forward request to Python FastAPI inference backend
    const fastApiFormData = new FormData();
    fastApiFormData.append("file", file, file.name);
    fastApiFormData.append("generate_advisory", user ? "true" : "false");
    const forwardedCrop = parsedCrop.canonicalCrop ?? crop;
    if (forwardedCrop && forwardedCrop !== "") {
      fastApiFormData.append("crop", forwardedCrop);
    }

    let fastApiResponse: Response;
    const inferStart = Date.now();
    try {
      // 50-second upstream timeout inside Vercel Hobby's 60s maxDuration (ADR-0033)
      fastApiResponse = await fetch(`${getFastApiBaseUrl()}/api/predict`, {
        method: "POST",
        headers: getFastApiHeaders(),
        body: fastApiFormData,
        signal: AbortSignal.timeout(50000),
      });
    } catch (fetchErr: any) {
      console.error("Diagnostic backend fetch error:", fetchErr);
      const isTimeout =
        fetchErr?.name === "TimeoutError" ||
        fetchErr?.name === "AbortError" ||
        fetchErr?.code === "ETIMEDOUT" ||
        fetchErr?.cause?.name === "TimeoutError" ||
        fetchErr?.cause?.name === "AbortError" ||
        fetchErr?.cause?.code === "ETIMEDOUT" ||
        (typeof fetchErr?.message === "string" &&
          (fetchErr.message.toLowerCase().includes("timeout") ||
            fetchErr.message.toLowerCase().includes("aborted")));

      if (isTimeout) {
        return NextResponse.json(
          {
            error:
              "Diagnostic backend timed out while waiting for the leaf analyzer server. Please retry or test with a sample leaf.",
            code: "BACKEND_TIMEOUT",
            is_backend_error: true,
          },
          { status: 504 }
        );
      }

      return NextResponse.json(
        {
          error: "Diagnostic backend is currently offline or unreachable. Please verify service status or test with a sample leaf.",
          code: "BACKEND_UNAVAILABLE",
          is_backend_error: true,
        },
        { status: 503 }
      );
    }

    if (!fastApiResponse.ok) {
      let errText = "";
      try {
        errText = await fastApiResponse.text();
      } catch {
        // Fallback if response text cannot be read
      }
      const classified = classifyFastApiUpstreamError(
        fastApiResponse.status,
        fastApiResponse.headers.get("content-type"),
        errText,
        fastApiResponse.statusText
      );
      return NextResponse.json(
        {
          error: classified.error,
          code: classified.code,
          is_backend_error: true,
        },
        { status: classified.status }
      );
    }

    const inferenceLatencyMs = Math.max(1, Date.now() - inferStart);
    const diagnosis = await fastApiResponse.json();
    const rejectionReason = normalizeRejectionReason(diagnosis.rejection_reason);
    const integrityChecked = Boolean(diagnosis.integrity_checked);
    if (!diagnosis.is_ood && diagnosis.crop && diagnosis.condition) {
      diagnosis.standard_advisory = enrichStandardAdvisory(
        diagnosis.standard_advisory,
        diagnosis.crop,
        diagnosis.condition
      );
    }

    let savedScanId: string | null = null;
    let storedImageUrl: string | null = null;

    // 2. If user is authenticated, archive image in Supabase Storage and record in database
    if (user) {
      try {
        const fileExt = file.name.split(".").pop() || "jpg";
        const storagePath = `${user.id}/${Date.now()}.${fileExt}`;
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Upload to Supabase Storage
        let clientToUse = supabase;
        try {
          clientToUse = getAdminClient();
        } catch {
          // fallback to standard client
        }

        const { error: uploadError } = await clientToUse.storage
          .from("scan-images")
          .upload(storagePath, buffer, {
            contentType: file.type || "image/jpeg",
            upsert: true,
          });

        if (!uploadError) {
          const { data: publicUrlData } = clientToUse.storage
            .from("scan-images")
            .getPublicUrl(storagePath);
          storedImageUrl = publicUrlData.publicUrl;
        }

        // Save Diagnostic Scan Record in PostgreSQL using Prisma
        const scanRecord = await prisma.diagnosticScan.create({
          data: {
            userId: user.id,
            imageUrl: storedImageUrl || "",
            storagePath: storagePath,
            cropContext: parsedCrop.isAuto
              ? "auto"
              : (parsedCrop.canonicalCrop ?? (crop || "auto")),
            predictedCrop: diagnosis.crop,
            predictedCondition: diagnosis.condition,
            vernacularName: diagnosis.vernacular_name || null,
            confidence: diagnosis.confidence,
            isOod: diagnosis.is_ood || false,
            cropMismatch: Boolean(diagnosis.crop_mismatch),
            detectedCrop: diagnosis.detected_crop || null,
            topDiagnoses: diagnosis.top_diagnoses || [],
            remediation: diagnosis.remediation || {},
            verifierUsed: diagnosis.verifier_used || false,
            verificationStatus: diagnosis.verification_status || "local_resolved",
            rejectionReason,
            diagnosticRationale: diagnosis.diagnostic_rationale || null,
            advisorySource: diagnosis.advisory_source ?? "standard",
            specimenAdvisory: diagnosis.specimen_advisory ?? Prisma.JsonNull,
            verifierDissent: diagnosis.verifier_dissent ?? Prisma.JsonNull,
            inferenceLatencyMs,
          },
        });
        savedScanId = scanRecord.id;
      } catch (dbErr) {
        console.warn("Notice: Scan completed but could not persist to DB/Storage:", dbErr);
      }
    }

    return NextResponse.json({
      ...diagnosis,
      rejection_reason: rejectionReason,
      integrity_checked: integrityChecked,
      scan_id: savedScanId,
      image_url: storedImageUrl,
    });
  } catch (err: any) {
    console.error("Diagnostic scan route failure:", err);
    return NextResponse.json(
      {
        error: "Internal server error during diagnosis processing",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
