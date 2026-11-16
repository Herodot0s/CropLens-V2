import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { CitationChipList } from "@/components/advisory-sources-section";
import { PhasedRemediation, parseDirectives } from "@/components/phased-remediation";
import { buildStandardAdvisory } from "@/lib/advisory-server";
import type { ResolvedCitationChip } from "@/lib/advisory";
import { en, fil } from "@/lib/i18n";
import ScanPage, { type DiagnosisResult } from "@/app/scan/page";
import { FIELD_DEMO_SAMPLES } from "@/lib/demo-samples";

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

function renderRemediation(
  props: React.ComponentProps<typeof PhasedRemediation>,
  lang: "en" | "fil" = "en"
) {
  const html = ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>
      <PhasedRemediation {...props} />
    </LanguageProvider>
  );
  return html.replace(/&#x27;/g, "'");
}

function renderScanPage(
  initialResult: DiagnosisResult,
  lang: "en" | "fil" = "en"
) {
  const html = ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>
      <ScanPage initialResult={initialResult} initialIsAuthenticated={false} />
    </LanguageProvider>
  );
  return html.replace(/&#x27;/g, "'");
}

const diseasedAdvisoryEn = {
  cultural: ["Prune lower affected leaves.", "Keep foliage dry by watering at the base."],
  organic: ["Apply copper soap spray in the early morning."],
  chemical: ["Consider chlorothalonil only if disease keeps spreading."],
};

const diseasedAdvisoryFil = {
  cultural: ["Alisin ang mga apektadong ibabang dahon.", "Diligan sa puno para hindi mabasa ang dahon."],
  organic: ["Mag-spray ng copper soap sa umaga."],
  chemical: ["Gumamit lang ng chlorothalonil kung patuloy na kumakalat ang sakit."],
};

describe("Ticket 04: Honest Suggested IPM Actions (PhasedRemediation)", () => {
  describe("1. Read-only presentation, no tracking, no fallback directives, no component language toggle", () => {
    it("renders Suggested IPM Actions as a read-only numbered list without checkboxes, counters, reset, fallback doses, or language toggle in EN", () => {
      const html = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryEn,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          prioritisedTier: null,
        },
        "en"
      );

      // Honest heading, ladder instruction, and decision-support disclaimer
      expect(html).toContain("Suggested IPM Actions");
      expect(html).toContain("Start with Step 1; move to the next step only if symptoms keep spreading.");
      expect(html).toContain("CropLens is decision support, not a guaranteed diagnosis or cure.");

      // Step badges instead of urgency badges
      expect(html).toContain("Step 1 · Cultural");
      expect(html).toContain("Step 2 · Organic");
      expect(html).toContain("Step 3 · Chemical (last resort)");

      // Read-only ordered list with exact directives
      expect(html).toContain("<ol");
      expect(html).toContain("<li");
      expect(html).toContain("Prune lower affected leaves.");
      expect(html).toContain("Apply copper soap spray in the early morning.");
      expect(html).toContain("Consider chlorothalonil only if disease keeps spreading.");

      // Chemical tier caution, non-assertive FPA check badge, and escalation note
      expect(html).toContain("Check FPA Registration • Last Resort");
      expect(html).toContain("Personal Protective Equipment (PPE)");
      expect(html).toContain(
        "Confirm with your municipal agriculturist or DA Regional Field Office and check the product's FPA registration before use."
      );
      expect(html).not.toContain("FPA Registered • Restricted Last Resort");

      // Tracking, checkboxes, language toggle, cure language, and hard-coded fallbacks must all be absent
      expect(html).not.toContain("<input");
      expect(html).not.toContain('type="checkbox"');
      expect(html).not.toContain("remediation-checkbox");
      expect(html).not.toContain("completed");
      expect(html).not.toContain("All Verified");
      expect(html).not.toContain("Reset");
      expect(html).not.toContain("5ml/L");
      expect(html).not.toContain("diagnostic-language-toggle");
      expect(html).not.toMatch(/gamutan/i);
      expect(html).not.toContain('data-testid="prioritised-tier-badge"');
      expect(html).not.toContain('data-testid="healthy-monitoring-banner"');
      expect(html).not.toContain('data-testid="chemical-withheld-notice"');
    });

    it("renders Taglish 'Mga Mungkahing Hakbang' copy without 'Gamutan' in FIL", () => {
      const html = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryFil,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          prioritisedTier: null,
        },
        "fil"
      );

      expect(html).toContain("Mga Mungkahing Hakbang");
      expect(html).not.toMatch(/gamutan/i);
      expect(html).toContain("Step 1 · Cultural (Unang Hakbang)");
      expect(html).toContain("Step 2 · Organic (Pangalawang Hakbang)");
      expect(html).toContain("Step 3 · Chemical (Huling Opsyon)");
      expect(html).toContain(fil["ipm.ladderInstruction"]!);
      expect(html).toContain(fil["ipm.disclaimer"]!);
      expect(html).toContain(fil["ipm.chemicalEscalation"]!);
      expect(html).toContain("Alisin ang mga apektadong ibabang dahon.");
      expect(html).not.toContain("completed");
      expect(html).not.toContain("tapos na");
      expect(html).not.toContain("5ml/L");
      expect(html).not.toContain("diagnostic-language-toggle");
    });
  });

  describe("2. Withholding chemical tier for Healthy and Low-Confidence diagnoses", () => {
    it("shows 'No disease detected — keep routine monitoring', keeps only cultural/organic upkeep, and replaces chemical tier when Healthy", () => {
      const html = renderRemediation(
        {
          condition: "Healthy",
          crop: "Tomato",
          advisoryRemediation: {
            cultural: ["Maintain balanced watering and clean beds."],
            organic: ["Continue compost and beneficial insect conservation."],
            chemical: ["No chemical application required."],
          },
          visibleTiers: ["cultural", "organic"],
          chemicalWithheldReason: "healthy",
          isHealthy: true,
        },
        "en"
      );

      expect(html).toContain("No disease detected — keep routine monitoring");
      expect(html).toContain('data-phase="cultural"');
      expect(html).toContain('data-phase="organic"');
      expect(html).toContain("Maintain balanced watering and clean beds.");
      expect(html).toContain("Continue compost and beneficial insect conservation.");

      // Chemical tier card & escalation/PPE warnings must not render
      expect(html).not.toContain('data-phase="chemical"');
      expect(html).not.toContain("Step 3 · Chemical (last resort)");
      expect(html).not.toContain("Check FPA Registration");
      expect(html).not.toContain("Personal Protective Equipment (PPE)");

      // Single explanatory line replacing chemical tier
      expect(html).toContain('data-testid="chemical-withheld-notice"');
      expect(html).toContain('data-reason="healthy"');
      expect(html).toContain("No chemical needed — keep routine monitoring");
    });

    it("withholds chemical tier and explains retake/agriculturist guidance when confidence is low", () => {
      const html = renderRemediation(
        {
          condition: "Bacterial Spot",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryEn,
          visibleTiers: ["cultural", "organic"],
          chemicalWithheldReason: "low_confidence",
          isHealthy: false,
        },
        "en"
      );

      expect(html).toContain('data-phase="cultural"');
      expect(html).toContain('data-phase="organic"');
      expect(html).not.toContain('data-phase="chemical"');
      expect(html).not.toContain("Step 3 · Chemical (last resort)");
      expect(html).not.toContain("Consider chlorothalonil");
      expect(html).not.toContain("Check FPA Registration");
      expect(html).not.toContain("No disease detected — keep routine monitoring");

      expect(html).toContain('data-testid="chemical-withheld-notice"');
      expect(html).toContain('data-reason="low_confidence"');
      expect(html).toMatch(/low/i);
      expect(html).toMatch(/retake/i);
      expect(html).toMatch(/agriculturist/i);
    });

    it("renders localized chemical-withheld explanations in FIL", () => {
      const healthyFil = renderRemediation(
        {
          condition: "Healthy",
          crop: "Tomato",
          advisoryRemediation: {
            cultural: ["Panatilihin ang malinis na taniman."],
            organic: [],
            chemical: [],
          },
          visibleTiers: ["cultural"],
          chemicalWithheldReason: "healthy",
          isHealthy: true,
        },
        "fil"
      );
      expect(healthyFil).toContain(fil["ipm.healthyBanner"]!);
      expect(healthyFil).toContain(fil["ipm.chemicalWithheldHealthy"]!);
      expect(healthyFil).not.toContain('data-phase="chemical"');
      expect(healthyFil).not.toContain('data-phase="organic"');

      const lowConfFil = renderRemediation(
        {
          condition: "Bacterial Spot",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryFil,
          visibleTiers: ["cultural", "organic"],
          chemicalWithheldReason: "low_confidence",
          isHealthy: false,
        },
        "fil"
      );
      expect(lowConfFil).toContain(fil["ipm.chemicalWithheldLowConfidence"]!);
      expect(lowConfFil).not.toContain('data-phase="chemical"');
    });
  });

  describe("3. Empty tier omission, Specimen prioritisedTier, and parseDirectives compatibility", () => {
    it("omits tiers not in visibleTiers and never renders empty tiers or hard-coded fallback directives", () => {
      const html = renderRemediation(
        {
          condition: "Tobacco Mosaic Virus",
          crop: "Eggplant",
          advisoryRemediation: {
            cultural: ["Rogue infected plants and sanitize tools."],
            organic: [],
            chemical: [],
          },
          visibleTiers: ["cultural", "organic"],
          chemicalWithheldReason: null,
          isHealthy: false,
        },
        "en"
      );

      expect(html).toContain('data-phase="cultural"');
      expect(html).not.toContain('data-phase="organic"');
      expect(html).not.toContain('data-phase="chemical"');
      expect(html).not.toContain("5ml/L");
      expect(html).not.toContain("cold-pressed neem");
      expect(html).not.toContain("Prune symptomatic foliage and sanitize shears");
    });

    it("retains AI prioritisedTier highlight badge only when prioritisedTier is set on a visible tier", () => {
      const enHtml = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryEn,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          prioritisedTier: "organic",
        },
        "en"
      );
      expect(enHtml).toContain('data-testid="prioritised-tier-badge"');
      expect(enHtml).toContain("Prioritised Tier");

      const filHtml = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryFil,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          prioritisedTier: "cultural",
        },
        "fil"
      );
      expect(filHtml).toContain('data-testid="prioritised-tier-badge"');
      expect(filHtml).toContain("Unahin Ito");
    });

    it("derives defaults via resolveActiveAdvisory when legacy callers omit visibleTiers and chemicalWithheldReason", () => {
      const healthyHtml = renderRemediation(
        {
          condition: "Fresh Eggplant Leaf",
          crop: "Eggplant",
          advisoryRemediation: {
            cultural: ["Maintain spacing and routine inspection."],
            organic: ["Apply compost tea."],
            chemical: ["No chemical application required."],
          },
        },
        "en"
      );
      expect(healthyHtml).toContain("No disease detected — keep routine monitoring");
      expect(healthyHtml).not.toContain('data-phase="chemical"');
      expect(healthyHtml).toContain('data-reason="healthy"');
    });

    it("keeps parseDirectives export clean without hard-coded fallback directives", () => {
      expect(parseDirectives("")).toEqual([]);
      expect(parseDirectives(undefined)).toEqual([]);
      expect(parseDirectives("Prune leaves; Burn debris")).toEqual([
        "Prune leaves",
        "Burn debris",
      ]);
    });
  });

  describe("4. ScanPage end-to-end prop wiring", () => {
    it("wires visibleTiers, chemicalWithheldReason, and isHealthy into PhasedRemediation for low-confidence and healthy results", () => {
      const baseSample = FIELD_DEMO_SAMPLES[0];

      const lowConfHtml = renderScanPage({
        crop: baseSample.crop,
        condition: baseSample.condition,
        vernacular_name: baseSample.vernacular_name,
        confidence: 0.42,
        is_ood: false,
        remediation: baseSample.remediation,
        advisory_source: "standard",
        standard_advisory: baseSample.standard_advisory ?? null,
      });

      expect(lowConfHtml).toContain("Suggested IPM Actions");
      expect(lowConfHtml).toContain("CropLens is decision support, not a guaranteed diagnosis or cure.");
      expect(lowConfHtml).toContain('data-testid="chemical-withheld-notice"');
      expect(lowConfHtml).toContain('data-reason="low_confidence"');
      expect(lowConfHtml).not.toContain('data-phase="chemical"');
      expect(lowConfHtml).not.toContain('type="checkbox"');

      const healthyHtml = renderScanPage({
        crop: "Tomato",
        condition: "Healthy",
        vernacular_name: "Healthy na Dahon",
        confidence: 0.96,
        is_ood: false,
        remediation: {
          cultural: "Keep routine watering and sanitation.",
          organic: "Apply compost tea if needed.",
          chemical: "No chemical intervention needed.",
        },
        advisory_source: "none",
      });

      expect(healthyHtml).toContain("No disease detected — keep routine monitoring");
      expect(healthyHtml).toContain('data-reason="healthy"');
      expect(healthyHtml).not.toContain('data-phase="chemical"');
    });

    it("keeps en and fil ipm.* dictionaries distinct and free of 'Gamutan'", () => {
      const ipmKeys = (Object.keys(en) as Array<keyof typeof en>).filter((k) =>
        k.startsWith("ipm.")
      );
      expect(ipmKeys.length).toBeGreaterThanOrEqual(6);
      for (const k of ipmKeys) {
        expect(en[k]).toBeTruthy();
        expect(fil[k]).toBeTruthy();
        expect(fil[k]).not.toBe(en[k]);
        expect(en[k]).not.toMatch(/gamutan/i);
        expect(fil[k]).not.toMatch(/gamutan/i);
      }
    });
  });

  describe("5. CitationChipList component contract", () => {
    it("renders safe https:// citation chips with light/dark variants, filters unsafe URLs, and returns empty when none are safe", () => {
      const chips: ResolvedCitationChip[] = [
        {
          id: "uc-ipm-tomato",
          index: 1,
          shortPublisher: "UC IPM",
          year: 2024,
          label: "1 · UC IPM 2024",
          title: "Early Blight of Tomato",
          publisher: "UC IPM",
          tooltip: "Early Blight of Tomato — UC IPM (2024)",
          url: "https://ipm.ucanr.edu/agriculture/tomato/early-blight/",
          tier: 2,
        },
        {
          id: "unsafe-http",
          index: 2,
          shortPublisher: "HTTP Site",
          year: 2020,
          label: "2 · HTTP Site 2020",
          title: "Unsafe HTTP Ref",
          publisher: "HTTP Site",
          tooltip: "Unsafe HTTP Ref — HTTP Site (2020)",
          url: "http://example.com/unsafe",
          tier: 2,
        },
        {
          id: "unsafe-js",
          index: 3,
          shortPublisher: "XSS",
          year: 2020,
          label: "3 · XSS 2020",
          title: "Unsafe JS Ref",
          publisher: "XSS",
          tooltip: "Unsafe JS Ref — XSS (2020)",
          url: "javascript:alert(1)",
          tier: 2,
        },
      ];

      const lightHtml = ReactDOMServer.renderToString(
        <CitationChipList chips={chips} />
      ).replace(/&#x27;/g, "'");

      expect(lightHtml).toContain('data-testid="citation-chip-list"');
      expect(lightHtml).toContain('data-testid="citation-chip-uc-ipm-tomato"');
      expect(lightHtml).toContain('href="https://ipm.ucanr.edu/agriculture/tomato/early-blight/"');
      expect(lightHtml).toContain('target="_blank"');
      expect(lightHtml).toContain('rel="noopener noreferrer"');
      expect(lightHtml).toContain('title="Early Blight of Tomato — UC IPM (2024)"');
      expect(lightHtml).toContain("[1 · UC IPM 2024]");
      expect(lightHtml).toContain("bg-canvas-soft");
      expect(lightHtml).not.toContain("unsafe-http");
      expect(lightHtml).not.toContain("http://example.com");
      expect(lightHtml).not.toContain("javascript:alert");

      const darkHtml = ReactDOMServer.renderToString(
        <CitationChipList chips={[chips[0]]} variant="dark" className="mt-2" />
      );
      expect(darkHtml).toContain("bg-white/10");
      expect(darkHtml).toContain("text-on-primary/90");
      expect(darkHtml).toContain("mt-2");

      const emptyUnsafeHtml = ReactDOMServer.renderToString(
        <CitationChipList chips={[chips[1], chips[2]]} />
      );
      expect(emptyUnsafeHtml).toBe("");

      const nullHtml = ReactDOMServer.renderToString(<CitationChipList chips={null} />);
      expect(nullHtml).toBe("");
    });
  });

  describe("6. Per-directive citation chips and semicolon capitalization in PhasedRemediation", () => {
    it("renders per-directive citation chips inside <ol><li> cards when explicit directiveCitations are passed and filters unsafe non-https URLs", () => {
      const explicitCitations: Partial<Record<"cultural" | "organic" | "chemical", ResolvedCitationChip[][]>> = {
        cultural: [
          [
            {
              id: "da-bpi-tomato-2024",
              index: 1,
              shortPublisher: "DA-BPI",
              year: 2024,
              label: "1 · DA-BPI 2024",
              title: "Tomato Production Guide",
              publisher: "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
              tooltip:
                "Tomato Production Guide — Department of Agriculture - Bureau of Plant Industry (DA-BPI) (2024)",
              url: "https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf",
              tier: 1,
            },
            {
              id: "bad-http-ref",
              index: 2,
              shortPublisher: "Unsafe",
              year: 2021,
              label: "2 · Unsafe 2021",
              title: "Unsafe Link",
              publisher: "Unsafe",
              tooltip: "Unsafe Link — Unsafe (2021)",
              url: "http://insecure.example.com/guide",
              tier: 2,
            },
          ],
          [],
        ],
        organic: [
          [
            {
              id: "ncsu-tomato-early-blight",
              index: 3,
              shortPublisher: "NC State Extension",
              year: 2025,
              label: "3 · NC State Extension 2025",
              title: "Early Blight of Tomato",
              publisher: "NC State Extension",
              tooltip: "Early Blight of Tomato — NC State Extension (2025)",
              url: "https://content.ces.ncsu.edu/early-blight-of-tomato",
              tier: 2,
            },
          ],
        ],
      };

      const html = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryEn,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          directiveCitations: explicitCitations,
        },
        "en"
      );

      // Chips appear inside the <ol><li> directive cards, stacked cleanly below full-width directive text
      const olMatch = html.match(/<ol[^>]*>[\s\S]*?<\/ol>/);
      expect(olMatch).not.toBeNull();
      expect(olMatch![0]).toContain("<li");
      expect(olMatch![0]).not.toContain("sm:flex-row");
      expect(olMatch![0]).toContain("flex-col");
      expect(olMatch![0]).toContain("w-full");
      expect(olMatch![0]).toContain('data-testid="citation-chip-list"');
      expect(olMatch![0]).toContain('data-testid="citation-chip-da-bpi-tomato-2024"');
      expect(olMatch![0]).toContain('target="_blank"');
      expect(olMatch![0]).toContain('rel="noopener noreferrer"');
      expect(olMatch![0]).toContain(
        'href="https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf"'
      );
      expect(olMatch![0]).toContain("[1 · DA-BPI 2024]");
      expect(olMatch![0]).toContain(
        'title="Tomato Production Guide — Department of Agriculture - Bureau of Plant Industry (DA-BPI) (2024)"'
      );

      expect(html).toContain('data-testid="citation-chip-ncsu-tomato-early-blight"');
      expect(html).toContain("[3 · NC State Extension 2025]");
      expect(html).not.toContain("bad-http-ref");
      expect(html).not.toContain("http://insecure.example.com");
      expect(html).not.toContain('type="checkbox"');
    });

    it("resolves per-directive citation chips automatically from standardAdvisory even when visibleTiers/isHealthy/chemicalWithheldReason are already supplied", () => {
      const earlyBlightAdv = buildStandardAdvisory("Tomato", "Early Blight");

      const html = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: earlyBlightAdv.en.remediation,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          standardAdvisory: earlyBlightAdv,
        },
        "en"
      );

      expect(html).toContain('data-testid="citation-chip-fpa-registered-pesticides-2026"');
      expect(html).toContain("[1 · FPA 2026]");
      expect(html).toContain('data-testid="citation-chip-da-bpi-tomato-2024"');
      expect(html).toContain("[2 · DA-BPI 2024]");
      expect(html).toContain('data-testid="citation-chip-ncsu-tomato-early-blight"');
      expect(html).toContain("[3 · NC State Extension 2025]");
      expect(html).toContain('data-testid="citation-chip-psu-tomato-diseases"');
      expect(html).toContain("[4 · Penn State 2025]");
    });

    it("capitalizes lowercase directives after semicolons when rendering PhasedRemediation", () => {
      expect(parseDirectives("thin out canopy; avoid excess nitrogen")).toEqual([
        "Thin out canopy",
        "Avoid excess nitrogen",
      ]);

      const html = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          remediation: {
            cultural: "thin out canopy; avoid excess nitrogen",
            organic: "",
            chemical: "",
          },
          visibleTiers: ["cultural"],
          chemicalWithheldReason: null,
          isHealthy: false,
        },
        "en"
      );

      expect(html).toContain("Thin out canopy");
      expect(html).toContain("Avoid excess nitrogen");
      expect(html).not.toContain(">thin out canopy<");
      expect(html).not.toContain(">avoid excess nitrogen<");
    });
  });
});
