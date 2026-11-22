import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import {
  ArcMarginMeter,
  DifferentialBars,
  getArcMarginTier,
} from "@/components/arcmargin-meter";

(globalThis as any).React = React;

function renderBars(
  candidates: Array<{
    crop: string;
    condition: string;
    confidence: number;
    scientific_name?: string;
    vernacular_name?: string;
  }>,
  lang: "en" | "fil" = "en"
): string {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>
      <DifferentialBars candidates={candidates} />
    </LanguageProvider>
  );
}

describe("DifferentialBars (arcmargin-meter) unified taxonomy resolution", () => {
  it("disambiguates (crop, condition) scientific names and Filipino vernaculars for Cercospora Leaf Spot and Healthy", () => {
    const html = renderBars([
      { crop: "Okra", condition: "Cercospora Leaf Spot", confidence: 0.72 },
      { crop: "Eggplant", condition: "Cercospora Leaf Spot", confidence: 0.21 },
      { crop: "Okra", condition: "Healthy", confidence: 0.07 },
    ]);

    expect(html).toContain("Cercospora abelmoschi / Cercospora malayensis");
    expect(html).toContain("Cercospora Leaf Spot sa Okra");
    expect(html).not.toContain("(Itim na Patse)");
    expect(html).toContain("Cercospora melongenae Welles");
    expect(html).toContain("Cercospora Leaf Spot sa Talong");
    expect(html).not.toContain("(Batik sa Dahon)");
    expect(html).toContain("Abelmoschus esculentus (Healthy)");
    expect(html).toContain("Healthy na Dahon ng Okra");
    expect(html).toContain("Filipino:");
    expect(html).not.toContain("Tagalog:");

    const filHtml = renderBars(
      [
        { crop: "Okra", condition: "Cercospora Leaf Spot", confidence: 0.72 },
        { crop: "Eggplant", condition: "Cercospora Leaf Spot", confidence: 0.21 },
      ],
      "fil"
    );
    expect(filHtml).toContain("Top 3 Confidence Breakdown");
    expect(filHtml).toContain("Pangunahing Diagnosis");
    expect(filHtml).toContain("Ibang Posibleng Sakit");
    expect(filHtml).toContain("Pangalang Filipino:");
    expect(filHtml).toContain("candidates na na-check");
    expect(filHtml).not.toContain("Tagalog:");
  });

  it("handles unknown condition fallback cleanly without BOTANICAL_TAXONOMY", () => {
    const html = renderBars([
      { crop: "Tomato", condition: "Unknown Leaf Anomaly", confidence: 0.5 },
    ]);

    expect(html).toContain("Taxon unverified");
    expect(html).toContain("Unknown Leaf Anomaly");
  });

  it("renders ArcMarginMeter separation tiers from i18n.ts without archaic Pagkahiwalay labels", () => {
    const cases = [
      { radians: 0.31, expectedFil: "Malinaw ang Pagitan", expectedEn: "High Separation" },
      { radians: 0.2, expectedFil: "Katamtaman ang Pagitan", expectedEn: "Moderate Separation" },
      { radians: 0.1, expectedFil: "Alanganin ang Pagitan", expectedEn: "Borderline Separation" },
    ];

    for (const item of cases) {
      const tier = getArcMarginTier(item.radians);
      expect(JSON.stringify(tier)).not.toMatch(/Pagkahiwalay/i);

      const enHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <ArcMarginMeter radians={item.radians} />
        </LanguageProvider>
      );
      expect(enHtml).toContain(item.expectedEn);

      const filHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <ArcMarginMeter
            radians={item.radians}
            deltaTheta={{ radians: item.radians, tier_tagalog: "Mataas na Pagkahiwalay" }}
          />
        </LanguageProvider>
      );
      expect(filHtml).toContain(item.expectedFil);
      expect(filHtml).not.toContain("Pagkahiwalay");
      expect(filHtml).not.toContain("Tagalog:");
    }
  });
});
