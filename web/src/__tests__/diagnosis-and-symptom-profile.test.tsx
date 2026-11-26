import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import {
  DiagnosisWorkstation,
  type DiagnosisResultData,
} from "@/app/scan/_components/DiagnosisWorkstation";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import { LeafSpecimenPreview } from "@/components/leaf-specimen-preview";
import ScanPage from "@/app/scan/page";
import { resolveActiveAdvisory, type SymptomTraitEntry } from "@/lib/advisory";
import { en, fil } from "@/lib/i18n";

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
  return html.replace(/&#x27;/g, "'");
}

function visibleText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeBacterialSpecimenResult(confidence = 0.94): DiagnosisResultData {
  return {
    crop: "Tomato",
    condition: "Bacterial Spot",
    vernacular_name: "Bacterial Spot sa Kamatis",
    confidence,
    is_ood: false,
    verifier_used: false,
    verification_status: "local_resolved",
    remediation: {
      cultural: "Prune symptomatic lower leaves.",
      organic: "Apply copper soap.",
      chemical: "Consult municipal agriculturist.",
    },
    advisory_source: "specimen",
    specimen_advisory: {
      foliar_severity_pct: 22.4,
      disease_stage: "early",
      prioritised_tier: "cultural",
      en: {
        clinical_description: "Small dark angular spots observed along lower leaf margins.",
        symptom_profile: {
          spot_diameter: "1-3mm angular lesions",
          chlorotic_halo: "Narrow yellow halo around lesions",
          concentric_rings: "Absent",
          sporulation: "Absent",
          leaf_texture: "Slightly raised, rough spots",
        },
        lesion_distribution: "Lower older leaves",
        remediation: {
          cultural: ["Prune symptomatic lower leaves."],
          organic: ["Apply copper soap."],
          chemical: ["Consult municipal agriculturist."],
        },
      },
      fil: {
        clinical_description: "Maliliit na maitim na batik sa gilid ng ibabang dahon.",
        symptom_profile: {
          spot_diameter: "1-3mm na angular na batik",
          chlorotic_halo: "Manipis na dilaw na halo sa gilid",
          concentric_rings: "Wala",
          sporulation: "Wala",
          leaf_texture: "Bahagyang nakaumbok at magaspang",
        },
        lesion_distribution: "Mga lumang dahon sa ibaba",
        remediation: {
          cultural: ["Putulin ang mga lumang dahong may batik."],
          organic: ["Mag-spray ng copper soap."],
          chemical: ["Magtanong sa municipal agriculturist."],
        },
      },
    },
    standard_advisory: {
      crop: "Tomato",
      crop_fil: "Kamatis",
      condition: "Bacterial Spot",
      condition_en: "Bacterial Leaf Spot",
      condition_fil: "Bacterial Spot sa Kamatis",
      vernacular_name: "Bacterial Spot sa Kamatis",
      scientific_name: "Xanthomonas perforans",
      en: {
        title: "Bacterial Leaf Spot",
        scientific_name: "Xanthomonas perforans",
        clinical_description: "Standard curated description for bacterial leaf spot.",
        symptom_profile: {
          spot_diameter: "1-3mm angular water-soaked lesions",
          chlorotic_halo: "Prominent bright yellow chlorotic halo",
          concentric_rings: "Absent",
          sporulation: "Water-soaked greasy bacterial exudate under damp conditions",
          leaf_texture: "Scab-like, raised, rough, greasy, and ragged",
        },
        remediation: {
          cultural: ["Prune infected lower leaves."],
          organic: ["Apply copper spray."],
          chemical: ["Follow FPA registered label."],
        },
      },
      fil: {
        title: "Bacterial Spot sa Kamatis",
        scientific_name: "Xanthomonas perforans",
        clinical_description: "Karaniwang gabay tungkol sa bacterial leaf spot.",
        symptom_profile: {
          spot_diameter: "1-3mm na angular na batik",
          chlorotic_halo: "Malinaw na dilaw na halo",
          concentric_rings: "Wala",
          sporulation: "Basang bacterial liquid kapag humid",
          leaf_texture: "Magaspang at nakaumbok",
        },
        remediation: {
          cultural: ["Alisin ang may sakit na dahon."],
          organic: ["Mag-spray ng copper."],
          chemical: ["Sundin ang FPA label."],
        },
      },
    },
  };
}

function makeStandardPestResult(confidence = 0.63): DiagnosisResultData {
  return {
    crop: "Eggplant",
    condition: "Flea Beetles",
    vernacular_name: "Flea Beetles sa Talong (Butas-butas na Dahon)",
    confidence,
    is_ood: false,
    verifier_used: false,
    verification_status: "local_resolved",
    remediation: {
      cultural: "Install fine insect netting.",
      organic: "Spray neem oil.",
      chemical: "Consult municipal agriculturist.",
    },
    advisory_source: "standard",
    specimen_advisory: null,
    standard_advisory: {
      crop: "Eggplant",
      crop_fil: "Talong",
      condition: "Flea Beetles",
      condition_en: "Flea Beetles",
      condition_fil: "Flea Beetles sa Talong (Butas-butas na Dahon)",
      vernacular_name: "Flea Beetles sa Talong (Butas-butas na Dahon)",
      scientific_name: "Epitrix spp. / Psylliodes spp.",
      en: {
        title: "Flea Beetle Feeding Damage",
        scientific_name: "Epitrix spp. / Psylliodes spp.",
        clinical_description: "Small round shot-holes chewed into eggplant leaves.",
        symptom_profile: {
          spot_diameter: "1-2mm punctured circular perforations ('shot-holes')",
          chlorotic_halo: "Narrow necrotic margin around individual perforations",
          concentric_rings: "Absent",
          sporulation: "Absent (chewing insect damage)",
          leaf_texture: "Sieve-like, perforated, ragged lamina",
        },
        remediation: {
          cultural: ["Install fine insect netting."],
          organic: ["Spray neem oil."],
          chemical: ["Consult municipal agriculturist."],
        },
      },
      fil: {
        title: "Sira ng Flea Beetles sa Talong",
        scientific_name: "Epitrix spp. / Psylliodes spp.",
        clinical_description: "Maliliit na bilog na butas sa dahon dahil sa kagat ng insekto.",
        symptom_profile: {
          spot_diameter: "1-2mm na maliliit na bilog na butas",
          chlorotic_halo: "Makipot na tuyong gilid sa paligid ng butas",
          concentric_rings: "Wala",
          sporulation: "Wala (kagat ng insekto ang sira)",
          leaf_texture: "Butas-butas at sira-sira ang dahon",
        },
        remediation: {
          cultural: ["Maglagay ng insect net."],
          organic: ["Mag-spray ng neem oil."],
          chemical: ["Magtanong sa municipal agriculturist."],
        },
      },
    },
  };
}

describe("Ticket 05: Honest Primary Diagnosis Card and Botanical Physical Symptom Profile", () => {
  describe("Primary Diagnosis framing, confidence bands, and provenance", () => {
    it("renders honest 'Most Likely Condition' and 'Primary Diagnosis' labels without overclaiming words, renames button to Diagnostic Summary Card, and keeps the single language toggle", () => {
      const result = makeBacterialSpecimenResult(0.942);
      const html = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "en"
      );

      expect(html).toContain("Most Likely Condition");
      expect(html).toContain("Primary Diagnosis");
      expect(html).toContain("Diagnostic Summary Card");
      expect(html).toContain('data-testid="diagnostic-language-toggle"');
      expect(html).not.toContain("Authoritative");
      expect(html).not.toContain("Confirmed Diagnosis");
      expect(html).not.toContain("Confirmed");
      expect(html).not.toContain("Prescription Card");

      const filHtml = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "fil"
      );
      expect(filHtml).toContain("Posibleng Resulta");
      expect(filHtml).toContain("Pangunahing Diagnosis");
      expect(filHtml).toContain("Diagnostic Summary Card ng CropLens");
      expect(filHtml).toContain(
        'aria-label="Lumipat sa wikang Filipino para sa resulta at gabay sa pag-aalaga"'
      );
      expect(filHtml).not.toMatch(/\blunas\b/i);
      expect(filHtml).not.toMatch(/\btagalog\b/i);

      const enWithVernacular = {
        ...result,
        verifier_used: true,
      };
      const enVernacularHtml = renderWithLang(
        <DiagnosisWorkstation result={enWithVernacular} onOpenPrescription={vi.fn()} />,
        "en"
      );
      expect(visibleText(enVernacularHtml)).toContain("Filipino: Bacterial Spot sa Kamatis");
      expect(enVernacularHtml).not.toContain("Tagalog:");
    });

    it.each([
      {
        confidence: 0.942,
        expectedPct: "94.2%",
        expectedBandEn: "High Confidence",
        expectedGuidanceEn: "Clear match with reference profile.",
        expectedBandFil: "Mataas ang Confidence",
      },
      {
        confidence: 0.63,
        expectedPct: "63.0%",
        expectedBandEn: "Moderate Confidence",
        expectedGuidanceEn: "Consider retaking the photo in better light for a clearer result.",
        expectedBandFil: "Katamtaman ang Confidence",
      },
      {
        confidence: 0.42,
        expectedPct: "42.0%",
        expectedBandEn: "Low Confidence",
        expectedGuidanceEn: "Low certainty — retake the photo or consult your municipal agriculturist.",
        expectedBandFil: "Mababa ang Confidence",
      },
    ])(
      "renders $expectedBandEn band label, guidance, and secondary percentage ($expectedPct)",
      ({ confidence, expectedPct, expectedBandEn, expectedGuidanceEn, expectedBandFil }) => {
        const result = makeStandardPestResult(confidence);
        const enHtml = renderWithLang(
          <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
          "en"
        );
        expect(enHtml).toContain(expectedBandEn);
        expect(enHtml).toContain(expectedGuidanceEn);
        expect(enHtml).toContain(expectedPct);

        const filHtml = renderWithLang(
          <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
          "fil"
        );
        expect(filHtml).toContain(expectedBandFil);
        expect(filHtml).toContain(expectedPct);
      }
    );

    it("labels specimen observations under 'Seen on your leaf · AI estimate' and renders rounded severity with (visual estimate) in EN and FIL", () => {
      const result = makeBacterialSpecimenResult(0.88);
      const enHtml = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "en"
      );
      expect(enHtml).toContain("Seen on your leaf · AI estimate");
      expect(enHtml).toContain("~22% of leaf blade (visual estimate)");
      expect(enHtml).toContain("Lower older leaves");
      expect(enHtml).toContain('data-testid="specimen-observations"');

      const filHtml = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "fil"
      );
      expect(filHtml).toContain("Nakita sa dahon mo · AI estimate");
      expect(filHtml).toContain("Lala ng Damage:");
      expect(filHtml).toContain("~22% ng dahon (visual estimate)");
      expect(filHtml).toContain("Stage ng Sakit:");
      expect(filHtml).toContain("Maaga pa");
      expect(filHtml).toContain("Kalat ng spots:");
      expect(filHtml).toContain("Mga lumang dahon sa ibaba");
    });

    it("labels standard advisory content with 'Typical for this disease · Curated reference' in EN and FIL", () => {
      const result = makeStandardPestResult(0.85);
      const enHtml = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "en"
      );
      expect(enHtml).toContain("Typical for this disease · Curated reference");
      expect(enHtml).not.toContain("(visual estimate)");
      expect(enHtml).not.toContain('data-testid="specimen-observations"');

      const filHtml = renderWithLang(
        <DiagnosisWorkstation result={result} onOpenPrescription={vi.fn()} />,
        "fil"
      );
      expect(filHtml).toContain("Karaniwang sintomas ng sakit · Curated reference");
    });
  });

  describe("Botanical Physical Symptom Profile and absent-trait collapsing", () => {
    it("renders present symptomRows as table rows, collapses absentTraits into one 'Not present:' line (EN + FIL), and strips repeated identity header & overclaiming copy", () => {
      const pestResult = makeStandardPestResult(0.63);
      const enResolved = resolveActiveAdvisory(pestResult, "en");
      const enHtml = renderWithLang(
        <SymptomContrastMatrix
          candidates={[
            {
              crop: pestResult.crop,
              condition: pestResult.condition,
              vernacular_name: pestResult.vernacular_name,
              confidence: pestResult.confidence,
            },
          ]}
          primaryCondition={pestResult.condition}
          crop={pestResult.crop}
          symptomProfile={enResolved.activeLangBlock?.symptom_profile as Record<string, string>}
          advisorySource="standard"
        />,
        "en"
      );

      expect(enHtml).toContain('data-testid="symptom-contrast-matrix"');
      expect(enHtml).toContain('data-testid="symptom-matrix-reference-badge"');
      expect(enHtml).toContain("Typical for this disease · Curated reference");
      expect(enHtml).toContain("Spot Diameter");
      expect(enHtml).toContain("Chlorotic Halo");
      expect(enHtml).toContain("Leaf Texture");
      expect(enHtml).toContain('data-testid="symptom-absent-traits"');
      expect(visibleText(enHtml)).toContain("Not present: Concentric Rings, Sporulation");

      // Repeated identity header and overclaiming subtitle must be absent
      expect(enHtml).not.toContain("Authoritative");
      expect(enHtml).not.toContain("Confirmed Diagnosis");
      expect(enHtml).not.toContain("Flea Beetles");
      expect(enHtml).not.toContain("Epitrix spp.");
      expect(enHtml).not.toContain("63%");

      // In FIL, both table headers/rows and Not present line translate properly
      const filResolved = resolveActiveAdvisory(pestResult, "fil");
      const filHtml = renderWithLang(
        <SymptomContrastMatrix
          candidates={[
            {
              crop: pestResult.crop,
              condition: pestResult.condition,
              vernacular_name: pestResult.vernacular_name,
              confidence: pestResult.confidence,
            },
          ]}
          primaryCondition={pestResult.condition}
          crop={pestResult.crop}
          symptomProfile={filResolved.activeLangBlock?.symptom_profile as Record<string, string>}
          advisorySource="standard"
        />,
        "fil"
      );
      expect(filHtml).toContain("Mga Sintomas sa Dahon");
      expect(filHtml).toContain("Laki at Hugis ng Spots");
      expect(filHtml).toContain("Dilaw na Gilid");
      expect(filHtml).toContain("Texture ng Dahon");
      expect(filHtml).toContain("Laki at hugis ng mga spots sa dahon");
      expect(filHtml).toContain("Karaniwang sintomas ng sakit · Curated reference");
      expect(filHtml).not.toContain("pycnidia");
      expect(filHtml).not.toContain("bacterial ooze");
      expect(visibleText(filHtml)).toContain(
        "Wala sa dahong ito: Parang Target na Guhit, Amag o Itim na Tuldok"
      );
    });

    it("labels specimen symptom profile as 'Seen on your leaf · AI estimate' and preserves possible-presence traits like 'Absent or very faint ring'", () => {
      const septoriaProfile = {
        spot_diameter: "2-5mm distinct circular spots",
        chlorotic_halo: "Narrow chlorotic yellow margin around dark brown border",
        concentric_rings: "Absent or very faint ring",
        sporulation: "Visible black pepper-like pycnidia specks in center",
        leaf_texture: "Brittle, paper-like centers, premature chlorotic drop",
      };
      const html = renderWithLang(
        <SymptomContrastMatrix
          candidates={[{ crop: "Tomato", condition: "Septoria Leaf Spot", confidence: 0.89 }]}
          primaryCondition="Septoria Leaf Spot"
          crop="Tomato"
          symptomProfile={septoriaProfile}
          advisorySource="specimen"
        />,
        "en"
      );

      expect(html).toContain("Seen on your leaf · AI estimate");
      expect(html).not.toContain('data-testid="symptom-matrix-reference-badge"');
      expect(html).toContain("Concentric Rings");
      expect(html).toContain("Absent or very faint ring");
      expect(html).not.toContain("Not present:");
      expect(html).not.toContain("Septoria Leaf Spot");
    });

    it("renders the condition name and scientific binomial exactly once across DiagnosisWorkstation and SymptomContrastMatrix", () => {
      const pestResult = makeStandardPestResult(0.84);
      const resolved = resolveActiveAdvisory(pestResult, "en");
      const combinedHtml = renderWithLang(
        <div>
          <DiagnosisWorkstation result={pestResult} onOpenPrescription={vi.fn()} />
          <SymptomContrastMatrix
            candidates={[
              {
                crop: pestResult.crop,
                condition: pestResult.condition,
                vernacular_name: pestResult.vernacular_name,
                confidence: pestResult.confidence,
              },
            ]}
            primaryCondition={pestResult.condition}
            crop={pestResult.crop}
            symptomProfile={resolved.activeLangBlock?.symptom_profile as Record<string, string>}
            advisorySource="standard"
          />
        </div>,
        "en"
      );

      expect(combinedHtml.match(/Flea Beetle Feeding Damage/g)).toHaveLength(1);
      expect(combinedHtml.match(/Epitrix spp\. \/ Psylliodes spp\./g)).toHaveLength(1);
      expect(combinedHtml).not.toContain("Authoritative");
      expect(combinedHtml).not.toContain("Confirmed Diagnosis");
    });

    it("supports explicit pre-resolved symptomRows, absentTraits, provenance props and empty-profile fallback", () => {
      const pestResult = makeStandardPestResult(0.76);
      const resolvedEn = resolveActiveAdvisory(pestResult, "en");

      // Passing pre-resolved EN rows while rendering in FIL still translates trait labels cleanly
      const filHtml = renderWithLang(
        <SymptomContrastMatrix
          candidates={[{ crop: pestResult.crop, condition: pestResult.condition, confidence: 0.76 }]}
          primaryCondition={pestResult.condition}
          crop={pestResult.crop}
          symptomRows={resolvedEn.symptomRows}
          absentTraits={resolvedEn.absentTraits}
          provenance="specimen"
        />,
        "fil"
      );
      expect(filHtml).toContain("Nakita sa dahon mo · AI estimate");
      expect(filHtml).toContain("Laki at Hugis ng Spots");
      expect(visibleText(filHtml)).toContain(
        "Wala sa dahong ito: Parang Target na Guhit, Amag o Itim na Tuldok"
      );

      // Empty profile renders clean fallback row with scope="row"
      const emptyHtml = renderWithLang(
        <SymptomContrastMatrix
          candidates={[{ crop: "Tomato", condition: "Healthy", confidence: 0.9 }]}
          primaryCondition="Healthy"
          crop="Tomato"
          symptomProfile={{}}
          advisorySource="standard"
        />,
        "en"
      );
      expect(emptyHtml).toContain('scope="row"');
      expect(emptyHtml).toContain("No physical symptom traits recorded for this profile.");
      expect(emptyHtml).not.toContain("Not present:");
    });

    it("renders honest diagnosis and collapsed pest symptom profile inside ScanPage", () => {
      const pestResult = makeStandardPestResult(0.63);
      const html = renderWithLang(
        <ScanPage
          initialResult={pestResult}
          initialIsAuthenticated={false}
          initialImagePreview={null}
        />,
        "en"
      );

      expect(html).toContain("Most Likely Condition");
      expect(html).toContain("Moderate Confidence");
      expect(html).toContain("Consider retaking the photo in better light for a clearer result.");
      expect(html).toContain("Typical for this disease · Curated reference");
      expect(html).toContain("Diagnostic Summary Card");
      expect(visibleText(html)).toContain("Not present: Concentric Rings, Sporulation");
      expect(html).not.toContain("Authoritative");
      expect(html).not.toContain("Confirmed Diagnosis");
      expect(html.match(/Flea Beetle Feeding Damage/g)).toHaveLength(1);

      const remStart = html.indexOf('data-testid="phased-remediation"');
      const sourcesStart = html.indexOf('data-testid="advisory-sources-section"');
      expect(remStart).toBeGreaterThan(-1);
      expect(sourcesStart).toBeGreaterThan(remStart);
      expect(html.slice(remStart, sourcesStart)).not.toContain('data-testid="citation-chip-list"');
    });

    it("keeps Botanical Physical Symptom Profile free of citation chips even when symptomRows carry resolved citations", () => {
      const symptomRowsWithCitations: SymptomTraitEntry[] = [
        {
          key: "spot_diameter",
          label: "Spot Diameter",
          labelEn: "Spot Diameter",
          labelFil: "Laki at Hugis ng Spots",
          value: "5-15mm expanding circular lesions",
          citations: [
            {
              id: "ncsu-tomato-early-blight",
              index: 1,
              shortPublisher: "NC State Extension",
              year: 2025,
              label: "1 · NC State Extension 2025",
              title: "Early Blight of Tomato",
              publisher: "NC State Extension",
              tooltip: "Early Blight of Tomato — NC State Extension (2025)",
              url: "https://content.ces.ncsu.edu/early-blight-of-tomato",
              tier: 2,
            },
          ],
        },
        {
          key: "chlorotic_halo",
          label: "Chlorotic Halo",
          labelEn: "Chlorotic Halo",
          labelFil: "Dilaw na Gilid",
          value: "Broad diffuse yellow chlorotic halo",
          citations: [],
        },
      ];

      const html = renderWithLang(
        <SymptomContrastMatrix
          primaryCondition="Early Blight"
          crop="Tomato"
          symptomRows={symptomRowsWithCitations}
          absentTraits={[]}
          provenance="standard"
        />,
        "en"
      );

      expect(html).toContain("5-15mm expanding circular lesions");
      expect(html).toContain("Broad diffuse yellow chlorotic halo");
      expect(html).not.toContain('data-testid="citation-chip-list"');
      expect(html).not.toContain("citation-chip-");

      // Also verifies resolveActiveAdvisory symptomRows render without citation chips inside SymptomContrastMatrix
      const pestWithRefs = makeStandardPestResult(0.84);
      pestWithRefs.standard_advisory!.references = [
        {
          id: "uc-ipm-eggplant-flea-beetle",
          title: "Eggplant Flea Beetles",
          publisher: "University of California Statewide IPM Program (UC IPM)",
          year: 2024,
          url: "https://ipm.ucanr.edu/agriculture/eggplant/flea-beetles/",
          tier: 2,
          kind: "extension",
        },
      ];
      pestWithRefs.standard_advisory!.symptom_references = {
        spot_diameter: ["uc-ipm-eggplant-flea-beetle"],
      };
      const resolvedWithRefs = resolveActiveAdvisory(pestWithRefs, "en");
      const resolvedHtml = renderWithLang(
        <SymptomContrastMatrix
          primaryCondition={pestWithRefs.condition}
          crop={pestWithRefs.crop}
          symptomRows={resolvedWithRefs.symptomRows}
          absentTraits={resolvedWithRefs.absentTraits}
          provenance={resolvedWithRefs.provenance}
        />,
        "en"
      );
      expect(resolvedHtml).toContain("1-2mm punctured circular perforations");
      expect(resolvedHtml).not.toContain('data-testid="citation-chip-list"');
      expect(resolvedHtml).not.toContain("citation-chip-");
    });

    it("passes crop to getScientificName and getVernacularTitle in DiagnosisWorkstation for Okra Cercospora Leaf Spot", () => {
      const okraResult: DiagnosisResultData = {
        crop: "Okra",
        condition: "Cercospora Leaf Spot",
        vernacular_name: "",
        confidence: 0.89,
        is_ood: false,
        remediation: {
          cultural: "Remove infected leaves.",
          organic: "Apply copper spray.",
          chemical: "None",
        },
        advisory_source: "standard",
      };

      const html = renderWithLang(
        <DiagnosisWorkstation result={okraResult} onOpenPrescription={() => {}} />,
        "fil"
      );

      expect(html).toContain("Cercospora abelmoschi / Cercospora malayensis");
      expect(html).toContain("Cercospora Leaf Spot sa Okra");
      expect(html).not.toContain("(Itim na Patse)");
      expect(html).not.toContain("Cercospora melongenae Welles");
      expect(html).not.toContain("sa Talong");
    });

    it("renders SymptomContrastMatrix and DiagnosisWorkstation identically through the 1-prop advisory seam", () => {
      const pestResult = makeStandardPestResult(0.63);
      const resolvedEn = resolveActiveAdvisory(pestResult, "en");
      const resolvedFil = resolveActiveAdvisory(pestResult, "fil");

      const seamMatrixEn = renderWithLang(<SymptomContrastMatrix advisory={resolvedEn} />, "en");
      const granularMatrixEn = renderWithLang(
        <SymptomContrastMatrix
          candidates={[
            {
              crop: pestResult.crop,
              condition: pestResult.condition,
              vernacular_name: pestResult.vernacular_name,
              confidence: pestResult.confidence,
            },
          ]}
          primaryCondition={pestResult.condition}
          crop={pestResult.crop}
          symptomProfile={resolvedEn.activeLangBlock?.symptom_profile as Record<string, string>}
          advisorySource="standard"
        />,
        "en"
      );
      expect(seamMatrixEn).toBe(granularMatrixEn);
      expect(seamMatrixEn).toContain("Spot Diameter");
      expect(visibleText(seamMatrixEn)).toContain("Not present: Concentric Rings, Sporulation");

      const seamMatrixFil = renderWithLang(<SymptomContrastMatrix advisory={resolvedFil} />, "fil");
      const granularMatrixFil = renderWithLang(
        <SymptomContrastMatrix
          candidates={[
            {
              crop: pestResult.crop,
              condition: pestResult.condition,
              vernacular_name: pestResult.vernacular_name,
              confidence: pestResult.confidence,
            },
          ]}
          primaryCondition={pestResult.condition}
          crop={pestResult.crop}
          symptomProfile={resolvedFil.activeLangBlock?.symptom_profile as Record<string, string>}
          advisorySource="standard"
        />,
        "fil"
      );
      expect(seamMatrixFil).toBe(granularMatrixFil);
      expect(seamMatrixFil).toContain("Laki at Hugis ng Spots");
      expect(seamMatrixFil).toContain("Laki at hugis ng mga spots sa dahon");

      const seamWorkstationEn = renderWithLang(
        <DiagnosisWorkstation result={pestResult} advisory={resolvedEn} onOpenPrescription={vi.fn()} />,
        "en"
      );
      const fallbackWorkstationEn = renderWithLang(
        <DiagnosisWorkstation result={pestResult} onOpenPrescription={vi.fn()} />,
        "en"
      );
      expect(seamWorkstationEn).toBe(fallbackWorkstationEn);
      expect(seamWorkstationEn).toContain("Flea Beetle Feeding Damage");
      expect(seamWorkstationEn).toContain("Moderate Confidence");

      const seamWorkstationFil = renderWithLang(
        <DiagnosisWorkstation result={pestResult} advisory={resolvedFil} onOpenPrescription={vi.fn()} />,
        "fil"
      );
      const fallbackWorkstationFil = renderWithLang(
        <DiagnosisWorkstation result={pestResult} onOpenPrescription={vi.fn()} />,
        "fil"
      );
      expect(seamWorkstationFil).toBe(fallbackWorkstationFil);
      expect(seamWorkstationFil).toContain("Sira ng Flea Beetles sa Talong");
    });
  });

  describe("LeafSpecimenPreview bilingual parity under Vernacular Localization", () => {
    it("translates specimen header, badges, crop, condition, and fallback foliar label into FIL using everyday Taglish", () => {
      const specimenKeys = [
        "specimen.title",
        "specimen.verified",
        "specimen.inspectAria",
        "specimen.inspectAffordance",
        "specimen.foliarSpecimen",
        "specimen.fieldSpecimen",
        "specimen.lightboxTitle",
        "specimen.lightboxDesc",
        "specimen.zoomLevel",
        "specimen.zoomOut",
        "specimen.reset",
        "specimen.resetZoom",
        "specimen.zoomIn",
      ] as const;

      for (const key of specimenKeys) {
        expect((en as Record<string, string>)[key]).toBeTruthy();
        expect((fil as Record<string, string>)[key]).toBeTruthy();
        expect((fil as Record<string, string>)[key]).not.toBe(
          (en as Record<string, string>)[key]
        );
      }

      const enHtml = renderWithLang(
        <LeafSpecimenPreview
          imageUrl="/samples/tomato_leaf_mold.jpg"
          crop="Tomato"
          condition="Leaf Mold"
        />,
        "en"
      );
      expect(enHtml).toContain('lang="en"');
      expect(enHtml).toContain("Field Foliar Specimen");
      expect(enHtml).toContain("Tomato");
      expect(enHtml).toContain("Captured");
      expect(enHtml).toContain("Inspect Lesion Details");
      expect(enHtml).toContain("Field Specimen");
      expect(enHtml).toContain("Leaf Mold");

      const filHtml = renderWithLang(
        <LeafSpecimenPreview
          imageUrl="/samples/tomato_leaf_mold.jpg"
          crop="Tomato"
          condition="Leaf Mold"
        />,
        "fil"
      );
      expect(filHtml).toContain('lang="fil"');
      expect(filHtml).toContain((fil as Record<string, string>)["specimen.title"]);
      expect(filHtml).toContain("Kamatis");
      expect(filHtml).toContain((fil as Record<string, string>)["specimen.verified"]);
      expect(filHtml).toContain((fil as Record<string, string>)["specimen.inspectAffordance"]);
      expect(filHtml).toContain((fil as Record<string, string>)["specimen.fieldSpecimen"]);
      expect(filHtml).toContain("Leaf Mold sa Kamatis");
      expect(filHtml).not.toContain("Field Foliar Specimen");
      expect(filHtml).not.toContain("Inspect Lesion Details");
      expect(filHtml).not.toContain("Field Specimen");

      const filNoCropHtml = renderWithLang(
        <LeafSpecimenPreview
          imageUrl="/samples/okra_cercospora.jpg"
          condition="Cercospora Leaf Spot"
        />,
        "fil"
      );
      expect(filNoCropHtml).toContain(
        (fil as Record<string, string>)["specimen.foliarSpecimen"]
      );
      expect(filNoCropHtml).not.toContain("Foliar Specimen");

      const filOkraHtml = renderWithLang(
        <LeafSpecimenPreview
          imageUrl="/samples/okra_cercospora.jpg"
          crop="Okra"
          condition="Cercospora Leaf Spot"
        />,
        "fil"
      );
      expect(filOkraHtml).toContain("Cercospora Leaf Spot sa Okra");
      expect(filOkraHtml).not.toContain("sa Talong");
    });
  });
});
