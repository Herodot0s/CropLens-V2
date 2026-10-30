import { NextResponse } from "next/server";
import { getAuthenticatedUser, supabase, getAdminClient } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

const FASTAPI_URL = process.env.FASTAPI_BACKEND_URL || "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const crop = formData.get("crop") as string | null;

    if (!file || file.size === 0) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    // 1. Forward request to Python FastAPI inference backend
    const fastApiFormData = new FormData();
    fastApiFormData.append("file", file, file.name);
    if (crop && crop.trim() !== "") {
      fastApiFormData.append("crop", crop.trim());
    }

    let fastApiResponse: Response;
    try {
      // 60-second timeout to accommodate cold starts on free/hobby cloud hosting (ADR-0021)
      fastApiResponse = await fetch(`${FASTAPI_URL}/api/predict`, {
        method: "POST",
        body: fastApiFormData,
        signal: AbortSignal.timeout(60000),
      });
    } catch (fetchErr: any) {
      if (fetchErr.name === "TimeoutError") {
        return NextResponse.json(
          { error: "Diagnostic backend timed out after 60s while waking up. Please retry." },
          { status: 504 }
        );
      }
      return NextResponse.json(
        { error: `Failed to reach diagnostic engine at ${FASTAPI_URL}: ${fetchErr.message}` },
        { status: 502 }
      );
    }

    if (!fastApiResponse.ok) {
      const errText = await fastApiResponse.text();
      return NextResponse.json(
        { error: `Model service error: ${errText}` },
        { status: fastApiResponse.status }
      );
    }

    const diagnosis = await fastApiResponse.json();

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
            cropContext: crop || "auto",
            predictedCrop: diagnosis.crop,
            predictedCondition: diagnosis.condition,
            vernacularName: diagnosis.vernacular_name || null,
            confidence: diagnosis.confidence,
            isOod: diagnosis.is_ood || false,
            topDiagnoses: diagnosis.top_diagnoses || [],
            remediation: diagnosis.remediation || {},
            verifierUsed: diagnosis.verifier_used || false,
            verificationStatus: diagnosis.verification_status || "local_resolved",
            diagnosticRationale: diagnosis.diagnostic_rationale || null,
          },
        });
        savedScanId = scanRecord.id;
      } catch (dbErr) {
        console.warn("Notice: Scan completed but could not persist to DB/Storage:", dbErr);
      }
    }

    return NextResponse.json({
      ...diagnosis,
      scan_id: savedScanId,
      image_url: storedImageUrl,
    });
  } catch (err: any) {
    console.error("Diagnostic scan route failure:", err);
    return NextResponse.json(
      { error: "Internal server error during diagnosis", details: err.message },
      { status: 500 }
    );
  }
}
