import { describe, it, expect } from "vitest";
import { resolveAdvisorySource, buildStandardAdvisory } from "@/lib/advisory";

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
