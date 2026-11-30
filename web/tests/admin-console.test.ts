import React, { act } from "react";
import { createRoot } from "react-dom/client";
import fs from "fs";
import path from "path";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  ALL_CANONICAL_CROPS,
  CANONICAL_CROP_CONDITIONS,
  HEALTHY_CONDITIONS,
  classifyConditionTier,
  computeLatencyPercentiles,
  computeOutbreakSignals,
  isHealthyCondition,
  sanitizeCropLabel,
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

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) =>
    React.createElement("a", { href, ...props }, children),
}));

vi.mock("@/components/admin/admin-shell", () => ({
  useAdminSession: () => ({ accessToken: "test-admin-token" }),
}));

vi.mock("@/components/language-provider", () => ({
  useLanguage: () => ({
    appLanguage: "en",
    diagnosticLanguage: "en",
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

vi.mock("@/components/ui/progress", () => ({
  Progress: ({ value, className, indicatorColor }: any) =>
    React.createElement("div", {
      role: "progressbar",
      "aria-valuenow": value,
      className,
      "data-indicator-color": indicatorColor,
    }),
}));

vi.mock("@/components/ui/tabs", () => {
  const TabsContext = React.createContext<{
    value: string;
    onValueChange?: (details: { value: string }) => void;
  }>({ value: "overview" });
  return {
    TabsRoot: ({ value, onValueChange, children, className }: any) =>
      React.createElement(
        TabsContext.Provider,
        { value: { value, onValueChange } },
        React.createElement("div", { className }, children)
      ),
    TabsList: ({ children, className }: any) =>
      React.createElement("div", { role: "tablist", className }, children),
    TabsTrigger: ({ value, children, className }: any) => {
      const ctx = React.useContext(TabsContext);
      return React.createElement(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": ctx.value === value,
          onClick: () => ctx.onValueChange?.({ value }),
          className,
        },
        children
      );
    },
    TabsContent: ({ value, children, className }: any) =>
      React.createElement("div", { role: "tabpanel", "data-tab": value, className }, children),
  };
});

vi.mock("@/components/admin/scan-detail-drawer", () => ({
  ScanDetailDrawer: () => null,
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

  it("classifies conditions into Healthy, Guardrail / OOD, and Pathology tiers", () => {
    expect(classifyConditionTier("Healthy")).toMatchObject({
      tier: "healthy",
      label: "Healthy",
      badgeVariant: "success",
    });
    expect(classifyConditionTier("Fresh Tomato Leaf")).toMatchObject({
      tier: "healthy",
      label: "Healthy",
      badgeVariant: "success",
    });
    expect(classifyConditionTier("Fresh Eggplant Leaf")).toMatchObject({
      tier: "healthy",
      label: "Healthy",
      badgeVariant: "success",
    });

    for (const guardrail of [
      "Unknown",
      "Out of Distribution",
      "Out of Distribution / Non-Target Foliage",
      "Crop Mismatch",
      null,
      undefined,
    ]) {
      expect(classifyConditionTier(guardrail)).toMatchObject({
        tier: "guardrail",
        label: "Guardrail / OOD",
        badgeVariant: "warning",
      });
    }

    expect(classifyConditionTier("Early Blight")).toMatchObject({
      tier: "pathology",
      label: "Pathology",
      badgeVariant: "secondary",
    });
    expect(classifyConditionTier("Bacterial Spot")).toMatchObject({
      tier: "pathology",
      label: "Pathology",
      badgeVariant: "secondary",
    });
  });

  it("sanitizes legacy [object object] and non-canonical crop labels using fallback cropContext", () => {
    expect(sanitizeCropLabel("tomato")).toBe("Tomato");
    expect(sanitizeCropLabel("Kamatis")).toBe("Tomato");
    expect(sanitizeCropLabel("talong")).toBe("Eggplant");
    expect(sanitizeCropLabel("[object object]", "eggplant")).toBe("Eggplant");
    expect(sanitizeCropLabel("[object Object]", "Kamatis")).toBe("Tomato");
    expect(sanitizeCropLabel("[object object]", "auto")).toBe("Unknown");
    expect(sanitizeCropLabel("[object Object]", null)).toBe("Unknown");
    expect(sanitizeCropLabel({ crop: "okra" }, "okra")).toBe("Okra");
    expect(sanitizeCropLabel(null, undefined)).toBe("Unknown");
    expect(sanitizeCropLabel("Banana", "Unknown")).toBe("Unknown");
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

  it("GET /api/admin/scans sanitizes legacy [object object] predictedCrop using cropContext", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(2);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([
      {
        id: "scan-legacy-1",
        predictedCrop: "[object object]",
        cropContext: "tomato",
        predictedCondition: "Crop Mismatch",
        isOod: true,
        advisorySource: "standard",
        specimenAdvisory: null,
        review: null,
      },
      {
        id: "scan-legacy-2",
        predictedCrop: "[object Object]",
        cropContext: "auto",
        predictedCondition: "Out of Distribution",
        isOod: true,
        advisorySource: "standard",
        specimenAdvisory: null,
        review: null,
      },
    ] as any);

    const res = await getAdminScans(
      new Request("http://localhost:3000/api/admin/scans?page=1")
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.scans.map((s: any) => s.predictedCrop)).toEqual(["Tomato", "Unknown"]);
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

  it("GET /api/admin/scans uses explicit optional relation filter { user: { is: ... } }, slim list select, and handles anonymized user: null scans", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(1);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([
      {
        id: "scan-anon-1",
        userId: null,
        imageUrl: "https://storage.supabase.co/scan-images/anon/1.jpg",
        storagePath: "anon/1.jpg",
        cropContext: "tomato",
        predictedCrop: "Tomato",
        predictedCondition: "Early Blight",
        confidence: 0.86,
        isOod: false,
        cropMismatch: false,
        detectedCrop: null,
        topDiagnoses: [],
        verifierUsed: false,
        verificationStatus: "local_resolved",
        diagnosticRationale: null,
        advisorySource: "standard",
        specimenAdvisory: null,
        verifierDissent: null,
        inferenceLatencyMs: 185,
        archivedByUser: false,
        createdAt: "2026-11-18T10:00:00Z",
        user: null,
        review: null,
      },
    ] as any);

    const res = await getAdminScans(
      new Request("http://localhost:3000/api/admin/scans?q=maria&page=1")
    );
    expect(res.status).toBe(200);

    const countCall = vi.mocked(prisma.diagnosticScan.count).mock.calls[0][0] as any;
    expect(countCall.where).toEqual({
      AND: [
        {
          OR: [
            { predictedCondition: { contains: "maria", mode: "insensitive" } },
            { predictedCrop: { contains: "maria", mode: "insensitive" } },
            { rejectionReason: { contains: "maria", mode: "insensitive" } },
            { user: { is: { email: { contains: "maria", mode: "insensitive" } } } },
            { user: { is: { fullName: { contains: "maria", mode: "insensitive" } } } },
          ],
        },
      ],
    });

    const findManyArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
    expect(findManyArgs.select).toBeDefined();
    expect(findManyArgs.include).toBeUndefined();
    expect(findManyArgs.select.remediation).toBeUndefined();
    expect(findManyArgs.select.vernacularName).toBeUndefined();

    const data = await res.json();
    expect(data.scans).toHaveLength(1);
    expect(data.scans[0].userId).toBeNull();
    expect(data.scans[0].user).toBeNull();
  });

  it("GET /api/admin/scans uses ultra-slim export projection omitting JSONB blobs and user PII in telemetry/reviewed_manifest exportMode", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
    vi.mocked(prisma.profile.findUnique).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      status: "active",
    } as any);
    vi.mocked(prisma.diagnosticScan.count).mockResolvedValueOnce(1);
    vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValueOnce([
      {
        id: "scan-exp-1",
        userId: null,
        imageUrl: "https://storage.supabase.co/scan-images/anon/1.jpg",
        storagePath: "anon/1.jpg",
        cropContext: "okra",
        predictedCrop: "Okra",
        predictedCondition: "Yellow Vein Mosaic",
        confidence: 0.91,
        isOod: false,
        cropMismatch: false,
        verifierUsed: false,
        verificationStatus: "local_resolved",
        inferenceLatencyMs: 220,
        createdAt: "2026-11-18T11:00:00Z",
        review: {
          verdict: "confirmed",
          correctedCrop: "Okra",
          correctedCondition: "Yellow Vein Mosaic",
          notes: "Clear chlorotic venation",
          updatedAt: "2026-11-18T12:00:00Z",
        },
      },
    ] as any);

    const res = await getAdminScans(
      new Request("http://localhost:3000/api/admin/scans?exportMode=reviewed_manifest")
    );
    expect(res.status).toBe(200);

    const findManyArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
    expect(findManyArgs.take).toBe(5000);
    expect(findManyArgs.select).toBeDefined();
    expect(findManyArgs.select.topDiagnoses).toBeUndefined();
    expect(findManyArgs.select.remediation).toBeUndefined();
    expect(findManyArgs.select.specimenAdvisory).toBeUndefined();
    expect(findManyArgs.select.user).toBeUndefined();

    const data = await res.json();
    expect(data.scans[0]).toMatchObject({
      id: "scan-exp-1",
      predictedCrop: "Okra",
      userId: null,
      user: null,
    });
    expect(data.scans[0].standardAdvisory).toBeUndefined();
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
    expect(data.acceptanceGates.gates).toMatchObject({
      top1_accuracy_target: 0.95,
      macro_f1_target: 0.9,
      recall_floor_target: 0.8,
      top1_accuracy_met: true,
      macro_f1_met: true,
      recall_floor_met: true,
      all_passed: true,
      top1_target: 0.95,
      top1_passed: true,
      macro_f1_passed: true,
      recall_floor_passed: true,
      all_gates_passed: true,
    });
    expect(data.perClassMetrics).toHaveLength(24);
  });

  it("GET /api/admin/model fetches live /api/metrics with X-CropLens-Api-Key when online and returns offline metricsStatus when unreachable", async () => {
    const prevApiKey = process.env.FASTAPI_API_KEY;
    const prevUrl = process.env.FASTAPI_BACKEND_URL;
    process.env.FASTAPI_API_KEY = "admin-tunnel-secret";
    process.env.FASTAPI_BACKEND_URL = "https://gpu.croplens.test";

    try {
      vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValue({
        id: "admin-1",
        role: "admin",
        status: "active",
      } as any);

      vi.mocked(prisma.adminScanReview.groupBy).mockResolvedValue([
        { verdict: "confirmed", _count: { id: 3 } },
      ] as any);
      vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValue([
        { verificationStatus: "local_resolved", _count: { id: 5 } },
      ] as any);
      vi.mocked(prisma.diagnosticScan.count).mockResolvedValue(5);

      // Case 1: Online -> fetches /api/health then /api/metrics with X-CropLens-Api-Key
      let metricsHeaders: Record<string, string> = {};
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async (url: any, init?: RequestInit) => {
          const s = String(url);
          if (s.endsWith("/api/health")) {
            return new Response(
              JSON.stringify({
                status: "ok",
                model_ready: true,
                verifier_ready: true,
                device: "cuda",
                classes_loaded: 24,
                artifact_path: "croplens_dinov3_vitb16_512.pt",
              }),
              { status: 200 }
            );
          }
          if (s.endsWith("/api/metrics")) {
            metricsHeaders = (init?.headers as Record<string, string>) || {};
            return new Response(
              JSON.stringify({
                total_samples: 123,
                top1_accuracy: 0.97,
                macro_f1: 0.96,
                recall_floor: 0.88,
                gates: {
                  top1_accuracy_met: true,
                  macro_f1_met: true,
                  recall_floor_met: true,
                  all_passed: true,
                },
                per_class: [],
              }),
              { status: 200 }
            );
          }
          throw new Error(`Unexpected fetch: ${s}`);
        });

      const onlineRes = await getAdminModel(
        new Request("http://localhost:3000/api/admin/model")
      );
      expect(onlineRes.status).toBe(200);
      const onlineData = await onlineRes.json();
      expect(onlineData.metricsStatus).toBe("live");
      expect(onlineData.acceptanceGates.totalSamples).toBe(123);
      expect(metricsHeaders["X-CropLens-Api-Key"]).toBe("admin-tunnel-secret");
      fetchSpy.mockRestore();

      // Case 2: Offline -> returns metricsStatus = "offline" and acceptanceGates = null
      const offlineSpy = vi
        .spyOn(globalThis, "fetch")
        .mockRejectedValueOnce(new TypeError("ECONNREFUSED"));

      const offlineRes = await getAdminModel(
        new Request("http://localhost:3000/api/admin/model")
      );
      offlineSpy.mockRestore();

      expect(offlineRes.status).toBe(200);
      const offlineData = await offlineRes.json();
      expect(offlineData.runtime.status).toBe("offline");
      expect(offlineData.metricsStatus).toBe("offline");
      expect(offlineData.acceptanceGates).toBeNull();
      expect(offlineData.perClassMetrics).toEqual([]);
      expect(offlineData.fieldValidation.totalScans).toBe(5);
    } finally {
      if (prevApiKey === undefined) delete process.env.FASTAPI_API_KEY;
      else process.env.FASTAPI_API_KEY = prevApiKey;
      if (prevUrl === undefined) delete process.env.FASTAPI_BACKEND_URL;
      else process.env.FASTAPI_BACKEND_URL = prevUrl;
    }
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

class MiniNode {
  nodeType: number;
  tagName: string;
  childNodes: MiniNode[] = [];
  parentNode: MiniNode | null = null;
  attributes: Record<string, string> = {};
  style: Record<string, any> = {};
  nodeValue: string;
  disabled = false;
  value = "";
  selected = false;

  constructor(tag: string, text = "", nodeType = 1) {
    this.tagName = tag.toUpperCase();
    this.nodeValue = text;
    this.nodeType = nodeType;
  }

  get options(): MiniNode[] {
    return this.querySelectorAll((n) => n.tagName === "OPTION");
  }

  get textContent(): string {
    if (this.nodeType === 3) return this.nodeValue;
    return this.childNodes.map((c) => c.textContent).join("");
  }
  set textContent(v: string) {
    this.childNodes = v ? [new MiniNode("#text", String(v), 3)] : [];
  }
  get className(): string {
    return this.attributes.class || "";
  }
  set className(v: string) {
    this.attributes.class = String(v);
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get ownerDocument() {
    return (globalThis as any).document;
  }
  appendChild(child: MiniNode) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  insertBefore(child: MiniNode, ref: MiniNode | null) {
    if (!ref) return this.appendChild(child);
    if (child.parentNode) child.parentNode.removeChild(child);
    const idx = this.childNodes.indexOf(ref);
    child.parentNode = this;
    if (idx === -1) this.childNodes.push(child);
    else this.childNodes.splice(idx, 0, child);
    return child;
  }
  removeChild(child: MiniNode) {
    const idx = this.childNodes.indexOf(child);
    if (idx >= 0) this.childNodes.splice(idx, 1);
    child.parentNode = null;
    return child;
  }
  setAttribute(k: string, v: string) {
    this.attributes[k] = String(v);
    if (k === "disabled") this.disabled = true;
    if (k === "value") this.value = String(v);
  }
  removeAttribute(k: string) {
    delete this.attributes[k];
    if (k === "disabled") this.disabled = false;
  }
  getAttribute(k: string) {
    return this.attributes[k] ?? null;
  }
  addEventListener() {}
  removeEventListener() {}
  querySelectorAll(pred: (n: MiniNode) => boolean): MiniNode[] {
    const out: MiniNode[] = [];
    for (const c of this.childNodes) {
      if (c.nodeType === 1 && pred(c)) out.push(c);
      out.push(...c.querySelectorAll(pred));
    }
    return out;
  }
}

function installMiniDom() {
  const doc: any = {
    body: new MiniNode("body"),
    activeElement: null,
    createElement: (tag: string) => new MiniNode(tag),
    createElementNS: (_ns: string, tag: string) => new MiniNode(tag),
    createTextNode: (t: string) => new MiniNode("#text", String(t), 3),
    createComment: (t: string) => new MiniNode("#comment", String(t), 8),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const win: any = {
    document: doc,
    Node: MiniNode,
    Element: MiniNode,
    HTMLElement: MiniNode,
    SVGElement: MiniNode,
    HTMLIFrameElement: class {},
  };
  doc.defaultView = win;
  const prev = {
    window: (globalThis as any).window,
    document: (globalThis as any).document,
    Node: (globalThis as any).Node,
    Element: (globalThis as any).Element,
    HTMLElement: (globalThis as any).HTMLElement,
    SVGElement: (globalThis as any).SVGElement,
    HTMLIFrameElement: (globalThis as any).HTMLIFrameElement,
    IS_REACT_ACT_ENVIRONMENT: (globalThis as any).IS_REACT_ACT_ENVIRONMENT,
  };
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).document = doc;
  (globalThis as any).window = win;
  (globalThis as any).Node = MiniNode;
  (globalThis as any).Element = MiniNode;
  (globalThis as any).HTMLElement = MiniNode;
  (globalThis as any).SVGElement = MiniNode;
  (globalThis as any).HTMLIFrameElement = win.HTMLIFrameElement;
  return () => {
    (globalThis as any).window = prev.window;
    (globalThis as any).document = prev.document;
    (globalThis as any).Node = prev.Node;
    (globalThis as any).Element = prev.Element;
    (globalThis as any).HTMLElement = prev.HTMLElement;
    (globalThis as any).SVGElement = prev.SVGElement;
    (globalThis as any).HTMLIFrameElement = prev.HTMLIFrameElement;
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = prev.IS_REACT_ACT_ENVIRONMENT;
  };
}

async function renderAdminPage(Component: React.ComponentType) {
  const container = new MiniNode("div");
  const root = createRoot(container as any);
  await act(async () => {
    root.render(React.createElement(Component));
  });
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
    },
  };
}

describe("Admin Console UI Pages", () => {
  let restoreDom: (() => void) | null = null;
  let fetchSpy: { mockRestore: () => void } | null = null;

  beforeEach(() => {
    (globalThis as any).React = React;
    restoreDom = installMiniDom();
  });

  afterEach(() => {
    fetchSpy?.mockRestore();
    fetchSpy = null;
    restoreDom?.();
    restoreDom = null;
  });

  it("AdminModelHealthPage renders passing gates from reports/metrics.json canonical schema", async () => {
    const { default: AdminModelHealthPage } = await import("@/app/admin/model/page");

    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          runtime: {
            status: "ok",
            model_ready: true,
            verifier_ready: true,
            device: "cuda",
            classes_loaded: 24,
            artifact_path: "croplens_dinov3_vitb16_512.pt",
          },
          acceptanceGates: {
            totalSamples: 4533,
            top1Accuracy: 0.9921,
            macroF1: 0.9851,
            recallFloor: 0.8857,
            gates: {
              top1_accuracy_target: 0.95,
              macro_f1_target: 0.9,
              recall_floor_target: 0.8,
              top1_accuracy_met: true,
              macro_f1_met: true,
              recall_floor_met: true,
              all_passed: true,
            },
          },
          perClassMetrics: [],
          benchmark: null,
          fieldValidation: {
            totalScans: 10,
            totalReviewed: 5,
            confirmed: 4,
            disputed: 1,
            unusable: 0,
            fieldAgreementRate: 0.8,
            verificationStatusDistribution: [],
          },
        }),
        { status: 200 }
      )
    );

    const { container, unmount } = await renderAdminPage(AdminModelHealthPage);
    const text = container.textContent;

    expect(text).toContain("All Acceptance Gates Passed");
    expect(text).not.toContain("Fail");
    expect(text).not.toContain("Below Target");
    expect(text).not.toContain("92.0%");
    expect(text).toContain("95.0%");
    expect(text).toContain("90.0%");
    expect(text).toContain("80.0%");

    const recallCards = container.querySelectorAll(
      (n) =>
        n.tagName === "DIV" &&
        n.textContent.includes("Per-Class Recall Floor") &&
        !n.textContent.includes("Top-1 Accuracy") &&
        n.className.split(/\s+/).includes("p-4")
    );
    expect(recallCards.length).toBeGreaterThan(0);
    expect(recallCards[0].className).toContain("border-hairline");
    expect(recallCards[0].className).toContain("bg-canvas-soft");
    expect(recallCards[0].className).not.toContain("border-amber-500/40");

    await unmount();
  });

  it("AdminModelHealthPage reports specific failing gate in header badge when a gate fails", async () => {
    const { default: AdminModelHealthPage } = await import("@/app/admin/model/page");

    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          runtime: {
            status: "ok",
            model_ready: true,
            verifier_ready: true,
            device: "cuda",
            classes_loaded: 24,
            artifact_path: "croplens_dinov3_vitb16_512.pt",
          },
          acceptanceGates: {
            totalSamples: 4533,
            top1Accuracy: 0.91,
            macroF1: 0.94,
            recallFloor: 0.85,
            gates: {
              top1_accuracy_target: 0.95,
              macro_f1_target: 0.9,
              recall_floor_target: 0.8,
              top1_accuracy_met: false,
              macro_f1_met: true,
              recall_floor_met: true,
              all_passed: false,
            },
          },
          perClassMetrics: [],
          benchmark: null,
          fieldValidation: {
            totalScans: 10,
            totalReviewed: 0,
            confirmed: 0,
            disputed: 0,
            unusable: 0,
            fieldAgreementRate: null,
            verificationStatusDistribution: [],
          },
        }),
        { status: 200 }
      )
    );

    const { container, unmount } = await renderAdminPage(AdminModelHealthPage);
    const text = container.textContent;
    expect(text).not.toContain("All Acceptance Gates Passed");
    expect(text).toContain("Top-1 Accuracy Below 95% Target");
    expect(text).not.toContain("Recall Floor Gate Below 80% Target");

    await unmount();
  });

  it("AdminModelHealthPage renders explicit Inference Server Offline card when FastAPI is unreachable", async () => {
    const { default: AdminModelHealthPage } = await import("@/app/admin/model/page");

    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          runtime: {
            status: "offline",
            model_ready: false,
            verifier_ready: false,
            device: "unknown",
            classes_loaded: 0,
            artifact_path: "croplens_dinov3_vitb16_512.pt",
          },
          metricsStatus: "offline",
          acceptanceGates: null,
          perClassMetrics: [],
          benchmark: null,
          fieldValidation: {
            totalScans: 12,
            totalReviewed: 4,
            confirmed: 3,
            disputed: 1,
            unusable: 0,
            fieldAgreementRate: 0.75,
            verificationStatusDistribution: [],
          },
        }),
        { status: 200 }
      )
    );

    const { container, unmount } = await renderAdminPage(AdminModelHealthPage);
    const text = container.textContent;
    expect(text).toContain("Offline / Unreachable");
    expect(text).toContain("Inference Server Offline");
    expect(text).toContain("Retry Connection");
    expect(text).toContain("Inference server is offline");
    expect(text).toContain("75.0%");

    await unmount();
  });

  it("AdminOverviewPage classifies OOD/Mismatch as Guardrail / OOD, sanitizes crops, and avoids nested <Link><Button>", async () => {
    const { default: AdminOverviewPage } = await import("@/app/admin/page");

    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          telemetry: {
            totalScans: 5,
            totalUsers: 2,
            totalFarmers: 1,
            totalAdmins: 1,
            suspendedUsers: 0,
            verifierEscalations: 1,
            verifierEscalationRate: 0.2,
            outbreakAlerts: 1,
            outbreakSignals: [
              {
                crop: "Tomato",
                condition: "Early Blight",
                count: 3,
                avgConfidence: 0.91,
                latestAt: "2026-11-18T00:00:00Z",
                uniqueFarmers: 2,
              },
            ],
            windowDays: 7,
            minCount: 3,
            avgLatencyMs: 220,
            latency: { p50Ms: 220, p95Ms: 310, meanMs: 230, sampleCount: 5 },
            cascadeBreakdown: {
              localResolved: 3,
              cloudVerified: 0,
              cloudOverridden: 0,
              verifierDissent: 0,
              cropMismatch: 1,
              oodRejected: 1,
            },
            reviewSummary: {
              totalReviewed: 0,
              confirmed: 0,
              disputed: 0,
              unusable: 0,
              pendingReview: 5,
            },
            cropDistribution: [
              { crop: "Tomato", count: 4 },
              { crop: "[object object]", count: 1 },
            ],
            conditionFrequency: [
              { crop: "Tomato", condition: "Early Blight", count: 3 },
              { crop: "Tomato", condition: "Healthy", count: 1 },
              { crop: "[object object]", condition: "Crop Mismatch", count: 1 },
              { crop: "Unknown", condition: "Out of Distribution", count: 1 },
            ],
            recentScans: [
              {
                id: "scan-legacy-1234",
                userId: "u1",
                imageUrl: "/leaf.jpg",
                cropContext: "eggplant",
                predictedCrop: "[object object]",
                predictedCondition: "Crop Mismatch",
                confidence: 0.44,
                isOod: true,
                cropMismatch: true,
                verifierUsed: true,
                verificationStatus: "crop_mismatch",
                createdAt: "2026-11-18T00:00:00Z",
                user: { fullName: "Farmer A", email: "a@qcu.edu.ph" },
                review: null,
              },
            ],
          },
        }),
        { status: 200 }
      )
    );

    const { container, unmount } = await renderAdminPage(AdminOverviewPage);
    try {
      const text = container.textContent;
      expect(text).not.toContain("[object object]");
      expect(text).toContain("Eggplant");
      expect(text).toContain("Guardrail / OOD");
      expect(text).toContain("Healthy");
      expect(text).toContain("Pathology");

      const links = container.querySelectorAll((n) => n.tagName === "A");
      const nestedButtonsInLinks = links.flatMap((a) =>
        a.querySelectorAll((child) => child.tagName === "BUTTON")
      );
      expect(nestedButtonsInLinks).toHaveLength(0);

      const adminSource = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/admin/page.tsx"),
        "utf-8"
      );
      expect(adminSource).not.toMatch(/<Link[^>]*>\s*<Button/);
    } finally {
      await unmount();
    }
  });

  it("AdminSurveillancePage classifies OOD as Guardrail / OOD, vertically centers <select>, and singularizes '1 scan'", async () => {
    const { default: AdminSurveillancePage } = await import(
      "@/app/admin/surveillance/page"
    );

    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          telemetry: {
            totalScans: 4,
            verifierEscalations: 1,
            verifierEscalationRate: 0.25,
            outbreakAlerts: 1,
            outbreakSignals: [
              {
                crop: "Tomato",
                condition: "Bacterial Spot",
                count: 1,
                avgConfidence: 0.89,
                latestAt: "2026-11-18T00:00:00Z",
                uniqueFarmers: 1,
              },
            ],
            windowDays: 7,
            minCount: 1,
            latency: { p50Ms: 210, p95Ms: 290, meanMs: 215, sampleCount: 4 },
            cascadeBreakdown: {
              localResolved: 2,
              cloudVerified: 1,
              cloudOverridden: 0,
              verifierDissent: 0,
              cropMismatch: 1,
              oodRejected: 0,
            },
            cropDistribution: [
              { crop: "Tomato", count: 3 },
              { crop: "[object object]", count: 1 },
            ],
            conditionFrequency: [
              { crop: "Tomato", condition: "Bacterial Spot", count: 3 },
              { crop: "Unknown", condition: "Unknown", count: 1 },
            ],
          },
        }),
        { status: 200 }
      )
    );

    const { container, unmount } = await renderAdminPage(AdminSurveillancePage);
    try {
      const text = container.textContent;
      expect(text).not.toContain("[object object]");
      expect(text).toContain("Guardrail / OOD");
      expect(text).toContain("1 scan (");
      expect(text).toContain("3 scans (");
      expect(text).not.toContain("1 scans");

      const selects = container.querySelectorAll((n) => n.tagName === "SELECT");
      expect(selects.length).toBeGreaterThanOrEqual(2);
      for (const sel of selects) {
        const classes = sel.className.split(/\s+/);
        expect(classes).toContain("min-h-[48px]");
        expect(classes).toContain("h-12");
        expect(classes).toContain("py-0");
        expect(classes).toContain("leading-none");
      }
    } finally {
      await unmount();
    }
  });
});

describe("cleanup-legacy-crops script", () => {
  it("repairs [object object] rows idempotently using cropContext or Unknown", async () => {
    const mod = await import("../scripts/cleanup-legacy-crops.js");
    const { resolveRepairCrop, cleanupLegacyCrops } = mod;

    expect(resolveRepairCrop("tomato")).toBe("Tomato");
    expect(resolveRepairCrop("talong")).toBe("Eggplant");
    expect(resolveRepairCrop("okra")).toBe("Okra");
    expect(resolveRepairCrop("auto")).toBe("Unknown");
    expect(resolveRepairCrop(null)).toBe("Unknown");

    const updatedRows: Array<{ id: string; predictedCrop: string }> = [];
    const mockPrisma = {
      diagnosticScan: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            { id: "scan-1", predictedCrop: "[object object]", cropContext: "tomato" },
            { id: "scan-2", predictedCrop: "[object Object]", cropContext: "auto" },
          ])
          .mockResolvedValueOnce([]),
        update: vi.fn(({ where, data }: any) => {
          updatedRows.push({ id: where.id, predictedCrop: data.predictedCrop });
          return Promise.resolve({ id: where.id, ...data });
        }),
      },
      $transaction: vi.fn((ops: Promise<any>[]) => Promise.all(ops)),
    };

    const firstRun = await cleanupLegacyCrops(mockPrisma);
    expect(firstRun).toMatchObject({ matched: 2, updated: 2, dryRun: false });
    expect(updatedRows).toEqual([
      { id: "scan-1", predictedCrop: "Tomato" },
      { id: "scan-2", predictedCrop: "Unknown" },
    ]);

    const secondRun = await cleanupLegacyCrops(mockPrisma);
    expect(secondRun).toMatchObject({ matched: 0, updated: 0, dryRun: false });
  });
});
