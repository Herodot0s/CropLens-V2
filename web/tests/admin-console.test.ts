import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  ALL_CANONICAL_CROPS,
  CANONICAL_CROP_CONDITIONS,
  HEALTHY_CONDITIONS,
  computeLatencyPercentiles,
  computeOutbreakSignals,
  isHealthyCondition,
} from "@/lib/admin-domain";
import {
  ALL_CANONICAL_CROPS as TAXONOMY_CROPS,
  CANONICAL_CROP_CONDITIONS as TAXONOMY_CROP_CONDITIONS,
  HEALTHY_CONDITIONS as TAXONOMY_HEALTHY_CONDITIONS,
  LEGACY_HEALTHY_ALIASES,
} from "@/lib/taxonomy";
import {
  formatReviewedManifestCsv,
  getReviewedManifestFilename,
} from "@/lib/telemetry-export";
import { GET as getProfile } from "@/app/api/auth/profile/route";
import { GET as getAdminScans } from "@/app/api/admin/scans/route";
import { PUT as putScanReview } from "@/app/api/admin/scans/[id]/review/route";
import { PATCH as patchAdminUser } from "@/app/api/admin/users/[id]/route";
import { GET as getAdminModel } from "@/app/api/admin/model/route";
import { GET as getAdminAudit } from "@/app/api/admin/audit/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    diagnosticScan: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    adminScanReview: {
      upsert: vi.fn(),
      groupBy: vi.fn(),
    },
    adminAuditLog: {
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

describe("Admin Console Domain Helpers & CSV Exports", () => {
  it("computes rolling Outbreak Signals excluding healthy and unusable scans", () => {
    const now = new Date("2026-11-14T12:00:00Z");
    const recent = new Date("2026-11-12T12:00:00Z").toISOString();
    const stale = new Date("2026-10-01T12:00:00Z").toISOString();

    const signals = computeOutbreakSignals(
      [
        {
          userId: "u1",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.85,
          createdAt: recent,
        },
        {
          userId: "u2",
          predictedCrop: "Tomato",
          predictedCondition: "Early Blight",
          confidence: 0.78,
          createdAt: recent,
        },
        {
          userId: "u3",
          predictedCrop: "Tomato",
          predictedCondition: "Healthy",
          confidence: 0.99,
          createdAt: recent,
          review: {
            verdict: "disputed",
            correctedCrop: "Tomato",
            correctedCondition: "Early Blight",
          },
        },
        {
          userId: "u4",
          predictedCrop: "Eggplant",
          predictedCondition: "Aphids",
          confidence: 0.95,
          createdAt: recent,
          review: { verdict: "unusable_specimen" },
        },
        {
          userId: "u5",
          predictedCrop: "Okra",
          predictedCondition: "Healthy",
          confidence: 0.96,
          createdAt: recent,
        },
        {
          userId: "u6",
          predictedCrop: "Tomato",
          predictedCondition: "Bacterial Spot",
          confidence: 0.9,
          createdAt: stale,
        },
      ],
      { windowDays: 7, minCount: 3, minConfidence: 0.7, now }
    );

    expect(signals).toHaveLength(1);
    expect(signals[0]).toMatchObject({
      crop: "Tomato",
      condition: "Early Blight",
      count: 3,
      uniqueFarmers: 3,
    });
  });

  it("derives canonical crops, conditions, and healthy aliases from unified taxonomy", () => {
    expect(ALL_CANONICAL_CROPS).toBe(TAXONOMY_CROPS);
    expect(CANONICAL_CROP_CONDITIONS).toBe(TAXONOMY_CROP_CONDITIONS);
    expect(HEALTHY_CONDITIONS).toBe(TAXONOMY_HEALTHY_CONDITIONS);

    for (const alias of LEGACY_HEALTHY_ALIASES) {
      expect(HEALTHY_CONDITIONS).toContain(alias);
      expect(isHealthyCondition(alias)).toBe(true);
    }

    const recent = new Date("2026-11-12T12:00:00Z").toISOString();
    const now = new Date("2026-11-14T12:00:00Z");
    const signals = computeOutbreakSignals(
      [
        { userId: "u1", predictedCrop: "Tomato", predictedCondition: "Fresh Healthy Leaf", confidence: 0.95, createdAt: recent },
        { userId: "u2", predictedCrop: "Tomato", predictedCondition: "Fresh Healthy Leaf", confidence: 0.96, createdAt: recent },
        { userId: "u3", predictedCrop: "Tomato", predictedCondition: "Fresh Healthy Leaf", confidence: 0.97, createdAt: recent },
        { userId: "u4", predictedCrop: "Tomato", predictedCondition: "Fresh Tomato Leaf", confidence: 0.95, createdAt: recent },
        { userId: "u5", predictedCrop: "Tomato", predictedCondition: "Fresh Tomato Leaf", confidence: 0.96, createdAt: recent },
        { userId: "u6", predictedCrop: "Tomato", predictedCondition: "Fresh Tomato Leaf", confidence: 0.97, createdAt: recent },
      ],
      { windowDays: 7, minCount: 3, minConfidence: 0.7, now }
    );
    expect(signals).toHaveLength(0);
  });

  it("computes p50 and p95 latency percentiles honestly and handles empty samples", () => {
    expect(computeLatencyPercentiles([null, undefined, 0])).toEqual({
      p50Ms: null,
      p95Ms: null,
      meanMs: null,
      sampleCount: 0,
    });

    const stats = computeLatencyPercentiles([120, 480, 200, 300, null]);
    expect(stats.p50Ms).toBe(250);
    expect(stats.p95Ms).toBe(480);
    expect(stats.sampleCount).toBe(4);
  });

  it("formats reviewed field ground-truth manifest CSV and canonical filename", () => {
    const csv = formatReviewedManifestCsv([
      {
        image_path: "scan-1.jpg",
        crop: "Tomato",
        class_name: "Septoria Leaf Spot",
        split: "field_val",
        scan_id: "scan-1",
        review_verdict: "disputed",
        original_prediction: "Tomato::Early Blight",
        original_confidence: 0.642,
        reviewer_notes: 'Lesions show "pinpoint" dark margins',
        reviewed_at: "2026-11-14T10:00:00Z",
      },
    ]);

    const lines = csv.split("\r\n");
    expect(lines[0]).toBe(
      "image_path,crop,class_name,split,scan_id,review_verdict,original_prediction,original_confidence,reviewer_notes,reviewed_at"
    );
    expect(lines[1]).toContain('"Lesions show ""pinpoint"" dark margins"');
    expect(getReviewedManifestFilename(new Date("2026-11-14T00:00:00Z"))).toBe(
      "croplens-field-ground-truth-2026-11-14.csv"
    );
  });
});

describe("Auth Hardening & Admin Console API Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ignores client-mutable user_metadata.role on profile auto-creation and blocks suspended profiles", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "new-user-1",
      email: "farmer@qcu.edu.ph",
      user_metadata: { role: "admin", full_name: "Field Handler" },
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.profile.create).mockResolvedValueOnce({
      id: "new-user-1",
      email: "farmer@qcu.edu.ph",
      fullName: "Field Handler",
      role: "urban_farmer",
      status: "active",
    } as any);

    const res = await getProfile(new Request("http://localhost:3000/api/auth/profile"));
    expect(res.status).toBe(200);
    expect(vi.mocked(prisma.profile.create)).toHaveBeenCalledWith({
      data: {
        id: "new-user-1",
        email: "farmer@qcu.edu.ph",
        fullName: "Field Handler",
        role: "urban_farmer",
        status: "active",
      },
    });

    vi.mocked(prisma.profile.findUnique).mockResolvedValueOnce({
      id: "new-user-1",
      role: "urban_farmer",
      status: "suspended",
    } as any);
    const suspendedRes = await getProfile(
      new Request("http://localhost:3000/api/auth/profile")
    );
    expect(suspendedRes.status).toBe(403);
    const suspendedBody = await suspendedRes.json();
    expect(suspendedBody.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("GET /api/admin/scans returns paginated scans and applies review/crop filters", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(1);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([
      {
        id: "scan-1",
        predictedCrop: "Tomato",
        predictedCondition: "Early Blight",
        isOod: false,
        advisorySource: "standard",
        specimenAdvisory: null,
        review: null,
      },
    ] as any);

    const res = await getAdminScans(
      new Request(
        "http://localhost:3000/api/admin/scans?crop=Tomato&reviewStatus=unreviewed&page=1"
      )
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.scans).toHaveLength(1);
    expect(data.pagination.totalCount).toBe(1);
  });

  it("GET /api/admin/scans normalizes bilingual crop filters and excludes corpus + legacy healthy aliases for diseased outcome", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(0);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([] as any);

    const res = await getAdminScans(
      new Request(
        "http://localhost:3000/api/admin/scans?crop=kamatis&outcome=diseased&page=1"
      )
    );
    expect(res.status).toBe(200);

    const countCall = vi.mocked(prisma.diagnosticScan.count).mock.calls[0][0];
    expect(countCall?.where).toEqual({
      AND: expect.arrayContaining([
        { predictedCrop: { equals: "Tomato", mode: "insensitive" } },
        expect.objectContaining({
          isOod: false,
          cropMismatch: false,
          predictedCondition: {
            notIn: expect.arrayContaining([...HEALTHY_CONDITIONS]),
          },
        }),
      ]),
    });
  });

  it("PUT /api/admin/scans/[id]/review validates disputed corrections, upserts review, and writes AdminAuditLog", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      email: "admin@qcu.edu.ph",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.findUnique).mockResolvedValue({
      id: "scan-99",
      predictedCrop: "Tomato",
      predictedCondition: "Early Blight",
    } as any);

    // Missing corrected fields on disputed verdict -> 400
    const badRes = await putScanReview(
      new Request("http://localhost:3000/api/admin/scans/scan-99/review", {
        method: "PUT",
        body: JSON.stringify({ verdict: "disputed" }),
      }),
      { params: { id: "scan-99" } }
    );
    expect(badRes.status).toBe(400);

    // Valid disputed correction -> 200 + audit log
    vi.mocked(prisma.adminScanReview.upsert).mockResolvedValueOnce({
      id: "rev-1",
      verdict: "disputed",
      correctedCrop: "Tomato",
      correctedCondition: "Septoria Leaf Spot",
    } as any);
    vi.mocked(prisma.adminAuditLog.create).mockResolvedValueOnce({ id: "log-1" } as any);

    const okRes = await putScanReview(
      new Request("http://localhost:3000/api/admin/scans/scan-99/review", {
        method: "PUT",
        body: JSON.stringify({
          verdict: "disputed",
          correctedCrop: "Tomato",
          correctedCondition: "Septoria Leaf Spot",
          notes: "Visible pycnidia in concentric spots",
        }),
      }),
      { params: { id: "scan-99" } }
    );
    expect(okRes.status).toBe(200);
    expect(prisma.adminScanReview.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "scan.reviewed",
          targetType: "scan",
          targetId: "scan-99",
        }),
      })
    );
  });

  it("PATCH /api/admin/users/[id] enforces self-suspension block and Last-Admin Guardrail", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique)
      // requireAdminUser lookup
      .mockResolvedValueOnce({
        id: "admin-1",
        email: "admin@qcu.edu.ph",
        role: "admin",
        status: "active",
      } as any)
      // target lookup (self)
      .mockResolvedValueOnce({
        id: "admin-1",
        email: "admin@qcu.edu.ph",
        role: "admin",
        status: "active",
      } as any);

    const selfRes = await patchAdminUser(
      new Request("http://localhost:3000/api/admin/users/admin-1", {
        method: "PATCH",
        body: JSON.stringify({ status: "suspended" }),
      }),
      { params: { id: "admin-1" } }
    );
    expect(selfRes.status).toBe(400);

    // Last-Admin Guardrail when demoting the only active admin
    vi.mocked(prisma.profile.findUnique)
      .mockResolvedValueOnce({
        id: "admin-1",
        email: "admin@qcu.edu.ph",
        role: "admin",
        status: "active",
      } as any)
      .mockResolvedValueOnce({
        id: "admin-2",
        email: "other-admin@qcu.edu.ph",
        role: "admin",
        status: "active",
      } as any);
    vi.mocked(prisma.profile.count).mockResolvedValueOnce(0);

    const lastAdminRes = await patchAdminUser(
      new Request("http://localhost:3000/api/admin/users/admin-2", {
        method: "PATCH",
        body: JSON.stringify({ role: "urban_farmer" }),
      }),
      { params: { id: "admin-2" } }
    );
    expect(lastAdminRes.status).toBe(400);

    // Valid promotion -> 200 + audit log
    vi.mocked(prisma.profile.findUnique)
      .mockResolvedValueOnce({
        id: "admin-1",
        email: "admin@qcu.edu.ph",
        role: "admin",
        status: "active",
      } as any)
      .mockResolvedValueOnce({
        id: "farmer-1",
        email: "farmer@qcu.edu.ph",
        role: "urban_farmer",
        status: "active",
      } as any);
    vi.mocked(prisma.profile.update).mockResolvedValueOnce({
      id: "farmer-1",
      email: "farmer@qcu.edu.ph",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.adminAuditLog.create).mockResolvedValueOnce({ id: "log-2" } as any);

    const promoteRes = await patchAdminUser(
      new Request("http://localhost:3000/api/admin/users/farmer-1", {
        method: "PATCH",
        body: JSON.stringify({ role: "admin" }),
      }),
      { params: { id: "farmer-1" } }
    );
    expect(promoteRes.status).toBe(200);
    expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "user.role_changed",
          targetId: "farmer-1",
        }),
      })
    );
  });

  it("GET /api/admin/model returns runtime probe, acceptance gates, and field agreement rate", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.adminScanReview.groupBy).mockResolvedValueOnce([
      { verdict: "confirmed", _count: { id: 8 } },
      { verdict: "disputed", _count: { id: 2 } },
      { verdict: "unusable_specimen", _count: { id: 1 } },
    ] as any);
    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([
      { verificationStatus: "local_resolved", _count: { id: 20 } },
    ] as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(20);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "ok",
            model_ready: true,
            verifier_ready: true,
            device: "cuda",
            classes_loaded: 24,
            artifact_path: "croplens_dinov3_vitb16_512.pt",
          }),
          { status: 200 }
        )
      );

    const res = await getAdminModel(new Request("http://localhost:3000/api/admin/model"));
    fetchSpy.mockRestore();

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.runtime.verifier_ready).toBe(true);
    expect(data.fieldValidation.fieldAgreementRate).toBe(0.8);
    expect(data.acceptanceGates).not.toBeNull();
    expect(data.perClassMetrics).toHaveLength(24);
  });

  it("GET /api/admin/audit returns paginated AdminAuditLog events", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.adminAuditLog.count).mockResolvedValueOnce(1);
    vi.mocked(prisma.adminAuditLog.findMany).mockResolvedValueOnce([
      {
        id: "audit-1",
        action: "scan.reviewed",
        summary: "Confirmed Tomato — Early Blight",
        actor: { id: "admin-1", fullName: "QCU Admin", email: "admin@qcu.edu.ph" },
      },
    ] as any);

    const res = await getAdminAudit(
      new Request("http://localhost:3000/api/admin/audit?action=scan.reviewed")
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.logs).toHaveLength(1);
    expect(data.pagination.totalCount).toBe(1);
  });
});
