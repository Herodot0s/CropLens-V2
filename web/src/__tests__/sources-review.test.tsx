import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { AdvisorySourcesSection } from "@/components/advisory-sources-section";
import ScanPage, { type DiagnosisResult } from "@/app/scan/page";
import { ClassesCatalogClient } from "@/app/classes/_components/ClassesCatalogClient";
import { resolveActiveAdvisory } from "@/lib/advisory";
import { buildStandardAdvisory, getAllDiagnosticClasses } from "@/lib/advisory-server";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/classes",
  useSearchParams: () => new URLSearchParams(),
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

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en"): string {
  const html = ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
  return html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
}

describe("Ticket 02: AdvisorySourcesSection & Tomato Sources End-to-End SSR", () => {
  const earlyBlightAdv = buildStandardAdvisory("Tomato", "Early Blight");
  const earlyBlightRefs = earlyBlightAdv.references ?? [];

  describe("1. AdvisorySourcesSection standalone contract", () => {
    it("is collapsed by default and renders Standard Advisory references with pending review status", () => {
      const html = renderWithLanguage(
        <AdvisorySourcesSection
          references={earlyBlightRefs}
          review={{ reviewedBy: null, reviewedAt: null }}
          provenance="standard"
        />,
        "en"
      );

      expect(html).toContain('data-testid="advisory-sources-section"');
      // Collapsed by default: <details ...> has no open attribute
      expect(html).toMatch(/<details\b(?![^>]*\bopen\b)[^>]*>/);
      expect(html).toContain("Sources & Review");
      expect(html).toContain(`${earlyBlightRefs.length} sources`);
      expect(html).toContain("Pending review");
      expect(html).toContain("Curated reference");
      expect(html).toContain("Curated references");
      expect(html).toContain("Compiled by the CropLens team — pending agronomist review");

      for (const ref of earlyBlightRefs) {
        expect(html).toContain(ref.title);
        expect(html).toContain(ref.publisher);
        expect(html).toContain(String(ref.year));
        expect(html).toContain(`href="${ref.url}"`);
      }
    });

    it("labels Specimen Advisory references as 'Reference basis' with AI-generated provenance note", () => {
      const html = renderWithLanguage(
        <AdvisorySourcesSection
          references={earlyBlightRefs}
          review={{ reviewedBy: null, reviewedAt: null }}
          provenance="specimen"
        />,
        "en"
      );

      expect(html).toContain("Reference basis");
      expect(html).toContain("AI-generated from the curated corpus");
      expect(html).toContain("Tomato Production Guide");
      expect(html).toContain(
        "Inventory and incidence of plant diseases affecting vegetables in selected areas in the Visayas and Mindanao"
      );
      expect(html).toContain("Government Agency");
      expect(html).toContain("PH Peer-Reviewed Journal");
      expect(html).toContain("Compiled by the CropLens team — pending agronomist review");
    });

    it("renders reviewer attribution when reviewedBy and reviewedAt are present", () => {
      const html = renderWithLanguage(
        <AdvisorySourcesSection
          references={earlyBlightRefs}
          review={{ reviewedBy: "Dr. Maria Santos", reviewedAt: "2026-10-15" }}
          provenance="standard"
        />,
        "en"
      );

      expect(html).toContain("Reviewed by Dr. Maria Santos on 2026-10-15");
      expect(html).not.toContain("pending agronomist review");
    });

    it("renders Filipino labels in FIL mode while preserving untranslated reference titles", () => {
      const html = renderWithLanguage(
        <AdvisorySourcesSection
          references={earlyBlightRefs}
          review={{ reviewedBy: null, reviewedAt: null }}
          provenance="specimen"
        />,
        "fil"
      );

      expect(html).toContain("Sources at Review");
      expect(html).toContain("Mga Pinagbatayang Source");
      expect(html).toContain("AI-generated mula sa curated corpus");
      expect(html).toContain("Kinolekta ng CropLens team — naghihintay ng agronomist review");
      expect(html).not.toContain("(Sources)");
      expect(html).not.toContain("(Reference basis)");
      expect(html).not.toMatch(/sanggunian/i);
      // Reference titles stay in original language (ADR-0030) and source kind badges are localized
      expect(html).toContain("Tomato Production Guide");
      expect(html).toContain("List of Registered Agricultural Pesticides (as of September 30, 2026)");
      expect(html).toContain("Ahensya ng Gobyerno");
      expect(html).toContain("Journal sa Pilipinas");
    });

    it("renders always-expanded summary-sources-review and summary-source-item-* when given advisory and variant='static'", () => {
      const resolved = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.91,
          crop: "Tomato",
          condition: "Early Blight",
          standard_advisory: earlyBlightAdv,
        },
        "en"
      );

      const html = renderWithLanguage(
        <AdvisorySourcesSection advisory={resolved} variant="static" />,
        "en"
      );

      expect(html).toContain('data-testid="summary-sources-review"');
      expect(html).not.toContain('data-testid="advisory-sources-section"');
      expect(html).toContain("Sources & Review");
      expect(html).toContain("Curated reference");
      expect(html).toContain("Compiled by the CropLens team — pending agronomist review");

      for (const ref of earlyBlightRefs) {
        expect(html).toContain(`data-testid="summary-source-item-${ref.id}"`);
        expect(html).toContain(ref.title);
      }
    });

    it("renders localized institutional kind badges in EN and FIL and gracefully handles legacy stored tier payloads", () => {
      const mixedRefs = [
        {
          id: "gov-1",
          title: "Gov Doc",
          publisher: "DA-BPI",
          year: 2024,
          url: "https://buplant.da.gov.ph/",
          kind: "government" as const,
        },
        {
          id: "ext-1",
          title: "Ext Doc",
          publisher: "DA-ATI 7",
          year: 2020,
          url: "https://ati2.da.gov.ph/",
          kind: "extension" as const,
        },
        {
          id: "acad-1",
          title: "Acad Doc",
          publisher: "UPLB UKDR",
          year: 2020,
          url: "https://www.ukdr.uplb.edu.ph/",
          kind: "academic" as const,
        },
        {
          id: "jour-1",
          title: "Journal Doc",
          publisher: "VSU - Annals of Tropical Research",
          year: 2017,
          url: "https://atr.vsu.edu.ph/",
          kind: "journal" as const,
        },
        {
          id: "comp-1",
          title: "Compendium Doc",
          publisher: "DA-BAR & UPLB",
          year: 2015,
          url: "https://bar.gov.ph/",
          kind: "compendium" as const,
        },
        {
          id: "legacy-1",
          title: "Legacy Saved Ref",
          publisher: "Legacy Org",
          year: 2022,
          url: "https://example.edu.ph/",
          tier: 2 as const,
          kind: undefined as any,
        },
      ];

      const enHtml = renderWithLanguage(
        <AdvisorySourcesSection
          references={mixedRefs}
          review={{ reviewedBy: null, reviewedAt: null }}
          provenance="standard"
        />,
        "en"
      );
      expect(enHtml).toContain("Government Agency");
      expect(enHtml).toContain("Extension Guide");
      expect(enHtml).toContain("State University");
      expect(enHtml).toContain("PH Peer-Reviewed Journal");
      expect(enHtml).toContain("PH Compendium");
      expect(enHtml).toContain("Philippine Authority");
      expect(enHtml).not.toContain("International Reference");

      const filHtml = renderWithLanguage(
        <AdvisorySourcesSection
          references={mixedRefs}
          review={{ reviewedBy: null, reviewedAt: null }}
          provenance="standard"
        />,
        "fil"
      );
      expect(filHtml).toContain("Ahensya ng Gobyerno");
      expect(filHtml).toContain("Gabay sa Pagsasaka");
      expect(filHtml).toContain("Unibersidad sa Pilipinas");
      expect(filHtml).toContain("Journal sa Pilipinas");
      expect(filHtml).toContain("Kompendyum sa Pilipinas");
      expect(filHtml).toContain("Opisyal na Source sa Pilipinas");
      expect(filHtml).not.toContain("International na Source");
    });
  });

  describe("2. ScanPage integration after #ipm-remediation", () => {
    it("renders AdvisorySourcesSection right after #ipm-remediation for a Tomato Specimen Advisory", () => {
      const specimenResult: DiagnosisResult = {
        crop: "Tomato",
        condition: "Early Blight",
        vernacular_name: "Early Blight sa Kamatis",
        confidence: 0.91,
        is_ood: false,
        remediation: {
          cultural: "Stake tomato vines off the ground.",
          organic: "Apply copper soap.",
          chemical: "Rotate azoxystrobin and mancozeb.",
        },
        advisory_source: "specimen",
        specimen_advisory: {
          foliar_severity_pct: 18,
          disease_stage: "early",
          prioritised_tier: "cultural",
          en: {
            clinical_description: "Concentric target-like spots observed on lower leaves.",
            symptom_profile: earlyBlightAdv.en.symptom_profile,
            lesion_distribution: "Lower older leaves",
            remediation: earlyBlightAdv.en.remediation,
          },
          fil: {
            clinical_description: "Mga target-like spots sa ibabang dahon.",
            symptom_profile: earlyBlightAdv.fil.symptom_profile,
            lesion_distribution: "Ibabang mga dahon",
            remediation: earlyBlightAdv.fil.remediation,
          },
        },
        standard_advisory: earlyBlightAdv,
        scan_id: "scan-tomato-eb",
      };

      const html = renderWithLanguage(
        <ScanPage initialResult={specimenResult} initialIsAuthenticated={true} />,
        "en"
      );

      const remediationIdx = html.indexOf('id="ipm-remediation"');
      const sourcesIdx = html.indexOf('data-testid="advisory-sources-section"');
      expect(remediationIdx).toBeGreaterThan(-1);
      expect(sourcesIdx).toBeGreaterThan(remediationIdx);

      expect(html).toContain("Reference basis");
      expect(html).toContain("AI-generated from the curated corpus");
      expect(html).toContain("Tomato Production Guide");
      expect(html).toContain(
        "Inventory and incidence of plant diseases affecting vegetables in selected areas in the Visayas and Mindanao"
      );
      expect(html).toContain("Government Agency");
      expect(html).toContain("PH Peer-Reviewed Journal");
      expect(html).toContain("Compiled by the CropLens team — pending agronomist review");
    });

    it("renders AdvisorySourcesSection for a guest Standard Advisory Tomato scan", () => {
      const tylcvAdv = buildStandardAdvisory("Tomato", "Yellow Leaf Curl Virus");
      const guestResult: DiagnosisResult = {
        crop: "Tomato",
        condition: "Yellow Leaf Curl Virus",
        vernacular_name: "Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot)",
        confidence: 0.88,
        is_ood: false,
        remediation: {
          cultural: "Install 50-mesh insect-proof netting.",
          organic: "Apply neem-based formulations.",
          chemical: "Apply systemic insecticides.",
        },
        advisory_source: "standard",
        standard_advisory: tylcvAdv,
        specimen_advisory: null,
      };

      const html = renderWithLanguage(
        <ScanPage initialResult={guestResult} initialIsAuthenticated={false} />,
        "en"
      );

      expect(html).toContain('data-testid="advisory-sources-section"');
      expect(html).toContain("Curated reference");
      expect(html).toContain("Curated references");
      expect(html).toContain("DOST-PCAARRD webinar features technologies to increase tomato yield");
    });
  });

  describe("3. Diagnostic Class Catalog modal integration", () => {
    it("renders the same Tomato Advisory References inside the /classes inspection modal", () => {
      const allClasses = getAllDiagnosticClasses();
      const html = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={15} />,
        "en"
      );

      expect(html).toContain('data-testid="class-detail-modal"');
      expect(html).toContain('data-testid="advisory-sources-section"');
      expect(html).toContain("Sources & Review");
      expect(html).toContain("Compiled by the CropLens team — pending agronomist review");

      for (const ref of earlyBlightRefs) {
        expect(html).toContain(ref.title);
        expect(html).toContain(ref.publisher);
        expect(html).toContain(`href="${ref.url}"`);
      }
    });
  });
});
