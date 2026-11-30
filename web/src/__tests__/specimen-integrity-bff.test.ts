import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Prisma } from "@prisma/client";
import {
  REJECTION_REASONS,
  isIntegrityRejectedScan,
  isRejectionReason,
  normalizeRejectionReason,
} from "@/lib/specimen-integrity";
import { POST as postScan } from "@/app/api/scan/route";
import { GET as getScans } from "@/app/api/scans/route";
import { GET as getAdminScans } from "@/app/api/admin/scans/route";
import { GET as getAdminTelemetry } from "@/app/api/admin/telemetry/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/supabase", () => {
  const uploadFn = vi.fn().mockResolvedValue({ error: null });
  const getPublicUrlFn = vi.fn().mockReturnValue({
    data: { publicUrl: "https://storage.supabase.co/scan-images/integrity-test.jpg" },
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

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(),
    profile: {
      findUnique: vi.fn(),
    },
    diagnosticScan: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
  },
}));

describe("specimen-integrity domain helpers", () => {
  it("exports the 5 canonical rejection reasons and validates them strictly", () => {
    expect(REJECTION_REASONS).toEqual([
      "composite_or_collage",
      "multi_species_frame",
      "digitally_edited_or_annotated",
      "indirect_or_synthetic_media",
      "insufficient_leaf_quality",
    ]);

    for (const reason of REJECTION_REASONS) {
      expect(isRejectionReason(reason)).toBe(true);
      expect(normalizeRejectionReason(reason)).toBe(reason);
    }

    expect(isRejectionReason("unknown_reason")).toBe(false);
    expect(isRejectionReason(null)).toBe(false);
    expect(isRejectionReason(undefined)).toBe(false);
    expect(isRejectionReason(123)).toBe(false);
  });

  it("normalizes whitespace/case/hyphens and maps invalid or blank values to null", () => {
    expect(normalizeRejectionReason("  COMPOSITE-OR-COLLAGE ")).toBe("composite_or_collage");
    expect(normalizeRejectionReason("Multi Species Frame")).toBe("multi_species_frame");
    expect(normalizeRejectionReason("digitally_edited_or_annotated")).toBe(
      "digitally_edited_or_annotated"
    );
    expect(normalizeRejectionReason("indirect or synthetic media")).toBe(
      "indirect_or_synthetic_media"
    );
    expect(normalizeRejectionReason("insufficient_leaf_quality")).toBe(
      "insufficient_leaf_quality"
    );

    expect(normalizeRejectionReason("")).toBeNull();
    expect(normalizeRejectionReason("   ")).toBeNull();
    expect(normalizeRejectionReason("none")).toBeNull();
    expect(normalizeRejectionReason("null")).toBeNull();
    expect(normalizeRejectionReason("not_a_real_reason")).toBeNull();
    expect(normalizeRejectionReason(null)).toBeNull();
    expect(normalizeRejectionReason(undefined)).toBeNull();
    expect(normalizeRejectionReason({ reason: "composite_or_collage" })).toBeNull();
  });

  it("identifies integrity-rejected scans across verificationStatus, rejectionReason, and rejection_reason", () => {
    expect(isIntegrityRejectedScan({ verificationStatus: "integrity_rejected" })).toBe(true);
    expect(isIntegrityRejectedScan({ verificationStatus: " INTEGRITY_REJECTED " })).toBe(true);
    expect(
      isIntegrityRejectedScan({
        verificationStatus: "cloud_verified",
        rejectionReason: "composite_or_collage",
      })
    ).toBe(true);
    expect(
      isIntegrityRejectedScan({
        verificationStatus: "cloud_verified",
        rejection_reason: "indirect-or-synthetic-media",
      })
    ).toBe(true);

    expect(
      isIntegrityRejectedScan({
        verificationStatus: "local_resolved",
        rejectionReason: null,
      })
    ).toBe(false);
    expect(
      isIntegrityRejectedScan({
        verificationStatus: "crop_mismatch",
        rejectionReason: "bogus_reason",
      })
    ).toBe(false);
    expect(isIntegrityRejectedScan(null)).toBe(false);
    expect(isIntegrityRejectedScan(undefined)).toBe(false);
  });
});

function createScanRequest(options?: { crop?: string; authHeader?: string }): Request {
  const formData = new FormData();
  const file = new File(["fake-image-bytes"], "leaf.jpg", { type: "image/jpeg" });
  formData.append("file", file);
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

describe("Specimen Integrity BFF contracts", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("POST /api/scan persists rejectionReason for signed-in integrity rejections and forwards integrity_checked", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "farmer-1",
      email: "farmer@qcu.edu.ph",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "farmer-1",
      role: "urban_farmer",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.create).mockResolvedValue({
      id: "scan-integrity-1",
    } as any);

    const fastApiPayload = {
      crop: "Out of Distribution",
      condition: "Specimen Integrity Rejected",
      vernacular_name: "Hindi Tinanggap ang Larawan",
      confidence: 0.91,
      is_ood: true,
      crop_mismatch: false,
      detected_crop: null,
      top_diagnoses: [],
      remediation: {},
      verifier_used: true,
      verification_status: "integrity_rejected",
      rejection_reason: "composite_or_collage",
      integrity_checked: true,
      diagnostic_rationale: "Two side-by-side leaf panels stitched into a collage.",
      advisory_source: "none",
      specimen_advisory: null,
      verifier_dissent: null,
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(fastApiPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    const res = await postScan(
      createScanRequest({ crop: "Tomato", authHeader: "Bearer token" })
    );
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.scan_id).toBe("scan-integrity-1");
    expect(body.verification_status).toBe("integrity_rejected");
    expect(body.rejection_reason).toBe("composite_or_collage");
    expect(body.integrity_checked).toBe(true);
    expect(body.is_ood).toBe(true);
    expect(body.standard_advisory).toBeUndefined();

    expect(prisma.diagnosticScan.create).toHaveBeenCalledTimes(1);
    const createArgs = vi.mocked(prisma.diagnosticScan.create).mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      userId: "farmer-1",
      cropContext: "Tomato",
      predictedCrop: "Out of Distribution",
      predictedCondition: "Specimen Integrity Rejected",
      isOod: true,
      verifierUsed: true,
      verificationStatus: "integrity_rejected",
      rejectionReason: "composite_or_collage",
      advisorySource: "none",
      specimenAdvisory: Prisma.JsonNull,
    });
  });

  it("POST /api/scan forwards rejection_reason and integrity_checked for guests and sanitizes invalid reasons", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              crop: "Out of Distribution",
              condition: "Specimen Integrity Rejected",
              confidence: 0.88,
              is_ood: true,
              verifier_used: true,
              verification_status: "integrity_rejected",
              rejection_reason: "digitally_edited_or_annotated",
              integrity_checked: true,
              advisory_source: "none",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              crop: "Tomato",
              condition: "Healthy",
              confidence: 0.96,
              is_ood: false,
              verifier_used: false,
              verification_status: "local_resolved",
              rejection_reason: "bogus_invalid_reason",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        )
    );

    const guestRes = await postScan(createScanRequest({ crop: "Tomato" }));
    expect(guestRes.status).toBe(200);
    const guestBody = await guestRes.json();
    expect(guestBody.scan_id).toBeNull();
    expect(guestBody.rejection_reason).toBe("digitally_edited_or_annotated");
    expect(guestBody.integrity_checked).toBe(true);
    expect(prisma.diagnosticScan.create).not.toHaveBeenCalled();

    const sanitizedRes = await postScan(createScanRequest({ crop: "Tomato" }));
    expect(sanitizedRes.status).toBe(200);
    const sanitizedBody = await sanitizedRes.json();
    expect(sanitizedBody.rejection_reason).toBeNull();
    expect(sanitizedBody.integrity_checked).toBe(false);
  });

  it("GET /api/scans selects and projects rejectionReason/rejection_reason and sets standardAdvisory=null when isOod=true", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      id: "farmer-1",
      email: "farmer@qcu.edu.ph",
    } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "farmer-1",
      role: "urban_farmer",
      status: "active",
    } as any);

    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([
      {
        id: "scan-int-1",
        userId: "farmer-1",
        imageUrl: "https://storage.supabase.co/scan-images/farmer-1/1.jpg",
        cropContext: "tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        vernacularName: "Hindi Tinanggap ang Larawan",
        confidence: 0.87,
        isOod: true,
        cropMismatch: false,
        detectedCrop: null,
        remediation: {},
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "multi_species_frame",
        diagnosticRationale: "Okra and Tomato foreground leaves present.",
        advisorySource: "none",
        specimenAdvisory: null,
        createdAt: "2026-11-30T10:00:00Z",
      },
      {
        id: "scan-ok-1",
        userId: "farmer-1",
        imageUrl: "https://storage.supabase.co/scan-images/farmer-1/2.jpg",
        cropContext: "tomato",
        predictedCrop: "Tomato",
        predictedCondition: "Healthy",
        vernacularName: null,
        confidence: 0.95,
        isOod: false,
        cropMismatch: false,
        detectedCrop: null,
        remediation: {},
        verifierUsed: false,
        verificationStatus: "local_resolved",
        rejectionReason: null,
        diagnosticRationale: null,
        advisorySource: "standard",
        specimenAdvisory: null,
        createdAt: "2026-11-30T10:05:00Z",
      },
    ] as any);

    const res = await getScans(new Request("http://localhost:3000/api/scans"));
    expect(res.status).toBe(200);

    const findManyArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
    expect(findManyArgs.select.rejectionReason).toBe(true);

    const body = await res.json();
    expect(body.scans).toHaveLength(2);
    expect(body.scans[0]).toMatchObject({
      id: "scan-int-1",
      verificationStatus: "integrity_rejected",
      rejectionReason: "multi_species_frame",
      rejection_reason: "multi_species_frame",
      standardAdvisory: null,
      standard_advisory: null,
    });
    expect(body.scans[1]).toMatchObject({
      id: "scan-ok-1",
      rejectionReason: null,
      rejection_reason: null,
    });
  });

  it("GET /api/admin/scans selects and returns rejectionReason in list and telemetry export modes", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);

    vi.mocked(prisma.diagnosticScan.count).mockResolvedValue(1);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([
      {
        id: "scan-admin-1",
        userId: "farmer-1",
        imageUrl: "https://storage.supabase.co/scan-images/farmer-1/1.jpg",
        storagePath: "farmer-1/1.jpg",
        cropContext: "tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        confidence: 0.9,
        isOod: true,
        cropMismatch: false,
        detectedCrop: null,
        topDiagnoses: [],
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "indirect_or_synthetic_media",
        diagnosticRationale: "Phone screenshot detected.",
        advisorySource: "none",
        specimenAdvisory: null,
        verifierDissent: null,
        inferenceLatencyMs: 310,
        archivedByUser: false,
        createdAt: "2026-11-30T10:00:00Z",
        user: null,
        review: null,
      },
    ] as any);

    const listRes = await getAdminScans(
      new Request("http://localhost:3000/api/admin/scans?page=1")
    );
    expect(listRes.status).toBe(200);
    const listArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
    expect(listArgs.select.rejectionReason).toBe(true);
    const listData = await listRes.json();
    expect(listData.scans[0].rejectionReason).toBe("indirect_or_synthetic_media");

    const exportRes = await getAdminScans(
      new Request("http://localhost:3000/api/admin/scans?exportMode=telemetry")
    );
    expect(exportRes.status).toBe(200);
    const exportArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[1][0] as any;
    expect(exportArgs.select.rejectionReason).toBe(true);
    const exportData = await exportRes.json();
    expect(exportData.scans[0].rejectionReason).toBe("indirect_or_synthetic_media");
  });

  it("GET /api/admin/telemetry selects rejectionReason in recentScans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      {
        totalUsers: 1,
        totalFarmers: 1,
        totalAdmins: 1,
        suspendedUsers: 0,
        totalScans: 1,
        verifierEscalations: 0,
        cropMismatchCount: 0,
        oodRejectedCount: 0,
        integrityRejectedCount: 1,
        cloudOverriddenCount: 0,
        cloudVerifiedCount: 0,
        verifierDissentCount: 0,
        confirmedReviews: 0,
        disputedReviews: 0,
        unusableReviews: 0,
      },
    ]);
    vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([] as any);
    vi.mocked(prisma.diagnosticScan.findMany)
      .mockResolvedValueOnce([] as any)
      .mockResolvedValueOnce([
        {
          id: "scan-tel-1",
          userId: "farmer-1",
          imageUrl: "https://storage.supabase.co/scan-images/farmer-1/1.jpg",
          cropContext: "tomato",
          predictedCrop: "Out of Distribution",
          predictedCondition: "Specimen Integrity Rejected",
          confidence: 0.9,
          isOod: true,
          cropMismatch: false,
          detectedCrop: null,
          verifierUsed: true,
          verificationStatus: "integrity_rejected",
          rejectionReason: "insufficient_leaf_quality",
          diagnosticRationale: "Blurry leaf photo.",
          advisorySource: "none",
          verifierDissent: null,
          inferenceLatencyMs: 280,
          archivedByUser: false,
          createdAt: "2026-11-30T10:00:00Z",
          user: null,
          review: null,
        },
      ] as any);

    const res = await getAdminTelemetry(
      new Request("http://localhost:3000/api/admin/telemetry")
    );
    expect(res.status).toBe(200);
    const recentArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[1][0] as any;
    expect(recentArgs.select.rejectionReason).toBe(true);
    const data = await res.json();
    expect(data.telemetry.recentScans[0].rejectionReason).toBe("insufficient_leaf_quality");
  });
});

