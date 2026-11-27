import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST, maxDuration } from "@/app/api/scan/[id]/advisory/route";

import { getAuthenticatedUser, supabase, getAdminClient } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

vi.mock("@/lib/supabase", () => {
  const downloadFn = vi.fn();
  const storageBucketMock = {
    download: downloadFn,
  };
  const clientMock = {
    storage: {
      from: vi.fn(() => storageBucketMock),
    },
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
        findUnique: vi.fn(),
        updateMany: vi.fn(),
      },
    },
  };
});

describe("POST /api/scan/[id]/advisory route", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  function createAdvisoryRequest(scanId: string = "scan-123"): Request {
    return new Request(`http://localhost:3000/api/scan/${scanId}/advisory`, {
      method: "POST",
      headers: {
        authorization: "Bearer valid-token",
      },
    });
  }

  const mockUser = {
    id: "user-123",
    email: "farmer@croplens.ai",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: "2026-01-01T00:00:00Z",
  };

  const pendingScan = {
    id: "scan-123",
    userId: "user-123",
    imageUrl: "https://storage.supabase.co/scan-images/user-123/leaf.jpg",
    storagePath: "user-123/leaf.jpg",
    predictedCrop: "Tomato",
    predictedCondition: "Bacterial Spot",
    advisorySource: "pending",
    specimenAdvisory: null,
    topDiagnoses: [
      { crop: "Tomato", condition: "Bacterial Spot", confidence: 0.88 },
      { crop: "Tomato", condition: "Early Blight", confidence: 0.05 },
    ],
  };

  it("1. returns 401 Unauthorized when unauthenticated", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const req = createAdvisoryRequest("scan-123");
    const res = await POST(req, { params: { id: "scan-123" } });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toMatch(/unauthorized/i);
    expect(prisma.diagnosticScan.findUnique).not.toHaveBeenCalled();
  });

  it("2. returns 404 when scan is not found or belongs to another user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);

    // Subcase 2a: scan does not exist
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValueOnce(null);
    const req1 = createAdvisoryRequest("nonexistent-scan");
    const res1 = await POST(req1, { params: { id: "nonexistent-scan" } });
    expect(res1.status).toBe(404);

    // Subcase 2b: scan belongs to another user
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValueOnce({
      ...pendingScan,
      userId: "different-user-456",
    } as any);
    const req2 = createAdvisoryRequest("scan-123");
    const res2 = await POST(req2, { params: { id: "scan-123" } });
    expect(res2.status).toBe(404);
  });

  it("3. returns 409 Conflict when scan is already resolved", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);

    // Subcase 3a: advisorySource is "specimen"
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValueOnce({
      ...pendingScan,
      advisorySource: "specimen",
      specimenAdvisory: { foliar_severity_pct: 15.0 },
    } as any);
    const res1 = await POST(createAdvisoryRequest(), { params: { id: "scan-123" } });
    expect(res1.status).toBe(409);
    const body1 = await res1.json();
    expect(body1.error).toMatch(/already resolved/i);

    // Subcase 3b: advisorySource is "standard"
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValueOnce({
      ...pendingScan,
      advisorySource: "standard",
    } as any);
    const res2 = await POST(createAdvisoryRequest(), { params: { id: "scan-123" } });
    expect(res2.status).toBe(409);

    // Subcase 3c: advisorySource is null/legacy
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValueOnce({
      ...pendingScan,
      advisorySource: null,
    } as any);
    const res3 = await POST(createAdvisoryRequest(), { params: { id: "scan-123" } });
    expect(res3.status).toBe(409);
  });

  it("4. happy path: downloads stored image, calls FastAPI, persists Specimen Advisory, returns 200", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue(pendingScan as any);

    // Mock storage download
    const mockBlob = new Blob(["fake-image-bytes"], { type: "image/jpeg" });
    const storageBucket = supabase.storage.from("scan-images") as any;
    storageBucket.download.mockResolvedValue({ data: mockBlob, error: null });

    // Mock FastAPI response
    const mockFastApiResponse = {
      crop: "Tomato",
      condition: "Bacterial Spot",
      advisory_source: "specimen",
      specimen_advisory: {
        foliar_severity_pct: 22.5,
        disease_stage: "early",
        prioritised_tier: "cultural",
        en: {
          title: "Bacterial Leaf Spot",
          scientific_name: "Xanthomonas perforans",
          clinical_description: "Early water-soaked lesions observed on lower leaves.",
          symptom_profile: {
            spot_diameter: "1-2 mm water-soaked lesions",
            chlorotic_halo: "Developing chlorotic halos",
            concentric_rings: "Absent",
            sporulation: "Bacterial ooze under high humidity",
            leaf_texture: "Normal turgor with necrotic spotting",
          },
          remediation: {
            cultural: ["Prune lower leaves."],
            organic: ["Copper hydroxide preventive application."],
            chemical: ["Follow product label for dosage."],
          },
        },
        fil: {
          title: "Bacterial Spot sa Kamatis",
          scientific_name: "Xanthomonas perforans",
          clinical_description: "Maagang basang-tingnan na mga spots.",
          symptom_profile: {
            spot_diameter: "1-2 mm na mga spots",
            chlorotic_halo: "May dilaw na paligid",
            concentric_rings: "Wala",
            sporulation: "Malagkit na bacterial liquid kapag humid",
            leaf_texture: "Normal na dahon na may spots",
          },
          remediation: {
            cultural: ["Alisin ang mga apektadong dahon sa ibaba."],
            organic: ["Mag-spray ng copper hydroxide."],
            chemical: ["Sundin ang label ng produkto para sa tamang sukat."],
          },
        },
        remediation_references: {
          cultural: [["da-bpi-tomato-2024"]],
          organic: [["da-bpi-tomato-2024"]],
          chemical: [["fpa-registered-pesticides-2026"]],
        },
        retrieved_citations: [
          {
            ref_id: "da-bpi-tomato-2024",
            excerpt: "Prune lower leaves and sanitize tools.",
            page_number: 4,
            title: "Tomato Production Guide",
            publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
            year: 2024,
            url: "https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf",
            kind: "government",
          },
        ],
      },
      standard_advisory: {
        crop: "Tomato",
        condition: "Bacterial Spot",
      },
      verifier_dissent: null,
      validator_removed_count: 0,
    };

    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    let capturedUrl: string | null = null;
    let capturedBody: FormData | null = null;
    let capturedSignal: AbortSignal | null | undefined = null;
    global.fetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url.toString();
      capturedBody = init?.body as FormData;
      capturedSignal = init?.signal;
      return new Response(JSON.stringify(mockFastApiResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    vi.mocked(prisma.diagnosticScan.updateMany).mockResolvedValue({ count: 1 } as any);

    const req = createAdvisoryRequest("scan-123");
    const res = await POST(req, { params: { id: "scan-123" } });

    expect(maxDuration).toBe(60);
    expect(timeoutSpy).toHaveBeenCalledWith(50000);
    expect(capturedSignal).toBeDefined();
    timeoutSpy.mockRestore();

    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.scan_id).toBe("scan-123");
    expect(body.crop).toBe("Tomato");
    expect(body.condition).toBe("Bacterial Spot");
    expect(body.advisory_source).toBe("specimen");
    expect(body.specimen_advisory).toEqual(mockFastApiResponse.specimen_advisory);
    expect(body.standard_advisory).toBeDefined();
    expect(Array.isArray(body.standard_advisory.references)).toBe(true);
    expect(body.standard_advisory.references.length).toBeGreaterThan(0);
    expect(body.standard_advisory.reviewed_by).toBeNull();
    expect(body.standard_advisory.reviewed_at).toBeNull();
    expect(body.verifier_dissent).toBeNull();
    expect(body.validator_removed_count).toBe(0);

    // Verify storage was queried for the right path
    expect(storageBucket.download).toHaveBeenCalledWith("user-123/leaf.jpg");

    // Verify FastAPI was called at /api/advisory with form data
    expect(capturedUrl).toContain("/api/advisory");
    const fd = capturedBody as unknown as FormData;
    expect(fd).not.toBeNull();
    expect(fd.get("crop")).toBe("Tomato");
    expect(fd.get("condition")).toBe("Bacterial Spot");
    expect(fd.get("file")).not.toBeNull();

    // Verify atomic conditional update
    expect(prisma.diagnosticScan.updateMany).toHaveBeenCalledWith({
      where: {
        id: "scan-123",
        userId: "user-123",
        advisorySource: "pending",
      },
      data: {
        advisorySource: "specimen",
        specimenAdvisory: mockFastApiResponse.specimen_advisory,
        verifierDissent: Prisma.JsonNull,
      },
    });
  });

  it("5. two concurrent requests: exactly one persists advisory, other receives 409", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue(pendingScan as any);

    const mockBlob = new Blob(["fake-image-bytes"], { type: "image/jpeg" });
    const storageBucket = supabase.storage.from("scan-images") as any;
    storageBucket.download.mockResolvedValue({ data: mockBlob, error: null });

    global.fetch = vi.fn().mockImplementation(async () => {
      return new Response(
        JSON.stringify({
          crop: "Tomato",
          condition: "Bacterial Spot",
          advisory_source: "specimen",
          specimen_advisory: { foliar_severity_pct: 12.0 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    // Stateful in-memory state for atomic updateMany
    let persistedSource = "pending";
    (prisma.diagnosticScan.updateMany as any).mockImplementation(async (args: any) => {
      if (args.where.advisorySource === "pending" && persistedSource === "pending") {
        persistedSource = args.data.advisorySource;
        return { count: 1 };
      }
      return { count: 0 };
    });

    const req1 = createAdvisoryRequest("scan-123");
    const req2 = createAdvisoryRequest("scan-123");

    const [res1, res2] = await Promise.all([
      POST(req1, { params: { id: "scan-123" } }),
      POST(req2, { params: { id: "scan-123" } }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    // The successful one got 200, the conflicting one got 409
    const conflictRes = res1.status === 409 ? res1 : res2;
    const conflictBody = await conflictRes.json();
    expect(conflictBody.error).toMatch(/already resolved/i);
  });

  it("6. missing stored image or download failure persists Standard Advisory and returns 200", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue(pendingScan as any);

    // Mock download failure
    const storageBucket = supabase.storage.from("scan-images") as any;
    storageBucket.download.mockResolvedValue({
      data: null,
      error: new Error("Object not found in bucket"),
    });

    global.fetch = vi.fn();
    vi.mocked(prisma.diagnosticScan.updateMany).mockResolvedValue({ count: 1 } as any);

    const req = createAdvisoryRequest("scan-123");
    const res = await POST(req, { params: { id: "scan-123" } });

    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.scan_id).toBe("scan-123");
    expect(body.advisory_source).toBe("standard");
    expect(body.specimen_advisory).toBeNull();
    expect(body.standard_advisory).toBeDefined();
    expect(body.standard_advisory.crop).toBe("Tomato");
    expect(body.standard_advisory.condition).toBe("Bacterial Spot");
    expect(Array.isArray(body.standard_advisory.references)).toBe(true);
    expect(body.standard_advisory.references.length).toBeGreaterThan(0);
    expect(body.standard_advisory.reviewed_by).toBeNull();
    expect(body.standard_advisory.reviewed_at).toBeNull();

    // FastAPI must NOT be called when image is missing
    expect(global.fetch).not.toHaveBeenCalled();

    // Persisted standard advisory conditionally
    expect(prisma.diagnosticScan.updateMany).toHaveBeenCalledWith({
      where: {
        id: "scan-123",
        userId: "user-123",
        advisorySource: "pending",
      },
      data: {
        advisorySource: "standard",
        specimenAdvisory: Prisma.JsonNull,
      },
    });
  });

  it("7. backend failure (500) or timeout persists Standard Advisory with no retry", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue(pendingScan as any);

    const mockBlob = new Blob(["fake-image-bytes"], { type: "image/jpeg" });
    const storageBucket = supabase.storage.from("scan-images") as any;
    storageBucket.download.mockResolvedValue({ data: mockBlob, error: null });

    // Subcase 7a: HTTP 500 error
    const fetchMock500 = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Internal Model Error" }), {
        status: 500,
        statusText: "Internal Server Error",
      })
    );
    global.fetch = fetchMock500;
    vi.mocked(prisma.diagnosticScan.updateMany).mockResolvedValue({ count: 1 } as any);

    const req1 = createAdvisoryRequest("scan-123");
    const res1 = await POST(req1, { params: { id: "scan-123" } });

    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.advisory_source).toBe("standard");
    expect(body1.specimen_advisory).toBeNull();
    expect(body1.standard_advisory).toBeDefined();
    expect(fetchMock500).toHaveBeenCalledTimes(1); // exactly once, NO retry

    expect(prisma.diagnosticScan.updateMany).toHaveBeenCalledWith({
      where: {
        id: "scan-123",
        userId: "user-123",
        advisorySource: "pending",
      },
      data: {
        advisorySource: "standard",
        specimenAdvisory: Prisma.JsonNull,
      },
    });

    // Subcase 7b: Timeout error
    vi.clearAllMocks();
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue(pendingScan as any);
    storageBucket.download.mockResolvedValue({ data: mockBlob, error: null });

    const timeoutError = new Error("The operation was aborted due to timeout");
    timeoutError.name = "TimeoutError";
    const fetchMockTimeout = vi.fn().mockRejectedValue(timeoutError);
    global.fetch = fetchMockTimeout;
    vi.mocked(prisma.diagnosticScan.updateMany).mockResolvedValue({ count: 1 } as any);

    const req2 = createAdvisoryRequest("scan-123");
    const res2 = await POST(req2, { params: { id: "scan-123" } });

    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    expect(body2.advisory_source).toBe("standard");
    expect(body2.specimen_advisory).toBeNull();
    expect(body2.standard_advisory).toBeDefined();
    expect(fetchMockTimeout).toHaveBeenCalledTimes(1); // exactly once, NO retry
  });



});
