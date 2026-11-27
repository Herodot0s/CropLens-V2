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
    condition_fil: "Bacterial Spot sa Kamatis",
    vernacular_name: "Bacterial Spot sa Kamatis",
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
      title: "Bacterial Spot sa Kamatis",
      scientific_name: "Xanthomonas perforans Jones et al.",
      clinical_description: "Maliliit na basang spots na may dilaw na halo.",
      symptom_profile: {
        spot_diameter: "1–3 mm maliliit na angular na spots",
        chlorotic_halo: "Matingkad na dilaw na halo",
        concentric_rings: "Wala (irregular at angular)",
        sporulation: "Basang spots sa ilalim ng dahon",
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
      clinical_description: "Early bacterial spots sa dulo ng dahon.",
      symptom_profile: {
        spot_diameter: "1-2 mm na maliliit na spots",
        chlorotic_halo: "Bahagyang dilaw na bilog na nagsisimulang mabuo",
        concentric_rings: "Walang nakitang bilog na guhit",
        sporulation: "Bahagyang pagkabasa sa ilalim",
        leaf_texture: "Matatag na dahon na may magaspang na bahagi",
      },
      lesion_distribution: "Nakatutok sa ibabang gilid at dulo ng dahon",
      remediation: {
        cultural: ["Putulin agad ang mga apektadong dahon sa ibaba"],
        organic: ["Maglagay ng preventive copper soap sa umaga"],
        chemical: ["Sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat."],
      },
    },
  };

  it("DiagnosisResultData supports pending, specimen, and standard advisory fields", () => {
    const pendingResult: DiagnosisResultData = {
      crop: "Tomato",
      condition: "Bacterial Spot",
      vernacular_name: "Bacterial Spot sa Kamatis",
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

  it("supports borderline cloud_verified scan starting as pending and resolving to specimen with remediation_references and retrieved_citations", () => {
    const borderlinePending: DiagnosisResultData = {
      crop: "Tomato",
      condition: "Septoria Leaf Spot",
      vernacular_name: "Septoria Leaf Spot sa Kamatis",
      confidence: 0.91,
      is_ood: false,
      remediation: {
        cultural: "Prune infected lower leaves",
        organic: "Copper soap",
        chemical: "Follow label",
      },
      scan_id: "scan-borderline-99",
      verifier_used: true,
      verification_status: "cloud_verified",
      diagnostic_rationale: "Visual verification confirmed Septoria Leaf Spot.",
      advisory_source: "pending",
      standard_advisory: mockStandardAdvisory,
      specimen_advisory: null,
    };

    expect(borderlinePending.verifier_used).toBe(true);
    expect(borderlinePending.verification_status).toBe("cloud_verified");
    expect(borderlinePending.advisory_source).toBe("pending");
    expect(borderlinePending.specimen_advisory).toBeNull();

    const resolvedSpecimen: DiagnosisResultData = {
      ...borderlinePending,
      advisory_source: "specimen",
      specimen_advisory: {
        ...mockSpecimenAdvisory,
        remediation_references: {
          cultural: [["da-bpi-tomato-2024"]],
          organic: [["da-bpi-tomato-2024"]],
          chemical: [["fpa-registered-pesticides-2026"]],
        },
        retrieved_citations: [
          {
            ref_id: "da-bpi-tomato-2024",
            excerpt: "Prune lower leaves and improve spacing.",
            page_number: 4,
            title: "Tomato Production Guide",
            publisher: "DA-BPI",
            year: 2024,
            url: "https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf",
            kind: "government",
          },
        ],
      } as any,
    };

    expect(resolvedSpecimen.advisory_source).toBe("specimen");
    expect((resolvedSpecimen.specimen_advisory as any)?.remediation_references?.cultural?.[0]).toEqual([
      "da-bpi-tomato-2024",
    ]);
    expect((resolvedSpecimen.specimen_advisory as any)?.retrieved_citations).toHaveLength(1);
  });

  it("supports in-memory language switching between en and fil without refetching", () => {
    const activeSpecimen = mockSpecimenAdvisory;
    expect(activeSpecimen.en.clinical_description).toContain("Early-stage");
    expect(activeSpecimen.fil.clinical_description).toContain("Early bacterial spots");
    expect(activeSpecimen.en.lesion_distribution).toBe("Confined to lower leaf margins and distal tip");
    expect(activeSpecimen.fil.lesion_distribution).toBe("Nakatutok sa ibabang gilid at dulo ng dahon");
    expect(activeSpecimen.en.symptom_profile.spot_diameter).toBe("1-2 mm initial pinprick lesions");
    expect(activeSpecimen.fil.symptom_profile.spot_diameter).toBe("1-2 mm na maliliit na spots");
  });
});
