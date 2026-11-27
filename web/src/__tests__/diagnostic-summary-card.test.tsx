import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { DiagnosisWorkstation, type DiagnosisResultData } from "@/app/scan/_components/DiagnosisWorkstation";
import { PhasedRemediation } from "@/components/phased-remediation";
import { PrescriptionCardDialog } from "@/components/prescription-card-dialog";
import HistoryPage, { type HistoryScanRecord } from "@/app/history/page";
import ScanPage from "@/app/scan/page";
import { fil as filDict } from "@/lib/i18n";
import {
  ALL_DEMO_SAMPLES,
  FIELD_DEMO_SAMPLES,
  TOMATO_BACTERIAL_SAMPLE,
} from "@/lib/demo-samples";
import {
  resolveActiveAdvisory,
  type StandardAdvisory,
  type SpecimenAdvisoryPayload,
} from "@/lib/advisory";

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

function renderWithLang(ui: React.ReactElement, lang: "en" | "fil" = "en"): string {
  const html = ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
  return html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
}

function visibleText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeEarlyBlightStandardAdvisory(reviewedBy: string | null = null, reviewedAt: string | null = null): StandardAdvisory {
  return {
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Early Blight",
    condition_en: "Early Blight",
    condition_fil: "Early Blight sa Kamatis",
    vernacular_name: "Early Blight sa Kamatis",
    scientific_name: "Alternaria solani Sorauer",
    references: [
      {
        id: "uc-ipm-tomato-early-blight",
        title: "Tomato Early Blight — UC IPM Pest Management Guidelines",
        publisher: "University of California Agriculture and Natural Resources",
        year: 2024,
        url: "https://ipm.ucanr.edu/agriculture/tomato/early-blight/",
        tier: 2,
        kind: "extension",
      },
      {
        id: "fpa-registered-pesticides-2026",
        title: "List of Registered Agricultural Pesticides",
        publisher: "Fertilizer and Pesticide Authority (FPA)",
        year: 2026,
        url: "https://fpa.da.gov.ph/NW/index.php/registered-products",
        tier: 1,
        kind: "government",
      },
    ],
    remediation_references: {
      cultural: [["uc-ipm-tomato-early-blight"], ["uc-ipm-tomato-early-blight"]],
      organic: [["uc-ipm-tomato-early-blight"]],
      chemical: [["fpa-registered-pesticides-2026"]],
    },
    symptom_references: {
      spot_diameter: ["uc-ipm-tomato-early-blight"],
      chlorotic_halo: ["uc-ipm-tomato-early-blight"],
      concentric_rings: ["uc-ipm-tomato-early-blight"],
      sporulation: ["uc-ipm-tomato-early-blight"],
      leaf_texture: ["uc-ipm-tomato-early-blight"],
    },
    clinical_references: ["uc-ipm-tomato-early-blight"],
    reviewed_by: reviewedBy,
    reviewed_at: reviewedAt,
    en: {
      title: "Early Blight",
      scientific_name: "Alternaria solani Sorauer",
      clinical_description: "Dark brown necrotic spots with concentric bullseye rings on older lower leaves.",
      symptom_profile: {
        spot_diameter: "4–10 mm circular to irregular necrotic spots",
        chlorotic_halo: "Yellow chlorotic border surrounding lesions",
        concentric_rings: "Concentric target-board rings present",
        sporulation: "Dark velvety spores in humid mornings",
        leaf_texture: "Dry papery brittle necrotic centers",
      },
      remediation: {
        cultural: ["Prune lower affected leaves.", "Water at soil level and mulch beds."],
        organic: ["Apply copper-based organic spray in early morning."],
        chemical: ["Consider FPA-registered mancozeb only if spread continues."],
      },
    },
    fil: {
      title: "Early Blight sa Kamatis",
      scientific_name: "Alternaria solani Sorauer",
      clinical_description: "Maitim-kayumangging batik na may pabilog na guhit sa lumang ibabang dahon.",
      symptom_profile: {
        spot_diameter: "4–10 mm na pabilog o iregular na batik",
        chlorotic_halo: "Dilaw na gilid sa paligid ng batik",
        concentric_rings: "May pabilog na target rings",
        sporulation: "Maitim na amag kapag humid",
        leaf_texture: "Tuyot at malutong na gitna ng batik",
      },
      remediation: {
        cultural: ["Alisin ang apektadong ibabang dahon.", "Sa puno magdilig at maglagay ng mulch."],
        organic: ["Mag-spray ng organic copper sa umaga."],
        chemical: ["Gumamit lang ng FPA-registered mancozeb kung patuloy ang pagkalat."],
      },
    },
  };
}

function makeEarlyBlightSpecimenAdvisory(): SpecimenAdvisoryPayload {
  return {
    foliar_severity_pct: 22.4,
    disease_stage: "early",
    prioritised_tier: "cultural",
    en: {
      clinical_description: "Early concentric lesions observed on lower leaf margin.",
      symptom_profile: {
        spot_diameter: "5–8 mm circular lesions",
        chlorotic_halo: "Faint yellow margin around two spots",
        concentric_rings: "Absent",
        sporulation: "Absent",
        leaf_texture: "Slightly brittle necrotic center",
      },
      lesion_distribution: "Lower older leaves",
      remediation: {
        cultural: ["Remove affected lower leaves cleanly."],
        organic: ["Apply copper soap spray in cool morning hours."],
        chemical: ["Consult municipal agriculturist before applying protectant fungicide."],
      },
    },
    fil: {
      clinical_description: "Maagang pabilog na batik sa gilid ng ibabang dahon.",
      symptom_profile: {
        spot_diameter: "5–8 mm na pabilog na batik",
        chlorotic_halo: "Bahagyang dilaw na gilid",
        concentric_rings: "Wala",
        sporulation: "Wala",
        leaf_texture: "Bahagyang malutong ang gitna",
      },
      lesion_distribution: "Mga lumang dahon sa ibaba",
      remediation: {
        cultural: ["Maingat na alisin ang apektadong ibabang dahon."],
        organic: ["Mag-spray ng copper soap sa malamig na oras sa umaga."],
        chemical: ["Magtanong muna sa municipal agriculturist bago mag-fungicide."],
      },
    },
  };
}

describe("Ticket 07: Diagnostic Summary Card and History Consistency", () => {
  describe("Slice 1: Honest Summary Card rename, confidence bands, provenance, and disclaimer", () => {
    it("renders Diagnostic Summary Card without Prescription, Confirmed, 14-day validity, or 5ml/L copy in EN and FIL", () => {
      const html = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1001"
          timestamp="2026-11-16T08:00:00Z"
          crop="Tomato"
          condition="Early Blight"
          candidates={[
            {
              crop: "Tomato",
              condition: "Early Blight",
              vernacular_name: "Early Blight sa Kamatis",
              confidence: 0.92,
            },
          ]}
          verifierUsed={true}
          advisorySource="specimen"
          specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
          standardAdvisory={makeEarlyBlightStandardAdvisory()}
        />,
        "en"
      );

      expect(html).toContain('data-testid="prescription-dialog-content"');
      expect(html).toContain("Diagnostic Summary Card");
      expect(html).toContain("Print / Save PDF Summary");
      expect(html).toContain("Most Likely Condition");
      expect(html).toContain("Primary Diagnosis");
      expect(html).toContain("High Confidence");
      expect(html).toContain("Clear match with reference profile.");
      expect(html).toContain("92.0%");
      expect(html).toContain("Seen on your leaf · AI estimate");
      expect(html).toContain("~22% of leaf blade (visual estimate)");
      expect(html).toContain("CropLens is decision support, not a guaranteed diagnosis or cure.");

      const text = visibleText(html);
      expect(text).not.toMatch(/prescription/i);
      expect(text).not.toMatch(/confirmed/i);
      expect(text).not.toContain("confirm this diagnosis");
      expect(text).not.toContain("14 field days");
      expect(text).not.toContain("5ml/L");
      expect(text).not.toContain("Authoritative");

      const filHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1001"
          timestamp="2026-11-16T08:00:00Z"
          crop="Tomato"
          condition="Early Blight"
          candidates={[
            {
              crop: "Tomato",
              condition: "Early Blight",
              vernacular_name: "Early Blight sa Kamatis",
              confidence: 0.92,
            },
          ]}
          verifierUsed={true}
          advisorySource="specimen"
          specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
          standardAdvisory={makeEarlyBlightStandardAdvisory()}
        />,
        "fil"
      );

      expect(filHtml).toContain("Diagnostic Summary Card ng CropLens");
      expect(filHtml).toContain("I-print / I-save as PDF");
      expect(filHtml).toContain("Posibleng Resulta");
      expect(filHtml).toContain("Pangunahing Diagnosis");
      expect(filHtml).toContain("Mataas ang Confidence");
      expect(filHtml).toContain("Nakita sa dahon mo · AI estimate");
      expect(filHtml).toContain("~22% ng dahon (visual estimate)");
      expect(filHtml).toContain("Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.");
      expect(filHtml).toContain("Sample ng Dahon");
      expect(filHtml).toContain("Pirma ng Agronomist / Field Inspector");
      expect(filHtml).toContain("Petsa at Selyo");
      expect(filHtml).toContain("Pinagmulan ng Guide");
      expect(filHtml).toContain("Detalye ng Kondisyon");
      expect(filHtml).toContain("Isara");

      const filText = visibleText(filHtml);
      expect(filText).not.toMatch(/prescription/i);
      expect(filText).not.toMatch(/confirmed/i);
      expect(filText).not.toMatch(/gamutan/i);
      expect(filText).not.toContain("Leaf Specimen");
      expect(filText).not.toContain("Tagalog:");
      expect(filText).not.toMatch(/\bLagda\b/i);
      // "lunas" appears strictly inside the two explicit non-guarantee disclaimer lines only
      const filLunasMatches = filText.match(/\blunas\b/gi) ?? [];
      expect(filLunasMatches.length).toBeGreaterThanOrEqual(1);
      expect(
        filText.replace(/hindi garantisadong diagnosis o lunas/gi, "")
      ).not.toMatch(/\blunas\b/i);
    });
  });

  describe("Slice 2: Symptom profile, read-only IPM with chemical withholding, and print-visible Sources & Review", () => {
    it("collapses absent symptom traits into 'Not present:' and renders read-only numbered IPM actions with escalation note and Specimen prioritisedTier", () => {
      const html = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1002"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.91}
          advisorySource="specimen"
          specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
          standardAdvisory={makeEarlyBlightStandardAdvisory()}
        />,
        "en"
      );

      // Collapsed absent symptom traits from resolveActiveAdvisory
      expect(html).toContain('data-testid="symptom-absent-traits"');
      expect(visibleText(html)).toContain("Not present: Concentric Rings, Sporulation");
      expect(html).toContain("Spot Diameter");
      expect(html).toContain("5–8 mm circular lesions");

      // Read-only numbered IPM steps without checkboxes or hard-coded fallbacks
      expect(html).toContain("Suggested IPM Actions");
      expect(html).toContain("Step 1 · Cultural");
      expect(html).toContain("Step 2 · Organic");
      expect(html).toContain("Step 3 · Chemical (last resort)");
      expect(html).toContain("<ol");
      expect(html).toContain("Remove affected lower leaves cleanly.");
      expect(html).toContain("Check FPA Registration • Last Resort");
      expect(html).toContain("Personal Protective Equipment (PPE)");
      expect(html).toContain(
        "Confirm with your municipal agriculturist or DA Regional Field Office and check the product's FPA registration before use."
      );
      expect(html).toContain('data-testid="prioritised-tier-badge"');
      expect(html).not.toContain('type="checkbox"');
      expect(html).not.toContain("<input");
      expect(html).not.toContain("5ml/L");
      expect(html).not.toContain("FPA Registered • Restricted Last Resort");
    });

    it("withholds Chemical tier on Low Confidence and omits prioritisedTier for Standard Advisory", () => {
      const std = makeEarlyBlightStandardAdvisory();
      const html = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1003"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.41}
          advisorySource="standard"
          specimenAdvisory={null}
          standardAdvisory={std}
        />,
        "en"
      );

      expect(html).toContain("Low Confidence");
      expect(html).toContain("41.0%");
      expect(html).toContain("Typical for this disease · Curated reference");
      expect(html).toContain('data-phase="cultural"');
      expect(html).toContain('data-phase="organic"');
      expect(html).not.toContain('data-phase="chemical"');
      expect(html).not.toContain("Consider FPA-registered mancozeb");
      expect(html).not.toContain("Check FPA Registration");
      expect(html).not.toContain('data-testid="prioritised-tier-badge"');
      expect(html).toContain('data-testid="chemical-withheld-notice"');
      expect(html).toContain('data-reason="low_confidence"');
    });

    it("withholds Chemical tier and shows healthy monitoring banner for Healthy class", () => {
      const healthyStandard: StandardAdvisory = {
        crop: "Tomato",
        crop_fil: "Kamatis",
        condition: "Healthy",
        condition_en: "Healthy",
        condition_fil: "Healthy na Dahon (Walang Sakit)",
        vernacular_name: "Healthy na Dahon",
        scientific_name: "Solanum lycopersicum L.",
        references: [
          {
            id: "ati-healthy-tomato",
            title: "Tomato Production Guide",
            publisher: "Agricultural Training Institute (ATI)",
            year: 2023,
            url: "https://ati.da.gov.ph/ati-main/content/tomato-production",
            tier: 1,
            kind: "government",
          },
        ],
        reviewed_by: null,
        reviewed_at: null,
        en: {
          title: "Fresh Healthy Leaf",
          scientific_name: "Solanum lycopersicum L.",
          clinical_description: "Uniform green lamina free of necrotic spots or pest colonies.",
          symptom_profile: {
            spot_diameter: "Absent",
            chlorotic_halo: "Absent",
            concentric_rings: "Absent",
            sporulation: "Absent",
            leaf_texture: "Smooth, turgid, uniformly green lamina",
          },
          remediation: {
            cultural: ["Maintain balanced watering and clean beds."],
            organic: ["Apply compost mulch around root zone."],
            chemical: ["No chemical intervention needed."],
          },
        },
        fil: {
          title: "Healthy na Dahon",
          scientific_name: "Solanum lycopersicum L.",
          clinical_description: "Pantay na berde at walang sakit na dahon.",
          symptom_profile: {
            spot_diameter: "Wala",
            chlorotic_halo: "Wala",
            concentric_rings: "Wala",
            sporulation: "Wala",
            leaf_texture: "Makinis at masiglang dahon",
          },
          remediation: {
            cultural: ["Panatilihin ang tamang pagdidilig at malinis na taniman."],
            organic: ["Maglagay ng compost mulch sa paligid ng puno."],
            chemical: ["Hindi kailangan ng kemikal."],
          },
        },
      };

      const html = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1004"
          crop="Tomato"
          condition="Healthy"
          confidence={0.96}
          advisorySource="standard"
          standardAdvisory={healthyStandard}
        />,
        "en"
      );

      expect(html).toContain("No disease detected — keep routine monitoring");
      expect(html).not.toContain('data-phase="chemical"');
      expect(html).not.toContain("No chemical intervention needed.");
      expect(html).toContain('data-testid="chemical-withheld-notice"');
      expect(html).toContain('data-reason="healthy"');
    });

    it("includes print-visible Philippine Sources block with references, honest attribution, retrieved excerpts, and live provenance note in EN and FIL", () => {
      const liveSpecimen = makeEarlyBlightSpecimenAdvisory();
      liveSpecimen.remediation_references = {
        cultural: [["fpa-registered-pesticides-2026"]],
        organic: [["uc-ipm-tomato-early-blight"]],
        chemical: [["fpa-registered-pesticides-2026"]],
      };
      liveSpecimen.retrieved_citations = [
        {
          ref_id: "fpa-registered-pesticides-2026",
          excerpt: "Confirm active ingredient registration on the current FPA list.",
          page_number: 3,
        },
      ];

      const specimenHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1005"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.91}
          advisorySource="specimen"
          specimenAdvisory={liveSpecimen}
          standardAdvisory={makeEarlyBlightStandardAdvisory(null, null)}
        />,
        "en"
      );

      expect(specimenHtml).toContain('data-testid="summary-sources-review"');
      expect(specimenHtml).not.toMatch(/class="[^"]*no-print[^"]*"[^>]*data-testid="summary-sources-review"/);
      expect(specimenHtml).toContain("Philippine Sources");
      expect(specimenHtml).not.toContain("Sources & Review");
      expect(specimenHtml).not.toContain("Pending review");
      expect(specimenHtml).not.toContain("pending agronomist review");
      expect(specimenHtml).toContain("Reference basis");
      expect(specimenHtml).toContain("Grounded in live Philippine agricultural documents");
      expect(specimenHtml).toContain('data-testid="sources-attribution-note"');
      expect(specimenHtml).toContain(
        "Grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications."
      );
      expect(specimenHtml).toContain('data-testid="source-excerpt-fpa-registered-pesticides-2026"');
      expect(specimenHtml).toContain("Confirm active ingredient registration on the current FPA list.");
      expect(specimenHtml).toContain("p. 3");
      expect(specimenHtml).toContain('data-testid="directive-citation-badge-fpa-registered-pesticides-2026"');
      expect(specimenHtml).toContain("Tomato Early Blight — UC IPM Pest Management Guidelines");
      expect(specimenHtml).toContain("University of California Agriculture and Natural Resources");
      expect(specimenHtml).toContain("2024");
      expect(specimenHtml).toContain('href="https://ipm.ucanr.edu/agriculture/tomato/early-blight/"');
      expect(specimenHtml).toContain("List of Registered Agricultural Pesticides");

      const reviewedStandardHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1006"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.85}
          advisorySource="standard"
          standardAdvisory={makeEarlyBlightStandardAdvisory("Dr. Elena Cruz", "2026-10-20")}
        />,
        "en"
      );

      expect(reviewedStandardHtml).toContain("Curated references");
      expect(reviewedStandardHtml).toContain("Curated reference");
      expect(reviewedStandardHtml).not.toContain("Reviewed by Dr. Elena Cruz");
      expect(reviewedStandardHtml).not.toContain("pending agronomist review");
      expect(reviewedStandardHtml).toContain(
        "Grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications."
      );

      const filSpecimenHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1007"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.91}
          advisorySource="specimen"
          specimenAdvisory={liveSpecimen}
          standardAdvisory={makeEarlyBlightStandardAdvisory(null, null)}
        />,
        "fil"
      );

      expect(filSpecimenHtml).toContain("Mga Sanggunian");
      expect(filSpecimenHtml).not.toContain("Sources at Review");
      expect(filSpecimenHtml).toContain("Mga Pinagbatayang Source");
      expect(filSpecimenHtml).toContain("Base sa mga opisyal na dokumentong pang-agrikultura ng Pilipinas");
      expect(filSpecimenHtml).toContain("pahina 3");
      expect(filSpecimenHtml).toContain(
        "Base sa mga opisyal na gabay ng DA, FPA, DOST-PCAARRD, at mga state university sa Pilipinas."
      );
      expect(filSpecimenHtml).not.toContain("agronomist review");
      expect(filSpecimenHtml).toContain("Tomato Early Blight — UC IPM Pest Management Guidelines");
    });

    it("renders per-directive, per-trait, and clinical citation chips inside PrescriptionCardDialog for both Standard and Specimen advisories", () => {
      const richStandard: StandardAdvisory = {
        ...makeEarlyBlightStandardAdvisory(),
        references: [
          {
            id: "fpa-registered-pesticides-2026",
            title: "List of Registered Agricultural Pesticides (as of September 30, 2026)",
            publisher: "Fertilizer and Pesticide Authority (FPA)",
            year: 2026,
            url: "https://fpa.da.gov.ph/resources/reports/registered-products/",
            tier: 1,
            kind: "government",
          },
          {
            id: "da-bpi-tomato-2024",
            title: "Tomato Production Guide",
            publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
            year: 2024,
            url: "https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf",
            tier: 1,
            kind: "government",
          },
          {
            id: "ncsu-tomato-early-blight",
            title: "Early Blight of Tomato",
            publisher: "NC State Extension",
            year: 2025,
            url: "https://content.ces.ncsu.edu/early-blight-of-tomato",
            tier: 2,
            kind: "extension",
          },
          {
            id: "psu-tomato-diseases",
            title: "Tomato Diseases and Disorders in the Home Garden",
            publisher: "Penn State Extension",
            year: 2025,
            url: "https://extension.psu.edu/tomato-diseases-and-disorders-in-the-home-garden",
            tier: 2,
            kind: "extension",
          },
        ],
        clinical_references: ["ncsu-tomato-early-blight", "da-bpi-tomato-2024"],
        symptom_references: {
          spot_diameter: ["ncsu-tomato-early-blight"],
          chlorotic_halo: ["psu-tomato-diseases"],
          concentric_rings: ["ncsu-tomato-early-blight", "psu-tomato-diseases"],
          sporulation: ["psu-tomato-diseases"],
          leaf_texture: ["da-bpi-tomato-2024"],
        },
        remediation_references: {
          cultural: [["da-bpi-tomato-2024"], ["ncsu-tomato-early-blight"]],
          organic: [["psu-tomato-diseases"]],
          chemical: [["fpa-registered-pesticides-2026", "da-bpi-tomato-2024"]],
        },
      };

      const standardHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1008"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.9}
          advisorySource="standard"
          specimenAdvisory={null}
          standardAdvisory={richStandard}
        />,
        "en"
      );

      const stdClinicalStart = standardHtml.indexOf("Clinical Description");
      const stdMatrixStart = standardHtml.indexOf('data-testid="symptom-contrast-matrix"');
      const stdRemediationStart = standardHtml.indexOf('data-testid="phased-remediation"');
      const stdSourcesStart = standardHtml.indexOf('data-testid="summary-sources-review"');

      expect(stdClinicalStart).toBeGreaterThan(-1);
      expect(stdMatrixStart).toBeGreaterThan(stdClinicalStart);
      expect(stdRemediationStart).toBeGreaterThan(stdMatrixStart);
      expect(stdSourcesStart).toBeGreaterThan(stdRemediationStart);

      const stdClinicalBlock = standardHtml.slice(stdClinicalStart, stdMatrixStart);
      expect(stdClinicalBlock).toContain('data-testid="citation-chip-ncsu-tomato-early-blight"');
      expect(stdClinicalBlock).toContain("[3 · NC State Extension 2025]");
      expect(stdClinicalBlock).toContain('data-testid="citation-chip-da-bpi-tomato-2024"');
      expect(stdClinicalBlock).toContain("[2 · DA-BPI 2024]");
      expect(stdClinicalBlock).not.toContain('data-testid="citation-chip-fpa-registered-pesticides-2026"');

      const stdMatrixBlock = standardHtml.slice(stdMatrixStart, stdRemediationStart);
      expect(stdMatrixBlock).not.toContain('data-testid="citation-chip-list"');
      expect(stdMatrixBlock).not.toContain("citation-chip-");

      const stdRemediationBlock = standardHtml.slice(stdRemediationStart, stdSourcesStart);
      expect(stdRemediationBlock).toContain("Prune lower affected leaves.");
      expect(stdRemediationBlock).toContain("Water at soil level and mulch beds.");
      expect(stdRemediationBlock).not.toContain('data-testid="citation-chip-list"');
      expect(stdRemediationBlock).not.toContain("citation-chip-");
      expect(stdRemediationBlock).not.toContain("[1 · FPA 2026]");

      const stdSourcesBlock = standardHtml.slice(stdSourcesStart);
      expect(stdSourcesBlock).toContain("Tomato Production Guide");
      expect(stdSourcesBlock).toContain("Early Blight of Tomato");
      expect(stdSourcesBlock).toContain("List of Registered Agricultural Pesticides");

      const specimenHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={vi.fn()}
          scanId="QCU-SCAN-2026-1009"
          crop="Tomato"
          condition="Early Blight"
          confidence={0.92}
          advisorySource="specimen"
          specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
          standardAdvisory={richStandard}
        />,
        "en"
      );

      const spClinicalStart = specimenHtml.indexOf("Clinical Description");
      const spMatrixStart = specimenHtml.indexOf('data-testid="symptom-contrast-matrix"');
      const spRemediationStart = specimenHtml.indexOf('data-testid="phased-remediation"');
      const spSourcesStart = specimenHtml.indexOf('data-testid="summary-sources-review"');

      const spClinicalBlock = specimenHtml.slice(spClinicalStart, spMatrixStart);
      expect(spClinicalBlock).toContain('data-testid="citation-chip-ncsu-tomato-early-blight"');
      expect(spClinicalBlock).toContain('data-testid="citation-chip-da-bpi-tomato-2024"');

      const spMatrixBlock = specimenHtml.slice(spMatrixStart, spRemediationStart);
      expect(spMatrixBlock).not.toContain('data-testid="citation-chip-list"');
      expect(spMatrixBlock).not.toContain("citation-chip-");

      const spRemediationBlock = specimenHtml.slice(spRemediationStart, spSourcesStart);
      expect(spRemediationBlock).toContain("Remove affected lower leaves cleanly.");
      expect(spRemediationBlock).not.toContain('data-testid="citation-chip-list"');
      expect(spRemediationBlock).not.toContain("citation-chip-");
    });
  });

  describe("Slice 3: History page cards and inspection modal consistency", () => {
    function makeHistoryScan(overrides: Partial<HistoryScanRecord> = {}): HistoryScanRecord {
      return {
        id: "scan-hist-1",
        userId: "user-1",
        imageUrl: "https://example.com/leaf.jpg",
        cropContext: "Tomato",
        predictedCrop: "Tomato",
        predictedCondition: "Early Blight",
        vernacularName: "Early Blight sa Kamatis",
        confidence: 0.92,
        isOod: false,
        topDiagnoses: [
          {
            crop: "Tomato",
            condition: "Early Blight",
            vernacular_name: "Early Blight sa Kamatis",
            confidence: 0.92,
          },
        ],
        remediation: {
          cultural: "Remove affected lower leaves cleanly.",
          organic: "Apply copper soap spray.",
          chemical: "Consult municipal agriculturist.",
        },
        verifierUsed: false,
        verificationStatus: "local_resolved",
        createdAt: "2026-11-16T08:00:00Z",
        advisorySource: "specimen",
        specimenAdvisory: makeEarlyBlightSpecimenAdvisory(),
        standardAdvisory: makeEarlyBlightStandardAdvisory(),
        ...overrides,
      };
    }

    it("renders confidence bands on history cards and consistent honest framing, severity, collapsed traits, IPM, sources, and Diagnostic Summary Card button in modal", () => {
      const specimenScan = makeHistoryScan({ id: "scan-hist-high", confidence: 0.92 });
      const lowConfStandardScan = makeHistoryScan({
        id: "scan-hist-low",
        confidence: 0.41,
        advisorySource: "standard",
        specimenAdvisory: null,
      });

      const html = renderWithLang(
        <HistoryPage
          initialScans={[specimenScan, lowConfStandardScan]}
          initialModalScan={specimenScan}
        />,
        "en"
      );

      expect(html).toContain("High Confidence");
      expect(html).toContain("92.0%");
      expect(html).toContain("Low Confidence");
      expect(html).toContain("41.0%");
      expect(html).not.toContain("differential candidates");

      // Inspection modal honest framing & provenance
      expect(html).toContain("Most Likely Condition");
      expect(html).toContain("Primary Diagnosis");
      expect(html).toContain("Seen on your leaf · AI estimate");
      expect(html).toContain("~22% of leaf blade (visual estimate)");
      expect(html).toContain('data-testid="symptom-absent-traits"');
      expect(visibleText(html)).toContain("Not present: Concentric Rings, Sporulation");

      // Suggested IPM Actions & Philippine Sources inside modal
      expect(html).toContain("Suggested IPM Actions");
      expect(html).not.toContain("Phased IPM Remediation Protocol");
      expect(html).not.toContain('type="checkbox"');
      expect(html).toContain('data-testid="advisory-sources-section"');
      expect(html).toContain("Philippine Sources");
      expect(html).not.toContain("Pending review");
      expect(html).toContain("Tomato Early Blight — UC IPM Pest Management Guidelines");
      expect(html).toContain(
        "Grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications."
      );
      // Legacy specimen without remediation_references omits per-bullet [1] badges
      expect(html).not.toContain('data-testid="directive-citation-badge-');

      // Summary card trigger renamed from Print / Save PDF Prescription
      expect(html).toContain("Diagnostic Summary Card");
      expect(html).not.toContain("Print / Save PDF Prescription");
      expect(visibleText(html)).not.toMatch(/confirmed/i);
    });

    it("withholds Chemical tier for low-confidence standard scans in history modal and guards null foliar severity", () => {
      const lowConfStandardScan = makeHistoryScan({
        id: "scan-hist-low-std",
        confidence: 0.41,
        advisorySource: "standard",
        specimenAdvisory: null,
      });

      const lowHtml = renderWithLang(
        <HistoryPage
          initialScans={[lowConfStandardScan]}
          initialModalScan={lowConfStandardScan}
        />,
        "en"
      );

      expect(lowHtml).toContain("Low Confidence");
      expect(lowHtml).toContain("Typical for this disease · Curated reference");
      expect(lowHtml).not.toContain('data-phase="chemical"');
      expect(lowHtml).toContain('data-testid="chemical-withheld-notice"');
      expect(lowHtml).toContain('data-reason="low_confidence"');
      expect(lowHtml).toContain('data-testid="advisory-sources-section"');

      // Null foliar_severity_pct specimen edge case
      const nullSeveritySpecimen = makeEarlyBlightSpecimenAdvisory();
      (nullSeveritySpecimen as any).foliar_severity_pct = null;
      const nullSevScan = makeHistoryScan({
        id: "scan-hist-null-sev",
        specimenAdvisory: nullSeveritySpecimen,
      });

      const nullSevHtml = renderWithLang(
        <HistoryPage
          initialScans={[nullSevScan]}
          initialModalScan={nullSevScan}
        />,
        "en"
      );
      expect(nullSevHtml).not.toContain("NaN");
      expect(nullSevHtml).toContain("N/A");
    });

    it("renders Filipino diagnostic framing in History modal when diagnostic language is FIL", () => {
      const specimenScan = makeHistoryScan({ id: "scan-hist-fil", confidence: 0.92 });
      const filHtml = renderWithLang(
        <HistoryPage
          initialScans={[specimenScan]}
          initialModalScan={specimenScan}
        />,
        "fil"
      );

      expect(filHtml).toContain("Posibleng Resulta");
      expect(filHtml).toContain("Pangunahing Diagnosis");
      expect(filHtml).toContain("Mataas ang Confidence");
      expect(filHtml).toContain("Nakita sa dahon mo · AI estimate");
      expect(filHtml).toContain("~22% ng dahon (visual estimate)");
      expect(filHtml).toContain("Mga Pwedeng Gawin");
      expect(filHtml).toContain("Mga Sanggunian");
      expect(filHtml).not.toContain("Sources at Review");
    });

    it("passes crop to getScientificName and getVernacularTitle in PrescriptionCardDialog and HistoryPage for (crop, condition) disambiguation", () => {
      const rxHtml = renderWithLang(
        <PrescriptionCardDialog
          open={true}
          onOpenChange={() => {}}
          crop="Okra"
          condition="Cercospora Leaf Spot"
          confidence={0.91}
          remediation={{
            cultural: "Remove severely infected Okra leaves.",
            organic: "Apply copper soap.",
            chemical: "None",
          }}
        />,
        "fil"
      );
      expect(rxHtml).toContain("Cercospora abelmoschi / Cercospora malayensis");
      expect(rxHtml).toContain("Cercospora Leaf Spot sa Okra");
      expect(rxHtml).not.toContain("(Itim na Patse)");
      expect(rxHtml).not.toContain("Cercospora melongenae Welles");
      expect(rxHtml).not.toContain("sa Talong");

      const okraScan = makeHistoryScan({
        id: "scan-okra-cercospora",
        cropContext: "Okra",
        predictedCrop: "Okra",
        predictedCondition: "Cercospora Leaf Spot",
        vernacularName: "",
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });
      const historyHtml = renderWithLang(
        <HistoryPage initialScans={[okraScan]} initialModalScan={okraScan} />,
        "fil"
      );
      expect(historyHtml).toContain("Cercospora abelmoschi / Cercospora malayensis");
      expect(historyHtml).toContain("Cercospora Leaf Spot sa Okra");
      expect(historyHtml).not.toContain("(Itim na Patse)");
      expect(historyHtml).not.toContain("Cercospora melongenae Welles");
      expect(historyHtml).not.toContain("sa Talong");
    });

    it("renders clean PhasedRemediation directives without inline citation chips when given a resolved history scan record", () => {
      const standardScan = makeHistoryScan({
        id: "scan-hist-citations",
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: makeEarlyBlightStandardAdvisory(),
      });
      const resolved = resolveActiveAdvisory(standardScan, "en");

      const html = renderWithLang(
        <PhasedRemediation advisory={resolved} />,
        "en"
      );

      expect(html).toContain('data-testid="phased-remediation"');
      expect(html).toContain("Prune lower affected leaves.");
      expect(html).toContain('data-testid="directive-citation-badge-uc-ipm-tomato-early-blight"');
      expect(html).toContain(">[1]</button>");
      expect(html).not.toContain('data-testid="citation-chip-list"');
      expect(html).not.toContain('data-testid="citation-chip-uc-ipm-tomato-early-blight"');
      expect(html).not.toContain('data-testid="citation-chip-fpa-registered-pesticides-2026"');
      expect(html).not.toContain("[1 ·");
      expect(html).not.toContain("[2 · FPA 2026]");
    });
  });
});

describe("Ticket 05: Vernacular localization parity, demo references, and summary card polish", () => {
  it("renders exactly one Print / Save PDF Summary button, translates specimen assessment labels in FIL, and avoids line-clamp-2 on lesionDistribution", () => {
    const enHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-SCAN-2026-2001"
        crop="Tomato"
        condition="Early Blight"
        confidence={0.92}
        advisorySource="specimen"
        specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
        standardAdvisory={makeEarlyBlightStandardAdvisory()}
      />,
      "en"
    );

    expect(enHtml.match(/Print \/ Save PDF Summary/g) ?? []).toHaveLength(1);
    expect(enHtml).toContain("Foliar Severity");
    expect(enHtml).toContain("Disease Stage");
    expect(enHtml).toContain("Lesion Distribution");
    expect(enHtml).toContain("Lower older leaves");
    expect(enHtml).not.toContain("line-clamp-2");

    const filHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-SCAN-2026-2001"
        crop="Tomato"
        condition="Early Blight"
        confidence={0.92}
        advisorySource="specimen"
        specimenAdvisory={makeEarlyBlightSpecimenAdvisory()}
        standardAdvisory={makeEarlyBlightStandardAdvisory()}
      />,
      "fil"
    );

    expect(filHtml.match(/I-print \/ I-save as PDF/g) ?? []).toHaveLength(1);
    expect(filHtml).toContain("Lala ng Damage sa Dahon");
    expect(filHtml).toContain("Stage ng Sakit");
    expect(filHtml).toContain("Kalat ng Spots");
    expect(filHtml).not.toContain(">Foliar Severity<");
    expect(filHtml).not.toContain(">Disease Stage<");
    expect(filHtml).not.toContain(">Lesion Distribution<");
    expect(filHtml).toContain("Mga lumang dahon sa ibaba");
    expect(filHtml).not.toContain("line-clamp-2");
  });

  it("suppresses redundant Tagalog subtitle and localizes Cloud Verified badge in FIL across DiagnosisWorkstation and PrescriptionCardDialog", () => {
    const bacterialResult: DiagnosisResultData = {
      crop: TOMATO_BACTERIAL_SAMPLE.crop,
      condition: TOMATO_BACTERIAL_SAMPLE.condition,
      vernacular_name: TOMATO_BACTERIAL_SAMPLE.vernacular_name,
      confidence: TOMATO_BACTERIAL_SAMPLE.confidence,
      is_ood: false,
      verifier_used: true,
      verification_status: "cloud_verified",
      diagnostic_rationale: TOMATO_BACTERIAL_SAMPLE.diagnostic_rationale,
      remediation: TOMATO_BACTERIAL_SAMPLE.remediation,
      advisory_source: "specimen",
      specimen_advisory: TOMATO_BACTERIAL_SAMPLE.specimen_advisory,
      standard_advisory: TOMATO_BACTERIAL_SAMPLE.standard_advisory,
    };

    const wsEnHtml = renderWithLang(
      <DiagnosisWorkstation result={bacterialResult} onOpenPrescription={vi.fn()} />,
      "en"
    );
    expect(wsEnHtml).toContain("Cloud Verified");
    expect(visibleText(wsEnHtml)).toContain("Filipino: Bacterial Spot sa Kamatis");
    expect(wsEnHtml).not.toContain("Tagalog:");

    const rxEnHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-SCAN-2026-2002-EN"
        crop="Tomato"
        condition="Bacterial Spot"
        confidence={0.942}
        candidates={[
          {
            crop: "Tomato",
            condition: "Bacterial Spot",
            vernacular_name: TOMATO_BACTERIAL_SAMPLE.vernacular_name,
            confidence: 0.942,
          },
        ]}
        verifierUsed={true}
        verifierRationale={TOMATO_BACTERIAL_SAMPLE.diagnostic_rationale}
        advisorySource="specimen"
        specimenAdvisory={TOMATO_BACTERIAL_SAMPLE.specimen_advisory}
        standardAdvisory={TOMATO_BACTERIAL_SAMPLE.standard_advisory}
      />,
      "en"
    );
    expect(visibleText(rxEnHtml)).toContain("Filipino: Bacterial Spot sa Kamatis");
    expect(rxEnHtml).not.toContain("Tagalog:");

    const wsFilHtml = renderWithLang(
      <DiagnosisWorkstation result={bacterialResult} onOpenPrescription={vi.fn()} />,
      "fil"
    );
    expect(wsFilHtml).toContain("Na-check ng Cloud Verifier");
    expect(wsFilHtml).not.toContain(">Cloud Verified<");
    expect(wsFilHtml).not.toContain("Tagalog:");

    const rxFilHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-SCAN-2026-2002"
        crop="Tomato"
        condition="Bacterial Spot"
        confidence={0.942}
        verifierUsed={true}
        verifierRationale={TOMATO_BACTERIAL_SAMPLE.diagnostic_rationale}
        advisorySource="specimen"
        specimenAdvisory={TOMATO_BACTERIAL_SAMPLE.specimen_advisory}
        standardAdvisory={TOMATO_BACTERIAL_SAMPLE.standard_advisory}
      />,
      "fil"
    );
    expect(rxFilHtml).not.toContain("Tagalog:");
    expect(rxFilHtml).not.toContain("(Bacterial Spot sa Kamatis)");

    // Suppresses Tagalog subtitle even in EN when vernacularName matches conditionTitle
    const matchingNameResult: DiagnosisResultData = {
      crop: "Eggplant",
      condition: "Powdery Mildew",
      vernacular_name: "Powdery Mildew",
      confidence: 0.88,
      is_ood: false,
      verifier_used: false,
      remediation: {
        cultural: "Prune lower leaves.",
        organic: "Apply wettable sulfur.",
        chemical: "Consult municipal agriculturist.",
      },
      advisory_source: "standard",
      standard_advisory: {
        ...makeEarlyBlightStandardAdvisory(),
        crop: "Eggplant",
        crop_fil: "Talong",
        condition: "Powdery Mildew",
        condition_en: "Powdery Mildew",
        condition_fil: "Powdery Mildew",
        vernacular_name: "Powdery Mildew",
        en: {
          ...makeEarlyBlightStandardAdvisory().en,
          title: "Powdery Mildew",
        },
        fil: {
          ...makeEarlyBlightStandardAdvisory().fil,
          title: "Powdery Mildew",
        },
      },
    };

    const wsMatchingEn = renderWithLang(
      <DiagnosisWorkstation result={matchingNameResult} onOpenPrescription={vi.fn()} />,
      "en"
    );
    expect(wsMatchingEn).not.toContain("Tagalog:");

    const rxMatchingEn = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-SCAN-2026-2003"
        crop="Eggplant"
        condition="Powdery Mildew"
        confidence={0.88}
        advisorySource="standard"
        standardAdvisory={matchingNameResult.standard_advisory}
      />,
      "en"
    );
    expect(rxMatchingEn).not.toContain("Tagalog:");
    expect(rxMatchingEn).not.toContain("(Powdery Mildew)");
  });

  it("enriches FIELD_DEMO_SAMPLES and ALL_DEMO_SAMPLES with canonical Advisory References (>= 3 on TOMATO_BACTERIAL_SAMPLE)", () => {
    const bacterialResolved = resolveActiveAdvisory(TOMATO_BACTERIAL_SAMPLE, "en");
    expect(bacterialResolved.references.length).toBeGreaterThanOrEqual(3);
    expect(bacterialResolved.clinicalDescription).toBe(
      "Early localized bacterial speckling and water-soaked lesions across the leaf margins."
    );
    expect(TOMATO_BACTERIAL_SAMPLE.standard_advisory?.en.title).toBe("Bacterial Leaf Spot");

    for (const sample of ALL_DEMO_SAMPLES) {
      const resolved = resolveActiveAdvisory(sample, "en");
      expect(resolved.references.length).toBeGreaterThanOrEqual(3);
      expect(resolved.clinicalCitations.length).toBeGreaterThan(0);
    }

    const demoDialogHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-DEMO-2026"
        crop={FIELD_DEMO_SAMPLES[0].crop}
        condition={FIELD_DEMO_SAMPLES[0].condition}
        confidence={FIELD_DEMO_SAMPLES[0].confidence}
        verifierUsed={FIELD_DEMO_SAMPLES[0].verifier_used}
        verifierRationale={FIELD_DEMO_SAMPLES[0].diagnostic_rationale}
        advisorySource={FIELD_DEMO_SAMPLES[0].advisory_source}
        specimenAdvisory={FIELD_DEMO_SAMPLES[0].specimen_advisory}
        standardAdvisory={FIELD_DEMO_SAMPLES[0].standard_advisory}
      />,
      "en"
    );
    expect(demoDialogHtml).not.toContain("0 sources");
    expect(demoDialogHtml).toContain(`${bacterialResolved.references.length} sources`);
    expect(demoDialogHtml).toContain('data-testid="summary-source-item-');
  });

  it("omits Cloud Verifier Rationale, Cloud Verifier Reviewed, and DINOv3 telemetry from farmer-facing PrescriptionCardDialog in EN and FIL while preserving z-[60] modal clearance", () => {
    const demoEnHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-DEMO-EN-1"
        crop={TOMATO_BACTERIAL_SAMPLE.crop}
        condition={TOMATO_BACTERIAL_SAMPLE.condition}
        confidence={TOMATO_BACTERIAL_SAMPLE.confidence}
        verifierUsed={true}
        verifierRationale={TOMATO_BACTERIAL_SAMPLE.diagnostic_rationale}
        advisorySource={TOMATO_BACTERIAL_SAMPLE.advisory_source}
        specimenAdvisory={TOMATO_BACTERIAL_SAMPLE.specimen_advisory}
        standardAdvisory={TOMATO_BACTERIAL_SAMPLE.standard_advisory}
      />,
      "en"
    );

    expect(demoEnHtml).toContain("z-[60]");
    expect(demoEnHtml).toContain("pt-4 pb-4");
    expect(demoEnHtml).toContain("max-h-[88dvh]");
    expect(demoEnHtml).toContain("CropLens is decision support, not a guaranteed diagnosis or cure.");
    expect(demoEnHtml).toContain('data-testid="summary-sources-review"');
    expect(demoEnHtml).not.toContain("Cloud Verifier Rationale");
    expect(demoEnHtml).not.toContain("Cloud Verifier Reviewed");
    expect(demoEnHtml).not.toContain("On-Device DINOv3");
    expect(demoEnHtml).not.toContain("DINOv3");

    const demoFilHtml = renderWithLang(
      <PrescriptionCardDialog
        open={true}
        onOpenChange={vi.fn()}
        scanId="QCU-DEMO-FIL-1"
        crop={TOMATO_BACTERIAL_SAMPLE.crop}
        condition={TOMATO_BACTERIAL_SAMPLE.condition}
        confidence={TOMATO_BACTERIAL_SAMPLE.confidence}
        verifierUsed={true}
        verifierRationale={TOMATO_BACTERIAL_SAMPLE.diagnostic_rationale}
        advisorySource={TOMATO_BACTERIAL_SAMPLE.advisory_source}
        specimenAdvisory={TOMATO_BACTERIAL_SAMPLE.specimen_advisory}
        standardAdvisory={TOMATO_BACTERIAL_SAMPLE.standard_advisory}
      />,
      "fil"
    );

    expect(demoFilHtml).not.toContain("Cloud Verifier Rationale");
    expect(demoFilHtml).not.toContain("Paliwanag ng Cloud Verifier");
    expect(demoFilHtml).not.toContain("Cloud Verifier Reviewed");
    expect(demoFilHtml).not.toContain("Sinuri ng Cloud Verifier");
    expect(demoFilHtml).not.toContain("Na-check ng Cloud Verifier");
    expect(demoFilHtml).not.toContain("Physical botanical examination reveals");
    expect(demoFilHtml).not.toContain("DINOv3");
    expect(demoFilHtml).toContain("Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.");
    expect(demoFilHtml).toContain('data-testid="summary-sources-review"');
  });

  it("localizes ScanPage results controls in FIL while keeping pre-scan intake strictly English", () => {
    const preScanFilHtml = renderWithLang(
      <ScanPage initialResult={null} initialIsAuthenticated={false} />,
      "fil"
    );
    expect(preScanFilHtml).toContain("Scan a Leaf");
    expect(preScanFilHtml).toContain("Tomato");
    expect(preScanFilHtml).toContain("Eggplant");
    expect(preScanFilHtml).toContain("Okra");
    expect(preScanFilHtml).toContain("Open Camera Viewfinder");
    expect(preScanFilHtml).toContain("Upload from Gallery");
    expect(preScanFilHtml).not.toContain("Piliin ang Tanim");
    expect(preScanFilHtml).not.toContain("Mag-scan ng Ibang Dahon");

    const pendingDemoResult: DiagnosisResultData = {
      crop: TOMATO_BACTERIAL_SAMPLE.crop,
      condition: TOMATO_BACTERIAL_SAMPLE.condition,
      vernacular_name: TOMATO_BACTERIAL_SAMPLE.vernacular_name,
      confidence: TOMATO_BACTERIAL_SAMPLE.confidence,
      is_ood: false,
      demo_mode: true,
      advisory_source: "pending",
      remediation: TOMATO_BACTERIAL_SAMPLE.remediation,
      standard_advisory: TOMATO_BACTERIAL_SAMPLE.standard_advisory,
      specimen_advisory: null,
    };

    const resultsFilHtml = renderWithLang(
      <ScanPage initialResult={pendingDemoResult} initialIsAuthenticated={false} />,
      "fil"
    );
    expect(resultsFilHtml).toContain("Halimbawang Dahon");
    expect(resultsFilHtml).toContain(filDict["rx.guestHintBody"]!);
    expect(resultsFilHtml).toContain("Mag-sign in");
    expect(resultsFilHtml).toContain("Mag-scan ng Ibang Dahon");
    expect(resultsFilHtml).toContain("Gine-generate ang Specimen Advisory...");
    expect(resultsFilHtml).not.toContain("Demo specimen");
    expect(resultsFilHtml).not.toContain("Scan Another Leaf");
    expect(resultsFilHtml).not.toContain("Generating Specimen Advisory...");
    // Page header remains English per ADR-0025
    expect(resultsFilHtml).toContain("Scan a Leaf");
  });
});
