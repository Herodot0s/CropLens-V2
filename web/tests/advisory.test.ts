import { describe, it, expect } from "vitest";
import * as advisoryModule from "@/lib/advisory";
import {
  resolveAdvisorySource,
  resolveActiveAdvisory,
  resolveEtiologyCategory,
  parseDirectives,
  parseSymptomProfile,
  capitalizeDirective,
  formatShortPublisher,
  resolveCitationChips,
  sanitizeVerifierRationale,
  CONFIDENCE_BAND_COPY,
  type AdvisoryReference,
  type StandardAdvisory,
  type ResolvedCitationChip,
} from "@/lib/advisory";
import {
  buildStandardAdvisory,
  enrichStandardAdvisory,
  getAllDiagnosticClasses,
} from "@/lib/advisory-server";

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
    expect(adv.vernacular_name).toBe("Bacterial Spot sa Kamatis");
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
    expect(adv.fil.title).toBe("Bacterial Spot sa Kamatis");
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

  it("disambiguates (crop, condition) and supports bilingual crop aliases and healthy aliases", () => {
    const eggplantCercospora = buildStandardAdvisory("talong", "Cercospora Leaf Spot");
    const okraCercospora = buildStandardAdvisory("Okra", "Cercospora Leaf Spot");
    expect(eggplantCercospora.crop).toBe("Eggplant");
    expect(eggplantCercospora.scientific_name).toContain("melongenae");
    expect(okraCercospora.crop).toBe("Okra");
    expect(okraCercospora.scientific_name).toContain("abelmoschi");

    const tomatoHealthy = buildStandardAdvisory("kamatis", "Healthy");
    const okraHealthy = buildStandardAdvisory("Okra", "Healthy");
    const tomatoLegacyHealthy = buildStandardAdvisory("Tomato", "Fresh Tomato Leaf");
    const eggplantHealthyAlias = buildStandardAdvisory("Eggplant", "Healthy");
    expect(tomatoHealthy.scientific_name).toContain("Solanum lycopersicum");
    expect(okraHealthy.scientific_name).toContain("Abelmoschus esculentus");
    expect(tomatoLegacyHealthy.scientific_name).toContain("Solanum lycopersicum");
    expect(eggplantHealthyAlias.condition).toBe("Fresh Eggplant Leaf");
    expect(eggplantHealthyAlias.scientific_name).toContain("Solanum melongena");

    const canonicalFallback = buildStandardAdvisory("Tomato", "Unknown Leaf Spot");
    expect(canonicalFallback.crop).toBe("Tomato");
    expect(canonicalFallback.crop_fil).toBe("Kamatis");
    expect(canonicalFallback.scientific_name).toBe("Tomato sp.");
    expect(canonicalFallback.en.remediation.cultural.length).toBeGreaterThan(0);

    // Explicit canonical crop must NOT fall back across crops to another crop's class
    const crossCropRejected = buildStandardAdvisory("Tomato", "Cercospora Leaf Spot");
    expect(crossCropRejected.crop).toBe("Tomato");
    expect(crossCropRejected.crop_fil).toBe("Kamatis");
    expect(crossCropRejected.condition).toBe("Cercospora Leaf Spot");
    expect(crossCropRejected.scientific_name).toBe("Tomato sp.");
    expect(crossCropRejected.references).toEqual([]);
    expect(crossCropRejected.en.remediation.cultural).toEqual(
      canonicalFallback.en.remediation.cultural
    );

    // Condition-only lookup applies only when crop is omitted/empty/auto
    const autoConditionLookup = buildStandardAdvisory("auto", "Early Blight");
    expect(autoConditionLookup.crop).toBe("Tomato");
    expect(autoConditionLookup.scientific_name).toBe("Alternaria solani Sorauer");
    const emptyConditionLookup = buildStandardAdvisory("", "Early Blight");
    expect(emptyConditionLookup.crop).toBe("Tomato");
    expect(emptyConditionLookup.scientific_name).toBe("Alternaria solani Sorauer");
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
    condition_fil: "Bacterial Spot sa Kamatis",
    vernacular_name: "Bacterial Spot sa Kamatis",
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
      title: "Bacterial Spot sa Kamatis",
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
      expect(res.displayTitle).toBe("Bacterial Spot sa Kamatis");
    });

    it("(b) specimen record whose fil block has no title, with standardAdvisory present, gives standard advisory Filipino title literal", () => {
      const record = {
        advisory_source: "specimen",
        specimen_advisory: mockSpecimenAdvisory,
        standard_advisory: mockStandardAdvisory,
      };
      const res = resolveActiveAdvisory(record, "fil");
      expect(res.displayTitle).toBe("Bacterial Spot sa Kamatis");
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

  describe("results view model (Ticket 01 / ADR-0030)", () => {
    const sampleRefs: AdvisoryReference[] = [
      {
        id: "fpa-2024-registered",
        title: "FPA List of Registered Agricultural Pesticides",
        publisher: "Fertilizer and Pesticide Authority (FPA)",
        year: 2024,
        url: "https://fpa.da.gov.ph/registered-products",
        tier: 1,
        kind: "government",
      },
      {
        id: "cabi-xanthomonas",
        title: "Xanthomonas perforans (bacterial spot of tomato)",
        publisher: "CABI Compendium",
        year: 2023,
        url: "https://www.cabidigitallibrary.org/doi/10.1079/cabicompendium.56958",
        tier: 2,
        kind: "compendium",
      },
    ];

    const standardWithRefs: StandardAdvisory = {
      ...mockStandardAdvisory,
      references: sampleRefs,
      reviewed_by: null,
      reviewed_at: null,
    };

    it("returns safe defaults for null and undefined records", () => {
      for (const input of [null, undefined]) {
        const res = resolveActiveAdvisory(input, "en");
        expect(res.confidenceBand).toBe("low");
        expect(res.isHealthy).toBe(false);
        expect(res.provenance).toBe("standard");
        expect(res.visibleTiers).toEqual([]);
        expect(res.chemicalWithheldReason).toBeNull();
        expect(res.symptomRows).toEqual([]);
        expect(res.absentTraits).toEqual([]);
        expect(res.references).toEqual([]);
        expect(res.review).toEqual({ reviewedBy: null, reviewedAt: null });
        expect(res.prioritisedTier).toBeNull();
      }
    });

    it.each([
      { confidence: 0.0, expected: "low" },
      { confidence: 0.4999, expected: "low" },
      { confidence: 0.5, expected: "moderate" },
      { confidence: 0.63, expected: "moderate" },
      { confidence: 0.7499, expected: "moderate" },
      { confidence: 0.75, expected: "high" },
      { confidence: 0.96, expected: "high" },
      { confidence: 1.0, expected: "high" },
    ])("maps confidence $confidence to band '$expected'", ({ confidence, expected }) => {
      const res = resolveActiveAdvisory(
        {
          confidence,
          condition: "Bacterial Spot",
          standard_advisory: standardWithRefs,
        },
        "en"
      );
      expect(res.confidenceBand).toBe(expected);
    });

    it("resolves confidence from top_diagnoses / topDiagnoses fallback and defaults omitted confidence on non-null record to high", () => {
      const fromSnakeTop = resolveActiveAdvisory({
        top_diagnoses: [{ condition: "Bacterial Spot", confidence: 0.45 }],
        standard_advisory: standardWithRefs,
      });
      expect(fromSnakeTop.confidenceBand).toBe("low");

      const fromCamelTop = resolveActiveAdvisory({
        topDiagnoses: [{ condition: "Bacterial Spot", confidence: 0.62 }],
        standard_advisory: standardWithRefs,
      });
      expect(fromCamelTop.confidenceBand).toBe("moderate");

      const legacyOmitted = resolveActiveAdvisory({
        standard_advisory: standardWithRefs,
      });
      expect(legacyOmitted.confidenceBand).toBe("high");
    });

    it.each([
      {
        name: "specimen record",
        record: {
          advisory_source: "specimen",
          confidence: 0.88,
          condition: "Bacterial Spot",
          specimen_advisory: mockSpecimenAdvisory,
          standard_advisory: standardWithRefs,
        },
        expectedProvenance: "specimen",
        expectedPrioritised: "cultural",
      },
      {
        name: "standard record",
        record: {
          advisory_source: "standard",
          confidence: 0.88,
          condition: "Bacterial Spot",
          standard_advisory: standardWithRefs,
        },
        expectedProvenance: "standard",
        expectedPrioritised: null,
      },
      {
        name: "pending record",
        record: {
          advisory_source: "pending",
          confidence: 0.88,
          condition: "Bacterial Spot",
          specimen_advisory: null,
          standard_advisory: standardWithRefs,
        },
        expectedProvenance: "standard",
        expectedPrioritised: null,
      },
    ])(
      "passes provenance, references, review, and specimen-only prioritisedTier for $name",
      ({ record, expectedProvenance, expectedPrioritised }) => {
        const res = resolveActiveAdvisory(record, "en");
        expect(res.provenance).toBe(expectedProvenance);
        expect(res.prioritisedTier).toBe(expectedPrioritised);
        expect(res.references).toEqual(sampleRefs);
        expect(res.review).toEqual({ reviewedBy: null, reviewedAt: null });
      }
    );

    it("passes through non-null review metadata and defaults safely when references/review are absent", () => {
      const reviewed = resolveActiveAdvisory({
        confidence: 0.9,
        condition: "Bacterial Spot",
        standard_advisory: {
          ...mockStandardAdvisory,
          references: sampleRefs,
          reviewed_by: "Dr. Maria Santos",
          reviewed_at: "2026-11-16",
        },
      });
      expect(reviewed.review).toEqual({
        reviewedBy: "Dr. Maria Santos",
        reviewedAt: "2026-11-16",
      });
      expect(reviewed.references).toHaveLength(2);

      const unannotated = resolveActiveAdvisory({
        confidence: 0.9,
        condition: "Bacterial Spot",
        standard_advisory: mockStandardAdvisory,
      });
      expect(unannotated.references).toEqual([]);
      expect(unannotated.review).toEqual({ reviewedBy: null, reviewedAt: null });
    });

    it("resolves isHealthy across condition, predictedCondition, predicted_crop, legacy healthy aliases, and standardAdvisory.condition", () => {
      expect(
        resolveActiveAdvisory({ confidence: 0.95, condition: "Healthy" }).isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({ confidence: 0.95, predictedCondition: "Fresh Eggplant Leaf" })
          .isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({
          confidence: 0.95,
          predicted_crop: "Tomato",
          condition: "Fresh Tomato Leaf",
        }).isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({
          confidence: 0.95,
          condition: "Fresh Healthy Leaf",
        }).isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({
          confidence: 0.95,
          standard_advisory: { ...mockStandardAdvisory, condition: "Healthy" },
        }).isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({ confidence: 0.95, condition: "Bacterial Spot" }).isHealthy
      ).toBe(false);
      expect(resolveEtiologyCategory("Cercospora Leaf Spot", "Okra")).toBe("Fungal");
      expect(resolveEtiologyCategory("Leaf Wilt", "Eggplant")).toBe("Bacterial");
    });

    it.each([
      {
        label: "disease at high confidence (0.75)",
        condition: "Bacterial Spot",
        confidence: 0.75,
        expectedTiers: ["cultural", "organic", "chemical"],
        expectedReason: null,
      },
      {
        label: "disease at moderate confidence (0.50)",
        condition: "Bacterial Spot",
        confidence: 0.5,
        expectedTiers: ["cultural", "organic", "chemical"],
        expectedReason: null,
      },
      {
        label: "disease at moderate upper boundary (0.7499)",
        condition: "Bacterial Spot",
        confidence: 0.7499,
        expectedTiers: ["cultural", "organic", "chemical"],
        expectedReason: null,
      },
      {
        label: "disease at low confidence boundary (0.4999)",
        condition: "Bacterial Spot",
        confidence: 0.4999,
        expectedTiers: ["cultural", "organic"],
        expectedReason: "low_confidence",
      },
      {
        label: "healthy class at high confidence (0.98)",
        condition: "Healthy",
        confidence: 0.98,
        expectedTiers: ["cultural", "organic"],
        expectedReason: "healthy",
      },
      {
        label: "Fresh Eggplant Leaf at low confidence (0.35)",
        condition: "Fresh Eggplant Leaf",
        confidence: 0.35,
        expectedTiers: ["cultural", "organic"],
        expectedReason: "healthy",
      },
    ])(
      "computes visibleTiers and chemicalWithheldReason for $label",
      ({ condition, confidence, expectedTiers, expectedReason }) => {
        const res = resolveActiveAdvisory(
          {
            advisory_source: "standard",
            condition,
            confidence,
            standard_advisory: { ...standardWithRefs, condition },
          },
          "en"
        );
        expect(res.visibleTiers).toEqual(expectedTiers);
        expect(res.chemicalWithheldReason).toBe(expectedReason);
      }
    );

    it("excludes empty tiers from activeLangBlock and supports string or string[] record.remediation", () => {
      const sparseStandard = resolveActiveAdvisory(
        {
          confidence: 0.9,
          condition: "Tobacco Mosaic Virus",
          standard_advisory: {
            ...standardWithRefs,
            condition: "Tobacco Mosaic Virus",
            en: {
              ...standardWithRefs.en,
              remediation: {
                cultural: ["Disinfect tools."],
                organic: ["  ", ""],
                chemical: [],
              },
            },
          },
        },
        "en"
      );
      expect(sparseStandard.visibleTiers).toEqual(["cultural"]);
      expect(sparseStandard.chemicalWithheldReason).toBeNull();

      const legacyStringRecord = resolveActiveAdvisory(
        {
          advisory_source: "none",
          confidence: 0.85,
          condition: "Early Blight",
          remediation: {
            cultural: "Stake plants; Mulch beds",
            organic: "   ",
            chemical: ["Rotate azoxystrobin"],
          },
        },
        "en"
      );
      expect(legacyStringRecord.visibleTiers).toEqual(["cultural", "chemical"]);

      const legacyLowConfidence = resolveActiveAdvisory(
        {
          advisory_source: "none",
          confidence: 0.4,
          condition: "Early Blight",
          remediation: {
            cultural: "Stake plants",
            organic: "",
            chemical: "Rotate azoxystrobin",
          },
        },
        "en"
      );
      expect(legacyLowConfidence.visibleTiers).toEqual(["cultural"]);
      expect(legacyLowConfidence.chemicalWithheldReason).toBe("low_confidence");

      const emptyAll = resolveActiveAdvisory(
        {
          confidence: 0.9,
          condition: "Early Blight",
          remediation: { cultural: "", organic: " ; ", chemical: [] },
        },
        "en"
      );
      expect(emptyAll.visibleTiers).toEqual([]);
    });

    it("parseDirectives parses strings and arrays cleanly without hard-coded fallbacks", () => {
      expect(parseDirectives("Prune lower leaves; Burn debris.")).toEqual([
        "Prune lower leaves",
        "Burn debris.",
      ]);
      expect(parseDirectives(["  Step 1 ", "", "Step 2"])).toEqual(["Step 1", "Step 2"]);
      expect(parseDirectives("")).toEqual([]);
      expect(parseDirectives(null)).toEqual([]);
    });

    it("capitalizeDirective trims and uppercases leading ASCII lowercase letters only", () => {
      expect(capitalizeDirective("prune lower leaves")).toBe("Prune lower leaves");
      expect(capitalizeDirective("  apply neem oil  ")).toBe("Apply neem oil");
      expect(capitalizeDirective("Already capitalized")).toBe("Already capitalized");
      expect(capitalizeDirective("50-mesh insect screen")).toBe("50-mesh insect screen");
      expect(capitalizeDirective("- bullet item")).toBe("- bullet item");
      expect(capitalizeDirective("   ")).toBe("");
      expect(capitalizeDirective("")).toBe("");
    });

    it("capitalizes every directive returned by parseDirectives and retires client dose-stripping helpers", () => {
      expect("splitRemediationDirectives" in advisoryModule).toBe(false);
      expect("stripDoseExpressions" in advisoryModule).toBe(false);

      expect(parseDirectives("prune lower leaves; wash foliage; 50-mesh screen.")).toEqual([
        "Prune lower leaves",
        "Wash foliage",
        "50-mesh screen.",
      ]);
      expect(parseDirectives("prune leaves. burn debris.")).toEqual([
        "Prune leaves",
        "Burn debris",
      ]);
      expect(parseDirectives(["  prune lower leaves ", "", "apply neem"])).toEqual([
        "Prune lower leaves",
        "Apply neem",
      ]);
      expect(
        parseDirectives(
          "inspect undersides weekly; wash foliage; prune infested leaves"
        )
      ).toEqual([
        "Inspect undersides weekly",
        "Wash foliage",
        "Prune infested leaves",
      ]);
    });

    it.each([
      {
        label: "EN pest traits (Absent and empty)",
        lang: "en",
        profile: {
          spot_diameter: "1-2mm shot-holes",
          chlorotic_halo: "Narrow necrotic margin",
          concentric_rings: "Absent",
          sporulation: "Absent (chewing insect damage)",
          leaf_texture: "   ",
        },
        expectedPresent: ["spot_diameter", "chlorotic_halo"],
        expectedAbsent: ["concentric_rings", "sporulation", "leaf_texture"],
        sampleAbsentLabel: "Concentric Rings",
      },
      {
        label: "EN N/A and Not-* absent variants",
        lang: "en",
        profile: {
          spot_diameter: "None (zero lesions present)",
          chlorotic_halo: "N/A",
          concentric_rings: "Not applicable",
          sporulation: "Not observed / unrecorded",
          leaf_texture: "Not present",
        },
        expectedPresent: [],
        expectedAbsent: [
          "spot_diameter",
          "chlorotic_halo",
          "concentric_rings",
          "sporulation",
          "leaf_texture",
        ],
        sampleAbsentLabel: "Spot Diameter",
      },
      {
        label: "FIL pest and OOD absent variants",
        lang: "fil",
        profile: {
          spot_diameter: "1-2mm na maliliit na bilog na butas",
          chlorotic_halo: "Walang nakitang halo",
          concentric_rings: "Wala",
          sporulation: "Wala (kagat ng insekto ang sira)",
          leaf_texture: "Hindi applicable",
        },
        expectedPresent: ["spot_diameter"],
        expectedAbsent: ["chlorotic_halo", "concentric_rings", "sporulation", "leaf_texture"],
        sampleAbsentLabel: "Parang Target na Guhit",
      },
      {
        label: "EN possible-presence exception ('Absent or very faint ring')",
        lang: "en",
        profile: {
          spot_diameter: "2-5mm circular spots",
          chlorotic_halo: "Narrow yellow margin",
          concentric_rings: "Absent or very faint ring",
          sporulation: "Black pepper-like pycnidia",
          leaf_texture: "Brittle centers",
        },
        expectedPresent: [
          "spot_diameter",
          "chlorotic_halo",
          "concentric_rings",
          "sporulation",
          "leaf_texture",
        ],
        expectedAbsent: [],
        sampleAbsentLabel: null,
      },
      {
        label: "FIL possible-presence exceptions ('Wala o ...' and 'Halos walang ...')",
        lang: "fil",
        profile: {
          spot_diameter: "2-5mm na bilog na spots",
          chlorotic_halo: "Halos walang paninilaw sa una",
          concentric_rings: "Wala o sobrang labo ng guhit",
          sporulation: "Kitang-kitang black dots",
          leaf_texture: "Malutong",
        },
        expectedPresent: [
          "spot_diameter",
          "chlorotic_halo",
          "concentric_rings",
          "sporulation",
          "leaf_texture",
        ],
        expectedAbsent: [],
        sampleAbsentLabel: null,
      },
    ])(
      "splits symptomRows and absentTraits for $label",
      ({ lang, profile, expectedPresent, expectedAbsent, sampleAbsentLabel }) => {
        const block = lang === "fil" ? "fil" : "en";
        const res = resolveActiveAdvisory(
          {
            confidence: 0.9,
            condition: "Flea Beetles",
            standard_advisory: {
              ...standardWithRefs,
              [block]: {
                ...standardWithRefs[block],
                symptom_profile: profile,
              },
            },
          },
          lang
        );

        expect(res.symptomRows.map((r) => r.key)).toEqual(expectedPresent);
        expect(res.absentTraits.map((r) => r.key)).toEqual(expectedAbsent);

        for (const entry of [...res.symptomRows, ...res.absentTraits]) {
          expect(entry.labelEn.length).toBeGreaterThan(0);
          expect(entry.labelFil.length).toBeGreaterThan(0);
          expect(entry.label).toBe(lang === "fil" ? entry.labelFil : entry.labelEn);
        }

        if (sampleAbsentLabel) {
          expect(res.absentTraits.map((r) => r.label)).toContain(sampleAbsentLabel);
        }
      }
    );

    it("falls back to record.symptoms when activeLangBlock has no symptom_profile", () => {
      const res = resolveActiveAdvisory(
        {
          advisory_source: "none",
          confidence: 0.82,
          condition: "Aphids",
          symptoms: {
            spot_diameter: "1-2mm colonies",
            concentric_rings: "Absent",
          },
        },
        "en"
      );

      expect(res.symptomRows).toEqual([
        {
          key: "spot_diameter",
          label: "Spot Diameter",
          labelEn: "Spot Diameter",
          labelFil: "Laki at Hugis ng Spots",
          value: "1-2mm colonies",
          citations: [],
        },
      ]);
      expect(res.absentTraits).toEqual([
        {
          key: "concentric_rings",
          label: "Concentric Rings",
          labelEn: "Concentric Rings",
          labelFil: "Parang Target na Guhit",
          value: "Absent",
        },
      ]);
      expect(parseSymptomProfile(null, "en")).toEqual({ symptomRows: [], absentTraits: [] });

      // Ensure CANONICAL_SYMPTOM_TRAITS derives labels from i18n.ts without duplicated labelFil strings
      expect("labelFil" in advisoryModule.CANONICAL_SYMPTOM_TRAITS[0]).toBe(false);
      const filParsed = parseSymptomProfile(
        {
          spot_diameter: "2mm",
          chlorotic_halo: "Dilaw",
          concentric_rings: "Guhit",
          sporulation: "Amag",
          leaf_texture: "Makunat",
        },
        "fil"
      );
      expect(filParsed.symptomRows.map((r) => r.label)).toEqual([
        "Laki at Hugis ng Spots",
        "Dilaw na Gilid",
        "Parang Target na Guhit",
        "Amag o Itim na Tuldok",
        "Texture ng Dahon",
      ]);
    });

    it("normalizes all 24 Diagnostic Classes consistently across EN and FIL", () => {
      const classes = getAllDiagnosticClasses();
      expect(classes).toHaveLength(24);

      for (const entry of classes) {
        const enRes = resolveActiveAdvisory(
          {
            advisory_source: "standard",
            confidence: 0.9,
            condition: entry.condition,
            standard_advisory: entry.standardAdvisory,
          },
          "en"
        );
        const filRes = resolveActiveAdvisory(
          {
            advisory_source: "standard",
            confidence: 0.9,
            condition: entry.condition,
            standard_advisory: entry.standardAdvisory,
          },
          "fil"
        );

        expect(enRes.symptomRows.map((r) => r.key)).toEqual(
          filRes.symptomRows.map((r) => r.key)
        );
        expect(enRes.absentTraits.map((r) => r.key)).toEqual(
          filRes.absentTraits.map((r) => r.key)
        );
        expect(enRes.symptomRows.length + enRes.absentTraits.length).toBe(5);
      }

      // Spot-check Septoria Leaf Spot (class 20) preserves concentric_rings ("Absent or very faint ring")
      const septoria = classes.find((c) => c.classId === 20)!;
      const septoriaEn = resolveActiveAdvisory(
        { condition: septoria.condition, confidence: 0.9, standard_advisory: septoria.standardAdvisory },
        "en"
      );
      expect(septoriaEn.absentTraits).toEqual([]);
      expect(septoriaEn.symptomRows.map((r) => r.key)).toContain("concentric_rings");
    });
  });

  describe("server builder & catalog advisory references pass-through (Ticket 02)", () => {
    it("buildStandardAdvisory attaches curated Tomato references and null review metadata", () => {
      const earlyBlight = buildStandardAdvisory("Tomato", "Early Blight");
      expect(Array.isArray(earlyBlight.references)).toBe(true);
      expect(earlyBlight.references!.length).toBeGreaterThanOrEqual(3);
      expect(earlyBlight.reviewed_by).toBeNull();
      expect(earlyBlight.reviewed_at).toBeNull();
      expect(earlyBlight.references!.some((r) => r.url.startsWith("https://"))).toBe(true);

      const tylcv = buildStandardAdvisory("Tomato", "Yellow Leaf Curl Virus");
      expect(Array.isArray(tylcv.references)).toBe(true);
      expect(tylcv.references!.some((r) => r.id === "dost-pcaarrd-tomato-2021")).toBe(true);
      expect(tylcv.reviewed_by).toBeNull();
      expect(tylcv.reviewed_at).toBeNull();
    });

    it("buildStandardAdvisory fallback returns empty references and null review metadata", () => {
      const fallback = buildStandardAdvisory("Dragonfruit", "Unknown Condition");
      expect(fallback.references).toEqual([]);
      expect(fallback.reviewed_by).toBeNull();
      expect(fallback.reviewed_at).toBeNull();
    });

    it("getAllDiagnosticClasses exposes the same references and chemical reference_ids for all 10 Tomato classes", () => {
      const classes = getAllDiagnosticClasses();
      const tomatoClasses = classes.filter((c) => c.crop === "Tomato");
      expect(tomatoClasses).toHaveLength(10);

      for (const entry of tomatoClasses) {
        const built = buildStandardAdvisory(entry.crop, entry.condition);
        expect(entry.standardAdvisory.references).toEqual(built.references);
        expect(entry.standardAdvisory.references!.length).toBeGreaterThanOrEqual(3);
        expect(entry.standardAdvisory.reviewed_by).toBeNull();
        expect(entry.standardAdvisory.reviewed_at).toBeNull();

        for (const chem of entry.chemical_allowlist) {
          expect(Array.isArray(chem.reference_ids)).toBe(true);
          expect(chem.reference_ids!.length).toBeGreaterThan(0);
        }
      }

      const targetSpot = tomatoClasses.find((c) => c.classId === 22)!;
      expect(targetSpot.chemical_allowlist.map((c) => c.id)).toEqual(["pyraclostrobin", "fluopyram"]);
    });
  });

  describe("citation chip helpers (formatShortPublisher & resolveCitationChips)", () => {
    it.each([
      {
        publisher: "Department of Agriculture - Agricultural Training Institute (DA-ATI)",
        expected: "DA-ATI",
      },
      {
        publisher: "Fertilizer and Pesticide Authority (FPA)",
        expected: "FPA",
      },
      {
        publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
        expected: "DA-BPI",
      },
      {
        publisher: "DOST-PCAARRD (DOST-PCAARRD)",
        expected: "DOST-PCAARRD",
      },
      {
        publisher: "DOST-PCAARRD",
        expected: "DOST-PCAARRD",
      },
      {
        publisher: "Department of Agriculture - Regional Field Office No. 02 (DA-RFO 02)",
        expected: "DA-RFO 02",
      },
      {
        publisher: "University of California Statewide IPM Program (UC IPM)",
        expected: "UC IPM",
      },
      {
        publisher: "UC IPM",
        expected: "UC IPM",
      },
      {
        publisher: "Cornell Vegetables / Cornell Cooperative Extension",
        expected: "Cornell",
      },
      {
        publisher: "Penn State Extension",
        expected: "Penn State",
      },
      {
        publisher: "World Vegetable Center / Frontiers in Sustainable Food Systems",
        expected: "WorldVeg",
      },
      {
        publisher: "AVRDC - The World Vegetable Center",
        expected: "WorldVeg",
      },
      {
        publisher: "CABI Compendium",
        expected: "CABI",
      },
      {
        publisher: "American Phytopathological Society",
        expected: "APS",
      },
      {
        publisher: "APS Press",
        expected: "APS",
      },
      {
        publisher: "Plant Pathology & Quarantine",
        expected: "PPQ",
      },
      {
        publisher: "University of the Philippines Los Baños UKDR",
        expected: "UPLB",
      },
      {
        publisher:
          "Department of Agriculture - Bureau of Agriculture and Fisheries Standards (DA-BAFS)",
        expected: "DA-BAFS",
      },
      {
        publisher:
          "Department of Agriculture - Bureau of Agricultural Research (DA-BAR) & UPLB",
        expected: "DA-BAR",
      },
      {
        publisher:
          "Department of Agriculture - Philippine Rice Research Institute (DA-PhilRice)",
        expected: "DA-PhilRice",
      },
      {
        publisher: "Visayas State University - Annals of Tropical Research",
        expected: "VSU",
      },
      {
        publisher:
          "Benguet State University - Mountain Journal of Science and Interdisciplinary Research",
        expected: "BSU",
      },
      {
        publisher: "University of Florida IFAS Extension",
        expected: "UF/IFAS",
      },
      {
        publisher: "UF/IFAS Extension",
        expected: "UF/IFAS",
      },
      {
        publisher: "University of Minnesota Extension",
        expected: "UMN Extension",
      },
      {
        publisher: "Clemson Cooperative Extension",
        expected: "Clemson",
      },
      {
        publisher: "NC State Extension - Plant Pathology",
        expected: "NC State Extension",
      },
      {
        publisher: "Frontiers in Plant Science / Crop Pathology",
        expected: "Frontiers in Plant Science",
      },
      {
        publisher: "Capsicum Research Institute",
        expected: "Capsicum Research Institute",
      },
    ])("formats '$publisher' as '$expected'", ({ publisher, expected }) => {
      expect(formatShortPublisher(publisher)).toBe(expected);
    });

    it("resolves numbered, deduplicated, ordered citation chips and skips invalid/unsafe refs", () => {
      const refs: AdvisoryReference[] = [
        {
          id: "fpa-2026",
          title: "List of Registered Agricultural Pesticides",
          publisher: "Fertilizer and Pesticide Authority (FPA)",
          year: 2026,
          url: "https://fpa.da.gov.ph/resources/reports/registered-products/",
          tier: 1,
          kind: "government",
        },
        {
          id: "da-bpi-2024",
          title: "Tomato Production Guide",
          publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
          year: 2024,
          url: "https://bpi.da.gov.ph/tomato-guide",
          tier: 1,
          kind: "government",
        },
        {
          id: "cornell-2022",
          title: "Tomato Leaf Mold Management",
          publisher: "Cornell Vegetables / Cornell Cooperative Extension",
          year: 2022,
          url: "https://vegetablemdonline.ppath.cornell.edu/tomato-leaf-mold",
          tier: 2,
          kind: "extension",
        },
        {
          id: "bad-http-ref",
          title: "Insecure HTTP Source",
          publisher: "CABI Compendium",
          year: 2021,
          url: "http://example.org/insecure",
          tier: 2,
          kind: "compendium",
        },
        {
          id: "empty-url-ref",
          title: "Empty URL Source",
          publisher: "APS",
          year: 2020,
          url: "   ",
          tier: 2,
          kind: "journal",
        },
      ];

      const chips: ResolvedCitationChip[] = resolveCitationChips(
        ["cornell-2022", "unknown-id", "fpa-2026", "cornell-2022", "bad-http-ref", "empty-url-ref"],
        refs
      );

      expect(chips).toEqual([
        {
          id: "cornell-2022",
          index: 3,
          shortPublisher: "Cornell",
          year: 2022,
          label: "3 · Cornell 2022",
          title: "Tomato Leaf Mold Management",
          publisher: "Cornell Vegetables / Cornell Cooperative Extension",
          tooltip: "Tomato Leaf Mold Management — Cornell Vegetables / Cornell Cooperative Extension (2022)",
          url: "https://vegetablemdonline.ppath.cornell.edu/tomato-leaf-mold",
          tier: 2,
        },
        {
          id: "fpa-2026",
          index: 1,
          shortPublisher: "FPA",
          year: 2026,
          label: "1 · FPA 2026",
          title: "List of Registered Agricultural Pesticides",
          publisher: "Fertilizer and Pesticide Authority (FPA)",
          tooltip: "List of Registered Agricultural Pesticides — Fertilizer and Pesticide Authority (FPA) (2026)",
          url: "https://fpa.da.gov.ph/resources/reports/registered-products/",
          tier: 1,
        },
      ]);

      expect(resolveCitationChips(null, refs)).toEqual([]);
      expect(resolveCitationChips(["fpa-2026"], null)).toEqual([]);
      expect(resolveCitationChips([], refs)).toEqual([]);
    });
  });

  describe("per-directive, per-symptom, and clinical citation resolution in resolveActiveAdvisory", () => {
    const curatedRefs: AdvisoryReference[] = [
      {
        id: "fpa-registered-pesticides-2026",
        title: "List of Registered Agricultural Pesticides",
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
        url: "https://bpi.da.gov.ph/tomato-guide",
        tier: 1,
        kind: "government",
      },
      {
        id: "cornell-tomato-leaf-mold",
        title: "Tomato Leaf Mold",
        publisher: "Cornell Vegetables / Cornell Cooperative Extension",
        year: 2022,
        url: "https://vegetablemdonline.ppath.cornell.edu/tomato-leaf-mold",
        tier: 2,
        kind: "extension",
      },
      {
        id: "psu-leaf-mold-high-tunnels",
        title: "Leaf Mold in High Tunnel Tomatoes",
        publisher: "Penn State Extension",
        year: 2025,
        url: "https://extension.psu.edu/leaf-mold-in-high-tunnels",
        tier: 2,
        kind: "extension",
      },
    ];

    const fullStandardAdvisory: StandardAdvisory = {
      crop: "Tomato",
      crop_fil: "Kamatis",
      condition: "Leaf Mold",
      condition_en: "Leaf Mold",
      condition_fil: "Leaf Mold sa Kamatis",
      vernacular_name: "Leaf Mold sa Kamatis",
      scientific_name: "Passalora fulva",
      references: curatedRefs,
      remediation_references: {
        cultural: [["cornell-tomato-leaf-mold"], ["da-bpi-tomato-2024", "psu-leaf-mold-high-tunnels"]],
        organic: [["da-bpi-tomato-2024"]],
        chemical: [["fpa-registered-pesticides-2026", "cornell-tomato-leaf-mold"]],
      },
      symptom_references: {
        spot_diameter: ["cornell-tomato-leaf-mold"],
        chlorotic_halo: ["cornell-tomato-leaf-mold"],
        sporulation: ["psu-leaf-mold-high-tunnels"],
      },
      clinical_references: ["cornell-tomato-leaf-mold", "da-bpi-tomato-2024"],
      claim_references: {
        "85%": ["psu-leaf-mold-high-tunnels"],
        "2": ["da-bpi-tomato-2024"],
      },
      reviewed_by: null,
      reviewed_at: null,
      en: {
        title: "Leaf Mold",
        scientific_name: "Passalora fulva",
        clinical_description: "Olive-green velvety mold favored above 85% relative humidity.",
        symptom_profile: {
          spot_diameter: "12-15mm pale green spots",
          chlorotic_halo: "Yellow patches developing above 85% RH",
          concentric_rings: "Absent",
          sporulation: "Olive-green mold on undersides",
          leaf_texture: "Velvety underside, papery when dry",
        },
        remediation: {
          cultural: [
            "Keep relative humidity below 85%",
            "Drip-irrigate",
            "Prune lower leaves for airflow",
          ],
          organic: ["Apply copper soap spray"],
          chemical: ["Apply registered fungicide per label"],
        },
      },
      fil: {
        title: "Leaf Mold sa Kamatis",
        scientific_name: "Passalora fulva",
        clinical_description: "Olive-green na amag sa ilalim ng dahon.",
        symptom_profile: {
          spot_diameter: "12-15mm na maputlang spots",
          chlorotic_halo: "Naninilaw kapag lampas 85% ang humidity",
          concentric_rings: "Wala",
          sporulation: "Olive-green na amag sa ilalim",
          leaf_texture: "Malambot at parang velvet",
        },
        remediation: {
          cultural: [
            "Panatilihing below 85% ang humidity",
            "Gumamit ng drip irrigation",
            "Bawasan ang mga dahon sa ibaba",
          ],
          organic: ["Mag-spray ng copper soap"],
          chemical: ["Gumamit ng registered fungicide ayon sa label"],
        },
      },
    };

    it("returns empty directiveCitations and clinicalCitations for null/undefined records", () => {
      for (const input of [null, undefined]) {
        const res = resolveActiveAdvisory(input, "en");
        expect(res.directiveCitations).toEqual({ cultural: [], organic: [], chemical: [] });
        expect(res.clinicalCitations).toEqual([]);
      }
    });

    it("resolves per-directive, per-symptom (with boundary-safe claim_references merge), and clinical citations for Standard Advisory", () => {
      const res = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.91,
          condition: "Leaf Mold",
          standard_advisory: fullStandardAdvisory,
        },
        "en"
      );

      expect(res.clinicalCitations.map((c) => c.id)).toEqual([
        "cornell-tomato-leaf-mold",
        "da-bpi-tomato-2024",
      ]);

      // Cultural has 3 directives while remediation_references.cultural has 2 entries -> index 2 falls back to deduplicated tier union
      expect(res.directiveCitations.cultural).toHaveLength(3);
      expect(res.directiveCitations.cultural[0].map((c) => c.label)).toEqual(["3 · Cornell 2022"]);
      expect(res.directiveCitations.cultural[1].map((c) => c.label)).toEqual([
        "2 · DA-BPI 2024",
        "4 · Penn State 2025",
      ]);
      expect(res.directiveCitations.cultural[2].map((c) => c.id)).toEqual([
        "cornell-tomato-leaf-mold",
        "da-bpi-tomato-2024",
        "psu-leaf-mold-high-tunnels",
      ]);

      expect(res.directiveCitations.organic).toHaveLength(1);
      expect(res.directiveCitations.organic[0].map((c) => c.id)).toEqual(["da-bpi-tomato-2024"]);

      expect(res.directiveCitations.chemical).toHaveLength(1);
      expect(res.directiveCitations.chemical[0].map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
        "cornell-tomato-leaf-mold",
      ]);

      // Symptom trait citations:
      // - spot_diameter ("12-15mm") must NOT false-match claim_references["2"]
      const spotRow = res.symptomRows.find((r) => r.key === "spot_diameter")!;
      expect(spotRow.citations?.map((c) => c.id)).toEqual(["cornell-tomato-leaf-mold"]);

      // - decimal like "2.5mm" must NOT false-match claim_references["2"]
      const decimalRes = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.91,
          condition: "Leaf Mold",
          standard_advisory: {
            ...fullStandardAdvisory,
            en: {
              ...fullStandardAdvisory.en,
              symptom_profile: {
                ...fullStandardAdvisory.en.symptom_profile,
                spot_diameter: "2.5mm lesions",
              },
            },
          },
        },
        "en"
      );
      expect(
        decimalRes.symptomRows.find((r) => r.key === "spot_diameter")!.citations?.map((c) => c.id)
      ).toEqual(["cornell-tomato-leaf-mold"]);

      // - chlorotic_halo ("...85% RH") merges symptom_references + claim_references["85%"]
      const haloRow = res.symptomRows.find((r) => r.key === "chlorotic_halo")!;
      expect(haloRow.citations?.map((c) => c.id)).toEqual([
        "cornell-tomato-leaf-mold",
        "psu-leaf-mold-high-tunnels",
      ]);

      // - leaf_texture has no entry in symptom_references -> falls back to clinical_references
      const textureRow = res.symptomRows.find((r) => r.key === "leaf_texture")!;
      expect(textureRow.citations?.map((c) => c.id)).toEqual([
        "cornell-tomato-leaf-mold",
        "da-bpi-tomato-2024",
      ]);
    });

    it("returns empty directiveCitations for legacy persisted Specimen Advisory rows lacking remediation_references (ADR-0032)", () => {
      const res = resolveActiveAdvisory(
        {
          advisory_source: "specimen",
          confidence: 0.87,
          condition: "Leaf Mold",
          standard_advisory: fullStandardAdvisory,
          specimen_advisory: {
            foliar_severity_pct: 31,
            disease_stage: "mid",
            prioritised_tier: "cultural",
            en: {
              clinical_description: "Specimen mold observation.",
              symptom_profile: {
                spot_diameter: "10mm pale spots",
                chlorotic_halo: "Yellow margin above 85% humidity",
                concentric_rings: "Absent",
                sporulation: "Olive mold on lower leaf",
                leaf_texture: "Soft velvet",
              },
              lesion_distribution: "Lower and mid canopy",
              remediation: {
                cultural: ["Improve ventilation immediately."],
                organic: ["Spray copper soap.", "Monitor undersides."],
                chemical: [],
              },
            },
            fil: {
              clinical_description: "Specimen mold fil.",
              symptom_profile: {
                spot_diameter: "10mm pale spots",
                chlorotic_halo: "Naninilaw sa 85% humidity",
                concentric_rings: "Wala",
                sporulation: "Olive mold",
                leaf_texture: "Velvet",
              },
              lesion_distribution: "Ibabang dahon",
              remediation: {
                cultural: ["Ayusin ang airflow."],
                organic: ["Mag-copper soap.", "I-check ang ilalim."],
                chemical: [],
              },
            },
          },
        },
        "en"
      );

      // Legacy Specimen Advisory lacks remediation_references -> zero misleading [1] badges
      expect(res.directiveCitations.cultural).toEqual([[]]);
      expect(res.directiveCitations.organic).toEqual([[], []]);
      expect(res.directiveCitations.chemical).toEqual([]);
      expect(res.references).toEqual(curatedRefs);

      // Symptom rows still inherit corpus symptom_references + claim_references
      const haloRow = res.symptomRows.find((r) => r.key === "chlorotic_halo")!;
      expect(haloRow.citations?.map((c) => c.id)).toEqual([
        "cornell-tomato-leaf-mold",
        "psu-leaf-mold-high-tunnels",
      ]);
    });

    it("merges retrieved_citations (excerpts, page numbers, and additional https PH refs) and resolves exact per-bullet directiveCitations on live Specimen Advisory", () => {
      const res = resolveActiveAdvisory(
        {
          advisory_source: "specimen",
          confidence: 0.91,
          condition: "Leaf Mold",
          standard_advisory: fullStandardAdvisory,
          specimen_advisory: {
            foliar_severity_pct: 24,
            disease_stage: "early",
            prioritised_tier: "cultural",
            remediation_references: {
              cultural: [["da-bpi-tomato-2024"], ["uplb-tomato-ipm-2025"]],
              organic: [["da-bpi-tomato-2024", "spoofed-foreign-ref"]],
              chemical: [["fpa-registered-pesticides-2026"]],
            },
            retrieved_citations: [
              {
                ref_id: "da-bpi-tomato-2024",
                excerpt: "Prune lower senescing tomato leaves and maintain spacing for air circulation.",
                page_number: 12,
                title: "Tomato Production Guide",
                publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
                year: 2024,
                url: "https://buplant.da.gov.ph/tomato-guide.pdf",
                kind: "government",
              },
              {
                ref_id: "uplb-tomato-ipm-2025",
                excerpt: "Sanitize pruning shears between beds using dilute bleach solution.",
                page_number: 4,
                title: "UPLB Tomato IPM Field Manual",
                publisher: "University of the Philippines Los Baños (UPLB)",
                year: 2025,
                url: "https://ukdr.uplb.edu.ph/tomato-ipm-2025.pdf",
                kind: "academic",
              },
              {
                ref_id: "spoofed-foreign-ref",
                excerpt: "Should be ignored because host is not .gov.ph or .edu.ph.",
                page_number: 2,
                title: "Spoofed Foreign Guide",
                publisher: "Example Org",
                year: 2025,
                url: "https://gov.ph.evil.example.com/guide.pdf",
                kind: "extension",
              },
              {
                ref_id: "insecure-http-ph-ref",
                excerpt: "Should be ignored because scheme is http://.",
                page_number: 1,
                title: "Insecure PH Link",
                publisher: "DA",
                year: 2025,
                url: "http://da.gov.ph/insecure.pdf",
                kind: "government",
              },
            ],
            en: {
              clinical_description: "Live specimen leaf mold observation.",
              symptom_profile: {
                spot_diameter: "10mm pale spots",
                chlorotic_halo: "Yellow margin",
                concentric_rings: "Absent",
                sporulation: "Olive mold",
                leaf_texture: "Soft velvet",
              },
              lesion_distribution: "Lower leaves",
              remediation: {
                cultural: [
                  "Prune lower leaves for airflow.",
                  "Sanitize pruning shears between plants.",
                  "Monitor humidity daily.",
                ],
                organic: ["Apply copper soap spray in cool morning hours."],
                chemical: [
                  "Apply FPA-registered protectant fungicide if needed.",
                  "Follow the product label or consult your municipal agriculturist.",
                ],
              },
            },
            fil: {
              clinical_description: "Live specimen leaf mold fil.",
              symptom_profile: {
                spot_diameter: "10mm pale spots",
                chlorotic_halo: "Dilaw na gilid",
                concentric_rings: "Wala",
                sporulation: "Olive mold",
                leaf_texture: "Malambot",
              },
              lesion_distribution: "Ibabang dahon",
              remediation: {
                cultural: [
                  "Alisin ang lumang dahon sa ibaba.",
                  "Linisin ang gunting pagkatapos gumupit.",
                  "Bantayan ang humidity araw-araw.",
                ],
                organic: ["Mag-spray ng copper soap sa umaga."],
                chemical: [
                  "Gumamit ng FPA-registered fungicide kung kailangan.",
                  "Sundin ang label ng produkto o magtanong sa municipal agriculturist.",
                ],
              },
            },
          },
        },
        "en"
      );

      // Base 4 standard refs keep positions 1..4; da-bpi-tomato-2024 gets excerpt/pageNumber/isRetrieved;
      // uplb-tomato-ipm-2025 is appended as #5; spoofed/http additional refs are rejected.
      expect(res.references).toHaveLength(5);
      expect(res.references[1]).toMatchObject({
        id: "da-bpi-tomato-2024",
        excerpt: "Prune lower senescing tomato leaves and maintain spacing for air circulation.",
        pageNumber: 12,
        isRetrieved: true,
      });
      expect(res.references[0].isRetrieved).toBeUndefined();
      expect(res.references[4]).toEqual({
        id: "uplb-tomato-ipm-2025",
        title: "UPLB Tomato IPM Field Manual",
        publisher: "University of the Philippines Los Baños (UPLB)",
        year: 2025,
        url: "https://ukdr.uplb.edu.ph/tomato-ipm-2025.pdf",
        kind: "academic",
        excerpt: "Sanitize pruning shears between beds using dilute bleach solution.",
        pageNumber: 4,
        isRetrieved: true,
      });

      // Exact per-bullet binding, never fabricating tier-union for unbound 3rd cultural or 2nd chemical bullet
      expect(res.directiveCitations.cultural).toHaveLength(3);
      expect(res.directiveCitations.cultural[0].map((c) => `${c.index}:${c.id}`)).toEqual([
        "2:da-bpi-tomato-2024",
      ]);
      expect(res.directiveCitations.cultural[1].map((c) => `${c.index}:${c.id}`)).toEqual([
        "5:uplb-tomato-ipm-2025",
      ]);
      expect(res.directiveCitations.cultural[2]).toEqual([]);

      expect(res.directiveCitations.organic).toHaveLength(1);
      expect(res.directiveCitations.organic[0].map((c) => `${c.index}:${c.id}`)).toEqual([
        "2:da-bpi-tomato-2024",
      ]);

      expect(res.directiveCitations.chemical).toHaveLength(2);
      expect(res.directiveCitations.chemical[0].map((c) => `${c.index}:${c.id}`)).toEqual([
        "1:fpa-registered-pesticides-2026",
      ]);
      expect(res.directiveCitations.chemical[1]).toEqual([]);
    });

    it("falls back cleanly when per-line citation maps are omitted (legacy Standard Advisory & all-FPA references)", () => {
      const legacyNoMaps: StandardAdvisory = {
        ...fullStandardAdvisory,
        references: curatedRefs, // [fpa, da-bpi, cornell, psu]
        remediation_references: undefined,
        symptom_references: undefined,
        clinical_references: undefined,
        claim_references: undefined,
        en: {
          ...fullStandardAdvisory.en,
          remediation: {
            cultural: ["Ventilate greenhouse"],
            organic: ["Apply copper soap"],
            chemical: ["Follow label"],
          },
        },
      };

      const res = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.9,
          condition: "Leaf Mold",
          standard_advisory: legacyNoMaps,
        },
        "en"
      );

      // Cultural/organic fall back to references[0]; chemical prefers FPA/BPI reference first
      expect(res.directiveCitations.cultural[0].map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
      ]);
      expect(res.directiveCitations.chemical[0].map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
      ]);

      // clinicalCitations excludes FPA and preserves DA-BPI + extension refs
      expect(res.clinicalCitations.map((c) => c.id)).toEqual([
        "da-bpi-tomato-2024",
        "cornell-tomato-leaf-mold",
        "psu-leaf-mold-high-tunnels",
      ]);

      // Symptom rows fall back to [references[0].id] when symptom_references & clinical_references are absent
      expect(res.symptomRows[0].citations?.map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
      ]);

      // Chemical fallback prefers FPA/BPI even when FPA is not first in references
      const reorderedRefs = [curatedRefs[2], curatedRefs[1], curatedRefs[0]]; // [cornell, da-bpi, fpa]
      const reorderedRes = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.9,
          condition: "Leaf Mold",
          standard_advisory: { ...legacyNoMaps, references: reorderedRefs },
        },
        "en"
      );
      expect(reorderedRes.directiveCitations.chemical[0].map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
      ]);

      // When all references are FPA and clinical_references is omitted, clinicalCitations takes references.slice(0, 2)
      const allFpaRefs: AdvisoryReference[] = [
        curatedRefs[0],
        { ...curatedRefs[0], id: "fpa-annex-b", title: "FPA Annex B" },
        { ...curatedRefs[0], id: "fpa-annex-c", title: "FPA Annex C" },
      ];
      const allFpaRes = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          confidence: 0.9,
          condition: "Leaf Mold",
          standard_advisory: { ...legacyNoMaps, references: allFpaRefs },
        },
        "en"
      );
      expect(allFpaRes.clinicalCitations.map((c) => c.id)).toEqual([
        "fpa-registered-pesticides-2026",
        "fpa-annex-b",
      ]);
    });
  });

  describe("server builder & enrichStandardAdvisory citation metadata (advisory-server.ts)", () => {
    it("buildStandardAdvisory attaches claim_references and initialized citation maps on known and fallback advisories", () => {
      const leafMold = buildStandardAdvisory("Tomato", "Leaf Mold");
      expect(leafMold.remediation_references).toBeDefined();
      expect(leafMold.symptom_references).toBeDefined();
      expect(Array.isArray(leafMold.clinical_references)).toBe(true);
      expect(leafMold.claim_references).toEqual({});

      const okraHealthy = buildStandardAdvisory("Okra", "Healthy");
      expect(okraHealthy.claim_references).toEqual({
        "14-14-14": ["da-rfo2-okra-2017", "da-aticar-okra-2022"],
      });

      const fallback = buildStandardAdvisory("Dragonfruit", "Unknown Condition");
      expect(fallback.remediation_references).toEqual({
        cultural: [],
        organic: [],
        chemical: [],
      });
      expect(fallback.symptom_references).toEqual({});
      expect(fallback.clinical_references).toEqual([]);
      expect(fallback.claim_references).toEqual({});
    });

    it("buildStandardAdvisory serves pre-built corpus-backed remediation arrays and citation metadata without runtime normalization", () => {
      const earlyBlight = buildStandardAdvisory("Tomato", "Early Blight");

      expect(earlyBlight.en.remediation.cultural.length).toBeGreaterThan(0);
      expect(earlyBlight.fil.remediation.cultural.length).toBeGreaterThan(0);
      expect(earlyBlight.remediation_references).toBeDefined();
      expect(earlyBlight.remediation_references?.cultural?.length).toBe(
        earlyBlight.en.remediation.cultural.length
      );
      expect(earlyBlight.symptom_references).toBeDefined();
      expect(Object.keys(earlyBlight.symptom_references ?? {})).toEqual([
        "spot_diameter",
        "chlorotic_halo",
        "concentric_rings",
        "sporulation",
        "leaf_texture",
      ]);
      expect(earlyBlight.clinical_references?.length).toBeGreaterThan(0);
      expect(earlyBlight.claim_references).toBeDefined();
    });

    it("enrichStandardAdvisory returns complete existing advisory untouched and backfills missing citation metadata on older saved scans", () => {
      const completeExisting: StandardAdvisory = {
        ...buildStandardAdvisory("Tomato", "Leaf Mold"),
        remediation_references: {
          cultural: [["cornell-tomato-leaf-mold"]],
          organic: [["da-bpi-tomato-2024"]],
          chemical: [["fpa-registered-pesticides-2026"]],
        },
        symptom_references: { spot_diameter: ["cornell-tomato-leaf-mold"] },
        clinical_references: ["cornell-tomato-leaf-mold"],
      };
      expect(enrichStandardAdvisory(completeExisting, "Tomato", "Leaf Mold")).toBe(completeExisting);

      // Older saved scan has references from Ticket 02/03 but omits per-line citation metadata
      const builtLeafMold = buildStandardAdvisory("Tomato", "Leaf Mold");
      const legacyExisting: Partial<StandardAdvisory> = {
        crop: "Tomato",
        condition: "Leaf Mold",
        references: builtLeafMold.references,
        remediation_references: undefined,
        symptom_references: undefined,
        clinical_references: undefined,
      };
      const enriched = enrichStandardAdvisory(legacyExisting, "Tomato", "Leaf Mold")!;
      expect(enriched.references).toEqual(builtLeafMold.references);
      expect(enriched.remediation_references).toEqual(builtLeafMold.remediation_references);
      expect(enriched.symptom_references).toEqual(builtLeafMold.symptom_references);
      expect(enriched.clinical_references).toEqual(builtLeafMold.clinical_references);
      expect(enriched.claim_references).toEqual({});

      // Null existing builds full StandardAdvisory
      const fromNull = enrichStandardAdvisory(null, "Tomato", "Leaf Mold")!;
      expect(fromNull.claim_references).toEqual({});

      // Backfills non-empty claim_references for Okra Healthy ("14-14-14")
      const builtOkraHealthy = buildStandardAdvisory("Okra", "Healthy");
      const okraFromNull = enrichStandardAdvisory(null, "Okra", "Healthy")!;
      expect(okraFromNull.claim_references).toEqual(builtOkraHealthy.claim_references);
    });

    it("getAllDiagnosticClasses exposes initialized citation metadata across all 24 classes", () => {
      const classes = getAllDiagnosticClasses();
      expect(classes).toHaveLength(24);
      for (const entry of classes) {
        expect(entry.standardAdvisory.remediation_references).toBeDefined();
        expect(entry.standardAdvisory.symptom_references).toBeDefined();
        expect(Array.isArray(entry.standardAdvisory.clinical_references)).toBe(true);
        expect(entry.standardAdvisory.claim_references).toBeDefined();

        const resolved = resolveActiveAdvisory(
          {
            advisory_source: "standard",
            confidence: 0.9,
            condition: entry.condition,
            standard_advisory: entry.standardAdvisory,
          },
          "en"
        );
        expect(resolved.clinicalCitations.length).toBeGreaterThan(0);
        for (const row of resolved.symptomRows) {
          expect(row.citations && row.citations.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("deepened resolveActiveAdvisory view-model fields & catalog entry resolution", () => {
    const mockSpecimen = {
      foliar_severity_pct: 22.4,
      disease_stage: "early" as const,
      prioritised_tier: "cultural" as const,
      en: {
        clinical_description: "English specimen description",
        symptom_profile: { spot_diameter: "2-3mm" },
        lesion_distribution: "Lower older leaves",
        remediation: {
          cultural: ["prune lower leaves."],
          organic: ["apply neem."],
          chemical: ["follow label."],
        },
      },
      fil: {
        clinical_description: "Filipino specimen description",
        symptom_profile: { spot_diameter: "2-3mm" },
        lesion_distribution: "Ibabang dahon",
        remediation: {
          cultural: ["alisin ang apektadong dahon."],
          organic: ["mag-neem oil."],
          chemical: ["sundin ang label."],
        },
      },
    };

    const mockStandard: StandardAdvisory = {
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
        clinical_description: "Standard English description",
        symptom_profile: { spot_diameter: "1-3mm" },
        remediation: {
          cultural: ["Standard cultural"],
          organic: ["Standard organic"],
          chemical: ["Standard chemical"],
        },
      },
      fil: {
        title: "Bacterial Spot sa Kamatis",
        scientific_name: "Xanthomonas perforans",
        clinical_description: "Standard Filipino description",
        symptom_profile: { spot_diameter: "1-3mm" },
        remediation: {
          cultural: ["Standard cultural fil"],
          organic: ["Standard organic fil"],
          chemical: ["Standard chemical fil"],
        },
      },
    };

    it("returns safe defaults for all deepened view-model fields on null/undefined records in EN and FIL", () => {
      const nullEn = resolveActiveAdvisory(null, "en");
      expect(nullEn.lang).toBe("en");
      expect(nullEn.crop).toBe("");
      expect(nullEn.cropDisplay).toBe("");
      expect(nullEn.condition).toBe("");
      expect(nullEn.conditionTitle).toBe("Diagnosed Foliar Condition");
      expect(nullEn.scientificName).toBe("");
      expect(nullEn.vernacularName).toBe("");
      expect(nullEn.etiologyCategory).toBe("Healthy");
      expect(nullEn.clinicalDescription).toBe("");
      expect(nullEn.lesionDistribution).toBeNull();
      expect(nullEn.foliarSeverityDisplay).toBeNull();
      expect(nullEn.diseaseStageDisplay).toBeNull();
      expect(nullEn.provenanceLabel).toBe("Typical for this disease · Curated reference");
      expect(nullEn.confidence).toBe(0);
      expect(nullEn.confidencePercent).toBe(0);
      expect(nullEn.confidenceBandCopy).toEqual({
        band: "low",
        ...CONFIDENCE_BAND_COPY.low,
        label: "Low Confidence",
        guidance: "Low certainty — retake the photo or consult your municipal agriculturist.",
      });
      expect(nullEn.verifierRationaleDisplay).toContain("Diagnosed Foliar Condition");
      expect(nullEn.directivesByTier).toEqual({ cultural: [], organic: [], chemical: [] });

      const undefFil = resolveActiveAdvisory(undefined, "fil");
      expect(undefFil.lang).toBe("fil");
      expect(undefFil.provenanceLabel).toBe("Karaniwang sintomas ng sakit · Curated reference");
      expect(undefFil.confidenceBandCopy.band).toBe("low");
      expect(undefFil.confidenceBandCopy.label).toBe("Mababa ang Confidence");
      expect(undefFil.verifierRationaleDisplay).toContain("Tugma ang nakitang mga pisikal na sintomas");
    });

    it("resolves all deepened specimen and standard fields in EN and FIL", () => {
      const specimenRecord = {
        advisory_source: "specimen",
        predicted_crop: "Tomato",
        condition: "Bacterial Spot",
        confidence: 0.942,
        verifierRationale:
          "DINOv3 foliar feature vectors reveal high cosine similarity within the angular margin.",
        specimen_advisory: mockSpecimen,
        standard_advisory: mockStandard,
      };

      const en = resolveActiveAdvisory(specimenRecord, "en");
      expect(en.lang).toBe("en");
      expect(en.crop).toBe("Tomato");
      expect(en.cropDisplay).toBe("Tomato");
      expect(en.condition).toBe("Bacterial Spot");
      expect(en.conditionTitle).toBe("Bacterial Leaf Spot");
      expect(en.scientificName).toBe("Xanthomonas perforans");
      expect(en.vernacularName).toBe("Bacterial Leaf Spot");
      expect(en.etiologyCategory).toBe("Bacterial");
      expect(en.clinicalDescription).toBe("English specimen description");
      expect(en.lesionDistribution).toBe("Lower older leaves");
      expect(en.foliarSeverityDisplay).toBe("~22% of leaf blade (visual estimate)");
      expect(en.diseaseStageDisplay).toBe("Early");
      expect(en.provenanceLabel).toBe("Seen on your leaf · AI estimate");
      expect(en.confidence).toBe(0.942);
      expect(en.confidencePercent).toBe(94);
      expect(en.confidenceBandCopy.band).toBe("high");
      expect(en.confidenceBandCopy.label).toBe("High Confidence");
      expect(en.confidenceBandCopy.guidance).toBe("Clear match with reference profile.");
      expect(en.verifierRationaleDisplay).toBe(
        "Physical botanical examination reveals high botanical match quality within the diagnostic certainty."
      );
      expect(en.directivesByTier).toEqual({
        cultural: ["Prune lower leaves."],
        organic: ["Apply neem."],
        chemical: ["Follow label."],
      });

      const fil = resolveActiveAdvisory(specimenRecord, "fil");
      expect(fil.lang).toBe("fil");
      expect(fil.cropDisplay).toBe("Kamatis");
      expect(fil.conditionTitle).toBe("Bacterial Spot sa Kamatis");
      expect(fil.vernacularName).toBe("Bacterial Spot sa Kamatis");
      expect(fil.clinicalDescription).toBe("Filipino specimen description");
      expect(fil.lesionDistribution).toBe("Ibabang dahon");
      expect(fil.foliarSeverityDisplay).toBe("~22% ng dahon (visual estimate)");
      expect(fil.diseaseStageDisplay).toBe("Maaga pa");
      expect(fil.provenanceLabel).toBe("Nakita sa dahon mo · AI estimate");
      expect(fil.confidenceBandCopy.label).toBe("Mataas ang Confidence");
      expect(fil.directivesByTier).toEqual({
        cultural: ["Alisin ang apektadong dahon."],
        organic: ["Mag-neem oil."],
        chemical: ["Sundin ang label."],
      });

      // Mid & Late stage display + standard nulling of specimen-only fields
      const midFil = resolveActiveAdvisory(
        {
          ...specimenRecord,
          specimen_advisory: { ...mockSpecimen, disease_stage: "mid" as const },
        },
        "fil"
      );
      expect(midFil.diseaseStageDisplay).toBe("Katamtaman");

      const lateFil = resolveActiveAdvisory(
        {
          ...specimenRecord,
          specimen_advisory: { ...mockSpecimen, disease_stage: "late" as const },
        },
        "fil"
      );
      expect(lateFil.diseaseStageDisplay).toBe("Malala na");

      const lateEn = resolveActiveAdvisory(
        {
          ...specimenRecord,
          specimen_advisory: { ...mockSpecimen, disease_stage: "late" as const },
        },
        "en"
      );
      expect(lateEn.diseaseStageDisplay).toBe("Late");

      const standardOnly = resolveActiveAdvisory(
        {
          advisory_source: "standard",
          crop: "Tomato",
          condition: "Bacterial Spot",
          confidence: 0.63,
          standard_advisory: mockStandard,
        },
        "en"
      );
      expect(standardOnly.lesionDistribution).toBeNull();
      expect(standardOnly.foliarSeverityDisplay).toBeNull();
      expect(standardOnly.diseaseStageDisplay).toBeNull();
      expect(standardOnly.provenanceLabel).toBe("Typical for this disease · Curated reference");
      expect(standardOnly.confidencePercent).toBe(63);
      expect(standardOnly.confidenceBandCopy.band).toBe("moderate");
      expect(standardOnly.confidenceBandCopy.label).toBe("Moderate Confidence");
    });

    it("falls back directivesByTier to top_diagnoses remediation and sanitizes rationale directly", () => {
      const fromTop = resolveActiveAdvisory(
        {
          advisory_source: "none",
          crop: "Eggplant",
          condition: "Aphids",
          confidence: 0.81,
          top_diagnoses: [
            {
              crop: "Eggplant",
              condition: "Aphids",
              confidence: 0.81,
              remediation: {
                cultural: "wash foliage with water",
                organic: "spray insecticidal soap",
                chemical: "check FPA label",
              },
            },
          ],
        },
        "en"
      );
      expect(fromTop.directivesByTier).toEqual({
        cultural: ["Wash foliage with water"],
        organic: ["Spray insecticidal soap"],
        chemical: ["Check FPA label"],
      });
      expect(fromTop.etiologyCategory).toBe("Viral & Pests");

      expect(
        sanitizeVerifierRationale(
          "High-resolution deep feature embeddings show strong feature embeddings.",
          "Early Blight",
          "en"
        )
      ).toBe("foliar physical symptom patterns show strong botanical observations.");
      expect(sanitizeVerifierRationale(null, "Early Blight", "en")).toBe(
        "Observed foliar physical symptoms align with reference markers for Early Blight."
      );
      expect(sanitizeVerifierRationale(undefined, "Early Blight", "fil")).toBe(
        "Tugma ang nakitang mga pisikal na sintomas sa dahon sa reference profile para sa Early Blight."
      );
    });

    it("resolves DiagnosticClassCatalogEntry directly in both 'en' and 'fil'", () => {
      const classes = getAllDiagnosticClasses();
      const eggplantCercospora = classes.find(
        (c) => c.crop === "Eggplant" && c.condition === "Cercospora Leaf Spot"
      )!;
      const okraCercospora = classes.find(
        (c) => c.crop === "Okra" && c.condition === "Cercospora Leaf Spot"
      )!;

      const eggplantEn = resolveActiveAdvisory(eggplantCercospora, "en");
      expect(eggplantEn.lang).toBe("en");
      expect(eggplantEn.isStandard).toBe(true);
      expect(eggplantEn.crop).toBe("Eggplant");
      expect(eggplantEn.cropDisplay).toBe("Eggplant");
      expect(eggplantEn.condition).toBe("Cercospora Leaf Spot");
      expect(eggplantEn.conditionTitle).toBe(eggplantCercospora.standardAdvisory.en.title);
      expect(eggplantEn.scientificName).toBe(eggplantCercospora.scientific_name);
      expect(eggplantEn.etiologyCategory).toBe("Fungal");
      expect(eggplantEn.clinicalDescription).toBe(
        eggplantCercospora.standardAdvisory.en.clinical_description
      );
      expect(eggplantEn.lesionDistribution).toBeNull();
      expect(eggplantEn.foliarSeverityDisplay).toBeNull();
      expect(eggplantEn.diseaseStageDisplay).toBeNull();
      expect(eggplantEn.provenanceLabel).toBe("Typical for this disease · Curated reference");
      expect(eggplantEn.confidence).toBe(1);
      expect(eggplantEn.confidencePercent).toBe(100);
      expect(eggplantEn.confidenceBandCopy.band).toBe("high");
      expect(eggplantEn.directivesByTier.cultural.length).toBeGreaterThan(0);

      const okraFil = resolveActiveAdvisory(okraCercospora, "fil");
      expect(okraFil.lang).toBe("fil");
      expect(okraFil.crop).toBe("Okra");
      expect(okraFil.cropDisplay).toBe("Okra");
      expect(okraFil.conditionTitle).toBe(okraCercospora.standardAdvisory.fil.title);
      expect(okraFil.scientificName).toBe(okraCercospora.scientific_name);
      expect(okraFil.scientificName).not.toBe(eggplantEn.scientificName);
      expect(okraFil.vernacularName).toBe(okraCercospora.vernacular_name);
      expect(okraFil.clinicalDescription).toBe(
        okraCercospora.standardAdvisory.fil.clinical_description
      );
      expect(okraFil.provenanceLabel).toBe("Karaniwang sintomas ng sakit · Curated reference");
      expect(okraFil.directivesByTier.cultural.length).toBeGreaterThan(0);
    });
  });
});
