import React, { act } from "react";
(globalThis as any).React = React;

import { createRoot } from "react-dom/client";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, afterEach } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { getSpecimenIntegrityCopy } from "@/lib/i18n";
import { HistoryRecordCard } from "@/app/history/_components/HistoryRecordCard";
import { HistoryInspectionDialog } from "@/app/history/_components/HistoryInspectionDialog";
import type { ScanRecord } from "@/app/history/_components/types";
import {
  classifyConditionTier,
  computeOutbreakSignals,
  formatRejectionReasonLabel,
  getResolutionStageMeta,
  getVerifierModeValue,
  isNonDiagnosticCondition,
} from "@/lib/admin-domain";
import { formatTelemetryCsv } from "@/lib/telemetry-export";
import { GET as getAdminTelemetry } from "@/app/api/admin/telemetry/route";
import { GET as getAdminScans } from "@/app/api/admin/scans/route";
import { getAuthenticatedUser } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import {
  ScanDetailDrawer,
  type AdminScanRecord,
} from "@/components/admin/scan-detail-drawer";
import AdminOverviewPage from "@/app/admin/page";
import AdminScansPage from "@/app/admin/scans/page";
import AdminSurveillancePage from "@/app/admin/surveillance/page";

vi.mock("@/components/admin/admin-shell", () => ({
  useAdminSession: () => ({ accessToken: "tok-admin-test" }),
}));

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

vi.mock("@/components/ui/tabs", () => ({
  TabsRoot: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
  supabase: { auth: { getSession: vi.fn(), onAuthStateChange: vi.fn() } },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(),
    profile: {
      findUnique: vi.fn(),
    },
    diagnosticScan: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
  },
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/ui/dialog", () => ({
  DialogRoot: ({ open, children }: any) => (open ? <div>{children}</div> : null),
  DialogBackdrop: () => null,
  DialogPositioner: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  DialogTitle: ({ children, ...p }: any) => <h2 {...p}>{children}</h2>,
  DialogDescription: ({ children, ...p }: any) => <p {...p}>{children}</p>,
  DialogCloseTrigger: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  Portal: ({ children }: any) => <>{children}</>,
  DialogPortal: ({ children }: any) => <>{children}</>,
}));

function renderWithLang(ui: React.ReactElement, lang: "en" | "fil" = "en"): string {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  )
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}

function makeHistoryScan(overrides: Partial<ScanRecord> = {}): ScanRecord {
  return {
    id: "scan-hist-1",
    userId: "user-1",
    imageUrl: "https://example.com/leaf.jpg",
    cropContext: "Tomato",
    predictedCrop: "Tomato",
    predictedCondition: "Early Blight",
    vernacularName: "Early Blight sa Kamatis",
    confidence: 0.91,
    isOod: false,
    cropMismatch: false,
    detectedCrop: null,
    topDiagnoses: [],
    remediation: {
      cultural: "Remove lower infected leaves.",
      organic: "Apply copper spray.",
      chemical: "",
    },
    verifierUsed: false,
    verificationStatus: "local_resolved",
    rejectionReason: null,
    diagnosticRationale: undefined,
    createdAt: "2026-11-30T08:00:00Z",
    advisorySource: "standard",
    standardAdvisory: {
      crop: "Tomato",
      crop_fil: "Kamatis",
      condition: "Early Blight",
      condition_en: "Early Blight",
      condition_fil: "Early Blight sa Kamatis",
      vernacular_name: "Early Blight sa Kamatis",
      scientific_name: "Alternaria solani",
      references: [
        {
          id: "ref-da-ati-1",
          title: "DA-ATI Tomato Disease Guide",
          publisher: "Department of Agriculture",
          year: 2024,
          url: "https://ati.da.gov.ph/tomato-guide",
          kind: "extension",
        },
      ],
      en: {
        title: "Early Blight",
        scientific_name: "Alternaria solani",
        clinical_description: "Concentric dark brown rings on older tomato leaves.",
        symptom_profile: {
          lesion_shape: "Concentric target rings",
        },
        remediation: {
          cultural: ["Prune lower infected leaves."],
          organic: ["Apply copper oxychloride spray."],
          chemical: [],
        },
      },
      fil: {
        title: "Early Blight sa Kamatis",
        scientific_name: "Alternaria solani",
        clinical_description: "May maitim na bilog-bilog na spots sa mga lumang dahon ng kamatis.",
        symptom_profile: {
          lesion_shape: "Bilog-bilog na spots",
        },
        remediation: {
          cultural: ["Alisin ang mga dahong may sakit."],
          organic: ["Mag-spray ng copper-based organic solution."],
          chemical: [],
        },
      },
    },
    ...overrides,
  };
}

describe("Ticket 04: /history Specimen Integrity & /admin Integrity Telemetry", () => {
  describe("Slice 1: /history RecordCard & InspectionDialog for rejected & valid dossiers", () => {
    it("renders typed integrity badge and localized rejection title on HistoryRecordCard in EN and FIL", () => {
      const rejectedScan = makeHistoryScan({
        id: "scan-int-card-1",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        vernacularName: "Hindi Tinanggap ang Larawan",
        confidence: 0.89,
        isOod: true,
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "composite_or_collage",
        advisorySource: "none",
        standardAdvisory: null,
        remediation: {},
      });

      const enCopy = getSpecimenIntegrityCopy("composite_or_collage", "en")!;
      const filCopy = getSpecimenIntegrityCopy("composite_or_collage", "fil")!;

      const enHtml = renderWithLang(
        <HistoryRecordCard
          scan={rejectedScan}
          diagnosticLanguage="en"
          tDiag={(k, d) => d ?? k}
          deletingId={null}
          onInspect={() => {}}
          onDelete={() => {}}
        />,
        "en"
      );

      expect(enHtml).toContain('data-testid="history-integrity-badge"');
      expect(enHtml).toContain(enCopy.badge);
      expect(enHtml).toContain(enCopy.title);
      expect(enHtml).not.toContain("Specimen Integrity Rejected");
      expect(enHtml).not.toContain("On-Device DINOv3");
      expect(enHtml).not.toContain("Cloud Verified");
      expect(enHtml).not.toContain("Solanum lycopersicum");

      const filHtml = renderWithLang(
        <HistoryRecordCard
          scan={rejectedScan}
          diagnosticLanguage="fil"
          tDiag={(k, d) => d ?? k}
          deletingId={null}
          onInspect={() => {}}
          onDelete={() => {}}
        />,
        "fil"
      );

      expect(filHtml).toContain('data-testid="history-integrity-badge"');
      expect(filHtml).toContain(filCopy.badge);
      expect(filHtml).toContain(filCopy.title);
      expect(filHtml).not.toContain("Specimen Integrity Rejected");
      expect(filHtml).not.toContain("Solanum lycopersicum");
    });

    it("surfaces rejection badges with Lucide icons and line-clamp-2 summary for integrity, crop_mismatch, and generic OOD cards on HistoryRecordCard", () => {
      const integrityScan = makeHistoryScan({
        id: "scan-card-int",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        isOod: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "composite_or_collage",
        diagnosticRationale: "Two leaves stitched side by side.",
        advisorySource: "none",
        standardAdvisory: null,
        remediation: {},
      });

      const intHtml = renderWithLang(
        <HistoryRecordCard
          scan={integrityScan}
          diagnosticLanguage="en"
          tDiag={(k, d) => d ?? k}
          deletingId={null}
          onInspect={() => {}}
          onDelete={() => {}}
        />,
        "en"
      );
      expect(intHtml).toContain('data-testid="history-integrity-badge"');
      expect(intHtml).toContain("<svg");
      expect(intHtml).toContain("line-clamp-2");
      expect(intHtml).toContain("Two leaves stitched side by side.");
      expect(intHtml).not.toContain("On-Device DINOv3");
      expect(intHtml).not.toContain("Cloud Verified");
      expect(intHtml).not.toContain("Solanum lycopersicum");

      const mismatchScan = makeHistoryScan({
        id: "scan-card-mismatch",
        cropContext: "Tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Crop Mismatch",
        isOod: true,
        cropMismatch: true,
        detectedCrop: "Okra",
        verificationStatus: "crop_mismatch",
        rejectionReason: null,
        advisorySource: "none",
        standardAdvisory: null,
        remediation: {},
      });

      const mismatchHtml = renderWithLang(
        <HistoryRecordCard
          scan={mismatchScan}
          diagnosticLanguage="en"
          tDiag={(k, d) => d ?? k}
          deletingId={null}
          onInspect={() => {}}
          onDelete={() => {}}
        />,
        "en"
      );
      expect(mismatchHtml).toContain('data-testid="history-mismatch-badge"');
      expect(mismatchHtml).toContain("Crop Mismatch Detected");
      expect(mismatchHtml).toContain("border-accent-gold/50 bg-accent-gold/10 text-ink");
      expect(mismatchHtml).toContain("line-clamp-2");
      expect(mismatchHtml).toContain("Okra");
      expect(mismatchHtml).not.toContain("amber-");
      expect(mismatchHtml).not.toContain("On-Device DINOv3");
      expect(mismatchHtml).not.toContain("Solanum lycopersicum");

      const genericOodScan = makeHistoryScan({
        id: "scan-card-ood",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Unrecognized / Non-Leaf Image",
        isOod: true,
        cropMismatch: false,
        verificationStatus: "cloud_verified",
        rejectionReason: null,
        diagnosticRationale: "Blurry soil background without target leaf.",
        advisorySource: "none",
        standardAdvisory: null,
        remediation: {},
      });

      const oodHtml = renderWithLang(
        <HistoryRecordCard
          scan={genericOodScan}
          diagnosticLanguage="en"
          tDiag={(k, d) => d ?? k}
          deletingId={null}
          onInspect={() => {}}
          onDelete={() => {}}
        />,
        "en"
      );
      expect(oodHtml).toContain('data-testid="history-ood-badge"');
      expect(oodHtml).toContain("Out-of-Distribution");
      expect(oodHtml).toContain("line-clamp-2");
      expect(oodHtml).toContain("Blurry soil background without target leaf.");
      expect(oodHtml).not.toContain("On-Device DINOv3");
      expect(oodHtml).not.toContain("Cloud Verified");
      expect(oodHtml).not.toContain("Solanum lycopersicum");
    });

    it("suppresses Standard advisory / provenance, Symptom Profile, Suggested IPM Actions, Sources, and Diagnostic Summary Card on rejected dossiers while showing rationale in EN and FIL", () => {
      const rejectedScan = makeHistoryScan({
        id: "scan-int-dialog-1",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        confidence: 0.9,
        isOod: true,
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "digitally_edited_or_annotated",
        diagnosticRationale: "Red marker circle drawn around the central lesion.",
        advisorySource: "none",
        standardAdvisory: null,
        remediation: {},
      });

      const enCopy = getSpecimenIntegrityCopy("digitally_edited_or_annotated", "en")!;
      const filCopy = getSpecimenIntegrityCopy("digitally_edited_or_annotated", "fil")!;

      const enHtml = renderWithLang(
        <HistoryInspectionDialog
          scan={rejectedScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[rejectedScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="en"
          tDiag={(_k, d) => d ?? _k}
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "en"
      );

      expect(enHtml).toContain('data-testid="history-dossier-integrity-badge"');
      expect(enHtml).toContain(enCopy.badge);
      expect(enHtml).toContain(enCopy.title);
      expect(enHtml).not.toContain('data-testid="standard-advisory-badge"');
      expect(enHtml).not.toContain("Standard advisory");
      expect(enHtml).not.toContain("Specimen Advisory");
      expect(enHtml).not.toContain("Typical for this disease · Curated reference");
      expect(enHtml).toContain('data-testid="history-rejection-rationale"');
      expect(enHtml).toContain(enCopy.reason);
      expect(enHtml).toContain(enCopy.advice);
      expect(enHtml).toContain("Cloud Verifier Rationale");
      expect(enHtml).toContain("Red marker circle drawn around the central lesion.");
      expect(enHtml).not.toContain("Botanical Physical Symptom Profile");
      expect(enHtml).not.toContain("Suggested IPM Actions");
      expect(enHtml).not.toContain("Diagnostic Summary Card");
      expect(enHtml).not.toContain("Philippine Sources");

      const filHtml = renderWithLang(
        <HistoryInspectionDialog
          scan={rejectedScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[rejectedScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="fil"
          tDiag={(k, d) =>
            k === "history.verifierRationale" ? "Paliwanag ng Cloud Verifier" : (d ?? k)
          }
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "fil"
      );

      expect(filHtml).toContain('data-testid="history-dossier-integrity-badge"');
      expect(filHtml).toContain(filCopy.badge);
      expect(filHtml).toContain(filCopy.title);
      expect(filHtml).toContain(filCopy.reason);
      expect(filHtml).toContain(filCopy.advice);
      expect(filHtml).toContain("Paliwanag ng Cloud Verifier");
      expect(filHtml).not.toContain("Standard advisory");
      expect(filHtml).not.toContain("Suggested IPM Actions");
      expect(filHtml).not.toContain("Diagnostic Summary Card");
    });

    it("keeps Symptom Profile, Suggested IPM Actions, Sources, and Diagnostic Summary Card visible on valid non-OOD dossiers", () => {
      const validScan = makeHistoryScan({ id: "scan-valid-1", isOod: false });

      const html = renderWithLang(
        <HistoryInspectionDialog
          scan={validScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[validScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="en"
          tDiag={(_k, d) => d ?? _k}
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "en"
      );

      expect(html).toContain('data-testid="standard-advisory-badge"');
      expect(html).toContain("Typical for this disease · Curated reference");
      expect(html).toContain("Suggested IPM Actions");
      expect(html).toContain("Diagnostic Summary Card");
      expect(html).toContain("DA-ATI Tomato Disease Guide");
      expect(html).not.toContain('data-testid="history-rejection-rationale"');
    });

    it("pairs HistoryInspectionDialog rejection badges with Lucide icons, uses DESIGN.md accent-gold tokens for mismatch, and renders a 3px rationale stripe", () => {
      const integrityScan = makeHistoryScan({
        id: "scan-dlg-int",
        isOod: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "composite_or_collage",
        diagnosticRationale: "Stitched split-screen photo.",
      });
      const intHtml = renderWithLang(
        <HistoryInspectionDialog
          scan={integrityScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[integrityScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="en"
          tDiag={(_k, d) => d ?? _k}
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "en"
      );
      expect(intHtml).toMatch(/data-testid="history-dossier-integrity-badge"[^>]*>[\s\S]*?<svg/);
      expect(intHtml).toContain("h-[3px]");
      expect(intHtml).not.toContain("amber-");

      const mismatchScan = makeHistoryScan({
        id: "scan-dlg-mismatch",
        cropContext: "Tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Crop Mismatch",
        isOod: true,
        cropMismatch: true,
        detectedCrop: "Eggplant",
        verificationStatus: "crop_mismatch",
        rejectionReason: null,
      });
      const mismatchHtml = renderWithLang(
        <HistoryInspectionDialog
          scan={mismatchScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[mismatchScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="en"
          tDiag={(_k, d) => d ?? _k}
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "en"
      );
      expect(mismatchHtml).toMatch(/data-testid="history-dossier-mismatch-badge"[^>]*>[\s\S]*?<svg/);
      expect(mismatchHtml).toContain("border-accent-gold/50 bg-accent-gold/10 text-ink");
      expect(mismatchHtml).toContain("bg-accent-gold");
      expect(mismatchHtml).toContain("h-[3px]");
      expect(mismatchHtml).not.toContain("amber-");

      const oodScan = makeHistoryScan({
        id: "scan-dlg-ood",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Unrecognized / Non-Leaf Image",
        isOod: true,
        cropMismatch: false,
        verificationStatus: "cloud_verified",
        rejectionReason: null,
      });
      const oodHtml = renderWithLang(
        <HistoryInspectionDialog
          scan={oodScan}
          open={true}
          onOpenChange={() => {}}
          filteredScans={[oodScan]}
          onSelectScan={() => {}}
          diagnosticLanguage="en"
          tDiag={(_k, d) => d ?? _k}
          isZoomed={false}
          onToggleZoom={() => {}}
          onOpenPrescription={() => {}}
        />,
        "en"
      );
      expect(oodHtml).toMatch(/data-testid="history-dossier-ood-badge"[^>]*>[\s\S]*?<svg/);
      expect(oodHtml).toContain("Out-of-Distribution");
      expect(oodHtml).toContain("h-[3px]");
    });
  });

  describe("Slice 2: Admin domain helpers & telemetry CSV export", () => {
    it("classifies integrity-rejected and unrecognized/non-leaf conditions under Guardrail / OOD and excludes them from Outbreak Signals", () => {
      for (const cond of [
        "Specimen Integrity Rejected",
        "Integrity Rejected",
        "Unrecognized / Non-Leaf",
      ]) {
        expect(isNonDiagnosticCondition(cond)).toBe(true);
        expect(classifyConditionTier(cond).label).toBe("Guardrail / OOD");
      }

      const now = new Date("2026-11-30T12:00:00Z");
      const signals = computeOutbreakSignals(
        [
          {
            userId: "u1",
            predictedCrop: "Tomato",
            predictedCondition: "Specimen Integrity Rejected",
            confidence: 0.95,
            isOod: true,
            createdAt: "2026-11-29T10:00:00Z",
          },
          {
            userId: "u2",
            predictedCrop: "Tomato",
            predictedCondition: "Specimen Integrity Rejected",
            confidence: 0.95,
            isOod: false, // Even if isOod were false, condition/status must exclude it
            createdAt: "2026-11-29T11:00:00Z",
          },
          {
            userId: "u3",
            predictedCrop: "Tomato",
            predictedCondition: "Integrity Rejected",
            confidence: 0.95,
            isOod: false,
            createdAt: "2026-11-29T12:00:00Z",
          },
          {
            userId: "u4",
            predictedCrop: "Tomato",
            predictedCondition: "Early Blight",
            confidence: 0.92,
            isOod: false,
            createdAt: "2026-11-29T09:00:00Z",
          },
          {
            userId: "u5",
            predictedCrop: "Tomato",
            predictedCondition: "Early Blight",
            confidence: 0.91,
            isOod: false,
            createdAt: "2026-11-29T09:30:00Z",
          },
          {
            userId: "u6",
            predictedCrop: "Tomato",
            predictedCondition: "Early Blight",
            confidence: 0.9,
            isOod: false,
            createdAt: "2026-11-29T09:45:00Z",
          },
        ],
        { now }
      );

      expect(signals).toHaveLength(1);
      expect(signals[0].condition).toBe("Early Blight");
    });

    it("prioritizes integrity_rejected in getResolutionStageMeta and getVerifierModeValue and formats canonical rejection reasons", () => {
      expect(
        getResolutionStageMeta({
          verificationStatus: "integrity_rejected",
          isOod: true,
          verifierUsed: true,
          rejectionReason: "composite_or_collage",
        })
      ).toEqual({
        key: "integrity_rejected",
        label: "Integrity Rejected",
        tone: "destructive",
      });

      expect(
        getResolutionStageMeta({
          verificationStatus: "ood_rejected",
          isOod: true,
          verifierUsed: true,
        }).key
      ).toBe("ood_rejected");

      expect(
        getVerifierModeValue({
          verificationStatus: "integrity_rejected",
          verifierUsed: true,
          rejectionReason: "multi_species_frame",
        })
      ).toBe("integrity_rejected");

      expect(
        getVerifierModeValue({
          verificationStatus: "cloud_verified",
          verifierUsed: true,
          rejectionReason: "digitally_edited_or_annotated",
        })
      ).toBe("integrity_rejected");

      expect(
        getVerifierModeValue({
          verificationStatus: "cloud_verified",
          verifierUsed: true,
          rejectionReason: null,
        })
      ).toBe("cloud_verified");

      expect(formatRejectionReasonLabel("composite_or_collage")).not.toBe("composite_or_collage");
      expect(formatRejectionReasonLabel("multi_species_frame").length).toBeGreaterThan(3);
      expect(formatRejectionReasonLabel("digitally_edited_or_annotated").length).toBeGreaterThan(3);
      expect(formatRejectionReasonLabel("indirect_or_synthetic_media").length).toBeGreaterThan(3);
      expect(formatRejectionReasonLabel("insufficient_leaf_quality").length).toBeGreaterThan(3);
      expect(formatRejectionReasonLabel(null)).toBe("—");
    });

    it("appends rejection_reason to extended CSV exports while preserving the 7 base columns", () => {
      const baseCsv = formatTelemetryCsv([
        {
          scan_id: "s-1",
          timestamp: "2026-11-30T10:00:00Z",
          crop: "Tomato",
          condition: "Healthy",
          confidence: 0.95,
          verifier_mode: "local_dinov3",
          is_ood: false,
        },
      ]);
      const baseLines = baseCsv.split("\r\n");
      expect(baseLines[0]).toBe(
        "scan_id,timestamp,crop,condition,confidence,verifier_mode,is_ood"
      );

      const extCsv = formatTelemetryCsv([
        {
          scan_id: "s-2",
          timestamp: "2026-11-30T10:05:00Z",
          crop: "Out of Distribution",
          condition: "Specimen Integrity Rejected",
          confidence: 0.91,
          verifier_mode: "integrity_rejected",
          is_ood: true,
          latency_ms: 420,
          review_verdict: "",
          corrected_crop: "",
          corrected_condition: "",
          rejection_reason: "composite_or_collage",
        },
      ]);
      const extLines = extCsv.split("\r\n");
      expect(extLines[0]).toBe(
        "scan_id,timestamp,crop,condition,confidence,verifier_mode,is_ood,latency_ms,review_verdict,corrected_crop,corrected_condition,rejection_reason"
      );
      expect(extLines[1]).toContain(",integrity_rejected,true,420,,,,composite_or_collage");
    });
  });

  describe("Slice 3: /api/admin/telemetry & /api/admin/scans integrity filters", () => {
    it("GET /api/admin/telemetry exposes cascadeBreakdown.integrityRejected, subtracts it from localResolved, excludes integrity rejections in SQL, and excludes rejected scans from outbreakSignals", async () => {
      vi.clearAllMocks();
      vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValue({
        id: "admin-1",
        role: "admin",
        status: "active",
      } as any);

      // 10 total scans: 4 localResolved, 2 cloudVerified, 1 cloudOverridden, 1 cropMismatch, 1 oodRejected, 1 integrityRejected
      vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
        {
          totalUsers: 5,
          totalFarmers: 4,
          totalAdmins: 1,
          suspendedUsers: 0,
          totalScans: 10,
          verifierEscalations: 3, // 2 cloudVerified + 1 cloudOverridden (excludes integrityRejected!)
          cropMismatchCount: 1,
          oodRejectedCount: 1,
          integrityRejectedCount: 1,
          cloudOverriddenCount: 1,
          cloudVerifiedCount: 2,
          verifierDissentCount: 0,
          confirmedReviews: 1,
          disputedReviews: 0,
          unusableReviews: 0,
        },
      ]);

      vi.mocked(prisma.diagnosticScan.groupBy).mockResolvedValueOnce([] as any);
      vi.mocked(prisma.diagnosticScan.findMany)
        .mockResolvedValueOnce([
          {
            id: "s-int-1",
            userId: "f1",
            cropContext: "Tomato",
            predictedCrop: "Out of Distribution",
            predictedCondition: "Specimen Integrity Rejected",
            confidence: 0.95,
            isOod: true,
            cropMismatch: false,
            createdAt: new Date().toISOString(),
            inferenceLatencyMs: 250,
            review: null,
          },
          {
            id: "s-int-2",
            userId: "f2",
            cropContext: "Tomato",
            predictedCrop: "Out of Distribution",
            predictedCondition: "Specimen Integrity Rejected",
            confidence: 0.94,
            isOod: true,
            cropMismatch: false,
            createdAt: new Date().toISOString(),
            inferenceLatencyMs: 260,
            review: null,
          },
          {
            id: "s-int-3",
            userId: "f3",
            cropContext: "Tomato",
            predictedCrop: "Out of Distribution",
            predictedCondition: "Specimen Integrity Rejected",
            confidence: 0.93,
            isOod: true,
            cropMismatch: false,
            createdAt: new Date().toISOString(),
            inferenceLatencyMs: 270,
            review: null,
          },
        ] as any)
        .mockResolvedValueOnce([] as any);

      const res = await getAdminTelemetry(
        new Request("http://localhost:3000/api/admin/telemetry")
      );
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.telemetry.cascadeBreakdown).toEqual({
        localResolved: 4,
        cloudVerified: 2,
        cloudOverridden: 1,
        verifierDissent: 0,
        cropMismatch: 1,
        oodRejected: 1,
        integrityRejected: 1,
      });
      expect(body.telemetry.verifierEscalations).toBe(3);
      expect(body.telemetry.outbreakSignals).toEqual([]);

      // Inspect raw SQL template strings for integrity exclusion clauses
      const queryRawCall = vi.mocked(prisma.$queryRaw).mock.calls[0];
      const sqlText = Array.isArray(queryRawCall[0])
        ? queryRawCall[0].join(" ")
        : String(queryRawCall[0]);
      expect(sqlText).toContain("integrityRejectedCount");
      expect(sqlText).toContain("integrity_rejected");
      expect(sqlText).toContain("cloudVerifiedCount");
    });

    it("GET /api/admin/scans supports outcome=integrity_rejected, excludes integrity rejections from ood/escalated/diseased, and searches rejectionReason", async () => {
      vi.clearAllMocks();
      vi.mocked(getAuthenticatedUser).mockResolvedValue({ id: "admin-1" } as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValue({
        id: "admin-1",
        role: "admin",
        status: "active",
      } as any);
      vi.mocked(prisma.diagnosticScan.count).mockResolvedValue(0);
      vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([]);

      await getAdminScans(
        new Request("http://localhost:3000/api/admin/scans?outcome=integrity_rejected&q=collage")
      );
      const intArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[0][0] as any;
      const intAnd = intArgs.where.AND;
      expect(intAnd).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            OR: expect.arrayContaining([
              { verificationStatus: "integrity_rejected" },
              { rejectionReason: { not: null } },
            ]),
          }),
          expect.objectContaining({
            OR: expect.arrayContaining([
              { rejectionReason: { contains: "collage", mode: "insensitive" } },
            ]),
          }),
        ])
      );

      await getAdminScans(
        new Request("http://localhost:3000/api/admin/scans?outcome=ood")
      );
      const oodArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[1][0] as any;
      expect(oodArgs.where.AND[0]).toMatchObject({
        isOod: true,
        cropMismatch: false,
        rejectionReason: null,
      });

      await getAdminScans(
        new Request("http://localhost:3000/api/admin/scans?outcome=escalated")
      );
      const escArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[2][0] as any;
      expect(escArgs.where.AND[0]).toMatchObject({
        verifierUsed: true,
        rejectionReason: null,
        NOT: { verificationStatus: "integrity_rejected" },
      });

      await getAdminScans(
        new Request("http://localhost:3000/api/admin/scans?outcome=diseased")
      );
      const disArgs = vi.mocked(prisma.diagnosticScan.findMany).mock.calls[3][0] as any;
      expect(disArgs.where.AND[0].predictedCondition.notIn).toContain(
        "Specimen Integrity Rejected"
      );
    });
  });

  describe("Slice 4: Admin UI (ScanDetailDrawer, Overview, Scans, Surveillance)", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    function installMinimalDom() {
      class MiniNode {
        childNodes: MiniNode[] = [];
        parentNode: MiniNode | null = null;
        nodeType: number;
        nodeName: string;
        textContentValue = "";
        style: Record<string, any> = {
          setProperty(k: string, v: string) {
            this[k] = v;
          },
          removeProperty(k: string) {
            delete this[k];
          },
        };
        attributes: Record<string, string> = {};
        listeners: Record<string, Array<(ev: any) => void>> = {};
        className = "";
        type = "";
        protected _value = "";
        disabled = false;
        selected = false;
        multiple = false;

        get value(): string {
          return this._value;
        }
        set value(v: string) {
          this._value = v;
        }
        constructor(nodeType: number, nodeName: string) {
          this.nodeType = nodeType;
          this.nodeName = nodeName;
        }
        get tagName() {
          return this.nodeName;
        }
        get textContent(): string {
          if (this.nodeType === 3) return this.textContentValue;
          return this.childNodes.map((c) => c.textContent).join("");
        }
        set textContent(v: string) {
          const str = v == null ? "" : String(v);
          this.textContentValue = str;
          if (this.nodeType === 1) {
            this.childNodes = [];
            if (str !== "") {
              const tn = new MiniNode(3, "#text");
              tn.textContentValue = str;
              tn.parentNode = this;
              this.childNodes.push(tn);
            }
          }
        }
        get nodeValue() {
          return this.textContentValue;
        }
        set nodeValue(v: string) {
          this.textContentValue = v ?? "";
        }
        get firstChild(): MiniNode | null {
          return this.childNodes[0] || null;
        }
        get nextSibling(): MiniNode | null {
          if (!this.parentNode) return null;
          const idx = this.parentNode.childNodes.indexOf(this);
          return idx >= 0 ? this.parentNode.childNodes[idx + 1] || null : null;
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
          if (k === "value") this.value = String(v);
        }
        removeAttribute(k: string) {
          delete this.attributes[k];
        }
        getAttribute(k: string) {
          return this.attributes[k] ?? null;
        }
        addEventListener(type: string, fn: any) {
          this.listeners[type] = this.listeners[type] || [];
          this.listeners[type].push(fn);
        }
        removeEventListener(type: string, fn: any) {
          if (!this.listeners[type]) return;
          this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
        }
        querySelectorAll(pred: (n: MiniNode) => boolean): MiniNode[] {
          const out: MiniNode[] = [];
          for (const c of this.childNodes) {
            if (pred(c)) out.push(c);
            out.push(...c.querySelectorAll(pred));
          }
          return out;
        }
      }

      class MiniElement extends MiniNode {}
      class MiniHTMLElement extends MiniElement {}
      class MiniHTMLInputElement extends MiniHTMLElement {}
      class MiniHTMLSelectElement extends MiniHTMLElement {
        get options() {
          return this.childNodes.filter((c) => c.nodeName === "OPTION");
        }
        override get value(): string {
          const selectedOpt = this.options.find((o) => o.selected);
          return selectedOpt ? selectedOpt.value : this._value;
        }
        override set value(v: string) {
          this._value = v;
          for (const opt of this.options) {
            opt.selected = opt.value === v;
          }
        }
      }
      class MiniHTMLTextAreaElement extends MiniHTMLElement {}

      const body = new MiniHTMLElement(1, "BODY");
      const docEl = new MiniHTMLElement(1, "HTML");
      docEl.appendChild(body);
      const doc: any = {
        nodeType: 9,
        documentElement: docEl,
        body,
        activeElement: body,
        defaultView: null,
        createElement(tag: string) {
          const upper = tag.toUpperCase();
          if (upper === "INPUT") return new MiniHTMLInputElement(1, upper);
          if (upper === "SELECT") return new MiniHTMLSelectElement(1, upper);
          if (upper === "TEXTAREA") return new MiniHTMLTextAreaElement(1, upper);
          return new MiniHTMLElement(1, upper);
        },
        createElementNS(_ns: string, tag: string) {
          return new MiniElement(1, tag.toUpperCase());
        },
        createTextNode(text: string) {
          const n = new MiniNode(3, "#text");
          n.textContentValue = text;
          return n;
        },
        createComment(text: string) {
          const n = new MiniNode(8, "#comment");
          n.textContentValue = text;
          return n;
        },
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
      const win: any = {
        document: doc,
        location: { search: "" },
        Node: MiniNode,
        Element: MiniElement,
        HTMLElement: MiniHTMLElement,
        HTMLInputElement: MiniHTMLInputElement,
        HTMLSelectElement: MiniHTMLSelectElement,
        HTMLTextAreaElement: MiniHTMLTextAreaElement,
        SVGElement: MiniElement,
        HTMLIFrameElement: class {},
      };
      doc.defaultView = win;
      (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
      (globalThis as any).window = win;
      (globalThis as any).document = doc;
      (globalThis as any).Node = MiniNode;
      (globalThis as any).Element = MiniElement;
      (globalThis as any).HTMLElement = MiniHTMLElement;
      (globalThis as any).HTMLInputElement = MiniHTMLInputElement;
      (globalThis as any).HTMLSelectElement = MiniHTMLSelectElement;
      (globalThis as any).HTMLTextAreaElement = MiniHTMLTextAreaElement;
      (globalThis as any).SVGElement = MiniElement;
      (globalThis as any).HTMLIFrameElement = class {};
      return { doc, body };
    }

    it("renders drawer-rejection-reason with human-readable label and canonical code in ScanDetailDrawer", () => {
      const rejectedScan: AdminScanRecord = {
        id: "scan-drawer-int-1",
        userId: "farmer-1",
        imageUrl: "",
        cropContext: "Tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        confidence: 0.92,
        isOod: true,
        cropMismatch: false,
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "composite_or_collage",
        diagnosticRationale: "Side-by-side okra and tomato collage.",
        topDiagnoses: [],
        createdAt: "2026-11-30T10:00:00Z",
        user: { fullName: "Juan Farmer", email: "juan@qcu.edu.ph" },
        review: null,
      };

      const html = renderWithLang(
        <ScanDetailDrawer
          scan={rejectedScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok-admin"
          onReviewSaved={() => {}}
        />,
        "en"
      );

      expect(html).toContain('data-testid="drawer-rejection-reason"');
      expect(html).toContain(formatRejectionReasonLabel("composite_or_collage"));
      expect(html).toContain("composite_or_collage");
      expect(html).toContain("Integrity Rejected");

      const validScan: AdminScanRecord = {
        ...rejectedScan,
        id: "scan-drawer-ok-1",
        predictedCrop: "Tomato",
        predictedCondition: "Healthy",
        isOod: false,
        verifierUsed: false,
        verificationStatus: "local_resolved",
        rejectionReason: null,
      };

      const validHtml = renderWithLang(
        <ScanDetailDrawer
          scan={validScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok-admin"
          onReviewSaved={() => {}}
        />,
        "en"
      );
      expect(validHtml).not.toContain('data-testid="drawer-rejection-reason"');
    });

    it("surfaces Integrity Rejected in AdminOverviewPage, AdminScansPage filter, and AdminSurveillancePage funnel", async () => {
      const { body, doc } = installMinimalDom();
      const sampleScan: AdminScanRecord = {
        id: "scan-admin-int-1",
        userId: "user-1",
        imageUrl: "",
        cropContext: "Tomato",
        predictedCrop: "Out of Distribution",
        predictedCondition: "Specimen Integrity Rejected",
        confidence: 0.91,
        isOod: true,
        cropMismatch: false,
        verifierUsed: true,
        verificationStatus: "integrity_rejected",
        rejectionReason: "composite_or_collage",
        createdAt: "2026-11-30T10:00:00Z",
        user: { fullName: "Maria", email: "maria@qcu.edu.ph" },
        review: null,
      };

      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) => {
          if (String(url).includes("/api/admin/telemetry")) {
            return {
              ok: true,
              json: async () => ({
                telemetry: {
                  totalScans: 5,
                  totalUsers: 2,
                  totalFarmers: 1,
                  totalAdmins: 1,
                  suspendedUsers: 0,
                  verifierEscalations: 1,
                  verifierEscalationRate: 0.2,
                  outbreakAlerts: 0,
                  outbreakSignals: [],
                  windowDays: 7,
                  minCount: 3,
                  avgLatencyMs: 120,
                  latency: { p50Ms: 120, p95Ms: 140, meanMs: 120, sampleCount: 5 },
                  cascadeBreakdown: {
                    localResolved: 2,
                    cloudVerified: 1,
                    cloudOverridden: 0,
                    verifierDissent: 0,
                    cropMismatch: 0,
                    oodRejected: 0,
                    integrityRejected: 2,
                  },
                  reviewSummary: {
                    totalReviewed: 0,
                    confirmed: 0,
                    disputed: 0,
                    unusable: 0,
                    pendingReview: 5,
                  },
                  cropDistribution: [{ crop: "Tomato", count: 5 }],
                  conditionFrequency: [
                    { condition: "Specimen Integrity Rejected", crop: "Tomato", count: 2 },
                  ],
                  recentScans: [sampleScan],
                },
              }),
            } as any;
          }
          return {
            ok: true,
            json: async () => ({
              scans: [sampleScan],
              pagination: { page: 1, pageSize: 25, totalCount: 1, totalPages: 1 },
            }),
          } as any;
        })
      );

      // 1. AdminOverviewPage
      const overviewEl = doc.createElement("div");
      body.appendChild(overviewEl);
      const overviewRoot = createRoot(overviewEl);
      await act(async () => {
        overviewRoot.render(
          <LanguageProvider initialLanguage="en">
            <AdminOverviewPage />
          </LanguageProvider>
        );
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(overviewEl.textContent).toContain("Integrity Rejected");
      const overviewCountEl = overviewEl.querySelectorAll(
        (n: any) =>
          n.attributes?.["data-testid"] === "overview-integrity-rejected-count"
      );
      expect(overviewCountEl.length).toBe(1);
      expect(overviewCountEl[0].textContent).toBe("2");
      await act(async () => {
        overviewRoot.unmount();
      });

      // 2. AdminScansPage
      const scansEl = doc.createElement("div");
      body.appendChild(scansEl);
      const scansRoot = createRoot(scansEl);
      await act(async () => {
        scansRoot.render(
          <LanguageProvider initialLanguage="en">
            <AdminScansPage />
          </LanguageProvider>
        );
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(scansEl.textContent).toContain("Integrity Rejected");
      const integrityOpt = scansEl.querySelectorAll(
        (n: any) =>
          n.nodeName === "OPTION" &&
          n.attributes?.value === "integrity_rejected"
      );
      expect(integrityOpt.length).toBe(1);
      await act(async () => {
        scansRoot.unmount();
      });

      // 3. AdminSurveillancePage
      const survEl = doc.createElement("div");
      body.appendChild(survEl);
      const survRoot = createRoot(survEl);
      await act(async () => {
        survRoot.render(
          <LanguageProvider initialLanguage="en">
            <AdminSurveillancePage />
          </LanguageProvider>
        );
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(survEl.textContent).toContain("Integrity Rejected");
      const survCountEl = survEl.querySelectorAll(
        (n: any) =>
          n.attributes?.["data-testid"] === "surveillance-integrity-rejected-count"
      );
      expect(survCountEl.length).toBe(1);
      expect(survCountEl[0].textContent).toBe("2");
      await act(async () => {
        survRoot.unmount();
      });
    });
  });
});
