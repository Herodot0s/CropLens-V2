import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import HomePage from "@/app/page";
import { Navbar, UserProfile } from "@/components/navbar";
import { HeroIntakeConsole } from "@/app/_components/HeroIntakeConsole";
import { PhotographyDirectives } from "@/app/_components/PhotographyDirectives";
import { SupportedCropsRoster } from "@/app/_components/SupportedCropsRoster";
import { HerbariumSpecimenTray } from "@/app/_components/HerbariumSpecimenTray";
import { LanguageContext, LanguageContextValue } from "@/components/language-provider";
import { en, translate } from "@/lib/i18n";

// =========================================================================
// Navigation & Supabase Mocks
// =========================================================================

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: {
            user: {
              id: "lhar-sabinorio",
              email: "lhar.sabinorio@qcu.edu.ph",
              user_metadata: { full_name: "Lhar Sabinorio", role: "urban_farmer" },
            },
            access_token: "mock-token",
          },
        },
      }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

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

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en"): string {
  return ReactDOMServer.renderToString(
    <LanguageContext.Provider value={createLanguageContextValue(lang)}>
      {ui}
    </LanguageContext.Provider>
  );
}

// =========================================================================
// Integration Test Suite: Home Page Viewport Proportions, Asymmetric Hero,
// and Redwood Botanical UI/UX Hierarchy Rebalance
// =========================================================================

describe("Home Page Layout, Viewport Proportions, and Redwood Botanical UI Hierarchy", () => {
  const pageSrc = fs.readFileSync(path.resolve(__dirname, "../app/page.tsx"), "utf-8");
  const navbarSrc = fs.readFileSync(path.resolve(__dirname, "../components/navbar.tsx"), "utf-8");
  const heroSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/HeroIntakeConsole.tsx"), "utf-8");
  const photoSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/PhotographyDirectives.tsx"), "utf-8");
  const rosterSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/SupportedCropsRoster.tsx"), "utf-8");
  const specimenSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/HerbariumSpecimenTray.tsx"), "utf-8");
  const enJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/en.json"), "utf-8"));
  const filJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/fil.json"), "utf-8"));

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // =========================================================================
  // 1. 1140px Layout Container Width Tokens Across Home Page and Navbar
  // =========================================================================
  describe("1. 1140px Layout Container Width Tokens Across Page & Navbar", () => {
    it("widens floating pill navbar container to max-w-[1140px]", () => {
      const html = renderWithLanguage(<Navbar />);
      expect(html).toContain("max-w-[1140px]");
      expect(navbarSrc).toContain("max-w-[1140px]");
      expect(navbarSrc).not.toContain("max-w-5xl rounded-full");
    });

    it("expands page section containers to max-w-[1140px] with responsive px-6 sm:px-8 horizontal padding", () => {
      const html = renderWithLanguage(<HomePage />);

      // Hero section container
      expect(html).toContain("container max-w-[1140px] mx-auto px-6 sm:px-8");

      // Four Field-Tested Guarantees container
      expect(pageSrc).toContain('section aria-label={t("home.guarantees.title")} className="w-full bg-band-forest text-white py-12 border-b border-hairline"');
      expect(pageSrc).toContain('container max-w-[1140px] mx-auto px-6 sm:px-8');

      // Research & Methodology Drawer container
      expect(pageSrc).toContain('section aria-label={t("home.research.title")} className="w-full bg-canvas-tint py-12 border-b border-hairline"');
    });

    it("expands co-located section containers in sub-components to max-w-[1140px] px-6 sm:px-8", () => {
      // Photography Directives
      expect(photoSrc).toContain("container max-w-[1140px] mx-auto px-6 sm:px-8");
      // Herbarium Specimen Tray
      expect(specimenSrc).toContain("container max-w-[1140px] mx-auto px-6 sm:px-8");
      // Supported Crops Roster
      expect(rosterSrc).toContain("container max-w-[1140px] mx-auto px-6 sm:px-8");
    });

    it("configures Band 6 Guarantees into a 4-column desktop grid preventing 3-line heading wrapping", () => {
      const html = renderWithLanguage(<HomePage />);
      expect(html).toContain("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6");
      expect(pageSrc).toContain("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6");
    });
  });

  // =========================================================================
  // 2. 2-Column Asymmetric Hero Structure
  // =========================================================================
  describe("2. Two-Column Asymmetric Hero Structure (Above-the-fold)", () => {
    it("renders desktop 12-column asymmetric grid layout in hero section", () => {
      const html = renderWithLanguage(<HomePage />);
      expect(html).toContain("grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto] gap-8 xl:gap-12 items-start");
    });

    it("places institutional QCU badge, Georgia headline, Harvest Gold rule, and subheadline in left column (col-span-5)", () => {
      const html = renderWithLanguage(<HomePage />, "en");

      // Left column wrapper
      expect(html).toContain("col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-1 order-1");

      // Institutional badge
      expect(html).toContain(en["home.badge"]);

      // Georgia display serif headline
      expect(html).toContain(en["home.headline"]);
      expect(html).toContain("font-serif text-3xl sm:text-4xl lg:text-4xl xl:text-[42px]");

      // Signature 40x4px Harvest Gold rule
      expect(html).toContain("w-10 h-1 bg-accent-gold");
      expect(html).toContain("hero-eyebrow-rule");

      // Subtitle
      expect(html).toContain(en["home.subheadline"]);
    });

    it("vertically stacks 01 -> 02 -> 03 Diagnostic Pipeline Stepper in left column below headline", () => {
      const html = renderWithLanguage(<HomePage />, "en");

      // Left column row 2 placement
      expect(html).toContain("col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-2 order-3");

      // Step badges: 01, 02, 03
      expect(html).toContain("01");
      expect(html).toContain("02");
      expect(html).toContain("03");

      // Step titles
      expect(html).toContain("Capture the Leaf");
      expect(html).toContain("Instant AI Diagnosis");
      expect(html).toContain("Targeted IPM Solutions");
    });

    it("embeds HeroIntakeConsole at eye level in right column (col-span-7) with id='hero-intake-console'", () => {
      const html = renderWithLanguage(<HomePage />);

      // Right column wrapper
      expect(html).toContain("col-span-1 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 order-2");
      expect(html).toContain("max-w-[640px] xl:max-w-[680px]");

      // Target id for directional smooth-scrolling
      expect(html).toContain('id="hero-intake-console"');
    });

    it("implements mobile stack ordering: headline (order-1) -> console (order-2) -> pipeline (order-3)", () => {
      expect(pageSrc).toContain("order-1 space-y-4 text-left");
      expect(pageSrc).toContain("order-2 w-full max-w-[640px]");
      expect(pageSrc).toContain("order-3 space-y-3 pt-2");
    });
  });

  // =========================================================================
  // 3. Dropzone Primary CTA Button & Click Dispatch
  // =========================================================================
  describe("3. Dropzone Primary CTA Button Rendering and Click Dispatch", () => {
    it("renders authoritative solid Action Charcoal primary CTA button inside the dropzone", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      // Primary CTA button styling: Action Charcoal background, white text, min-h-[44px]
      expect(html).toContain("bg-[#2a2e2a]");
      expect(html).toContain("hover:bg-[#3e443e]");
      expect(html).toContain("text-white");
      expect(html).toContain("min-h-[44px]");
      expect(html).toContain("field-touch-target");

      // English button text
      expect(html).toContain(en["home.console.selectFileCta"]);
      expect(html).toContain("Select Leaf Photo");
    });

    it("contains bilingual locale translations for the primary dropzone button", () => {
      expect(enJson["home.console.selectFileCta"]).toBe("Select Leaf Photo");
      expect(filJson["home.console.selectFileCta"]).toBe("Pumili ng Larawan ng Dahon");
    });

    it("wires click and keyboard (Enter/Space) handlers to file input trigger in source", () => {
      expect(heroSrc).toContain("fileInputRef.current?.click()");
      expect(heroSrc).toContain('if (e.key === "Enter" || e.key === " ")');
      expect(heroSrc).toContain("e.stopPropagation()");
    });

    it("renders hidden HTML file input with proper accept filter and aria-label", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");
      expect(html).toContain('type="file"');
      expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
      expect(html).toContain(`aria-label="${en["home.console.unifiedDropPrompt"]}"`);
    });
  });

  // =========================================================================
  // 4. Navbar Profile Rebalance & CTA Exclusivity
  // =========================================================================
  describe("4. Navbar Profile Display & Sign-Out Ghost Styling", () => {
    const testProfile: UserProfile = {
      id: "lhar-sabinorio",
      email: "lhar.sabinorio@qcu.edu.ph",
      fullName: "Lhar Sabinorio",
      role: "urban_farmer",
    };

    it("renders user name and role badge alongside subtle ghost sign out button", () => {
      const html = renderWithLanguage(<Navbar initialProfile={testProfile} />, "en");

      // User name and role badge
      expect(html).toContain("Lhar Sabinorio");
      expect(html).toContain("Urban Farmer");

      // Ghost sign-out button styling
      expect(html).toContain("text-white/80 hover:text-white hover:bg-white/10");
      expect(html).toContain("border border-white/20");
      expect(html).toContain(en["nav.logout"]);
    });

    it("reserves high-contrast buttercup yellow styling exclusively for the SCAN CTA", () => {
      const html = renderWithLanguage(<Navbar initialProfile={testProfile} />);

      // Yellow pill for SCAN CTA
      expect(html).toContain("bg-[#fef08a]");
      expect(html).toContain(en["nav.scanCta"]);

      // Verify sign out button does NOT use yellow styling
      expect(html).not.toMatch(/Sign Out[^>]*bg-\[#fef08a\]/);
      expect(html).not.toMatch(/bg-\[#fef08a\][^>]*Sign Out/);
    });

    it("renders guest sign in link when unauthenticated", () => {
      const html = renderWithLanguage(<Navbar initialProfile={null} />, "en");
      expect(html).toContain(en["nav.login"]);
      expect(html).toContain('href="/auth/login"');
    });
  });

  // =========================================================================
  // 5. Photo Tips Micro-Checklist Header Drawer
  // =========================================================================
  describe("5. Photo Tips Micro-Checklist Drawer Toggle", () => {
    it("renders toggle button with '📸 Photo Tips for 95%+ Accuracy' and ARIA attributes", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      expect(html).toContain(en["home.console.photoTipsTitle"]);
      expect(html).toContain("📸");
      expect(html).toContain('aria-expanded="false"');
      expect(html).toContain('aria-controls="hero-photo-tips-drawer"');
    });

    it("implements collapsible drawer with 3 critical framing rules in source", () => {
      expect(heroSrc).toContain('id="hero-photo-tips-drawer"');
      expect(heroSrc).toContain("1 Single Leaf");
      expect(heroSrc).toContain("Even Daylight");
      expect(heroSrc).toContain("Fill 70–80% Frame");
      expect(heroSrc).toContain("setIsTipsOpen((prev) => !prev)");
    });

    it("enlarges quick demonstration specimen chips to 40x40px with italicized Linnaean binomials", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      // 40x40px thumbnail container
      expect(html).toContain("w-10 h-10 rounded-xs overflow-hidden shrink-0 border border-hairline bg-canvas");

      // Georgia serif italic scientific names
      expect(html).toContain("font-serif italic text-ink/70");
      expect(html).toContain("Solanum lycopersicum");
    });
  });

  // =========================================================================
  // 6. Side-by-Side Visual Do/Avoid Photography Directives
  // =========================================================================
  describe("6. Side-by-Side Visual Do/Avoid Photography Directives with ARIA Labels", () => {
    it("renders 3 directive cards with slide landmarks and Mono counters (01/03, 02/03, 03/03)", () => {
      const html = renderWithLanguage(<PhotographyDirectives />, "en");

      expect(html).toContain('aria-roledescription="slide"');
      expect(html).toContain("01 / 03");
      expect(html).toContain("02 / 03");
      expect(html).toContain("03 / 03");
      expect(html).toContain(en["home.photography.leaf"]);
      expect(html).toContain(en["home.photography.daylight"]);
      expect(html).toContain(en["home.photography.frame"]);
    });

    it("renders side-by-side visual comparison pairs with ✓ Good and ✕ Avoid badges", () => {
      const html = renderWithLanguage(<PhotographyDirectives />, "en");

      // Good badges
      const goodMatches = html.match(/✓ Good/g);
      expect(goodMatches).not.toBeNull();
      expect(goodMatches!.length).toBeGreaterThanOrEqual(3);

      // Avoid badges
      const avoidMatches = html.match(/✕ Avoid/g);
      expect(avoidMatches).not.toBeNull();
      expect(avoidMatches!.length).toBeGreaterThanOrEqual(3);
    });

    it("provides accessible ARIA labels for non-sighted users across all comparison cards", () => {
      const html = renderWithLanguage(<PhotographyDirectives />, "en");

      // Directive 1
      expect(html).toContain('aria-label="Good: Isolated single leaf blade on neutral ground"');
      expect(html).toContain('aria-label="Avoid: Cluttered canopy with overlapping foliage"');

      // Directive 2
      expect(html).toContain('aria-label="Good: Natural daylight with even illumination"');
      expect(html).toContain('aria-label="Avoid: Harsh glare or deep flash shadow"');

      // Directive 3
      expect(html).toContain('aria-label="Good: Leaf blade fills 70–80% of frame with sharp focus"');
      expect(html).toContain('aria-label="Avoid: Blurry or distant whole plant"');
    });

    it("renders authentic curated leaf photographs instead of synthetic SVGs across all 6 comparison cards", () => {
      const html = renderWithLanguage(<PhotographyDirectives />, "en");

      // Verify all 6 directive images exist with exact public paths
      expect(html).toContain('src="/directives/directive-1-good-single-leaf.jpg"');
      expect(html).toContain('src="/directives/directive-1-avoid-cluttered.jpg"');
      expect(html).toContain('src="/directives/directive-2-good-daylight.jpg"');
      expect(html).toContain('src="/directives/directive-2-avoid-flash-glare.jpg"');
      expect(html).toContain('src="/directives/directive-3-good-closeup.jpg"');
      expect(html).toContain('src="/directives/directive-3-avoid-blurry-distant.jpg"');

      // Verify img attributes and styling in source
      expect(photoSrc).toContain('src="/directives/directive-1-good-single-leaf.jpg"');
      expect(photoSrc).toContain('className="object-cover absolute inset-0 w-full h-full"');
      expect(photoSrc).toContain('loading="lazy"');
      expect(photoSrc).toContain('decoding="async"');

      // Verify no synthetic leaf SVG illustrations remain in PhotographyDirectives.tsx
      expect(photoSrc).not.toContain('viewBox="0 0 160 120"');
      expect(photoSrc).not.toContain('<path d="M80 18 C115 35 118 80 80 102 C42 80 45 35 80 18 Z"');
    });
  });

  // =========================================================================
  // 7. Supported Crops Condition Categorization & Directional Navigation
  // =========================================================================
  describe("7. Supported Crops Condition Categorization, Expander & Directional Navigation", () => {
    it("renders top campus conditions initially with toggleable disclosure button", () => {
      const html = renderWithLanguage(<SupportedCropsRoster />, "en");

      // Toggle disclosure button
      expect(html).toContain('data-testid="toggle-conditions-tomato"');
      expect(html).toContain('data-testid="toggle-conditions-eggplant"');
      expect(html).toContain('data-testid="toggle-conditions-okra"');
      expect(html).toContain('aria-controls="crop-conditions-tomato"');
      expect(html).toContain('aria-expanded="false"');

      // Show more label
      expect(html).toMatch(/\+\d+\s+more conditions/i);
    });

    it("defines botanical category groupings (Bacterial, Fungal, Viral & Pests, Healthy) in component source", () => {
      expect(rosterSrc).toContain("TOMATO_CATEGORIES");
      expect(rosterSrc).toContain("EGGPLANT_CATEGORIES");
      expect(rosterSrc).toContain("OKRA_CATEGORIES");
      expect(rosterSrc).toContain("categoryBacterial");
      expect(rosterSrc).toContain("categoryFungal");
      expect(rosterSrc).toContain("categoryViralPests");
      expect(rosterSrc).toContain("categoryHealthy");
    });

    it("renders explicit directional CTAs: Scan Tomato Leaf ↑, Scan Eggplant Leaf ↑, Scan Okra Leaf ↑", () => {
      const html = renderWithLanguage(<SupportedCropsRoster />, "en");

      expect(html).toContain('data-testid="scan-crop-tomato"');
      expect(html).toContain('data-testid="scan-crop-eggplant"');
      expect(html).toContain('data-testid="scan-crop-okra"');

      expect(html).toContain("Scan Tomato Leaf ↑");
      expect(html).toContain("Scan Eggplant Leaf ↑");
      expect(html).toContain("Scan Okra Leaf ↑");
    });

    it("contains bilingual locale translations for all directional scan CTAs", () => {
      expect(enJson["home.crops.scanTomatoAction"]).toBe("Scan Tomato Leaf ↑");
      expect(enJson["home.crops.scanEggplantAction"]).toBe("Scan Eggplant Leaf ↑");
      expect(enJson["home.crops.scanOkraAction"]).toBe("Scan Okra Leaf ↑");

      expect(filJson["home.crops.scanTomatoAction"]).toBe("I-scan ang Dahon ng Kamatis ↑");
      expect(filJson["home.crops.scanEggplantAction"]).toBe("I-scan ang Dahon ng Talong ↑");
      expect(filJson["home.crops.scanOkraAction"]).toBe("I-scan ang Dahon ng Okra ↑");
    });

    it("wires directional click handler to pre-stage crop in sessionStorage and smooth-scroll to #hero-intake-console", () => {
      expect(rosterSrc).toContain('sessionStorage.setItem("croplens_selected_crop", crop)');
      expect(rosterSrc).toContain('new CustomEvent("croplens:select-crop", { detail: { crop } })');
      expect(rosterSrc).toContain('document.getElementById("hero-intake-console")');
      expect(rosterSrc).toContain('target.scrollIntoView({ behavior: "smooth" })');
    });
  });

  // =========================================================================
  // 8. Herbarium Specimen Tray: Secondary Tonal Styling & Output Preview
  // =========================================================================
  describe("8. Specimen Tray Secondary Tonal Styling and Sample Output Preview", () => {
    it("demotes specimen action buttons to secondary tonal styling (#E8F3EC tint with dark green text)", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      expect(html).toContain("bg-[#E8F3EC]");
      expect(html).toContain("text-[#144222]");
      expect(html).toContain("border border-emerald-200/80");
      expect(html).toContain("hover:bg-emerald-100/60");

      // Verify buttons do NOT use high-contrast solid charcoal (bg-primary text-on-primary)
      expect(html).not.toMatch(/data-testid="demo-chip-[^"]*"[^>]*bg-primary text-on-primary/);
    });

    it("renders authentic Sample Output Preview with reticle, confirmed diagnosis, and IPM snippet", () => {
      const html = renderWithLanguage(<HerbariumSpecimenTray />, "en");

      // Optical reticle and live preview elements
      expect(html).toContain('data-testid="sample-output-preview"');
      expect(html).toContain("LIVE RETICLE OVERLAY");
      expect(html).toContain("Tomato Bacterial Spot");
      expect(html).toContain("96.4%");
      expect(html).toContain("DA-BAR IPM TIER 2");
      expect(html).toContain("Try This Sample in Workstation");
    });
  });
});
