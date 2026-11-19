import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, PATCH } from "@/app/api/auth/profile/route";
import { getAuthenticatedUser, getAdminClient } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
  getAdminClient: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    diagnosticScan: {
      groupBy: vi.fn(),
    },
  },
}));

describe("GET /api/auth/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const res = await GET(new Request("http://localhost:3000/api/auth/profile"));
    expect(res.status).toBe(401);
  });

  it("returns single-query { profile } with createdAt and omits scanSummary by default", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-1",
      email: "farmer@qcu.edu.ph",
      created_at: "2026-10-01T08:00:00.000Z",
      user_metadata: { full_name: "Maria Santos" },
    } as any);

    const createdAt = new Date("2026-10-01T08:00:00.000Z");
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "user-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Maria Santos",
      role: "urban_farmer",
      status: "active",
      createdAt,
      updatedAt: createdAt,
    } as any);

    const res = await GET(new Request("http://localhost:3000/api/auth/profile"));
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.profile).toMatchObject({
      id: "user-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Maria Santos",
      role: "urban_farmer",
      status: "active",
      createdAt: "2026-10-01T08:00:00.000Z",
    });
    expect(data.scanSummary).toBeUndefined();
    expect(prisma.diagnosticScan.groupBy).not.toHaveBeenCalled();
  });

  it("computes scoped non-archived scanSummary with canonical byCrop counts when ?include=summary is requested", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-1",
      email: "farmer@qcu.edu.ph",
    } as any);

    const createdAt = new Date("2026-10-01T08:00:00.000Z");
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "user-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Maria Santos",
      role: "urban_farmer",
      status: "active",
      createdAt,
      updatedAt: createdAt,
    } as any);

    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([
      {
        predictedCrop: "Tomato",
        cropContext: "tomato",
        _count: { id: 3 },
        _max: { createdAt: new Date("2026-11-18T10:30:00.000Z") },
      },
      {
        predictedCrop: "[object Object]",
        cropContext: "eggplant",
        _count: { id: 2 },
        _max: { createdAt: new Date("2026-11-19T06:15:00.000Z") },
      },
      {
        predictedCrop: "Okra",
        cropContext: "auto",
        _count: { id: 1 },
        _max: { createdAt: new Date("2026-11-15T09:00:00.000Z") },
      },
      {
        predictedCrop: "Unknown",
        cropContext: "auto",
        _count: { id: 1 },
        _max: { createdAt: new Date("2026-11-10T09:00:00.000Z") },
      },
    ] as any);

    const res = await GET(
      new Request("http://localhost:3000/api/auth/profile?include=summary")
    );
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.profile.createdAt).toBe("2026-10-01T08:00:00.000Z");
    expect(data.scanSummary).toEqual({
      totalScans: 7,
      lastScanAt: "2026-11-19T06:15:00.000Z",
      byCrop: {
        Tomato: 3,
        Eggplant: 2,
        Okra: 1,
      },
    });
    expect(prisma.diagnosticScan.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "user-1",
          archivedByUser: false,
        },
      })
    );
  });

  it("returns zeroed scanSummary with lastScanAt: null when user has no active scans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-empty",
      email: "new@qcu.edu.ph",
    } as any);

    const createdAt = new Date("2026-11-01T00:00:00.000Z");
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "user-empty",
      email: "new@qcu.edu.ph",
      fullName: "New Grower",
      role: "urban_farmer",
      status: "active",
      createdAt,
      updatedAt: createdAt,
    } as any);

    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([] as any);

    const res = await GET(
      new Request("http://localhost:3000/api/auth/profile?include=summary")
    );
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.scanSummary).toEqual({
      totalScans: 0,
      lastScanAt: null,
      byCrop: {
        Tomato: 0,
        Eggplant: 0,
        Okra: 0,
      },
    });
  });

  it("blocks suspended users with 403 ACCOUNT_SUSPENDED before querying scanSummary", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "user-susp",
      email: "susp@qcu.edu.ph",
    } as any);

    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "user-susp",
      email: "susp@qcu.edu.ph",
      fullName: "Suspended User",
      role: "urban_farmer",
      status: "suspended",
      createdAt: new Date("2026-10-01T00:00:00.000Z"),
    } as any);

    const res = await GET(
      new Request("http://localhost:3000/api/auth/profile?include=summary")
    );
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.code).toBe("ACCOUNT_SUSPENDED");
    expect(prisma.diagnosticScan.groupBy).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/auth/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces requireActiveUser (401 unauthenticated, 403 missing profile, 403 suspended)", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce(null);
    const unauthRes = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "Maria Santos" }),
      })
    );
    expect(unauthRes.status).toBe(401);

    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce({ id: "u-missing" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(null);
    const missingRes = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "Maria Santos" }),
      })
    );
    expect(missingRes.status).toBe(403);

    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce({ id: "u-susp" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "u-susp",
      role: "urban_farmer",
      status: "suspended",
    } as any);
    const suspRes = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "Maria Santos" }),
      })
    );
    expect(suspRes.status).toBe(403);
    const suspBody = await suspRes.json();
    expect(suspBody.code).toBe("ACCOUNT_SUSPENDED");
    expect(prisma.profile.update).not.toHaveBeenCalled();
  });

  it("rejects non-object, empty, malformed, and invalid-length fullName payloads with 400", async () => {
    const activeUser = { id: "u-1", email: "farmer@qcu.edu.ph" };
    const activeProfile = {
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Juan Farmer",
      role: "urban_farmer",
      status: "active",
    };

    const invalidPayloads: Array<{ rawBody: string }> = [
      { rawBody: "not-json" },
      { rawBody: "null" },
      { rawBody: JSON.stringify(["Maria Santos"]) },
      { rawBody: JSON.stringify({}) },
      { rawBody: JSON.stringify({ fullName: 123 }) },
      { rawBody: JSON.stringify({ fullName: "   A  " }) },
      { rawBody: JSON.stringify({ fullName: "A".repeat(101) }) },
    ];

    for (const { rawBody } of invalidPayloads) {
      vi.mocked(getAuthenticatedUser).mockResolvedValueOnce(activeUser as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(activeProfile as any);

      const res = await PATCH(
        new Request("http://localhost:3000/api/auth/profile", {
          method: "PATCH",
          body: rawBody,
        })
      );
      expect(res.status).toBe(400);
    }

    expect(prisma.profile.update).not.toHaveBeenCalled();
  });

  it("rejects immutable or unexpected fields (id, email, role, status, createdAt, updatedAt) with 400", async () => {
    const activeUser = { id: "u-1", email: "farmer@qcu.edu.ph" };
    const activeProfile = {
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Juan Farmer",
      role: "urban_farmer",
      status: "active",
    };

    const forbiddenPayloads = [
      { fullName: "Maria Santos", role: "admin" },
      { fullName: "Maria Santos", status: "suspended" },
      { fullName: "Maria Santos", email: "hijack@qcu.edu.ph" },
      { fullName: "Maria Santos", id: "other-id" },
      { fullName: "Maria Santos", createdAt: "2020-01-01T00:00:00Z" },
      { fullName: "Maria Santos", updatedAt: "2020-01-01T00:00:00Z" },
      { fullName: "Maria Santos", unknownKey: "x" },
    ];

    for (const payload of forbiddenPayloads) {
      vi.mocked(getAuthenticatedUser).mockResolvedValueOnce(activeUser as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(activeProfile as any);

      const res = await PATCH(
        new Request("http://localhost:3000/api/auth/profile", {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      );
      expect(res.status).toBe(400);
    }

    expect(prisma.profile.update).not.toHaveBeenCalled();
  });

  it("trims valid fullName, updates Profile, best-effort syncs user_metadata.full_name, and returns { profile }", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce({
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      user_metadata: { full_name: "Old Name", cohort: "qcu-2026" },
    } as any);

    const createdAt = new Date("2026-10-01T08:00:00.000Z");
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Old Name",
      role: "urban_farmer",
      status: "active",
      createdAt,
      updatedAt: createdAt,
    } as any);

    const updatedRecord = {
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Maria Santos",
      role: "urban_farmer",
      status: "active",
      createdAt,
      updatedAt: new Date("2026-11-19T12:00:00.000Z"),
    };
    vi.mocked(prisma.profile.update).mockResolvedValueOnce(updatedRecord as any);

    const updateUserById = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(getAdminClient).mockReturnValueOnce({
      auth: { admin: { updateUserById } },
    } as any);

    const res = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "  Maria Santos  " }),
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.profile).toMatchObject({
      id: "u-1",
      fullName: "Maria Santos",
      role: "urban_farmer",
      status: "active",
      createdAt: "2026-10-01T08:00:00.000Z",
    });

    expect(prisma.profile.update).toHaveBeenCalledWith({
      where: { id: "u-1" },
      data: { fullName: "Maria Santos" },
    });
    expect(updateUserById).toHaveBeenCalledWith("u-1", {
      user_metadata: {
        cohort: "qcu-2026",
        full_name: "Maria Santos",
      },
    });
  });

  it("succeeds gracefully when getAdminClient throws (missing service key) or updateUserById fails", async () => {
    const createdAt = new Date("2026-10-01T08:00:00.000Z");
    const activeProfile = {
      id: "u-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Old Name",
      role: "urban_farmer",
      status: "active",
      createdAt,
    };

    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce({
      id: "u-1",
      email: "farmer@qcu.edu.ph",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(activeProfile as any);
    vi.mocked(prisma.profile.update).mockResolvedValueOnce({
      ...activeProfile,
      fullName: "Elena Cruz",
    } as any);
    vi.mocked(getAdminClient).mockImplementationOnce(() => {
      throw new Error("SUPABASE_SERVICE_ROLE_KEY is not defined");
    });

    const res1 = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "Elena Cruz" }),
      })
    );
    expect(res1.status).toBe(200);
    expect((await res1.json()).profile.fullName).toBe("Elena Cruz");

    vi.mocked(getAuthenticatedUser).mockResolvedValueOnce({
      id: "u-1",
      email: "farmer@qcu.edu.ph",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(activeProfile as any);
    vi.mocked(prisma.profile.update).mockResolvedValueOnce({
      ...activeProfile,
      fullName: "Elena Cruz Updated",
    } as any);
    vi.mocked(getAdminClient).mockReturnValueOnce({
      auth: {
        admin: {
          updateUserById: vi.fn().mockRejectedValue(new Error("Auth API timeout")),
        },
      },
    } as any);

    const res2 = await PATCH(
      new Request("http://localhost:3000/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: "Elena Cruz Updated" }),
      })
    );
    expect(res2.status).toBe(200);
    expect((await res2.json()).profile.fullName).toBe("Elena Cruz Updated");
  });
});
