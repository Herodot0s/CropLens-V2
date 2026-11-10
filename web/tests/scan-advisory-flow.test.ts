import { describe, it, expect } from "vitest";
import type {
  SpecimenAdvisoryPayload,
  StandardAdvisoryPayload,
} from "@/lib/advisory";
import type { DiagnosisResultData } from "@/app/scan/_components/DiagnosisWorkstation";

describe("Scan Page API-Driven Advisory Contracts", () => {
  const mockStandardAdvisory: StandardAdvisoryPayload = {
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Bacterial Spot",
    condition_en: "Bacterial Leaf Spot",
    condition_fil: "Bakteryal na Batik / Patse ng Kamatis",
    vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
    scientific_name: "Xanthomonas perforans Jones et al.",
    en: {
      title: "Bacterial Leaf Spot",
      scientific_name: "Xanthomonas perforans Jones et al.",
      clinical_description: "Small dark water-soaked spots with chlorotic yellow halos.",
      symptom_profile: {
        spot_diameter: "1–3 mm small angular lesions",
        chlorotic_halo: "Prominent yellowish halo margin",
        concentric_rings: "Absent (irregular/angular)",
        sporulation: "Water-soaked lesions on abaxial surface",
        leaf_texture: "Scab-like spots slightly raised, greasy",
      },
      remediation: {
        cultural: ["Prune symptomatic foliage"],
        organic: ["Apply copper hydroxide"],
        chemical: ["Spray DA-registered copper + mancozeb combination."],
      },
    },
    fil: {
      title: "Bakteryal na Batik / Patse ng Kamatis",
      scientific_name: "Xanthomonas perforans Jones et al.",
      clinical_description: "Maliliit na basang batik na may naninilaw na halo.",
      symptom_profile: {
        spot_diameter: "1–3 mm maliliit na angular na patse",
        chlorotic_halo: "Matingkad na naninilaw na halo",
        concentric_rings: "Wala (di-regular at angular)",
        sporulation: "Basang patse sa ilalim ng dahon",
        leaf_texture: "Parang langib na bahagyang nakaumbok, mamantika",
      },
      remediation: {
        cultural: ["Gupitin ang mga apektadong dahon"],
        organic: ["Mag-spray ng copper hydroxide"],
        chemical: ["Mag-spray ng rehistradong copper + mancozeb."],
      },
    },
  };

  const mockSpecimenAdvisory: SpecimenAdvisoryPayload = {
    foliar_severity_pct: 18.5,
    disease_stage: "early",
    prioritised_tier: "cultural",
    en: {
      clinical_description: "Early-stage bacterial spots confined to distal leaf margins.",
      symptom_profile: {
        spot_diameter: "1-2 mm initial pinprick lesions",
        chlorotic_halo: "Faint yellow chlorotic ring beginning to form",
        concentric_rings: "None observed",
        sporulation: "Minimal abaxial water-soaking",
        leaf_texture: "Firm leaf blade with localized roughness",
      },
      lesion_distribution: "Confined to lower leaf margins and distal tip",
      remediation: {
        cultural: ["Prune lower third of foliage immediately"],
        organic: ["Apply preventive copper soap early morning"],
        chemical: ["Follow product label or consult municipal agriculturist for dosage."],
      },
    },
    fil: {
      clinical_description: "Maagang yugto ng bakteryal na batik sa dulo ng dahon.",
      symptom_profile: {
        spot_diameter: "1-2 mm paunang maliliit na batik",
        chlorotic_halo: "Bahagyang naninilaw na bilog na nagsisimulang mabuo",
        concentric_rings: "Walang nakitang pabilog na guhit",
        sporulation: "Bahagyang pagkabasa sa ilalim",
        leaf_texture: "Matatag na dahon na may magaspang na bahagi",
      },
      lesion_distribution: "Nakatutok sa ibabang gilid at dulo ng dahon",
      remediation: {
        cultural: ["Agad na tabasan ang ibabang ikatlong bahagi ng dahon"],
        organic: ["Maglagay ng preventive copper soap sa umaga"],
        chemical: ["Sundin ang label ng produkto o kumonsulta sa inyong municipal agriculturist para sa tamang sukat."],
      },
    },
  };

  it("DiagnosisResultData supports pending, specimen, and standard advisory fields", () => {
    const pendingResult: DiagnosisResultData = {
      crop: "Tomato",
      condition: "Bacterial Spot",
      vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
      confidence: 0.94,
      is_ood: false,
      remediation: {
        cultural: "Prune leaves",
        organic: "Copper soap",
        chemical: "Mancozeb",
      },
      scan_id: "scan-1234",
      advisory_source: "pending",
      standard_advisory: mockStandardAdvisory,
      specimen_advisory: null,
    };

    expect(pendingResult.advisory_source).toBe("pending");
    expect(pendingResult.scan_id).toBe("scan-1234");
    expect(pendingResult.specimen_advisory).toBeNull();
    expect(pendingResult.standard_advisory).toBeDefined();

    // Resolved specimen advisory
    const specimenResult: DiagnosisResultData = {
      ...pendingResult,
      advisory_source: "specimen",
      specimen_advisory: mockSpecimenAdvisory,
    };

    expect(specimenResult.advisory_source).toBe("specimen");
    expect(specimenResult.specimen_advisory?.foliar_severity_pct).toBe(18.5);
    expect(specimenResult.specimen_advisory?.disease_stage).toBe("early");
    expect(specimenResult.specimen_advisory?.prioritised_tier).toBe("cultural");
  });

  it("supports in-memory language switching between en and fil without refetching", () => {
    const activeSpecimen = mockSpecimenAdvisory;
    expect(activeSpecimen.en.clinical_description).toContain("Early-stage");
    expect(activeSpecimen.fil.clinical_description).toContain("Maagang yugto");
    expect(activeSpecimen.en.lesion_distribution).toBe("Confined to lower leaf margins and distal tip");
    expect(activeSpecimen.fil.lesion_distribution).toBe("Nakatutok sa ibabang gilid at dulo ng dahon");
    expect(activeSpecimen.en.symptom_profile.spot_diameter).toBe("1-2 mm initial pinprick lesions");
    expect(activeSpecimen.fil.symptom_profile.spot_diameter).toBe("1-2 mm paunang maliliit na batik");
  });
});
