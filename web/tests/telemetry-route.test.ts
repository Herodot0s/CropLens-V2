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

  it("returns telemetry metrics for admin user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({ role: "admin" } as any);

    vi.mocked(prisma.diagnosticScan.count)
      .mockResolvedValueOnce(10) // totalScans
      .mockResolvedValueOnce(3) // verifierEscalations
      .mockResolvedValueOnce(2); // outbreakAlerts

    vi.mocked(prisma.profile.count)
      .mockResolvedValueOnce(5) // totalUsers
      .mockResolvedValueOnce(4); // totalFarmers

    vi.mocked(prisma.diagnosticScan.groupBy)
      .mockResolvedValueOnce([{ predictedCrop: "Tomato", _count: { id: 10 } }] as any)
      .mockResolvedValueOnce([{ predictedCondition: "Bacterial Spot", predictedCrop: "Tomato", _count: { id: 10 } }] as any);

    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([
      {
        id: "scan-1",
        predictedCrop: "Tomato",
        predictedCondition: "Bacterial Spot",
        confidence: 0.9,
        advisorySource: "specimen",
        specimenAdvisory: { foliar_severity_pct: 20 },
        verifierDissent: null,
        user: { fullName: "Juan Dela Cruz", email: "juan@example.com" },
      },
    ] as any);

    const req = new Request("http://localhost:3000/api/admin/telemetry");
    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.telemetry.totalScans).toBe(10);
    expect(data.telemetry.verifierEscalationRate).toBe(0.3);
    expect(data.telemetry.recentScans).toHaveLength(1);
    expect(data.telemetry.recentScans[0].advisorySource).toBe("specimen");
  });
});
