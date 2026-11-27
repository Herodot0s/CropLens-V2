import React, { act } from "react";
(globalThis as any).React = React;

import { createRoot } from "react-dom/client";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, afterEach } from "vitest";
import { LanguageProvider } from "@/components/language-provider";
import { AdvisorySourcesSection, CitationChipList } from "@/components/advisory-sources-section";
import { PhasedRemediation, parseDirectives } from "@/components/phased-remediation";
import { buildStandardAdvisory } from "@/lib/advisory-server";
import { resolveActiveAdvisory, type ResolvedCitationChip } from "@/lib/advisory";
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

    it("renders QC Taglish 'Mga Pwedeng Gawin' copy without 'Gamutan' or 'lunas' outside disclaimer in FIL", () => {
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

      expect(html).toContain("Mga Pwedeng Gawin");
      expect(html).toContain("Paglilinis at Pag-aalaga ng Tanim");
      expect(html).toContain("Organic at Natural na Paraan");
      expect(html).toContain("Chemical Spray (Huling Opsyon)");
      expect(html).not.toMatch(/gamutan/i);
      expect(html).toContain("Step 1 · Kalinisan");
      expect(html).toContain("Step 2 · Organic na Paraan");
      expect(html).toContain("Step 3 · Chemical (Huling Opsyon)");
      expect(html).toContain(fil["ipm.ladderInstruction"]!);
      expect(html).toContain(fil["ipm.disclaimer"]!);
      expect(html).toContain(fil["ipm.chemicalEscalation"]!);
      expect(html).toContain("Alisin ang mga apektadong ibabang dahon.");
      expect(html).not.toContain("completed");
      expect(html).not.toContain("tapos na");
      expect(html).not.toContain("5ml/L");
      expect(html).not.toContain("diagnostic-language-toggle");

      // "lunas" is allowed strictly inside the explicit non-guarantee disclaimer only
      const lunasMatches = html.match(/\blunas\b/gi) ?? [];
      expect(lunasMatches).toHaveLength(1);
      expect(html).toContain("hindi garantisadong diagnosis o lunas");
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

  describe("6. Compact clickable [1] [2] per-bullet citation badges and jump-highlight in PhasedRemediation", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("renders compact [1] [2] footnote <button> badges inline without verbose CitationChipList clutter when directiveCitations are passed", () => {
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

      const olMatch = html.match(/<ol[^>]*>[\s\S]*?<\/ol>/);
      expect(olMatch).not.toBeNull();
      expect(olMatch![0]).toContain("<li");
      expect(olMatch![0]).toContain("Prune lower affected leaves.");
      expect(olMatch![0]).not.toContain('data-testid="citation-chip-list"');
      expect(olMatch![0]).not.toContain('data-testid="citation-chip-');
      expect(html).not.toContain("[1 · DA-BPI 2024]");
      expect(html).not.toContain("[3 · NC State Extension 2025]");
      expect(html).not.toContain('type="checkbox"');

      // Compact [1] and [3] footnote <button> badges rendered with accessibility metadata
      expect(html).toContain('data-testid="directive-citation-badge-da-bpi-tomato-2024"');
      expect(html).toContain('data-citation-index="1"');
      expect(html).toContain('aria-label="Jump to source 1: Tomato Production Guide"');
      expect(html).toContain(
        'title="Tomato Production Guide — Department of Agriculture - Bureau of Plant Industry (DA-BPI) (2024)"'
      );
      expect(html).toContain(">[1]</button>");

      expect(html).toContain('data-testid="directive-citation-badge-ncsu-tomato-early-blight"');
      expect(html).toContain('data-citation-index="3"');
      expect(html).toContain(">[3]</button>");

      // Clean print classes, 12px floor, and expanded outdoor tap area
      expect(html).toContain("text-xs font-semibold");
      expect(html).not.toContain("text-[11px]");
      expect(html).toContain("after:content-[''] after:absolute after:-inset-3");
      expect(html).toContain("print:border-none print:bg-transparent print:text-black print:p-0 print:after:hidden");

      // Localized FIL aria-label
      const filHtml = renderRemediation(
        {
          condition: "Early Blight",
          crop: "Tomato",
          advisoryRemediation: diseasedAdvisoryFil,
          visibleTiers: ["cultural", "organic", "chemical"],
          chemicalWithheldReason: null,
          isHealthy: false,
          directiveCitations: explicitCitations,
        },
        "fil"
      );
      expect(filHtml).toContain('aria-label="Pumunta sa source 1: Tomato Production Guide"');
    });

    it("resolves and renders compact [1] [2] badges from standardAdvisory and omits them on legacy Specimen Advisory without remediation_references", () => {
      const earlyBlightAdv = buildStandardAdvisory("Tomato", "Early Blight");

      const stdHtml = renderRemediation(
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

      expect(stdHtml).toContain('data-testid="phased-remediation"');
      expect(stdHtml).toContain("<ol");
      expect(stdHtml).not.toContain('data-testid="citation-chip-list"');
      expect(stdHtml).not.toContain("[1 · FPA 2026]");
      expect(stdHtml).toContain('data-testid="directive-citation-badge-');
      expect(stdHtml).toContain(">[1]</button>");

      // Legacy Specimen Advisory lacking remediation_references renders zero directive citation badges
      const legacyResolved = resolveActiveAdvisory(
        {
          advisory_source: "specimen",
          confidence: 0.9,
          crop: "Tomato",
          condition: "Early Blight",
          standard_advisory: earlyBlightAdv,
          specimen_advisory: {
            foliar_severity_pct: 20,
            disease_stage: "early",
            prioritised_tier: "cultural",
            en: {
              clinical_description: "Legacy specimen observation.",
              symptom_profile: earlyBlightAdv.en.symptom_profile,
              lesion_distribution: "Lower leaves",
              remediation: earlyBlightAdv.en.remediation,
            },
            fil: {
              clinical_description: "Legacy specimen fil.",
              symptom_profile: earlyBlightAdv.fil.symptom_profile,
              lesion_distribution: "Ibabang dahon",
              remediation: earlyBlightAdv.fil.remediation,
            },
          },
        },
        "en"
      );
      const legacyHtml = renderRemediation({ advisory: legacyResolved }, "en");
      expect(legacyHtml).not.toContain('data-testid="directive-citation-badge-');
    });

    it("on click/tap expands collapsed AdvisorySourcesSection inside the same container, scrolls target into view, and temporarily sets data-highlighted='true'", async () => {
      vi.useFakeTimers();

      class MiniNode {
        childNodes: MiniNode[] = [];
        parentNode: MiniNode | null = null;
        nodeType: number;
        nodeName: string;
        textContentValue = "";
        attributes: Record<string, string> = {};
        listeners: Record<string, Array<(ev: any) => void>> = {};
        style: Record<string, any> = { setProperty: () => {}, removeProperty: () => {} };
        open = false;
        scrollIntoView = vi.fn();

        constructor(nodeType: number, nodeName: string) {
          this.nodeType = nodeType;
          this.nodeName = nodeName;
        }
        get tagName() {
          return this.nodeName;
        }
        get firstChild(): MiniNode | null {
          return this.childNodes[0] || null;
        }
        get nextSibling(): MiniNode | null {
          if (!this.parentNode) return null;
          const idx = this.parentNode.childNodes.indexOf(this);
          return idx >= 0 ? this.parentNode.childNodes[idx + 1] || null : null;
        }
        get ownerDocument() {
          return (globalThis as any).document;
        }
        set textContent(v: string) {
          this.textContentValue = v ?? "";
          if (this.nodeType === 1) {
            this.childNodes = [];
            if (this.textContentValue) {
              const tn = new MiniNode(3, "#text");
              tn.textContentValue = this.textContentValue;
              tn.parentNode = this;
              this.childNodes.push(tn);
            }
          }
        }
        get textContent(): string {
          return this.nodeType === 3
            ? this.textContentValue
            : this.childNodes.map((c) => c.textContent).join("");
        }
        appendChild(child: MiniNode) {
          if (child.parentNode) child.parentNode.removeChild(child);
          child.parentNode = this;
          this.childNodes.push(child);
          return child;
        }
        insertBefore(child: MiniNode, ref: MiniNode | null) {
          if (!ref) return this.appendChild(child);
          if (child.parentNode) child.parentNode.removeChild(child);
          const idx = this.childNodes.indexOf(ref);
          child.parentNode = this;
          if (idx === -1) this.childNodes.push(child);
          else this.childNodes.splice(idx, 0, child);
          return child;
        }
        removeChild(child: MiniNode) {
          const idx = this.childNodes.indexOf(child);
          if (idx >= 0) this.childNodes.splice(idx, 1);
          child.parentNode = null;
          return child;
        }
        setAttribute(k: string, v: string) {
          this.attributes[k] = String(v);
        }
        removeAttribute(k: string) {
          delete this.attributes[k];
        }
        getAttribute(k: string) {
          return this.attributes[k] ?? null;
        }
        addEventListener(type: string, fn: any) {
          this.listeners[type] = this.listeners[type] || [];
          this.listeners[type].push(fn);
        }
        removeEventListener(type: string, fn: any) {
          this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
        }
        matchesSelector(sel: string): boolean {
          return sel.split(",").some((part) => {
            const s = part.trim();
            if (s === "details") return this.nodeName === "DETAILS";
            const attrMatch = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
            if (attrMatch) {
              const val = this.attributes[attrMatch[1]];
              return attrMatch[2] !== undefined ? val === attrMatch[2] : val !== undefined;
            }
            return false;
          });
        }
        closest(sel: string): MiniNode | null {
          let cur: MiniNode | null = this;
          while (cur) {
            if (cur.nodeType === 1 && cur.matchesSelector(sel)) return cur;
            cur = cur.parentNode;
          }
          return null;
        }
        querySelector(sel: string): MiniNode | null {
          for (const c of this.childNodes) {
            if (c.nodeType === 1 && c.matchesSelector(sel)) return c;
            const nested = c.querySelector(sel);
            if (nested) return nested;
          }
          return null;
        }
        querySelectorAll(pred: (n: MiniNode) => boolean): MiniNode[] {
          const out: MiniNode[] = [];
          for (const c of this.childNodes) {
            if (pred(c)) out.push(c);
            out.push(...c.querySelectorAll(pred));
          }
          return out;
        }
        dispatchEvent(ev: any) {
          const eventObj = ev || { type: "click" };
          eventObj.target = eventObj.target || this;
          eventObj.currentTarget = this;
          eventObj.preventDefault = eventObj.preventDefault || (() => {});
          eventObj.stopPropagation = eventObj.stopPropagation || (() => {});
          for (const fn of this.listeners[eventObj.type] || []) fn(eventObj);
          if (this.parentNode && eventObj.bubbles !== false) {
            this.parentNode.dispatchEvent(eventObj);
          }
          return true;
        }
        click() {
          this.dispatchEvent({ type: "click", bubbles: true });
        }
      }

      const prevGlobals = {
        window: (globalThis as any).window,
        document: (globalThis as any).document,
        localStorage: (globalThis as any).localStorage,
        Node: (globalThis as any).Node,
        Element: (globalThis as any).Element,
        HTMLElement: (globalThis as any).HTMLElement,
        SVGElement: (globalThis as any).SVGElement,
        HTMLIFrameElement: (globalThis as any).HTMLIFrameElement,
        IS_REACT_ACT_ENVIRONMENT: (globalThis as any).IS_REACT_ACT_ENVIRONMENT,
      };

      const body = new MiniNode(1, "BODY");
      const docEl = new MiniNode(1, "HTML");
      docEl.appendChild(body);
      const doc: any = {
        nodeType: 9,
        documentElement: docEl,
        body,
        activeElement: body,
        defaultView: null,
        createElement: (tag: string) => new MiniNode(1, tag.toUpperCase()),
        createElementNS: (_ns: string, tag: string) => new MiniNode(1, tag.toUpperCase()),
        createTextNode: (txt: string) => {
          const n = new MiniNode(3, "#text");
          n.textContentValue = txt;
          return n;
        },
        createComment: (txt: string) => new MiniNode(8, "#comment"),
        querySelector: (sel: string) => body.querySelector(sel),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
      const win: any = {
        document: doc,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        getComputedStyle: () => ({}),
        Node: MiniNode,
        Element: MiniNode,
        HTMLElement: MiniNode,
        SVGElement: MiniNode,
        HTMLIFrameElement: class {},
        localStorage: {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        },
      };
      doc.defaultView = win;

      (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
      (globalThis as any).window = win;
      (globalThis as any).document = doc;
      (globalThis as any).localStorage = win.localStorage;
      (globalThis as any).Node = MiniNode;
      (globalThis as any).Element = MiniNode;
      (globalThis as any).HTMLElement = MiniNode;
      (globalThis as any).SVGElement = MiniNode;
      (globalThis as any).HTMLIFrameElement = win.HTMLIFrameElement;

      try {
        const adv = buildStandardAdvisory("Tomato", "Early Blight");
        const resolved = resolveActiveAdvisory(
          {
            advisory_source: "standard",
            crop: "Tomato",
            condition: "Early Blight",
            confidence: 0.92,
            standard_advisory: adv,
          },
          "en"
        );

        const container = doc.createElement("div");
        body.appendChild(container);
        const root = createRoot(container as any);
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <div id="outer-page">
                <AdvisorySourcesSection advisory={resolved} />
              </div>
              <div role="dialog">
                <PhasedRemediation advisory={resolved} />
                <AdvisorySourcesSection advisory={resolved} />
              </div>
            </LanguageProvider>
          );
        });

        const dialogEl = body.querySelector('[role="dialog"]')!;
        const outerEl = body.querySelector('[id="outer-page"]')!;
        const badgeBtn = dialogEl.querySelectorAll(
          (n) =>
            n.tagName === "BUTTON" &&
            (n.getAttribute("data-testid") ?? "").startsWith("directive-citation-badge-")
        )[0];
        expect(badgeBtn).toBeDefined();
        const refId = badgeBtn.getAttribute("data-testid")!.replace("directive-citation-badge-", "");

        const dialogDetails = dialogEl.querySelector('[data-testid="advisory-sources-section"]')!;
        const outerDetails = outerEl.querySelector('[data-testid="advisory-sources-section"]')!;
        const dialogTargetLi = dialogEl.querySelector(`[data-source-ref-id="${refId}"]`)!;
        const outerTargetLi = outerEl.querySelector(`[data-source-ref-id="${refId}"]`)!;

        expect(dialogDetails.open).toBe(false);
        expect(outerDetails.open).toBe(false);
        expect(dialogTargetLi.getAttribute("data-highlighted")).toBeNull();

        await act(async () => {
          badgeBtn.click();
        });

        // Expands, scrolls, and highlights ONLY inside the enclosing dialog container
        expect(dialogDetails.open).toBe(true);
        expect(outerDetails.open).toBe(false);
        expect(dialogTargetLi.scrollIntoView).toHaveBeenCalledWith({
          behavior: "smooth",
          block: "center",
        });
        expect(outerTargetLi.scrollIntoView).not.toHaveBeenCalled();
        expect(dialogTargetLi.getAttribute("data-highlighted")).toBe("true");
        expect(outerTargetLi.getAttribute("data-highlighted")).toBeNull();

        // Clears data-highlighted after ~2s
        act(() => {
          vi.advanceTimersByTime(2100);
        });
        expect(dialogTargetLi.getAttribute("data-highlighted")).toBeNull();

        await act(async () => {
          root.unmount();
        });
      } finally {
        Object.assign(globalThis, prevGlobals);
      }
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
