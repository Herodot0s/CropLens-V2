import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import { LanguageContext, LanguageContextValue } from "@/components/language-provider";
import { HerbariumSpecimenTray } from "@/app/_components/HerbariumSpecimenTray";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
  DEMO_SESSION_STORAGE_KEY,
} from "@/lib/demo-samples";
import { en, fil, translate } from "@/lib/i18n";

const { mockPush, mockSaveDemoSession } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSaveDemoSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/lib/demo-samples", async () => {
  const actual = await vi.importActual<typeof import("@/lib/demo-samples")>(
    "@/lib/demo-samples"
  );
  mockSaveDemoSession.mockImplementation((...args: any[]) =>
    actual.saveDemoSession(...(args as [any]))
  );
  return {
    ...actual,
    saveDemoSession: (...args: any[]) => mockSaveDemoSession(...args),
  };
});

function createLanguageContextValue(lang: "en" | "fil" = "en"): LanguageContextValue {
  return {
    appLanguage: "en",
    diagnosticLanguage: lang,
    language: lang,
    setDiagnosticLanguage: vi.fn(),
    toggleDiagnosticLanguage: vi.fn(),
    setLanguage: vi.fn(),
    toggleLanguage: vi.fn(),
    t: (key: any, fb?: string) => translate(key, "en", fb),
    tDiagnostic: (key: any, fb?: string) => translate(key, lang, fb),
  };
}

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en") {
  return ReactDOMServer.renderToString(
    <LanguageContext.Provider value={createLanguageContextValue(lang)}>
      {ui}
    </LanguageContext.Provider>
  );
}

function cleanHtml(html: string): string {
  return html.replace(/<!--.*?-->/g, "");
}

function getOpeningTagByTestId(html: string, testId: string): string {
  const match = html.match(
    new RegExp(`<[a-zA-Z0-9]+\\b[^>]*data-testid="${testId}"[^>]*>`)
  );
  if (!match) throw new Error(`Tag with data-testid="${testId}" not found in HTML`);
  return match[0];
}

function getElementByTestId(html: string, testId: string): string {
  const match = html.match(
    new RegExp(`(<[a-zA-Z0-9]+\\b[^>]*data-testid="${testId}"[\\s\\S]*?<\\/[a-zA-Z0-9]+>)`)
  );
  if (!match) throw new Error(`Element with data-testid="${testId}" not found in HTML`);
  return match[0];
}

function isElementDisabled(tag: string): boolean {
  const withoutClass = tag.replace(/class="[^"]*"/g, "");
  return /\bdisabled\b/.test(withoutClass);
}

describe("HerbariumSpecimenTray: Mobile Carousel Adaptation & Verification", () => {
  const componentPath = path.resolve(
    __dirname,
    "../app/_components/HerbariumSpecimenTray.tsx"
  );
  const componentSrc = fs.readFileSync(componentPath, "utf-8");

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // =========================================================================
  // 1. Desktop and Mobile Rendering of the 3 Specimen Vouchers
  // =========================================================================
  describe("1. Specimen Voucher Rendering & Responsive Grid/Carousel Layout", () => {
    it("renders exactly 3 specimen vouchers with authentic field demo samples", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(FIELD_DEMO_SAMPLES).toHaveLength(3);
      FIELD_DEMO_SAMPLES.forEach((sample) => {
        expect(html).toContain(`data-testid="demo-chip-${sample.id}"`);
        expect(html).toContain(sample.title);
        expect(html).toContain(sample.scientific_name);
      });
    });

    it("configures carousel rail with responsive mobile flex snapping and desktop 3-column grid", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Mobile carousel container classes: flex, snap-x snap-mandatory, scroll-smooth, overflow-x-auto
      expect(html).toContain("flex md:grid md:grid-cols-3");
      expect(html).toContain("gap-4");
      expect(html).toContain("overflow-x-auto md:overflow-x-visible");
      expect(html).toContain("snap-x snap-mandatory");
      expect(html).toContain("scroll-smooth");
      expect(html).toContain("scrollbar-none");

      // Scroll padding & negative margins for edge-to-edge bleed on mobile
      expect(html).toContain("scroll-px-4 md:scroll-px-0");
      expect(html).toContain("-mx-4 px-4 md:mx-0 md:px-0");
    });

    it("calibrates mobile specimen cards with graceful peeking (84vw, max 340px) while resetting on desktop", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Mobile card sizing: w-[84vw] max-w-[340px] shrink-0 snap-start
      // Desktop card sizing: md:w-auto md:shrink md:max-w-none
      expect(html).toContain("w-[84vw]");
      expect(html).toContain("max-w-[340px]");
      expect(html).toContain("shrink-0");
      expect(html).toContain("snap-start");
      expect(html).toContain("md:w-auto md:shrink md:max-w-none");
    });

    it("renders specimen voucher badges and crop badges on every slide", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Tomato badges
      expect(html).toContain("Tomato");
      // Eggplant badge
      expect(html).toContain("Eggplant");
      // Verified Specimen Voucher badges
      expect(html).toContain(en["home.demo.specimenVoucher"]);
    });
  });

  // =========================================================================
  // 2. Mobile Carousel Controls & Touch Targets (< md Breakpoint)
  // =========================================================================
  describe("2. Mobile Carousel Navigation Controls & Stepper", () => {
    it("renders mobile navigation bar hidden on desktop and visible on mobile (< md)", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain("flex md:hidden items-center justify-between pt-3 border-t border-hairline mt-2");
      expect(html).toContain('aria-label="Carousel navigation"');
    });

    it("renders Previous and Next navigation buttons with minimum 44x44px touch targets", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain('data-testid="carousel-prev-button"');
      expect(html).toContain('data-testid="carousel-next-button"');

      // Botanical touch target sizing (min 44x44px)
      expect(html).toMatch(/data-testid="carousel-prev-button"[^>]*class="[^"]*min-w-\[44px\]\s+min-h-\[44px\]/);
      expect(html).toMatch(/data-testid="carousel-next-button"[^>]*class="[^"]*min-w-\[44px\]\s+min-h-\[44px\]/);

      // Botanical styling: hairline border, canvas background, no shadows
      expect(html).toMatch(/data-testid="carousel-prev-button"[^>]*class="[^"]*border\s+border-hairline\s+bg-canvas/);
      expect(html).toMatch(/data-testid="carousel-next-button"[^>]*class="[^"]*border\s+border-hairline\s+bg-canvas/);
    });

    it("disables Previous button and enables Next button on initial active slide (0)", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      const prevTag = getOpeningTagByTestId(html, "carousel-prev-button");
      expect(isElementDisabled(prevTag)).toBe(true);

      const nextTag = getOpeningTagByTestId(html, "carousel-next-button");
      expect(isElementDisabled(nextTag)).toBe(false);
    });

    it("renders botanical Mono counter displaying initial slide position (01 / 03)", () => {
      const html = cleanHtml(renderWithLanguage(<HerbariumSpecimenTray />, "en"));

      const counterTag = getOpeningTagByTestId(html, "carousel-counter");
      expect(counterTag).toContain('aria-live="polite"');
      expect(counterTag).toContain('aria-atomic="true"');
      expect(html).toMatch(/<span[^>]*data-testid="carousel-counter"[^>]*>\s*01\s*\/\s*03\s*<\/span>/);
    });

    it("renders Redwood Botanical pill tab indicators with 44px touch height", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain('role="tablist"');
      expect(html).toContain('aria-label="Specimen slides"');

      // 3 slide tabs
      const ind0Tag = getOpeningTagByTestId(html, "carousel-indicator-0");
      const ind1Tag = getOpeningTagByTestId(html, "carousel-indicator-1");
      const ind2Tag = getOpeningTagByTestId(html, "carousel-indicator-2");

      // Initial state: index 0 is active
      expect(ind0Tag).toContain('aria-selected="true"');
      expect(getElementByTestId(html, "carousel-indicator-0")).toContain("w-6 bg-primary");

      // Indices 1 and 2 are inactive
      expect(ind1Tag).toContain('aria-selected="false"');
      expect(getElementByTestId(html, "carousel-indicator-1")).toContain("w-2 bg-hairline");

      expect(ind2Tag).toContain('aria-selected="false"');
      expect(getElementByTestId(html, "carousel-indicator-2")).toContain("w-2 bg-hairline");

      // Minimum 44px touch height (h-11)
      expect(ind0Tag).toContain("h-11");
    });
  });

  // =========================================================================
  // 3. Active Slide State Tracking & Stepper Boundary Dynamics
  // =========================================================================
  describe("3. Active Slide Tracking & Stepper Boundary Dynamics", () => {
    it("implements boundary disabled conditions for prev and next buttons", () => {
      // Prev button is disabled when activeIndex === 0
      expect(componentSrc).toContain("disabled={activeIndex === 0}");
      // Next button is disabled when activeIndex === FIELD_DEMO_SAMPLES.length - 1
      expect(componentSrc).toContain("disabled={activeIndex === FIELD_DEMO_SAMPLES.length - 1}");
    });

    it("implements botanical pill indicator styling: w-6 bg-primary when active, w-2 bg-hairline when inactive", () => {
      expect(componentSrc).toContain("const isActive = activeIndex === idx;");
      expect(componentSrc).toContain('isActive\n                          ? "w-6 bg-primary"\n                          : "w-2 bg-hairline');
    });

    it("implements counter formatting with two-digit zero-padded numbers", () => {
      expect(componentSrc).toContain('String(activeIndex + 1).padStart(2, "0")');
      expect(componentSrc).toContain('String(FIELD_DEMO_SAMPLES.length).padStart(2, "0")');
    });

    it("implements scroll calculation logic with layout offsets and non-layout fallback", () => {
      // Must implement handleScroll with scrollCenter / offsetLeft calculations
      expect(componentSrc).toContain("const handleScroll = useCallback(() => {");
      expect(componentSrc).toContain("scrollCenter = el.scrollLeft + el.clientWidth / 2");
      expect(componentSrc).toContain("child.offsetLeft + child.offsetWidth / 2");

      // Non-layout fallback calculating scrollLeft / itemWidth clamped to slide boundaries
      expect(componentSrc).toContain("el.clientWidth > 0 ? el.clientWidth * 0.84 : 300");
      expect(componentSrc).toContain("Math.round(el.scrollLeft / itemWidth)");
      expect(componentSrc).toContain("Math.max(0, Math.min(FIELD_DEMO_SAMPLES.length - 1, calculatedIndex))");
    });

    it("correctly calculates active index for simulated scroll positions in non-layout fallback mode", () => {
      const calcIndex = (scrollLeft: number, clientWidth: number = 375) => {
        const itemWidth = clientWidth > 0 ? clientWidth * 0.84 : 300;
        const calculatedIndex = Math.round(scrollLeft / itemWidth);
        return Math.max(0, Math.min(FIELD_DEMO_SAMPLES.length - 1, calculatedIndex));
      };

      // At start (0px) -> index 0
      expect(calcIndex(0)).toBe(0);
      // Small gesture (< half itemWidth) -> still index 0
      expect(calcIndex(100)).toBe(0);
      // Swiped past half itemWidth (315px itemWidth -> ~160px) -> index 1
      expect(calcIndex(200)).toBe(1);
      // Swiped to slide 2 (~315px) -> index 1
      expect(calcIndex(315)).toBe(1);
      // Swiped past slide 2 to slide 3 (~550px) -> index 2
      expect(calcIndex(550)).toBe(2);
      // Swiped beyond boundary (1200px) -> clamped to index 2
      expect(calcIndex(1200)).toBe(2);
    });
  });

  // =========================================================================
  // 4. Keyboard Navigation (Arrow Keys, Home, End)
  // =========================================================================
  describe("4. Keyboard Arrow Key & Boundary Navigation Contracts", () => {
    it("binds onKeyDown listener to the focusable carousel region", () => {
      expect(componentSrc).toContain("onKeyDown={handleKeyDown}");
      expect(componentSrc).toContain("tabIndex={0}");
    });

    it("handles ArrowRight, ArrowLeft, Home, and End with event.preventDefault()", () => {
      // Must prevent default page scrolling when navigating carousel slides
      expect(componentSrc).toContain('if (e.key === "ArrowRight")');
      expect(componentSrc).toContain("handleNext();");
      expect(componentSrc).toContain('else if (e.key === "ArrowLeft")');
      expect(componentSrc).toContain("handlePrev();");
      expect(componentSrc).toContain('else if (e.key === "Home")');
      expect(componentSrc).toContain("scrollToSlide(0);");
      expect(componentSrc).toContain('else if (e.key === "End")');
      expect(componentSrc).toContain("scrollToSlide(FIELD_DEMO_SAMPLES.length - 1);");
      expect(componentSrc).toMatch(/e\.preventDefault\(\)/);
    });

    it("supports smooth programmatic scrolling to target slide", () => {
      expect(componentSrc).toContain("const scrollToSlide = useCallback((index: number) => {");
      expect(componentSrc).toContain('behavior: "smooth"');
      expect(componentSrc).toContain("scrollTo({ left:");
    });
  });

  // =========================================================================
  // 5. Specimen Selection Flow (saveDemoSession & Router Navigation)
  // =========================================================================
  describe("5. Specimen Selection Flow & Navigation Contracts", () => {
    it("invokes saveDemoSession with complete specimen payload and navigates to /scan on selection", () => {
      // Verify implementation contracts
      expect(componentSrc).toContain("const handleSelectDemo = (sample: FieldDemoSample) => {");
      expect(componentSrc).toContain("if (isProcessing) return;");
      expect(componentSrc).toContain("setActiveDemoId(sample.id);");
      expect(componentSrc).toContain("setIsProcessing(true);");
      expect(componentSrc).toContain("saveDemoSession(sample);");
      expect(componentSrc).toContain('router.push("/scan");');
    });

    it("executes saveDemoSession with authentic sample data and sets sessionStorage correctly", () => {
      // Mock sessionStorage in node
      const storage: Record<string, string> = {};
      const mockSessionStorage = {
        setItem: (k: string, v: string) => { storage[k] = v; },
        getItem: (k: string) => storage[k] || null,
        removeItem: (k: string) => { delete storage[k]; },
        clear: () => { Object.keys(storage).forEach((k) => delete storage[k]); },
      };
      const origWindow = global.window;
      const origStorage = global.sessionStorage;
      (global as any).window = {};
      (global as any).sessionStorage = mockSessionStorage;

      try {
        const testSample = FIELD_DEMO_SAMPLES[0];
        saveDemoSession(testSample);

        const savedJson = mockSessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
        expect(savedJson).not.toBeNull();
        const parsed = JSON.parse(savedJson!);
        expect(parsed.crop).toBe(testSample.crop);
        expect(parsed.condition).toBe(testSample.condition);
        expect(parsed.sample_id).toBe(testSample.id);
        expect(parsed.demo_mode).toBe(true);
      } finally {
        (global as any).window = origWindow;
        (global as any).sessionStorage = origStorage;
      }
    });

    it("renders trigger buttons with min-h-[48px] touch targets and proper run text", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain("min-h-[48px]");
      expect(html).toContain(en["home.demo.run"]);
      expect(html).toContain("field-touch-target");
    });

    it("implements active selection styling and loading spinner contracts in source", () => {
      expect(componentSrc).toContain('isSelected && "border-ink bg-canvas-soft ring-1 ring-ink/20"');
      expect(componentSrc).toContain('isProcessing && "opacity-60"');
      expect(componentSrc).toContain('<Loader2 className="h-4 w-4 animate-spin" />');
      expect(componentSrc).toContain('t("home.demo.loading")');
    });
  });

  // =========================================================================
  // 6. ARIA Roles and Accessibility Attributes
  // =========================================================================
  describe("6. ARIA Roles & Accessibility Conformance", () => {
    it("provides complete carousel landmark semantics (role, roledescription, aria-label, aria-live)", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Carousel landmark region
      expect(html).toMatch(/<div[^>]*role="region"[^>]*aria-roledescription="carousel"/);
      expect(html).toMatch(/aria-live="polite"/);
      expect(html).toContain(`aria-label="${en["home.demo.title"]}"`);
      expect(html).toContain('tabindex="0"');
    });

    it("assigns role='group' and aria-roledescription='slide' to every specimen voucher card", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Slides
      const slideMatches = html.match(/role="group"\s+aria-roledescription="slide"/g);
      expect(slideMatches).not.toBeNull();
      expect(slideMatches).toHaveLength(3);

      // Slide labels with index position (1 of 3, 2 of 3, 3 of 3)
      expect(html).toContain('aria-label="1 of 3: Tomato Bacterial Spot (Tomato)"');
      expect(html).toContain('aria-label="2 of 3: Tomato Septoria Leaf Spot (Tomato)"');
      expect(html).toContain('aria-label="3 of 3: Eggplant Phytophthora Blight (Eggplant)"');
    });

    it("assigns data-slide-index attributes to specimen slides", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain('data-slide-index="0"');
      expect(html).toContain('data-slide-index="1"');
      expect(html).toContain('data-slide-index="2"');
    });

    it("provides descriptive aria-labels on Previous and Next buttons", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain('aria-label="Previous specimen slide"');
      expect(html).toContain('aria-label="Next specimen slide"');
    });
  });

  // =========================================================================
  // 7. Bilingual Support (English & Filipino Parity)
  // =========================================================================
  describe("7. Bilingual i18n Contracts (English & Filipino)", () => {
    it("renders authentic English specimen voucher titles, tags, and actions", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain("Tomato Bacterial Spot");
      expect(html).toContain("Tomato Septoria Leaf Spot");
      expect(html).toContain("Eggplant Phytophthora Blight");
      expect(html).toContain(en["home.demo.title"]);
      expect(html).toContain(en["home.demo.tag"]);
      expect(html).toContain(en["home.demo.run"]);
    });

    it("renders authentic Filipino specimen voucher titles, tags, and actions", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "fil");

      expect(html).toContain("Bakteryal na Batik ng Kamatis");
      expect(html).toContain("Septoria Batik ng Kamatis");
      expect(html).toContain("Phytophthora Blight ng Talong");
      expect(html).toContain("Kamatis");
      expect(html).toContain("Talong");
      expect(html).toContain(translate("home.demo.title", "fil"));
      expect(html).toContain(translate("home.demo.tag", "fil"));
      expect(html).toContain(translate("home.demo.run", "fil"));

      // Filipino descriptions from demo-samples
      expect(html).toContain("Batik na may dilaw na halo sa ibabaw ng dahon");
      expect(html).toContain("Mabilog na batik na may maitim na gilid at lumubog na gitna");
      expect(html).toContain("Maitim at basang patse sa talim at dulo ng dahon");

      // Filipino slide aria-labels
      expect(html).toContain('aria-label="1 of 3: Bakteryal na Batik ng Kamatis (Kamatis)"');
      expect(html).toContain('aria-label="2 of 3: Septoria Batik ng Kamatis (Kamatis)"');
      expect(html).toContain('aria-label="3 of 3: Phytophthora Blight ng Talong (Talong)"');
    });
  });

  // =========================================================================
  // 8. Redwood Botanical Design System Alignment (DESIGN.md)
  // =========================================================================
  describe("8. Redwood Botanical Design System Alignment", () => {
    it("enforces absolute ZERO drop shadows (shadow-none) throughout", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Verify cards have shadow-none
      const cardMatches = html.match(/shadow-none/g);
      expect(cardMatches).not.toBeNull();
      expect(cardMatches!.length).toBeGreaterThanOrEqual(3);

      // Verify no drop shadows anywhere in the component source
      expect(componentSrc).not.toMatch(/\bshadow-(?:sm|md|lg|xl|2xl)\b/);
    });

    it("utilizes the authentic 6-rung neutral ladder tokens", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Rung 1: bg-canvas, border-hairline
      expect(html).toContain("bg-canvas");
      expect(html).toContain("border-hairline");
      // Rung 2: bg-canvas-soft
      expect(html).toContain("bg-canvas-soft");
      // Rung 6: text-ink
      expect(html).toContain("text-ink");
    });

    it("uses Georgia display typography, Inter body, and Mono numbers", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Georgia font-serif for section title & scientific names
      expect(html).toContain("font-serif");
      // Mono for tags, badges, vouchers, and counter
      expect(html).toContain("font-mono");
    });

    it("styles specimen action buttons with secondary tonal styling and rounded-xs", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain("bg-[#E8F3EC]");
      expect(html).toContain("text-[#144222]");
      expect(html).toContain("border-emerald-200/80");
      expect(html).toContain("rounded-xs");
    });
  });

  // =========================================================================
  // 9. Graceful Botanical Error Fallback
  // =========================================================================
  describe("9. Graceful Image Error Fallback Recovery", () => {
    it("renders image tags with lazy loading, decoding async, and proper alt text", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain('loading="lazy"');
      expect(html).toContain('decoding="async"');
      FIELD_DEMO_SAMPLES.forEach((sample) => {
        expect(html).toContain(`alt="${sample.title}"`);
        expect(html).toContain(`src="${sample.image_url}"`);
      });
    });

    it("binds onError handler on specimen images", () => {
      expect(componentSrc).toContain("onError={() => {");
      expect(componentSrc).toContain("setFailedSampleImages((prev) => ({");
    });

    it("provides accessible fallback markup with role='img' and Leaf icon when image error occurs", () => {
      expect(componentSrc).toContain("hasImageError ? (");
      expect(componentSrc).toContain('role="img"');
      expect(componentSrc).toContain("specimen fallback");
      expect(componentSrc).toContain("<Leaf className=\"h-7 w-7 text-ink/40 mb-1.5\" />");
      expect(componentSrc).toContain("Specimen Voucher");
    });
  });
});
