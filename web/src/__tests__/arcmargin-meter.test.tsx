import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { DifferentialBars } from "@/components/arcmargin-meter";

(globalThis as any).React = React;

function renderBars(candidates: Array<{ crop: string; condition: string; confidence: number; scientific_name?: string; vernacular_name?: string }>): string {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage="en">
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
    expect(html).toContain("Cercospora Leaf Spot sa Okra (Itim na Patse)");
    expect(html).toContain("Cercospora melongenae Welles");
    expect(html).toContain("Cercospora Leaf Spot sa Talong (Batik sa Dahon)");
    expect(html).toContain("Abelmoschus esculentus (Healthy)");
    expect(html).toContain("Healthy na Dahon ng Okra");
  });

  it("handles unknown condition fallback cleanly without BOTANICAL_TAXONOMY", () => {
    const html = renderBars([
      { crop: "Tomato", condition: "Unknown Leaf Anomaly", confidence: 0.5 },
    ]);

    expect(html).toContain("Taxon unverified");
    expect(html).toContain("Unknown Leaf Anomaly");
  });
});
