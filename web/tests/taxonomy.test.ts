import { describe, it, expect } from "vitest";
import {
  ALL_CANONICAL_CROPS,
  AUTO_CROP_ALIASES,
  CANONICAL_CROP_CONDITIONS,
  CROP_ALIASES,
  HEALTHY_CONDITIONS,
  LEGACY_HEALTHY_ALIASES,
  OOD_RECAPTURE_METADATA,
  getScientificName,
  getTaxon,
  getVernacularTitle,
  isAutoCropAlias,
  isHealthyCondition,
  normalizeCropName,
  parseScanCropInput,
  resolveEtiologyCategory,
  toCropChoice,
} from "@/lib/taxonomy";
import * as i18n from "@/lib/i18n";

describe("taxonomy.ts unified corpus-backed taxonomy", () => {
  it("exports canonical crops, conditions, aliases, healthy sets, and OOD metadata", () => {
    expect(ALL_CANONICAL_CROPS).toEqual(["Tomato", "Eggplant", "Okra"]);
    expect(CROP_ALIASES).toEqual({
      tomato: "Tomato",
      kamatis: "Tomato",
      eggplant: "Eggplant",
      talong: "Eggplant",
      okra: "Okra",
    });
    expect(AUTO_CROP_ALIASES).toEqual(["", "auto", "none", "awtomatiko"]);
    expect(LEGACY_HEALTHY_ALIASES).toEqual(["Fresh Healthy Leaf", "Fresh Tomato Leaf"]);

    expect(CANONICAL_CROP_CONDITIONS.Tomato).toHaveLength(10);
    expect(CANONICAL_CROP_CONDITIONS.Eggplant).toHaveLength(8);
    expect(CANONICAL_CROP_CONDITIONS.Okra).toHaveLength(6);
    expect(CANONICAL_CROP_CONDITIONS.Tomato[0]).toBe("Healthy");
    expect(CANONICAL_CROP_CONDITIONS.Eggplant[0]).toBe("Fresh Eggplant Leaf");
    expect(CANONICAL_CROP_CONDITIONS.Okra[0]).toBe("Healthy");

    for (const expected of [
      "Healthy",
      "Fresh Eggplant Leaf",
      "Fresh Healthy Leaf",
      "Fresh Tomato Leaf",
    ]) {
      expect(HEALTHY_CONDITIONS).toContain(expected);
    }

    expect(OOD_RECAPTURE_METADATA.crop).toBe("Unknown");
    expect(OOD_RECAPTURE_METADATA.condition).toBe("Out of Distribution / Non-Target Foliage");
    expect(OOD_RECAPTURE_METADATA.scientific_name).toBe(
      "Non-target specimen / Unrecognized foliage"
    );
  });

  it("normalizes English and Taglish crop aliases and parses scan crop inputs", () => {
    expect(normalizeCropName("tomato")).toBe("Tomato");
    expect(normalizeCropName("  KAMATIS ")).toBe("Tomato");
    expect(normalizeCropName("eggplant")).toBe("Eggplant");
    expect(normalizeCropName("Talong")).toBe("Eggplant");
    expect(normalizeCropName("OKRA")).toBe("Okra");

    expect(normalizeCropName("auto")).toBeNull();
    expect(normalizeCropName("awtomatiko")).toBeNull();
    expect(normalizeCropName("none")).toBeNull();
    expect(normalizeCropName("")).toBeNull();
    expect(normalizeCropName("   ")).toBeNull();
    expect(normalizeCropName(null)).toBeNull();
    expect(normalizeCropName(undefined)).toBeNull();
    expect(normalizeCropName("Dragonfruit")).toBeNull();

    expect(isAutoCropAlias("auto")).toBe(true);
    expect(isAutoCropAlias("AWTOMATIKO")).toBe(true);
    expect(isAutoCropAlias("none")).toBe(true);
    expect(isAutoCropAlias("")).toBe(true);
    expect(isAutoCropAlias("tomato")).toBe(false);
    expect(isAutoCropAlias(null)).toBe(false);

    expect(toCropChoice("Kamatis")).toBe("tomato");
    expect(toCropChoice("Talong")).toBe("eggplant");
    expect(toCropChoice("Okra")).toBe("okra");
    expect(toCropChoice("auto")).toBeNull();

    expect(parseScanCropInput("kamatis")).toEqual({
      canonicalCrop: "Tomato",
      cropChoice: "tomato",
      isAuto: false,
      isValid: true,
      normalizedInput: "kamatis",
    });
    expect(parseScanCropInput("awtomatiko")).toEqual({
      canonicalCrop: null,
      cropChoice: null,
      isAuto: true,
      isValid: true,
      normalizedInput: "awtomatiko",
    });
    expect(parseScanCropInput(null)).toEqual({
      canonicalCrop: null,
      cropChoice: null,
      isAuto: true,
      isValid: true,
      normalizedInput: "",
    });
    expect(parseScanCropInput("banana")).toEqual({
      canonicalCrop: null,
      cropChoice: null,
      isAuto: false,
      isValid: false,
      normalizedInput: "banana",
    });
  });

  it("identifies canonical and legacy healthy conditions via isHealthyCondition", () => {
    expect(isHealthyCondition("Healthy")).toBe(true);
    expect(isHealthyCondition("  healthy ")).toBe(true);
    expect(isHealthyCondition("Fresh Eggplant Leaf")).toBe(true);
    expect(isHealthyCondition("Fresh Healthy Leaf")).toBe(true);
    expect(isHealthyCondition("Fresh Tomato Leaf")).toBe(true);

    expect(isHealthyCondition("Early Blight")).toBe(false);
    expect(isHealthyCondition("Out of Distribution / Non-Target Foliage")).toBe(false);
    expect(isHealthyCondition("")).toBe(false);
    expect(isHealthyCondition(null)).toBe(false);
  });

  it("disambiguates (crop, condition) for Cercospora Leaf Spot and Healthy across crops and aliases", () => {
    const eggplantCercospora = getTaxon("Eggplant", "Cercospora Leaf Spot");
    const okraCercospora = getTaxon("Okra", "Cercospora Leaf Spot");
    expect(eggplantCercospora?.classId).toBe(1);
    expect(eggplantCercospora?.scientific_name).toBe("Cercospora melongenae Welles");
    expect(okraCercospora?.classId).toBe(9);
    expect(okraCercospora?.scientific_name).toBe(
      "Cercospora abelmoschi / Cercospora malayensis"
    );
    expect(getTaxon("talong", "Cercospora Leaf Spot")?.classId).toBe(1);

    expect(getScientificName("Cercospora Leaf Spot", "Eggplant")).toBe(
      "Cercospora melongenae Welles"
    );
    expect(getScientificName("Cercospora Leaf Spot", "Okra")).toBe(
      "Cercospora abelmoschi / Cercospora malayensis"
    );
    expect(getVernacularTitle("Cercospora Leaf Spot", "fil", "Eggplant")).toBe(
      "Cercospora Leaf Spot sa Talong (Batik sa Dahon)"
    );
    expect(getVernacularTitle("Cercospora Leaf Spot", "fil", "Okra")).toBe(
      "Cercospora Leaf Spot sa Okra (Itim na Patse)"
    );

    const tomatoHealthy = getTaxon("kamatis", "Healthy");
    const okraHealthy = getTaxon("Okra", "Healthy");
    const eggplantHealthy = getTaxon("talong", "Healthy");
    expect(tomatoHealthy?.classId).toBe(16);
    expect(tomatoHealthy?.scientific_name).toBe("Solanum lycopersicum L. (Healthy)");
    expect(okraHealthy?.classId).toBe(11);
    expect(okraHealthy?.scientific_name).toBe("Abelmoschus esculentus (Healthy)");
    expect(eggplantHealthy?.classId).toBe(3);
    expect(eggplantHealthy?.scientific_name).toBe("Solanum melongena L. (Healthy)");

    expect(getScientificName("Healthy", "Tomato")).toBe("Solanum lycopersicum L. (Healthy)");
    expect(getScientificName("Healthy", "Okra")).toBe("Abelmoschus esculentus (Healthy)");
    expect(getVernacularTitle("Healthy", "fil", "Tomato")).toBe(
      "Healthy na Dahon ng Kamatis"
    );
    expect(getVernacularTitle("Healthy", "en", "Tomato")).toBe("Fresh Healthy Tomato Leaf");
    expect(getVernacularTitle("Healthy", "fil", "Okra")).toBe("Healthy na Dahon ng Okra");
  });

  it("falls back to condition-only lookup only when crop is omitted and avoids cross-crop collisions when crop is specified", () => {
    expect(getTaxon(undefined, "Cercospora Leaf Spot")?.classId).toBe(1);
    expect(getTaxon(null, "Early Blight")?.classId).toBe(15);
    expect(getTaxon("auto", "Bacterial Spot")?.classId).toBe(14);
    expect(getScientificName("Early Blight")).toBe("Alternaria solani Sorauer");
    expect(getVernacularTitle("Early Blight", "fil")).toBe("Early Blight sa Kamatis");

    // When a specific crop is provided, conditions belonging only to other crops must NOT match
    expect(getTaxon("Tomato", "Cercospora Leaf Spot")).toBeNull();
    expect(getScientificName("Cercospora Leaf Spot", "Tomato")).toBe("Taxon unverified");
    expect(getTaxon("Dragonfruit", "Early Blight")).toBeNull();

    // OOD metadata resolves regardless of crop
    expect(getScientificName("Out of Distribution / Non-Target Foliage", "Tomato")).toBe(
      "Non-target specimen / Unrecognized foliage"
    );
    expect(getVernacularTitle("Out of Distribution / Non-Target Foliage", "fil", "Tomato")).toBe(
      "Hindi Ma-recognize na Dahon o Bagay"
    );
  });

  it("resolves etiology category from corpus taxonomy and legacy healthy aliases", () => {
    expect(resolveEtiologyCategory("Healthy", "Tomato")).toBe("Healthy");
    expect(resolveEtiologyCategory("Fresh Eggplant Leaf", "Eggplant")).toBe("Healthy");
    expect(resolveEtiologyCategory("Fresh Healthy Leaf")).toBe("Healthy");
    expect(resolveEtiologyCategory("Fresh Tomato Leaf")).toBe("Healthy");
    expect(resolveEtiologyCategory("Leaf Wilt", "Eggplant")).toBe("Bacterial");
    expect(resolveEtiologyCategory("Bacterial Spot", "Tomato")).toBe("Bacterial");
    expect(resolveEtiologyCategory("Aphids", "Eggplant")).toBe("Viral & Pests");
    expect(resolveEtiologyCategory("Yellow Leaf Curl Virus", "Tomato")).toBe("Viral & Pests");
    expect(resolveEtiologyCategory("Cercospora Leaf Spot", "Okra")).toBe("Fungal");
  });
});

describe("i18n.ts delegation to taxonomy.ts", () => {
  it("retires BOTANICAL_TAXONOMY and delegates crop-aware getVernacularTitle and getScientificName", () => {
    expect("BOTANICAL_TAXONOMY" in i18n).toBe(false);

    // Crop-specific lookups must not be shadowed by generic dictionary condition keys
    expect(i18n.getScientificName("Cercospora Leaf Spot", "Okra")).toBe(
      "Cercospora abelmoschi / Cercospora malayensis"
    );
    expect(i18n.getScientificName("Cercospora Leaf Spot", "Eggplant")).toBe(
      "Cercospora melongenae Welles"
    );
    expect(i18n.getVernacularTitle("Cercospora Leaf Spot", "fil", "Okra")).toBe(
      "Cercospora Leaf Spot sa Okra (Itim na Patse)"
    );
    expect(i18n.getVernacularTitle("Cercospora Leaf Spot", "fil", "Eggplant")).toBe(
      "Cercospora Leaf Spot sa Talong (Batik sa Dahon)"
    );
    expect(i18n.getVernacularTitle("Cercospora Leaf Spot", "fil", "Tomato")).toBe(
      "Cercospora Leaf Spot"
    );
    expect(i18n.getVernacularTitle("Healthy", "fil", "Tomato")).toBe(
      "Healthy na Dahon ng Kamatis"
    );
    expect(i18n.getVernacularTitle("Healthy", "en", "Tomato")).toBe(
      "Fresh Healthy Tomato Leaf"
    );
    expect(i18n.getScientificName("Healthy", "Tomato")).toBe(
      "Solanum lycopersicum L. (Healthy)"
    );

    // Condition-only corpus lookup when crop is omitted (resolves via taxonomy before i18n dictionaries)
    expect(i18n.getScientificName("Early Blight")).toBe("Alternaria solani Sorauer");
    expect(i18n.getVernacularTitle("Early Blight", "fil")).toBe("Early Blight sa Kamatis");
    expect(i18n.getVernacularTitle("Healthy", "en")).toBe("Fresh Healthy Okra Leaf");
    expect(i18n.getVernacularTitle("Healthy", "fil")).toBe("Healthy na Dahon ng Okra");
    // Legacy/non-corpus conditions fall back cleanly without matching stale corpus overrides
    expect(i18n.getVernacularTitle("Fresh Healthy Leaf", "en")).toBe("Fresh Healthy Leaf");
    expect(i18n.getVernacularTitle("Unknown Legacy Condition", "fil")).toBe(
      "Unknown Legacy Condition"
    );
    expect(i18n.getCropDisplayName("kamatis", "en")).toBe("Tomato");
    expect(i18n.getCropDisplayName("tomato", "fil")).toBe("Kamatis");
  });
});
