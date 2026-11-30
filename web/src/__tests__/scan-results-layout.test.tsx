import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import ScanPage, { type DiagnosisResult } from "@/app/scan/page";
import { FIELD_DEMO_SAMPLES } from "@/lib/demo-samples";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  },
}));

function renderScanPage(
  props: {
    initialResult?: DiagnosisResult | null;
    initialIsAuthenticated?: boolean;
    initialImagePreview?: string | null;
  } = {},
  lang: "en" | "fil" = "en"
) {
  const html = ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>
      <ScanPage {...props} />
    </LanguageProvider>
  );
  return html.replace(/&#x27;/g, "'");
}

function makeDemoResult(): DiagnosisResult {
  const sample = FIELD_DEMO_SAMPLES[0];
  return {
    crop: sample.crop,
    condition: sample.condition,
    vernacular_name: sample.vernacular_name,
    confidence: sample.confidence,
    is_ood: sample.is_ood,
    remediation: sample.remediation,
    top_diagnoses: sample.top_diagnoses,
    verifier_used: sample.verifier_used,
    verification_status: sample.verification_status,
    diagnostic_rationale: sample.diagnostic_rationale,
    image_url: sample.image_url,
    delta_theta: sample.delta_theta,
    symptoms: sample.symptoms,
    sample_id: sample.id,
    demo_mode: true,
    advisory_source: sample.advisory_source || "specimen",
    specimen_advisory: sample.specimen_advisory ?? null,
    standard_advisory: sample.standard_advisory ?? null,
  };
}

function makeStandardGuestResult(): DiagnosisResult {
  const sample = FIELD_DEMO_SAMPLES[0];
  return {
    crop: sample.crop,
    condition: sample.condition,
    vernacular_name: sample.vernacular_name,
    confidence: sample.confidence,
    is_ood: false,
    remediation: sample.remediation,
    verifier_used: false,
    verification_status: "local_resolved",
    image_url: sample.image_url,
    advisory_source: "standard",
    standard_advisory: sample.standard_advisory ?? null,
    specimen_advisory: null,
    scan_id: null,
  };
}

function makeSignedInSpecimenResult(): DiagnosisResult {
  const sample = FIELD_DEMO_SAMPLES[0];
  return {
    crop: sample.crop,
    condition: sample.condition,
    vernacular_name: sample.vernacular_name,
    confidence: sample.confidence,
    is_ood: false,
    remediation: sample.remediation,
    verifier_used: false,
    verification_status: "local_resolved",
    image_url: sample.image_url,
    advisory_source: "specimen",
    specimen_advisory: sample.specimen_advisory ?? null,
    standard_advisory: sample.standard_advisory ?? null,
    scan_id: "scan-123",
  };
}

describe("Ticket 06: Scan Results Layout Cleanup and Accurate Disclosures", () => {
  describe("Slice 1: Single non-repetitive layout, no mobile sheet, no ML telemetry", () => {
    it("renders plain Demo specimen banner without ArcMargin or Δθ telemetry, removes mobile sheet, jump bar, and footer card, and shows exactly one Scan Another Leaf button", () => {
      const demoResult = makeDemoResult();
      const html = renderScanPage({
        initialResult: demoResult,
        initialIsAuthenticated: false,
        initialImagePreview: demoResult.image_url,
      });

      // Demo banner: plain "Demo specimen" indicator without telemetry/ArcMargin
      expect(html).toContain('data-testid="demo-session-banner"');
      expect(html).toContain("Demo specimen");
      expect(html).not.toContain("Demo Mode &amp; Telemetry Active");
      expect(html).not.toContain("ArcMargin");
      expect(html).not.toContain("Pre-computed neural activations");
      expect(html).not.toContain("arcmargin-telemetry-badge");
      expect(html).not.toContain("Δθ");

      // Removed redundant UI chrome
      expect(html).not.toContain("mobile-bottom-sheet");
      expect(html).not.toContain("open-mobile-sheet-trigger");
      expect(html).not.toContain("workstation-action-bar");
      expect(html).not.toContain("Jump to:");
      expect(html).not.toContain('id="field-guide"');
      expect(html).not.toContain("Field Inspection Completed");

      // Preserved section anchors
      expect(html).toContain('id="foliar-triage"');
      expect(html).toContain('id="ipm-remediation"');

      // Exactly one "Scan Another Leaf" action
      const matches = html.match(/Scan Another Leaf/g) ?? [];
      expect(matches).toHaveLength(1);
    });
  });

  describe("Slice 2: Universal Gemini disclosure (ADR-0036) and honest guest vs signed-in hints", () => {
    it("shows integrity & species verification Gemini disclosure for guests on pre-scan and results views", () => {
      const preScanGuestHtml = renderScanPage({
        initialResult: null,
        initialIsAuthenticated: false,
      });
      expect(preScanGuestHtml).toContain('data-testid="gemini-disclosure"');
      expect(preScanGuestHtml).toContain('data-disclosure-audience="guest"');
      expect(preScanGuestHtml).toContain(
        "Leaf photos are checked by Google Gemini for image integrity and species verification."
      );
      expect(preScanGuestHtml).not.toContain("Specimen Advisory");

      const resultGuestHtml = renderScanPage({
        initialResult: makeStandardGuestResult(),
        initialIsAuthenticated: false,
      });
      expect(resultGuestHtml).toContain('data-testid="gemini-disclosure"');
      expect(resultGuestHtml).toContain('data-disclosure-audience="guest"');
      expect(resultGuestHtml).toContain(
        "Leaf photos are checked by Google Gemini for image integrity and species verification."
      );
    });

    it("shows integrity, verification & Specimen Advisory Gemini disclosure for signed-in users on pre-scan and results views", () => {
      const preScanAuthedHtml = renderScanPage({
        initialResult: null,
        initialIsAuthenticated: true,
      });
      expect(preScanAuthedHtml).toContain('data-testid="gemini-disclosure"');
      expect(preScanAuthedHtml).toContain('data-disclosure-audience="authenticated"');
      expect(preScanAuthedHtml).toContain(
        "Leaf photos are checked by Google Gemini for image integrity, verification, and your Specimen Advisory."
      );

      const resultAuthedHtml = renderScanPage({
        initialResult: makeSignedInSpecimenResult(),
        initialIsAuthenticated: true,
      });
      expect(resultAuthedHtml).toContain('data-testid="gemini-disclosure"');
      expect(resultAuthedHtml).toContain('data-disclosure-audience="authenticated"');
      expect(resultAuthedHtml).toContain(
        "Leaf photos are checked by Google Gemini for image integrity, verification, and your Specimen Advisory."
      );
      expect(resultAuthedHtml).not.toContain('data-testid="guest-signin-hint"');

      const matches = resultAuthedHtml.match(/Scan Another Leaf/g) ?? [];
      expect(matches).toHaveLength(1);
    });

    it("shows plain guest hint copy without Unlock sales pitch for guests and hides it for signed-in users even on standard fallback", () => {
      const guestHtml = renderScanPage({
        initialResult: makeStandardGuestResult(),
        initialIsAuthenticated: false,
      });
      expect(guestHtml).toContain('data-testid="guest-signin-hint"');
      expect(guestHtml).toContain(
        "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf."
      );
      expect(guestHtml).toContain('href="/auth/login"');
      expect(guestHtml).toContain(">Sign in</a>");
      expect(guestHtml).not.toContain("Unlock Leaf-Specific");
      expect(guestHtml).not.toContain("Sign In to Unlock");

      const authedStandardFallbackHtml = renderScanPage({
        initialResult: makeStandardGuestResult(),
        initialIsAuthenticated: true,
      });
      expect(authedStandardFallbackHtml).not.toContain('data-testid="guest-signin-hint"');
    });
  });

  describe("Slice 3: Out-of-distribution and crop-mismatch flows unchanged", () => {
    it("renders OodAlertCard unchanged for generic OOD results without Scan Another Leaf or guest hint", () => {
      const oodResult: DiagnosisResult = {
        crop: "Tomato",
        condition: "Out of Distribution",
        vernacular_name: "Hindi Ma-recognize",
        confidence: 0.31,
        is_ood: true,
        crop_mismatch: false,
        remediation: { cultural: "", organic: "", chemical: "" },
        advisory_source: "none",
      };
      const html = renderScanPage({
        initialResult: oodResult,
        initialIsAuthenticated: false,
      });

      expect(html).toContain("Unrecognized Foliage / Recapture Advised");
      expect(html).toContain("Inspect Recapture Checklist");
      expect(html).toContain("Retake Photo");
      expect(html).not.toContain("Scan Another Leaf");
      expect(html).not.toContain('data-testid="guest-signin-hint"');
    });

    it("renders CropMismatchAlertCard unchanged for crop mismatch results", () => {
      const mismatchResult: DiagnosisResult = {
        crop: "Eggplant",
        condition: "Crop Mismatch",
        vernacular_name: "Hindi Tugmang Crop",
        confidence: 0.91,
        is_ood: true,
        crop_mismatch: true,
        detected_crop: "Tomato",
        verification_status: "crop_mismatch",
        remediation: { cultural: "", organic: "", chemical: "" },
        advisory_source: "none",
      };
      const html = renderScanPage({
        initialResult: mismatchResult,
        initialIsAuthenticated: false,
      });

      expect(html).toContain("Crop Mismatch Detected");
      expect(html).toContain("You selected Eggplant, but this leaf appears to be Tomato.");
      expect(html.replace(/&amp;/g, "&")).toContain("Switch to Tomato & Diagnose");
      expect(html).toContain("Retake Photo");
      expect(html).not.toContain("Scan Another Leaf");
      expect(html).not.toContain('data-testid="guest-signin-hint"');
    });
  });

  describe("Slice 4: ADR-0031 unified single-card intake and telemetry header cleanup", () => {
    it("removes DINOv3 Engine Ready, Inspection Complete, and Foliar Diagnostic Workstation from pre-scan and results headers", () => {
      const preScanHtml = renderScanPage({
        initialResult: null,
        initialIsAuthenticated: false,
      });

      expect(preScanHtml).toContain("QCU Urban Agriculture");
      expect(preScanHtml).not.toContain("Foliar Diagnostic Workstation");
      expect(preScanHtml).not.toContain("DINOv3 Engine Ready");
      expect(preScanHtml).not.toContain("Inspection Complete");
      expect(preScanHtml).not.toContain("STEP 01");
      expect(preScanHtml).not.toContain("STEP 02");
      expect(preScanHtml).not.toContain("Solanum lycopersicum");
      expect(preScanHtml).not.toContain("Solanum melongena");
      expect(preScanHtml).not.toContain("Abelmoschus esculentus");
      expect(preScanHtml).toContain('id="capture-triage"');
      expect(preScanHtml).toContain("grid-cols-3");
      expect(preScanHtml).toContain("Open Camera Viewfinder");
      expect(preScanHtml).toContain("Upload from Gallery");

      const resultHtml = renderScanPage({
        initialResult: makeStandardGuestResult(),
        initialIsAuthenticated: false,
      });
      expect(resultHtml).not.toContain("DINOv3 Engine Ready");
      expect(resultHtml).not.toContain("Inspection Complete");
      expect(resultHtml).not.toContain("Foliar Diagnostic Workstation");
    });

    it("renders compact [1] badges, Philippine Sources, and retrieved excerpts on live Specimen Advisory while omitting badges on legacy Specimen rows", () => {
      const sample = FIELD_DEMO_SAMPLES[0];
      const baseRefId = sample.standard_advisory?.references?.[0]?.id ?? "da-bpi-tomato-2024";
      const liveSpecimenResult = makeSignedInSpecimenResult();
      liveSpecimenResult.specimen_advisory = {
        ...liveSpecimenResult.specimen_advisory!,
        remediation_references: {
          cultural: [[baseRefId]],
          organic: [[baseRefId]],
          chemical: [[baseRefId]],
        },
        retrieved_citations: [
          {
            ref_id: baseRefId,
            excerpt: "Inspect lower leaves early and remove heavily spotted foliage.",
            page_number: 6,
          },
        ],
      };

      const liveHtml = renderScanPage({
        initialResult: liveSpecimenResult,
        initialIsAuthenticated: true,
      });
      expect(liveHtml).toContain("Philippine Sources");
      expect(liveHtml).not.toContain("Pending review");
      expect(liveHtml).toContain(`data-testid="directive-citation-badge-${baseRefId}"`);
      expect(liveHtml).toContain(`data-source-ref-id="${baseRefId}"`);
      expect(liveHtml).toContain(`data-testid="source-excerpt-${baseRefId}"`);
      expect(liveHtml).toContain("Inspect lower leaves early and remove heavily spotted foliage.");
      expect(liveHtml).toContain("p. 6");

      // Legacy Specimen Advisory lacking remediation_references omits per-bullet [1] badges
      const legacySpecimenResult = makeSignedInSpecimenResult();
      const legacyHtml = renderScanPage({
        initialResult: legacySpecimenResult,
        initialIsAuthenticated: true,
      });
      expect(legacyHtml).toContain("Philippine Sources");
      expect(legacyHtml).not.toContain('data-testid="directive-citation-badge-');
    });
  });
});
