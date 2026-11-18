import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/api/admin/telemetry/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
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

  it("returns telemetry metrics for admin user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.diagnosticScan.count)
      .mockResolvedValueOnce(10) // totalScans
      .mockResolvedValueOnce(3) // verifierEscalations
      .mockResolvedValueOnce(1) // cropMismatchCount
      .mockResolvedValueOnce(1) // oodRejectedCount
      .mockResolvedValueOnce(1); // cloudOverriddenCount

    vi.mocked(prisma.profile.count)
      .mockResolvedValueOnce(5) // totalUsers
      .mockResolvedValueOnce(4) // totalFarmers
      .mockResolvedValueOnce(1) // totalAdmins
      .mockResolvedValueOnce(1); // suspendedUsers

    vi.mocked(prisma.diagnosticScan.groupBy)
      .mockResolvedValueOnce([{ predictedCrop: "Tomato", _count: { id: 10 } }] as any)
      .mockResolvedValueOnce([
        { predictedCondition: "Bacterial Spot", predictedCrop: "Tomato", _count: { id: 10 } },
      ] as any);

    const recentTs = new Date().toISOString();
    vi.mocked(prisma.diagnosticScan.findMany)
      // windowScans
      .mockResolvedValueOnce([
        {
          id: "scan-1",
          userId: "u1",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.9,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 240,
          verifierDissent: null,
          review: null,
        },
        {
          id: "scan-2",
          userId: "u2",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.88,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 360,
          verifierDissent: null,
          review: null,
        },
        {
          id: "scan-3",
          userId: "u3",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.92,
          isOod: false,
          cropMismatch: false,
          createdAt: recentTs,
          inferenceLatencyMs: 300,
          verifierDissent: null,
          review: null,
        },
      ] as any)
      // recentScans
      .mockResolvedValueOnce([
        {
          id: "scan-1",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.9,
          advisorySource: "specimen",
          specimenAdvisory: { foliar_severity_pct: 20 },
          verifierDissent: null,
          inferenceLatencyMs: 240,
          user: { fullName: "Juan Dela Cruz", email: "juan@example.com" },
          review: null,
        },
      ] as any);

    vi.mocked(prisma.adminScanReview.groupBy).mockResolvedValueOnce([
      { verdict: "confirmed", _count: { id: 2 } },
      { verdict: "disputed", _count: { id: 1 } },
    ] as any);

    const req = new Request("http://localhost:3000/api/admin/telemetry?windowDays=7&minCount=3");
    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.telemetry.totalScans).toBe(10);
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
      cropMismatch: 1,
      oodRejected: 1,
    });
    expect(data.telemetry.reviewSummary).toMatchObject({
      totalReviewed: 3,
      confirmed: 2,
      disputed: 1,
      pendingReview: 7,
    });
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

    vi.mocked(prisma.diagnosticScan.count)
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);

    vi.mocked(prisma.profile.count)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    vi.mocked(prisma.diagnosticScan.groupBy)
      .mockResolvedValueOnce([
        { predictedCrop: "Tomato", cropContext: "tomato", _count: { id: 2 } },
        { predictedCrop: "[object object]", cropContext: "tomato", _count: { id: 4 } },
        { predictedCrop: "[object Object]", cropContext: "auto", _count: { id: 2 } },
      ] as any)
      .mockResolvedValueOnce([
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

    vi.mocked(prisma.adminScanReview.groupBy).mockResolvedValueOnce([] as any);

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
    ]);
    expect(data.telemetry.recentScans.map((s: any) => s.predictedCrop)).toEqual([
      "Eggplant",
      "Unknown",
    ]);
    expect(JSON.stringify(data.telemetry).toLowerCase()).not.toContain("[object object]");
  });
});
