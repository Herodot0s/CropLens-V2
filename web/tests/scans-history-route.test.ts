import { describe, it, expect, vi, beforeEach } from "vitest";
import { DELETE, GET } from "@/app/api/scans/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => {
  return {
    getAuthenticatedUser: vi.fn(),
    supabase: {},
    getAdminClient: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => {
  return {
    prisma: {
      profile: {
        findUnique: vi.fn(),
      },
      diagnosticScan: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    },
  };
});

describe("GET /api/scans route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 Unauthorized when user is not authenticated", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
    const res = await GET(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns persisted specimenAdvisory for specimen-sourced records", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00Z",
    } as any);

    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "user",
    } as any);

    const mockSpecimenAdvisory = {
      foliar_severity_pct: 35.0,
      disease_stage: "mid",
      prioritised_tier: "organic",
      en: {
        clinical_description: "Early blight foliar lesions with concentric rings.",
        symptom_profile: {
          spot_diameter: "4–8 mm",
          chlorotic_halo: "Pronounced yellow margin",
          concentric_rings: "Bullseye pattern present",
          sporulation: "Dark fungal spores in center",
          leaf_texture: "Dry brittle necrotic tissue",
        },
        lesion_distribution: "Concentrated on lower older leaves",
        remediation: {
          cultural: ["Prune lower leaves", "Sanitize shears"],
          organic: ["Apply copper soap spray"],
          chemical: ["Consult product label for dosage"],
        },
      },
      fil: {
        clinical_description: "Mga patse ng early blight na may pabilog na guhit.",
        symptom_profile: {
          spot_diameter: "4–8 mm",
          chlorotic_halo: "Matingkad na dilaw na paligid",
          concentric_rings: "May pabilog na anyong target",
          sporulation: "Madilim na spores sa gitna",
          leaf_texture: "Tuyot at malutong na tisyu",
        },
        lesion_distribution: "Nakatambak sa matatandang dahon sa ibaba",
        remediation: {
          cultural: ["Alisin ang mga apektadong dahon sa ibaba", "Linisin ang gunting"],
          organic: ["Mag-spray ng copper soap"],
          chemical: ["Sundin ang label ng produkto para sa tamang sukat"],
        },
      },
    };

    const mockScan = {
      id: "scan-specimen-1",
      userId: "user-123",
      imageUrl: "https://storage.croplens.ai/scan-1.jpg",
      predictedCrop: "Tomato",
      predictedCondition: "Early Blight",
      confidence: 0.92,
      isOod: false,
      topDiagnoses: [],
      remediation: { cultural: "Prune leaves" },
      verifierUsed: true,
      verificationStatus: "cloud_verified",
      diagnosticRationale: "Verified",
      createdAt: new Date().toISOString(),
      advisorySource: "specimen",
      specimenAdvisory: mockSpecimenAdvisory,
      verifierDissent: null,
    };

    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([mockScan as any]);

    const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.scans).toHaveLength(1);

    const record = body.scans[0];
    expect(record.advisorySource).toBe("specimen");
    expect(record.advisory_source).toBe("specimen");
    expect(record.specimenAdvisory).toEqual(mockSpecimenAdvisory);
    expect(record.specimen_advisory).toEqual(mockSpecimenAdvisory);
    expect(record.standardAdvisory).toBeDefined();
    expect(record.standardAdvisory.crop).toBe("Tomato");
    expect(record.standard_advisory).toBeDefined();
  });

  it("falls back to advisorySource: 'standard' with populated standardAdvisory for legacy records", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00Z",
    } as any);

    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "user",
    } as any);

    const legacyScan = {
      id: "scan-legacy-1",
      userId: "user-123",
      imageUrl: "https://storage.croplens.ai/legacy-1.jpg",
      predictedCrop: "Tomato",
      predictedCondition: "Bacterial Spot",
      confidence: 0.88,
      isOod: false,
      topDiagnoses: [],
      remediation: { cultural: "Prune infected parts" },
      verifierUsed: false,
      verificationStatus: "local_resolved",
      diagnosticRationale: null,
      createdAt: new Date().toISOString(),
      advisorySource: null,
      specimenAdvisory: null,
      verifierDissent: null,
    };

    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([legacyScan as any]);

    const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.scans).toHaveLength(1);

    const record = body.scans[0];
    expect(record.advisorySource).toBe("standard");
    expect(record.advisory_source).toBe("standard");
    expect(record.specimenAdvisory).toBeNull();
    expect(record.specimen_advisory).toBeNull();
    expect(record.standardAdvisory).toBeDefined();
    expect(record.standardAdvisory.crop).toBe("Tomato");
    expect(record.standardAdvisory.en).toBeDefined();
    expect(record.standardAdvisory.fil).toBeDefined();
  });

  it("sets standardAdvisory to null for out-of-distribution (isOod: true) scans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00Z",
    } as any);

    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "user",
    } as any);

    const oodScan = {
      id: "scan-ood-1",
      userId: "user-123",
      imageUrl: "https://storage.croplens.ai/ood-1.jpg",
      predictedCrop: "Unknown",
      predictedCondition: "Out of Distribution",
      confidence: 0.2,
      isOod: true,
      topDiagnoses: [],
      remediation: {},
      verifierUsed: false,
      verificationStatus: "ood_rejected",
      diagnosticRationale: null,
      createdAt: new Date().toISOString(),
      advisorySource: null,
      specimenAdvisory: null,
      verifierDissent: null,
    };

    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([oodScan as any]);

    const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    const record = body.scans[0];
    expect(record.standardAdvisory).toBeNull();
    expect(record.standard_advisory).toBeNull();
  });

  it("keeps GET /api/scans strictly scoped to the caller's own non-archived scans even when role is admin", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "admin-user-1",
      email: "admin@qcu.edu.ph",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-user-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([]);

    const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(prisma.diagnosticScan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "admin-user-1",
          archivedByUser: false,
        },
      })
    );
  });

  it("soft-archives scans via DELETE /api/scans instead of hard deletion (ADR-0028)", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "urban_farmer",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue({
      id: "scan-123",
      userId: "user-123",
      archivedByUser: false,
    } as any);
    vi.mocked(prisma.diagnosticScan.update).mockResolvedValue({
      id: "scan-123",
      archivedByUser: true,
    } as any);

    const req = new Request("http://localhost:3000/api/scans?id=scan-123", {
      method: "DELETE",
    });
    const res = await DELETE(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.archived).toBe(true);
    expect(prisma.diagnosticScan.update).toHaveBeenCalledWith({
      where: { id: "scan-123" },
      data: { archivedByUser: true },
    });
  });

  it("projects slim select fields on GET /api/scans omitting topDiagnoses, verifierDissent, storagePath, and inferenceLatencyMs", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "urban_farmer",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([]);

    const res = await GET(new Request("http://localhost:3000/api/scans"));
    expect(res.status).toBe(200);

    const findManyArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
    expect(findManyArgs.select).toBeDefined();
    expect(findManyArgs.select).toMatchObject({
      id: true,
      userId: true,
      imageUrl: true,
      cropContext: true,
      predictedCrop: true,
      predictedCondition: true,
      vernacularName: true,
      confidence: true,
      isOod: true,
      remediation: true,
      verifierUsed: true,
      verificationStatus: true,
      diagnosticRationale: true,
      advisorySource: true,
      specimenAdvisory: true,
      createdAt: true,
    });
    expect(findManyArgs.select.topDiagnoses).toBeUndefined();
    expect(findManyArgs.select.verifierDissent).toBeUndefined();
    expect(findManyArgs.select.storagePath).toBeUndefined();
    expect(findManyArgs.select.inferenceLatencyMs).toBeUndefined();
    expect(findManyArgs.select.archivedByUser).toBeUndefined();
  });

  it("blocks non-admin DELETE /api/scans on anonymized scans (userId: null) with 403 and uses minimal lookup select", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-123",
      email: "farmer@croplens.ai",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "user-123",
      role: "urban_farmer",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue({
      id: "scan-anon-1",
      userId: null,
    } as any);

    const res = await DELETE(
      new Request("http://localhost:3000/api/scans?id=scan-anon-1", {
        method: "DELETE",
      })
    );
    expect(res.status).toBe(403);
    expect(prisma.diagnosticScan.update).not.toHaveBeenCalled();

    const lookupArgs = vi.mocked(prisma.diagnosticScan.findUnique).mock.calls[0][0] as any;
    expect(lookupArgs.select).toEqual({ id: true, userId: true });
  });
});
