import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/api/admin/telemetry/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(),
    profile: {
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    diagnosticScan: {
      count: vi.fn(),
      groupBy: vi.fn(),
      findMany: vi.fn(),
    },
    adminScanReview: {
      groupBy: vi.fn(),
    },
  },
}));

describe("GET /api/admin/telemetry route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);
    const req = new Request("http://localhost:3000/api/admin/telemetry");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is not an admin", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "user-farmer" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({ role: "urban_farmer" } as any);
    const req = new Request("http://localhost:3000/api/admin/telemetry");
    const res = await GET(req);
    expect(res.status).toBe(403);
  });

  it("returns 403 when admin account is suspended", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-suspended" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      role: "admin",
      status: "suspended",
    } as any);
    const req = new Request("http://localhost:3000/api/admin/telemetry");
    const res = await GET(req);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("returns telemetry metrics using consolidated aggregate queries and slim recentScans projection", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      {
        totalUsers: 5,
        totalFarmers: 4,
        totalAdmins: 1,
        suspendedUsers: 1,
        totalScans: 10,
        verifierEscalations: 3,
        cropMismatchCount: 1,
        oodRejectedCount: 1,
        integrityRejectedCount: 0,
        cloudOverriddenCount: 1,
        cloudVerifiedCount: 1,
        verifierDissentCount: 0,
        confirmedReviews: 2,
        disputedReviews: 1,
        unusableReviews: 0,
      },
    ]);

    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([
      { predictedCondition: "Bacterial Spot", predictedCrop: "Tomato", cropContext: "tomato", _count: { id: 10 } },
    ] as any);

    const recentTs = new Date().toISOString();
    vi.mocked(prisma.diagnosticScan.findMany)
      // windowScans
      .mockResolvedValueOnce([
        {
          id: "scan-1",
          userId: "u1",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.9,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 240,
          review: null,
        },
        {
          id: "scan-2",
          userId: "u2",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.88,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 360,
          review: null,
        },
        {
          id: "scan-3",
          userId: "u3",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.92,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 300,
          review: null,
        },
      ] as any)
      // recentScans (slim summary projection)
      .mockResolvedValueOnce([
        {
          id: "scan-1",
          userId: "u1",
          imageUrl: "https://storage.supabase.co/scan-images/u1/1.jpg",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.9,
          isOod: false,
          cropMismatch: false,
          detectedCrop: null,
          verifierUsed: true,
          verificationStatus: "cloud_verified",
          diagnosticRationale: "Verified",
          advisorySource: "specimen",
          verifierDissent: null,
          inferenceLatencyMs: 240,
          archivedByUser: false,
          createdAt: recentTs,
          user: { fullName: "Juan Dela Cruz", email: "juan@example.com" },
          review: null,
        },
      ] as any);

    const req = new Request("http://localhost:3000/api/admin/telemetry?windowDays=7&minCount=3");
    const res = await GET(req);
    expect(res.status).toBe(200);

    // Consolidated query assertions: 1 $queryRaw + 1 groupBy + 2 findMany = 4 telemetry queries
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.diagnosticScan.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.diagnosticScan.findMany).toHaveBeenCalledTimes(2);
    expect(prisma.profile.count).not.toHaveBeenCalled();
    expect(prisma.diagnosticScan.count).not.toHaveBeenCalled();
    expect(prisma.adminScanReview.groupBy).not.toHaveBeenCalled();

    // Slim recentScans projection must use `select` and omit heavy JSONB blobs
    const recentQueryArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[1]?.[0] as any;
    expect(recentQueryArgs.select).toBeDefined();
    expect(recentQueryArgs.include).toBeUndefined();
    expect(recentQueryArgs.select.remediation).toBeUndefined();
    expect(recentQueryArgs.select.topDiagnoses).toBeUndefined();
    expect(recentQueryArgs.select.specimenAdvisory).toBeUndefined();

    const data = await res.json();
    expect(data.telemetry.totalScans).toBe(10);
    expect(data.telemetry.totalUsers).toBe(5);
    expect(data.telemetry.totalFarmers).toBe(4);
    expect(data.telemetry.totalAdmins).toBe(1);
    expect(data.telemetry.suspendedUsers).toBe(1);
    expect(data.telemetry.verifierEscalationRate).toBe(0.3);
    expect(data.telemetry.outbreakAlerts).toBe(1);
    expect(data.telemetry.outbreakSignals[0]).toMatchObject({
      crop: "Tomato",
      condition: "Bacterial Spot",
      count: 3,
      uniqueFarmers: 3,
    });
    expect(data.telemetry.avgLatencyMs).toBe(300);
    expect(data.telemetry.latency.p95Ms).toBe(360);
    expect(data.telemetry.cascadeBreakdown).toMatchObject({
      localResolved: 6,
      cloudVerified: 1,
      cloudOverridden: 1,
      verifierDissent: 0,
      cropMismatch: 1,
      oodRejected: 1,
    });
    expect(data.telemetry.reviewSummary).toMatchObject({
      totalReviewed: 3,
      confirmed: 2,
      disputed: 1,
      unusable: 0,
      pendingReview: 7,
    });
    expect(data.telemetry.cropDistribution).toEqual([{ crop: "Tomato", count: 10 }]);
    expect(data.telemetry.conditionFrequency).toEqual([
      { condition: "Bacterial Spot", crop: "Tomato", count: 10 },
    ]);
    expect(data.telemetry.recentScans).toHaveLength(1);
    expect(data.telemetry.recentScans[0].advisorySource).toBe("specimen");
  });

  it("sanitizes [object object] predictedCrop and re-aggregates cropDistribution, conditionFrequency, and recentScans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      {
        totalUsers: 2,
        totalFarmers: 1,
        totalAdmins: 1,
        suspendedUsers: 0,
        totalScans: 8,
        verifierEscalations: 6,
        cropMismatchCount: 6,
        oodRejectedCount: 0,
        integrityRejectedCount: 0,
        cloudOverriddenCount: 0,
        cloudVerifiedCount: 0,
        verifierDissentCount: 0,
        confirmedReviews: 0,
        disputedReviews: 0,
        unusableReviews: 0,
      },
    ]);

    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([
      {
        predictedCondition: "Crop Mismatch",
        predictedCrop: "[object object]",
        cropContext: "tomato",
        _count: { id: 4 },
      },
      {
        predictedCondition: "Crop Mismatch",
        predictedCrop: "[object Object]",
        cropContext: "tomato",
        _count: { id: 1 },
      },
      {
        predictedCondition: "Healthy",
        predictedCrop: "Tomato",
        cropContext: "tomato",
        _count: { id: 1 },
      },
      {
        predictedCondition: "Out of Distribution",
        predictedCrop: "[object object]",
        cropContext: "auto",
        _count: { id: 2 },
      },
    ] as any);

    vi.mocked(prisma.diagnosticScan.findMany)
      .mockResolvedValueOnce([] as any)
      .mockResolvedValueOnce([
        {
          id: "scan-legacy-1",
          userId: "u1",
          predictedCrop: "[object object]",
          cropContext: "eggplant",
          predictedCondition: "Crop Mismatch",
          confidence: 0.42,
          verifierDissent: null,
          inferenceLatencyMs: 210,
          user: { fullName: "Farmer One", email: "f1@qcu.edu.ph" },
          review: null,
        },
        {
          id: "scan-legacy-2",
          userId: "u2",
          predictedCrop: "[object Object]",
          cropContext: "auto",
          predictedCondition: "Out of Distribution",
          confidence: 0.31,
          verifierDissent: null,
          inferenceLatencyMs: 180,
          user: { fullName: "Farmer Two", email: "f2@qcu.edu.ph" },
          review: null,
        },
      ] as any);

    const res = await GET(new Request("http://localhost:3000/api/admin/telemetry"));
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.telemetry.cropDistribution).toEqual([
      { crop: "Tomato", count: 6 },
      { crop: "Unknown", count: 2 },
    ]);
    expect(data.telemetry.conditionFrequency).toEqual([
      { crop: "Tomato", condition: "Crop Mismatch", count: 5 },
      { crop: "Unknown", condition: "Out of Distribution", count: 2 },
      { crop: "Tomato", condition: "Healthy", count: 1 },
    ]);
    expect(data.telemetry.recentScans.map((s: any) => s.predictedCrop)).toEqual([
      "Eggplant",
      "Unknown",
    ]);
    expect(JSON.stringify(data.telemetry).toLowerCase()).not.toContain("[object object]");
  });

  it("handles anonymized scans with userId: null and user: null safely across outbreak signals and recentScans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      {
        totalUsers: 1,
        totalFarmers: 0,
        totalAdmins: 1,
        suspendedUsers: 0,
        totalScans: 3,
        verifierEscalations: 0,
        cropMismatchCount: 0,
        oodRejectedCount: 0,
        integrityRejectedCount: 0,
        cloudOverriddenCount: 0,
        cloudVerifiedCount: 0,
        verifierDissentCount: 0,
        confirmedReviews: 0,
        disputedReviews: 0,
        unusableReviews: 0,
      },
    ]);

    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([
      { predictedCondition: "Early Blight", predictedCrop: "Tomato", cropContext: "tomato", _count: { id: 3 } },
    ] as any);

    const recentTs = new Date().toISOString();
    vi.mocked(prisma.diagnosticScan.findMany)
      .mockResolvedValueOnce([
        {
          id: "anon-1",
          userId: null,
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.85,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 200,
          review: null,
        },
        {
          id: "anon-2",
          userId: null,
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.89,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 220,
          review: null,
        },
        {
          id: "anon-3",
          userId: "u-active",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.91,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 210,
          review: null,
        },
      ] as any)
      .mockResolvedValueOnce([
        {
          id: "anon-1",
          userId: null,
          imageUrl: "https://storage.supabase.co/scan-images/deleted/1.jpg",
          cropContext: "tomato",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.85,
          isOod: false,
          cropMismatch: false,
          detectedCrop: null,
          verifierUsed: false,
          verificationStatus: "local_resolved",
          diagnosticRationale: null,
          advisorySource: "standard",
          verifierDissent: null,
          inferenceLatencyMs: 200,
          archivedByUser: false,
          createdAt: recentTs,
          user: null,
          review: null,
        },
      ] as any);

    const res = await GET(new Request("http://localhost:3000/api/admin/telemetry"));
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.telemetry.outbreakSignals).toHaveLength(1);
    expect(data.telemetry.outbreakSignals[0]).toMatchObject({
      crop: "Tomato",
      condition: "Early Blight",
      count: 3,
      uniqueFarmers: 1,
    });
    expect(data.telemetry.recentScans[0].userId).toBeNull();
    expect(data.telemetry.recentScans[0].user).toBeNull();
  });
});
