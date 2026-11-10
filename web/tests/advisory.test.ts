import { describe, it, expect } from "vitest";
import { resolveAdvisorySource, resolveActiveAdvisory } from "@/lib/advisory";
import { buildStandardAdvisory } from "@/lib/advisory-server";

describe("resolveAdvisorySource", () => {
  it("returns standard when advisorySource is null", () => {
    expect(resolveAdvisorySource({ advisorySource: null })).toBe("standard");
  });

  it("returns standard when advisorySource is undefined", () => {
    expect(resolveAdvisorySource({})).toBe("standard");
  });

  it("returns the exact advisorySource when present", () => {
    expect(resolveAdvisorySource({ advisorySource: "specimen" })).toBe("specimen");
    expect(resolveAdvisorySource({ advisorySource: "pending" })).toBe("pending");
    expect(resolveAdvisorySource({ advisorySource: "standard" })).toBe("standard");
    expect(resolveAdvisorySource({ advisorySource: "none" })).toBe("none");
  });
});

describe("buildStandardAdvisory", () => {
  it("returns canonical standard advisory shape for known crop and condition", () => {
    const adv = buildStandardAdvisory("Tomato", "Bacterial Spot");

    expect(adv.crop).toBe("Tomato");
    expect(adv.crop_fil).toBe("Kamatis");
    expect(adv.condition).toBe("Bacterial Spot");
    expect(adv.condition_en).toBe("Bacterial Leaf Spot");
    expect(adv.vernacular_name).toBe("Bakteryal na Batik / Patse ng Kamatis");
    expect(adv.scientific_name).toContain("Xanthomonas");

    expect(adv.en).toBeDefined();
    expect(adv.en.title).toBe("Bacterial Leaf Spot");
    expect(adv.en.scientific_name).toBe(adv.scientific_name);
    expect(typeof adv.en.clinical_description).toBe("string");
    expect(adv.en.clinical_description.length).toBeGreaterThan(0);
    expect(adv.en.symptom_profile).toBeTypeOf("object");
    expect(Array.isArray(adv.en.remediation.cultural)).toBe(true);
    expect(Array.isArray(adv.en.remediation.organic)).toBe(true);
    expect(Array.isArray(adv.en.remediation.chemical)).toBe(true);

    // Chemical directive should have label or agriculturist guidance appended
    const combinedChemical = adv.en.remediation.chemical.join(" ").toLowerCase();
    expect(
      combinedChemical.includes("label") || combinedChemical.includes("agriculturist")
    ).toBe(true);

    expect(adv.fil).toBeDefined();
    expect(adv.fil.title).toBe("Bakteryal na Batik / Patse ng Kamatis");
    expect(adv.fil.scientific_name).toBe(adv.scientific_name); // Latin binomial preserved in Filipino (ADR-0025)
    expect(typeof adv.fil.clinical_description).toBe("string");
    expect(Array.isArray(adv.fil.remediation.cultural)).toBe(true);
    expect(Array.isArray(adv.fil.remediation.organic)).toBe(true);
    expect(Array.isArray(adv.fil.remediation.chemical)).toBe(true);
  });

  it("returns safe fallback advisory when condition is not found", () => {
    const adv = buildStandardAdvisory("Dragonfruit", "Mysterious Wilt");

    expect(adv.crop).toBe("Dragonfruit");
    expect(adv.crop_fil).toBe("Dragonfruit");
    expect(adv.condition).toBe("Mysterious Wilt");
    expect(adv.vernacular_name).toBe("Dragonfruit - Mysterious Wilt");
    expect(adv.scientific_name).toBe("Dragonfruit sp.");
    expect(adv.en.title).toBe("Mysterious Wilt");
    expect(adv.en.remediation.cultural.length).toBeGreaterThan(0);
    expect(adv.fil.title).toBe("Mysterious Wilt");
    expect(adv.fil.remediation.cultural.length).toBeGreaterThan(0);
  });
});

describe("resolveActiveAdvisory", () => {
  const mockSpecimenAdvisory = {
    foliar_severity_pct: 22.4,
    disease_stage: "early" as const,
    prioritised_tier: "cultural" as const,
    en: {
      clinical_description: "English specimen description",
      symptom_profile: { spot_diameter: "2-3mm" },
      lesion_distribution: "Lower canopy",
      remediation: {
        cultural: ["Prune lower leaves."],
        organic: ["Apply neem."],
        chemical: ["Follow label."],
      },
    },
    fil: {
      clinical_description: "Filipino specimen description",
      symptom_profile: { spot_diameter: "2-3mm" },
      lesion_distribution: "Ibabang dahon",
      remediation: {
        cultural: ["Alisin ang apektadong dahon."],
        organic: ["Mag-neem oil."],
        chemical: ["Sundin ang label."],
      },
    },
  };

  const mockStandardAdvisory = {
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Bacterial Spot",
    condition_en: "Bacterial Leaf Spot",
    condition_fil: "Bakteryal na Batik",
    vernacular_name: "Bakteryal na Batik",
    scientific_name: "Xanthomonas perforans",
    en: {
      title: "Bacterial Leaf Spot",
      scientific_name: "Xanthomonas perforans",
      clinical_description: "Standard English",
      symptom_profile: { spot_diameter: "1-3mm" },
      remediation: {
        cultural: ["Standard cultural"],
        organic: ["Standard organic"],
        chemical: ["Standard chemical"],
      },
    },
    fil: {
      title: "Bakteryal na Batik",
      scientific_name: "Xanthomonas perforans",
      clinical_description: "Standard Filipino",
      symptom_profile: { spot_diameter: "1-3mm" },
      remediation: {
        cultural: ["Standard cultural fil"],
        organic: ["Standard organic fil"],
        chemical: ["Standard chemical fil"],
      },
    },
  };

  it("normalizes snake_case specimen advisory and returns specimen properties", () => {
    const record = {
      advisory_source: "specimen",
      specimen_advisory: mockSpecimenAdvisory,
      standard_advisory: mockStandardAdvisory,
    };
    const resEn = resolveActiveAdvisory(record, "en");
    expect(resEn.advisorySource).toBe("specimen");
    expect(resEn.isSpecimen).toBe(true);
    expect(resEn.isStandard).toBe(false);
    expect(resEn.isPending).toBe(false);
    expect(resEn.foliarSeverityPct).toBe(22.4);
    expect(resEn.diseaseStage).toBe("early");
    expect(resEn.prioritisedTier).toBe("cultural");
    expect(resEn.activeLangBlock?.clinical_description).toBe("English specimen description");

    const resFil = resolveActiveAdvisory(record, "fil");
    expect(resFil.activeLangBlock?.clinical_description).toBe("Filipino specimen description");
  });

  it("normalizes camelCase specimen advisory and returns specimen properties", () => {
    const record = {
      advisorySource: "specimen",
      specimenAdvisory: mockSpecimenAdvisory,
      standardAdvisory: mockStandardAdvisory,
    };
    const res = resolveActiveAdvisory(record, "en");
    expect(res.advisorySource).toBe("specimen");
    expect(res.isSpecimen).toBe(true);
    expect(res.foliarSeverityPct).toBe(22.4);
    expect(res.diseaseStage).toBe("early");
    expect(res.prioritisedTier).toBe("cultural");
  });

  it("resolves pending advisory correctly", () => {
    const record = {
      advisory_source: "pending",
      specimen_advisory: null,
      standard_advisory: mockStandardAdvisory,
    };
    const res = resolveActiveAdvisory(record);
    expect(res.advisorySource).toBe("pending");
    expect(res.isPending).toBe(true);
    expect(res.isSpecimen).toBe(false);
    expect(res.isStandard).toBe(false);
    expect(res.activeLangBlock?.clinical_description).toBe("Standard English");
  });

  it("resolves isAdvisoryLoading as pending", () => {
    const record = {
      isAdvisoryLoading: true,
      standard_advisory: mockStandardAdvisory,
    };
    const res = resolveActiveAdvisory(record);
    expect(res.isPending).toBe(true);
  });

  it("resolves standard advisory when advisorySource is standard or missing", () => {
    const record = {
      standard_advisory: mockStandardAdvisory,
    };
    const res = resolveActiveAdvisory(record);
    expect(res.advisorySource).toBe("standard");
    expect(res.isStandard).toBe(true);
    expect(res.isSpecimen).toBe(false);
    expect(res.foliarSeverityPct).toBeNull();
    expect(res.diseaseStage).toBeNull();
    expect(res.prioritisedTier).toBeNull();
    expect(res.activeLangBlock?.clinical_description).toBe("Standard English");
  });

  it("handles null or undefined records gracefully", () => {
    const res = resolveActiveAdvisory(null);
    expect(res.advisorySource).toBe("standard");
    expect(res.isStandard).toBe(true);
    expect(res.isSpecimen).toBe(false);
    expect(res.isPending).toBe(false);
  });

  describe("displayTitle resolution (ADR 0025 / Slice 1)", () => {
    it("(a) standard-advisory record with lang fil gives displayTitle equal to literal Filipino title", () => {
      const record = {
        standard_advisory: mockStandardAdvisory,
      };
      const res = resolveActiveAdvisory(record, "fil");
      expect(res.displayTitle).toBe("Bakteryal na Batik");
    });

    it("(b) specimen record whose fil block has no title, with standardAdvisory present, gives standard advisory Filipino title literal", () => {
      const record = {
        advisory_source: "specimen",
        specimen_advisory: mockSpecimenAdvisory,
        standard_advisory: mockStandardAdvisory,
      };
      const res = resolveActiveAdvisory(record, "fil");
      expect(res.displayTitle).toBe("Bakteryal na Batik");
    });

    it("(c) typeof displayTitle is always string or the value is null, never an object", () => {
      const records = [
        { standard_advisory: mockStandardAdvisory },
        null,
        {
          advisory_source: "specimen",
          specimen_advisory: mockSpecimenAdvisory,
          standard_advisory: null,
        },
      ];

      for (const rec of records) {
        const res = resolveActiveAdvisory(rec, "fil");
        const isStringOrNull = res.displayTitle === null || typeof res.displayTitle === "string";
        expect(isStringOrNull).toBe(true);
        // Ensure it is never a non-null object (e.g. accidentally returning an entire language block)
        const isNonNullObject = typeof res.displayTitle === "object" && res.displayTitle !== null;
        expect(isNonNullObject).toBe(false);
      }
    });
  });
});
