import { describe, it, expect } from "vitest";
import {
  resolveAdvisorySource,
  resolveActiveAdvisory,
  parseDirectives,
  parseSymptomProfile,
  type AdvisoryReference,
  type StandardAdvisory,
} from "@/lib/advisory";
import { buildStandardAdvisory, getAllDiagnosticClasses } from "@/lib/advisory-server";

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

    it("resolves isHealthy across condition, predictedCondition, and standardAdvisory.condition", () => {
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
          standard_advisory: { ...mockStandardAdvisory, condition: "Healthy" },
        }).isHealthy
      ).toBe(true);
      expect(
        resolveActiveAdvisory({ confidence: 0.95, condition: "Bacterial Spot" }).isHealthy
      ).toBe(false);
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
        sampleAbsentLabel: "Target Rings (Bilog na Guhit)",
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
          labelFil: "Laki ng Spot (Spot Diameter)",
          value: "1-2mm colonies",
        },
      ]);
      expect(res.absentTraits).toEqual([
        {
          key: "concentric_rings",
          label: "Concentric Rings",
          labelEn: "Concentric Rings",
          labelFil: "Target Rings (Bilog na Guhit)",
          value: "Absent",
        },
      ]);
      expect(parseSymptomProfile(null, "en")).toEqual({ symptomRows: [], absentTraits: [] });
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
});
