import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST, maxDuration } from "@/app/api/scan/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

vi.mock("@/lib/supabase", () => {
  const uploadFn = vi.fn().mockResolvedValue({ error: null });
  const getPublicUrlFn = vi.fn().mockReturnValue({
    data: { publicUrl: "https://storage.supabase.co/scan-images/test.jpg" },
  });
  const storageBucketMock = {
    from: vi.fn(() => ({
      upload: uploadFn,
      getPublicUrl: getPublicUrlFn,
    })),
  };
  const clientMock = {
    storage: storageBucketMock,
  };
  return {
    getAuthenticatedUser: vi.fn(),
    supabase: clientMock,
    getAdminClient: vi.fn(() => clientMock),
  };
});

vi.mock("@/lib/prisma", () => {
  return {
    prisma: {
      diagnosticScan: {
        create: vi.fn(),
      },
    },
  };
});

describe("POST /api/scan route", () => {
  const originalFetch = global.fetch;
  const prevApiKey = process.env.FASTAPI_API_KEY;
  const prevBackendUrl = process.env.FASTAPI_BACKEND_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.FASTAPI_API_KEY;
    delete process.env.FASTAPI_BACKEND_URL;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (prevApiKey === undefined) delete process.env.FASTAPI_API_KEY;
    else process.env.FASTAPI_API_KEY = prevApiKey;
    if (prevBackendUrl === undefined) delete process.env.FASTAPI_BACKEND_URL;
    else process.env.FASTAPI_BACKEND_URL = prevBackendUrl;
  });

  function createScanRequest(options?: {
    file?: File | null;
    crop?: string;
    authHeader?: string;
  }): Request {
    const formData = new FormData();
    if (options?.file !== null) {
      const file =
        options?.file ??
        new File(["fake-image-bytes"], "leaf.jpg", { type: "image/jpeg" });
      formData.append("file", file);
    }
    if (options?.crop) {
      formData.append("crop", options.crop);
    }

    const headers: Record<string, string> = {};
    if (options?.authHeader) {
      headers["authorization"] = options.authHeader;
    }

    return new Request("http://localhost:3000/api/scan", {
      method: "POST",
      body: formData,
      headers,
    });
  }

  it("forwards generate_advisory='true' and persists advisory fields for authenticated user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00Z",
    } as any);

    let forwardedBody: FormData | null = null;
    const mockDiagnosis = {
      crop: "Tomato",
      condition: "Bacterial Spot",
      vernacular_name: "Bacterial Spot sa Kamatis",
      confidence: 0.68,
      is_ood: false,
      top_diagnoses: [
        { crop: "Tomato", condition: "Bacterial Spot", confidence: 0.68 },
      ],
      remediation: { cultural: ["Prune lower leaves"] },
      verifier_used: true,
      verification_status: "cloud_verified",
      diagnostic_rationale: "Borderline confidence escalated to Gemini",
      advisory_source: "specimen",
      specimen_advisory: {
        foliar_severity_pct: 25.0,
        disease_stage: "early",
        prioritised_tier: "cultural",
      },
      standard_advisory: {
        crop: "Tomato",
        condition: "Bacterial Spot",
      },
      verifier_dissent: {
        suggested_crop: "Tomato",
        suggested_condition: "Bacterial Spot",
      },
    };

    const mockFetch = vi.fn().mockImplementation(async (_url, init) => {
      forwardedBody = init?.body as FormData;
      return new Response(JSON.stringify(mockDiagnosis), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", mockFetch);

    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-uuid-456",
    } as any);

    const request = createScanRequest({
      crop: "Tomato",
      authHeader: "Bearer test-jwt-token",
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.scan_id).toBe("scan-uuid-456");
    expect(data.image_url).toBe("https://storage.supabase.co/scan-images/test.jpg");
    expect(data.advisory_source).toBe("specimen");
    expect(data.specimen_advisory).toEqual(mockDiagnosis.specimen_advisory);
    expect(data.standard_advisory).toMatchObject(mockDiagnosis.standard_advisory);
    expect(Array.isArray(data.standard_advisory.references)).toBe(true);
    expect(data.standard_advisory.references.length).toBeGreaterThan(0);
    expect(data.standard_advisory.reviewed_by).toBeNull();
    expect(data.standard_advisory.reviewed_at).toBeNull();

    // Verify forwarded form data to FastAPI
    expect(forwardedBody).not.toBeNull();
    expect(forwardedBody!.get("generate_advisory")).toBe("true");
    expect(forwardedBody!.get("crop")).toBe("Tomato");
    expect(forwardedBody!.get("file")).toBeInstanceOf(File);

    // Verify Prisma persistence
    expect(prisma.diagnosticScan.create).toHaveBeenCalledTimes(1);
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      userId: "user-123",
      cropContext: "Tomato",
      predictedCrop: "Tomato",
      predictedCondition: "Bacterial Spot",
      advisorySource: "specimen",
      specimenAdvisory: mockDiagnosis.specimen_advisory,
      verifierDissent: mockDiagnosis.verifier_dissent,
      inferenceLatencyMs: expect.any(Number),
    });
  });

  it("authenticated user defaults advisorySource to 'standard' and uses JsonNull when advisory fields are absent", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
    } as any);

    const mockDiagnosis = {
      crop: "Eggplant",
      condition: "Healthy",
      confidence: 0.95,
      is_ood: false,
      top_diagnoses: [],
      remediation: {},
      verifier_used: false,
      verification_status: "local_resolved",
      diagnostic_rationale: null,
    };

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockDiagnosis), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-uuid-default-source",
    } as any);

    const request = createScanRequest({ authHeader: "Bearer valid" });
    const response = await POST(request);
    expect(response.status).toBe(200);

    expect(prisma.diagnosticScan.create).toHaveBeenCalledTimes(1);
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect(createArgs.data.advisorySource).toBe("standard");
    expect(createArgs.data.specimenAdvisory).toBe(Prisma.JsonNull);
    expect(createArgs.data.verifierDissent).toBe(Prisma.JsonNull);
  });

  it("forwards generate_advisory='false' and does not persist scan for guest user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    let forwardedBody: FormData | null = null;
    const mockDiagnosis = {
      crop: "Okra",
      condition: "Yellow Vein Mosaic",
      confidence: 0.91,
      is_ood: false,
      advisory_source: "standard",
      specimen_advisory: null,
    };

    const mockFetch = vi.fn().mockImplementation(async (_url, init) => {
      forwardedBody = init?.body as FormData;
      return new Response(JSON.stringify(mockDiagnosis), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", mockFetch);

    const request = createScanRequest();
    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.scan_id).toBeNull();
    expect(data.image_url).toBeNull();
    expect(data.crop).toBe("Okra");

    // Forwarded flag must be false
    expect(forwardedBody).not.toBeNull();
    expect(forwardedBody!.get("generate_advisory")).toBe("false");

    // No DB write for guests
    expect(prisma.diagnosticScan.create).not.toHaveBeenCalled();
  });

  it("returns 504 BACKEND_TIMEOUT on timeout error", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const timeoutErr = new Error("The operation was aborted due to timeout");
    timeoutErr.name = "TimeoutError";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeoutErr));

    const request = createScanRequest();
    const response = await POST(request);
    expect(response.status).toBe(504);

    const data = await response.json();
    expect(data.code).toBe("BACKEND_TIMEOUT");
    expect(data.is_backend_error).toBe(true);
  });

  it("returns 503 BACKEND_UNAVAILABLE on network error", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const networkErr = new TypeError("fetch failed: ECONNREFUSED 127.0.0.1:8000");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkErr));

    const request = createScanRequest();
    const response = await POST(request);
    expect(response.status).toBe(503);

    const data = await response.json();
    expect(data.code).toBe("BACKEND_UNAVAILABLE");
    expect(data.is_backend_error).toBe(true);
  });

  it("returns upstream error status and code when FastAPI returns non-200", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const mockFetch = vi.fn().mockResolvedValue(
      new Response("Model weights uninitialized", {
        status: 503,
        statusText: "Service Unavailable",
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    const request = createScanRequest();
    const response = await POST(request);
    expect(response.status).toBe(503);

    const data = await response.json();
    expect(data.code).toBe("UPSTREAM_SERVICE_ERROR");
    expect(data.is_backend_error).toBe(true);
    expect(data.error).toContain("Model weights uninitialized");
  });

  it("returns 400 when no image file is provided", async () => {
    const request = createScanRequest({ file: null });
    const response = await POST(request);
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("No image file provided");
  });

  it("forwards crop_mismatch and detected_crop to client and persists verification_status='crop_mismatch' in telemetry", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-mismatch-1",
      email: "farmer@croplens.ai",
    } as any);

    const mockDiagnosis = {
      crop: "Eggplant",
      detected_crop: "Tomato",
      condition: "Crop Mismatch",
      vernacular_name: "Hindi Tugma ang Tanim",
      confidence: 0.94,
      is_ood: true,
      crop_mismatch: true,
      top_diagnoses: [],
      remediation: {
        cultural: "Ensure the camera is focused directly on a single leaf",
        organic: "Recapture photo filling at least 60% of the frame",
        chemical: "Avoid photographing weeds or unsupported crops",
      },
      verifier_used: true,
      verification_status: "crop_mismatch",
      diagnostic_rationale: "Selected Eggplant but foliar morphology exhibits Solanum lycopersicum characteristics.",
      advisory_source: "none",
      standard_advisory: null,
      specimen_advisory: null,
      verifier_dissent: null,
      validator_removed_count: 0,
    };

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockDiagnosis), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-mismatch-uuid-1",
    } as any);

    const request = createScanRequest({
      crop: "Eggplant",
      authHeader: "Bearer test-jwt",
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.scan_id).toBe("scan-mismatch-uuid-1");
    expect(data.crop_mismatch).toBe(true);
    expect(data.detected_crop).toBe("Tomato");
    expect(data.crop).toBe("Eggplant");
    expect(data.condition).toBe("Crop Mismatch");
    expect(data.verification_status).toBe("crop_mismatch");
    expect(data.is_ood).toBe(true);

    expect(prisma.diagnosticScan.create).toHaveBeenCalledTimes(1);
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      userId: "user-mismatch-1",
      cropContext: "Eggplant",
      predictedCrop: "Eggplant",
      predictedCondition: "Crop Mismatch",
      isOod: true,
      verificationStatus: "crop_mismatch",
    });
  });

  it("rejects malformed/corrupted crop values such as '[object Object]' or 'mango' with 400 INVALID_CROP_CONTEXT", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    for (const badCrop of ["[object Object]", "mango"]) {
      const request = createScanRequest({ crop: badCrop });
      const response = await POST(request);
      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.code).toBe("INVALID_CROP_CONTEXT");
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("accepts bilingual and auto crop aliases via unified taxonomy and normalizes canonical crop", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const seenForwardedCrops: Array<FormDataEntryValue | null> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        const fd = init?.body as FormData;
        seenForwardedCrops.push(fd.get("crop"));
        return new Response(
          JSON.stringify({
            crop: "Tomato",
            condition: "Healthy",
            confidence: 0.95,
            is_ood: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    for (const validCrop of [
      "tomato",
      "kamatis",
      "eggplant",
      "talong",
      "okra",
      "auto",
      "awtomatiko",
      "none",
    ]) {
      const res = await POST(createScanRequest({ crop: validCrop }));
      expect(res.status).toBe(200);
    }

    expect(seenForwardedCrops.slice(0, 5)).toEqual([
      "Tomato",
      "Tomato",
      "Eggplant",
      "Eggplant",
      "Okra",
    ]);
  });

  it("enriches standard_advisory.references for non-OOD Tomato scan when FastAPI omits standard_advisory without mutating DB record", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-tomato-1",
      email: "farmer@croplens.ai",
    } as any);

    const mockDiagnosis = {
      crop: "Tomato",
      condition: "Early Blight",
      confidence: 0.89,
      is_ood: false,
      advisory_source: "pending",
      top_diagnoses: [{ crop: "Tomato", condition: "Early Blight", confidence: 0.89 }],
      remediation: {
        cultural: "Stake tomato vines",
        organic: "Apply copper soap",
        chemical: "Rotate azoxystrobin",
      },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(mockDiagnosis), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    );
    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-tomato-eb-1",
    } as any);

    const response = await POST(
      createScanRequest({ crop: "Tomato", authHeader: "Bearer valid" })
    );
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.standard_advisory).toBeDefined();
    expect(data.standard_advisory.condition).toBe("Early Blight");
    expect(Array.isArray(data.standard_advisory.references)).toBe(true);
    expect(data.standard_advisory.references.length).toBeGreaterThanOrEqual(3);
    expect(data.standard_advisory.reviewed_by).toBeNull();
    expect(data.standard_advisory.reviewed_at).toBeNull();

    // Immutable scan DB write must NOT persist references or standardAdvisory
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect((createArgs.data as any).standardAdvisory).toBeUndefined();
    expect((createArgs.data as any).references).toBeUndefined();
  });

  it("persists canonical 'auto' as cropContext for authenticated auto-alias scans ('awtomatiko', 'none')", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-auto-1",
      email: "farmer@croplens.ai",
    } as any);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            crop: "Tomato",
            condition: "Healthy",
            confidence: 0.96,
            is_ood: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-auto-1",
    } as any);

    for (const autoAlias of ["awtomatiko", "none"]) {
      const res = await POST(
        createScanRequest({ crop: autoAlias, authHeader: "Bearer valid" })
      );
      expect(res.status).toBe(200);
    }

    const calls = vi.mocked(prisma.diagnosticScan.create).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][0].data.cropContext).toBe("auto");
    expect(calls[1][0].data.cropContext).toBe("auto");
  });

  it("exports maxDuration = 60 for Vercel Hobby serverless runtime", () => {
    expect(maxDuration).toBe(60);
  });

  it("rejects uploads larger than 4 MB with 413 PAYLOAD_TOO_LARGE before calling FastAPI", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const oversized = new Uint8Array(4 * 1024 * 1024 + 1);
    const file = new File([oversized], "huge-leaf.jpg", { type: "image/jpeg" });
    const response = await POST(createScanRequest({ file, crop: "Tomato" }));

    expect(response.status).toBe(413);
    const data = await response.json();
    expect(data.code).toBe("PAYLOAD_TOO_LARGE");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("forwards X-CropLens-Api-Key header when FASTAPI_API_KEY is configured", async () => {
    process.env.FASTAPI_API_KEY = "tunnel-secret-123";
    process.env.FASTAPI_BACKEND_URL = "https://api.croplens.example/";
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: any, init?: RequestInit) => {
        capturedUrl = String(url);
        capturedHeaders = (init?.headers as Record<string, string>) || {};
        return new Response(
          JSON.stringify({
            crop: "Tomato",
            condition: "Healthy",
            confidence: 0.96,
            is_ood: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );

    const response = await POST(createScanRequest({ crop: "Tomato" }));
    expect(response.status).toBe(200);
    expect(capturedUrl).toBe("https://api.croplens.example/api/predict");
    expect(capturedHeaders["X-CropLens-Api-Key"]).toBe("tunnel-secret-123");
  });

  it("normalizes Cloudflare 530 and 502 HTML gateway errors into 503 BACKEND_UNAVAILABLE without leaking HTML", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    for (const status of [530, 502]) {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            "<!DOCTYPE html><html><head><title>Cloudflare Tunnel Error</title></head><body>error code: 1033</body></html>",
            { status, headers: { "Content-Type": "text/html; charset=utf-8" } }
          )
        )
      );

      const response = await POST(createScanRequest({ crop: "Tomato" }));
      expect(response.status).toBe(503);
      const data = await response.json();
      expect(data.code).toBe("BACKEND_UNAVAILABLE");
      expect(data.is_backend_error).toBe(true);
      expect(data.error.toLowerCase()).not.toContain("<html");
      expect(data.error.toLowerCase()).not.toContain("<!doctype");
    }
  });

  it("persists advisorySource='pending' and specimenAdvisory=JsonNull for signed-in borderline cloud_verified scan without blocking on file_search", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-borderline-1",
      email: "farmer@croplens.ai",
    } as any);

    const mockBorderlineDiagnosis = {
      crop: "Tomato",
      condition: "Septoria Leaf Spot",
      vernacular_name: "Septoria Leaf Spot sa Kamatis",
      confidence: 0.92,
      is_ood: false,
      crop_mismatch: false,
      detected_crop: null,
      top_diagnoses: [
        { crop: "Tomato", condition: "Septoria Leaf Spot", confidence: 0.92 },
      ],
      remediation: { cultural: "Prune lower leaves", organic: "Copper soap", chemical: "Follow label" },
      verifier_used: true,
      verification_status: "cloud_verified",
      diagnostic_rationale: "Borderline visual verification confirmed Septoria Leaf Spot.",
      advisory_source: "pending",
      specimen_advisory: null,
      standard_advisory: {
        crop: "Tomato",
        condition: "Septoria Leaf Spot",
      },
      verifier_dissent: null,
      validator_removed_count: 0,
    };

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockBorderlineDiagnosis), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-borderline-uuid-1",
    } as any);

    const request = createScanRequest({
      crop: "Tomato",
      authHeader: "Bearer test-jwt-token",
    });
    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.scan_id).toBe("scan-borderline-uuid-1");
    expect(data.verifier_used).toBe(true);
    expect(data.verification_status).toBe("cloud_verified");
    expect(data.advisory_source).toBe("pending");
    expect(data.specimen_advisory).toBeNull();
    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(prisma.diagnosticScan.create).toHaveBeenCalledTimes(1);
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      userId: "user-borderline-1",
      predictedCrop: "Tomato",
      predictedCondition: "Septoria Leaf Spot",
      verifierUsed: true,
      verificationStatus: "cloud_verified",
      advisorySource: "pending",
      specimenAdvisory: Prisma.JsonNull,
    });
  });

  it("normalizes Cloudflare 524 gateway timeout into 504 BACKEND_TIMEOUT", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<!DOCTYPE html><html><body>524 A timeout occurred</body></html>", {
          status: 524,
          headers: { "Content-Type": "text/html" },
        })
      )
    );

    const response = await POST(createScanRequest({ crop: "Tomato" }));
    expect(response.status).toBe(504);
    const data = await response.json();
    expect(data.code).toBe("BACKEND_TIMEOUT");
    expect(data.is_backend_error).toBe(true);
  });
});
