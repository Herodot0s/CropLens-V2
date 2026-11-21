import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import HomePage from "@/app/page";
import { Navbar, UserProfile } from "@/components/navbar";
import { BottomActionDock } from "@/components/bottom-action-dock";
import { HeroIntakeConsole } from "@/app/_components/HeroIntakeConsole";
import { PhotographyDirectives } from "@/app/_components/PhotographyDirectives";
import { SupportedCropsRoster } from "@/app/_components/SupportedCropsRoster";
import { LanguageContext, LanguageContextValue, LanguageProvider } from "@/components/language-provider";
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
  const bottomDockSrc = fs.readFileSync(path.resolve(__dirname, "../components/bottom-action-dock.tsx"), "utf-8");
  const heroSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/HeroIntakeConsole.tsx"), "utf-8");
  const photoSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/PhotographyDirectives.tsx"), "utf-8");
  const rosterSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/SupportedCropsRoster.tsx"), "utf-8");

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

      // Research & ML Architecture Methodology Band 7 removed from farmer Home page
      expect(pageSrc).not.toContain("home.research");
      expect(pageSrc).not.toContain("RESEARCH_CARDS");
      expect(html).not.toContain("Research &amp; ML Architecture Methodology");
      expect(html).not.toContain("Research & ML Architecture Methodology");
    });

    it("expands co-located section containers in sub-components to max-w-[1140px] px-6 sm:px-8", () => {
      // Photography Directives
      expect(photoSrc).toContain("container max-w-[1140px] mx-auto px-6 sm:px-8");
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
    it("renders desktop 12-column asymmetric grid layout with compact mobile hero spacing", () => {
      const html = renderWithLanguage(<HomePage />);
      expect(html).toContain("py-5 sm:py-10 lg:py-14");
      expect(html).toContain("grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto] gap-5 lg:gap-8 xl:gap-12 items-start");
    });

    it("places institutional QCU badge, Georgia headline, Harvest Gold rule, and subheadline in left column (col-span-5)", () => {
      const html = renderWithLanguage(<HomePage />, "en");

      // Left column wrapper
      expect(html).toContain("col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-1 order-1");

      // Institutional badge
      expect(html).toContain(en["home.badge"]);

      // Georgia display serif headline with compact mobile sizing
      expect(html).toContain(en["home.headline"]);
      expect(html).toContain("font-serif text-2xl sm:text-4xl lg:text-4xl xl:text-[42px]");

      // Signature 40x4px Harvest Gold rule
      expect(html).toContain("w-10 h-1 bg-accent-gold");
      expect(html).toContain("hero-eyebrow-rule");

      // Subtitle
      expect(html).toContain(en["home.subheadline"]);
    });

    it("collapses Diagnostic Pipeline into a 1-line strip on mobile and stacks 01 -> 02 -> 03 cards on sm:+", () => {
      const html = renderWithLanguage(<HomePage />, "en");

      // Left column row 2 placement
      expect(html).toContain("col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-2 order-3");

      // Mobile compact 1-line summary strip
      expect(html).toContain('class="sm:hidden rounded-md border border-hairline bg-canvas-soft px-3.5 py-2.5 text-xs font-semibold text-ink"');
      expect(html).toContain("1. Snap Leaf → 2. Get Diagnosis → 3. Follow Care Steps");

      // Desktop / tablet 3-card stack
      expect(html).toContain("hidden sm:block space-y-2.5");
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
      expect(pageSrc).toContain("order-1 space-y-3 sm:space-y-4 text-left");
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

      // Primary CTA button styling: Action Charcoal via semantic --primary token, white text, min-h-[44px]
      expect(html).toContain("bg-primary");
      expect(html).toContain("hover:bg-primary-pressed");
      expect(html).toContain("text-on-primary");
      expect(html).toContain("min-h-[44px]");
      expect(html).toContain("field-touch-target");

      // English button text
      expect(html).toContain(en["home.console.selectFileCta"]);
      expect(html).toContain("Select Leaf Photo");
    });

    it("purges prohibited home.* shell keys from fil.json while keeping English dropzone CTA in en.json", () => {
      const enJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/en.json"), "utf-8"));
      const filJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/fil.json"), "utf-8"));
      expect(enJson["home.console.selectFileCta"]).toBe("Select Leaf Photo");
      expect("home.console.selectFileCta" in filJson).toBe(false);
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

    it("reserves high-contrast buttercup yellow styling exclusively for the desktop SCAN CTA and hides duplicate mobile pill", () => {
      const html = renderWithLanguage(<Navbar initialProfile={testProfile} />);

      // Single top-masthead SCAN pill hidden on mobile (<768px)
      expect(html).toContain("bg-[#fef08a]");
      expect(html).toContain("hidden md:inline-flex");
      expect(html).toContain(en["nav.scanCta"]);
      const scanMatches = html.match(/href="\/scan"/g) ?? [];
      expect(scanMatches.length).toBe(1);

      // Verify sign out button does NOT use yellow styling
      expect(html).not.toMatch(/Sign Out[^>]*bg-\[#fef08a\]/);
      expect(html).not.toMatch(/bg-\[#fef08a\][^>]*Sign Out/);
    });

    it("hides upper navbar on mobile, renders Canopy Forest bottom pill with logo & Buttercup Scan CTA, and labels /classes as Classes", () => {
      const html = renderWithLanguage(<Navbar initialProfile={testProfile} />, "en");
      const dockHtml = renderWithLanguage(<BottomActionDock />, "en");

      // Upper green pill masthead hidden on mobile (<768px) and visible on md+
      expect(navbarSrc).toContain("hidden md:flex sticky top-0");

      // Brand logo & hamburger >= 44px
      expect(navbarSrc).toContain('min-h-[44px] min-w-[44px] inline-flex items-center');
      expect(navbarSrc).toContain('min-h-[44px] min-w-[44px] h-11 w-11');
      expect(html).toContain("min-h-[44px] min-w-[44px] h-11 w-11");

      // Classes label in Navbar and BottomActionDock
      expect(navbarSrc).toContain('t("nav.classes", "Classes")');
      expect(bottomDockSrc).toContain('t("dock.classes", "Classes")');

      // Mobile-only Canopy Forest floating bottom pill with CropLens logo and Buttercup Scan CTA
      expect(dockHtml).toContain("md:hidden");
      expect(dockHtml).toContain("bg-[#144222]");
      expect(dockHtml).toContain("bg-[#fef08a]");
      expect(dockHtml).toContain('data-testid="dock-brand-logo"');
      expect(dockHtml).toContain('data-testid="dock-classes-button"');
      expect(dockHtml).toContain('data-testid="dock-account-button"');
      expect(dockHtml).toContain('href="/classes"');
      expect(dockHtml).toContain("Classes");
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
  describe("5. Simplified Hero Header, Single-Row Crop Scope & Clean Sample Chips", () => {
    it("renders simplified console header without status pill, telemetry badge, or photo-tips accordion", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      expect(html).toContain(en["home.console.title"]);
      expect(html).not.toContain("COOPERATIVE DIAGNOSTIC ENGINE: READY");
      expect(heroSrc).not.toContain("statusOnline");
      expect(html).not.toContain('id="hero-photo-tips-drawer"');
      expect(heroSrc).not.toContain("hero-photo-tips-drawer");
      expect(heroSrc).not.toContain("animate-pulse");
    });

    it("renders 3 crop scope pills in a single-row grid-cols-3 bar with >=44px touch targets and clipboard paste", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      expect(html).toContain("scroll-mt-24");
      expect(html).toContain("grid grid-cols-3 gap-2 w-full");
      expect(html).toContain("min-h-[44px]");
      expect(html).toContain("py-5 sm:py-10");
      expect(heroSrc).toContain("onPaste={handlePaste}");
      expect(heroSrc).toContain('sessionStorage.removeItem("croplens_selected_crop")');
      expect(heroSrc).toContain("bg-primary text-on-primary border-primary");
      expect(heroSrc).not.toContain("#144222");
      expect(heroSrc).not.toContain("#fef08a");
    });

    it("enlarges quick demonstration specimen chips to 40x40px without scientific Latin binomials", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />, "en");

      // 40x40px thumbnail container
      expect(html).toContain("w-10 h-10 rounded-xs overflow-hidden shrink-0 border border-hairline bg-canvas");

      // Balanced 3-crop quick demo row: Tomato, Eggplant, Okra without Latin binomials
      expect(html).toContain("Tomato Bacterial Spot");
      expect(html).toContain("Eggplant Phytophthora Blight");
      expect(html).toContain("Okra Alternaria Leaf Spot");
      expect(html).not.toContain("Solanum lycopersicum");
      expect(html).not.toContain("Solanum melongena");
      expect(html).not.toContain("Abelmoschus esculentus");
      expect(heroSrc).not.toContain("sample.scientific_name");
    });
  });

  // =========================================================================
  // 6. Side-by-Side Visual Do/Avoid Photography Directives
  // =========================================================================
  describe("6. Side-by-Side Visual Do/Avoid Photography Directives with ARIA Labels", () => {
    it("renders 3 directive cards cleanly on desktop and gates carousel ARIA semantics behind mobile detection", () => {
      const html = renderWithLanguage(<PhotographyDirectives />, "en");

      expect(html).not.toContain('aria-roledescription="slide"');
      expect(html).not.toContain('aria-roledescription="carousel"');
      expect(photoSrc).toContain('aria-roledescription={isMobile ? "carousel" : undefined}');
      expect(photoSrc).toContain('aria-roledescription={isMobile ? "slide" : undefined}');
      expect(html).toContain(en["home.photography.leaf"]);
      expect(html).toContain(en["home.photography.daylight"]);
      expect(html).toContain(en["home.photography.frame"]);
      expect(html).toContain("bg-canvas border-t border-hairline px-2.5 py-2 mt-auto");
      expect(photoSrc).not.toContain("backdrop-blur");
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

      // Verify img attributes and declarative asset paths
      expect(photoSrc).toContain("/directives/directive-1-good-single-leaf.jpg");
      expect(photoSrc).toContain('className="object-cover w-full h-full"');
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
    it("renders top campus conditions initially with >=44px toggleable disclosure buttons and condition pills", () => {
      const html = renderWithLanguage(<SupportedCropsRoster />, "en");

      // Toggle disclosure button
      expect(html).toContain('data-testid="toggle-conditions-tomato"');
      expect(html).toContain('data-testid="toggle-conditions-eggplant"');
      expect(html).toContain('data-testid="toggle-conditions-okra"');
      expect(html).toContain('aria-controls="crop-conditions-tomato"');
      expect(html).toContain('aria-expanded="false"');

      // >=44px touch targets on ConditionPill links and disclosure buttons
      expect(rosterSrc).not.toContain("min-h-[36px]");
      const min44Matches = html.match(/min-h-\[44px\]/g) ?? [];
      // 12 initial condition pills + 3 toggle buttons = 15 instances
      expect(min44Matches.length).toBeGreaterThanOrEqual(15);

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

    it("purges prohibited home.crops.* keys from fil.json while retaining English directional scan CTAs in en.json", () => {
      const enJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/en.json"), "utf-8"));
      const filJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../locales/fil.json"), "utf-8"));
      expect(enJson["home.crops.scanTomatoAction"]).toBe("Scan Tomato Leaf ↑");
      expect(enJson["home.crops.scanEggplantAction"]).toBe("Scan Eggplant Leaf ↑");
      expect(enJson["home.crops.scanOkraAction"]).toBe("Scan Okra Leaf ↑");

      expect("home.crops.scanTomatoAction" in filJson).toBe(false);
      expect("home.crops.scanEggplantAction" in filJson).toBe(false);
      expect("home.crops.scanOkraAction" in filJson).toBe(false);
      expect(Object.keys(filJson).filter((k) => k.startsWith("home."))).toEqual([]);
    });

    it("wires directional click handler to pre-stage crop in sessionStorage and smooth-scroll to #hero-intake-console", () => {
      expect(rosterSrc).toContain('sessionStorage.setItem("croplens_selected_crop", crop)');
      expect(rosterSrc).toContain('new CustomEvent("croplens:select-crop", { detail: { crop } })');
      expect(rosterSrc).toContain('document.getElementById("hero-intake-console")');
      expect(rosterSrc).toContain('target.scrollIntoView({ behavior: "smooth" })');
    });
  });

  // =========================================================================
  // 8. Removal of Redundant Specimen Tray & Research Methodology Band
  // =========================================================================
  describe("8. Removal of Redundant Specimen Tray & Research Methodology Band", () => {
    it("removes HerbariumSpecimenTray.tsx from _components and does not render it on HomePage", () => {
      const trayPath = path.resolve(__dirname, "../app/_components/HerbariumSpecimenTray.tsx");
      const barrelSrc = fs.readFileSync(path.resolve(__dirname, "../app/_components/index.ts"), "utf-8");
      const html = renderWithLanguage(<HomePage />, "en");

      expect(fs.existsSync(trayPath)).toBe(false);
      expect(barrelSrc).not.toContain("HerbariumSpecimenTray");
      expect(pageSrc).not.toContain("HerbariumSpecimenTray");
      expect(html).not.toContain('data-testid="sample-output-preview"');
    });

    it("removes Band 7 Research & ML Architecture Methodology and unused Accordion/BookOpen imports from page.tsx", () => {
      const html = renderWithLanguage(<HomePage />, "en");

      expect(pageSrc).not.toContain("RESEARCH_CARDS");
      expect(pageSrc).not.toContain("AccordionRoot");
      expect(pageSrc).not.toContain("BookOpen");
      expect(pageSrc).not.toContain("home.research");
      expect(html).not.toContain("Research &amp; ML Architecture Methodology");
      expect(html).not.toContain("Research & ML Architecture Methodology");
    });
  });

  // =========================================================================
  // 9. R1 English-Only Boundary Immunity under initialLanguage="fil"
  // =========================================================================
  describe("9. R1 English-Only Boundary Immunity under initialLanguage='fil'", () => {
    it("renders HomePage, HeroIntakeConsole, PhotographyDirectives, SupportedCropsRoster, Navbar, and BottomActionDock identically in English when diagnosticLanguage is 'fil'", () => {
      expect(renderWithLanguage(<HomePage />, "fil")).toBe(renderWithLanguage(<HomePage />, "en"));
      expect(renderWithLanguage(<HeroIntakeConsole />, "fil")).toBe(renderWithLanguage(<HeroIntakeConsole />, "en"));
      expect(renderWithLanguage(<PhotographyDirectives />, "fil")).toBe(renderWithLanguage(<PhotographyDirectives />, "en"));
      expect(renderWithLanguage(<SupportedCropsRoster />, "fil")).toBe(renderWithLanguage(<SupportedCropsRoster />, "en"));
      expect(renderWithLanguage(<Navbar />, "fil")).toBe(renderWithLanguage(<Navbar />, "en"));
      expect(renderWithLanguage(<BottomActionDock />, "fil")).toBe(renderWithLanguage(<BottomActionDock />, "en"));

      const providerHomeEnHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HomePage />
        </LanguageProvider>
      );
      const providerHomeHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HomePage />
        </LanguageProvider>
      );
      const providerHeroEnHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HeroIntakeConsole />
        </LanguageProvider>
      );
      const providerHeroHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HeroIntakeConsole />
        </LanguageProvider>
      );

      expect(providerHomeHtml).toBe(providerHomeEnHtml);
      expect(providerHeroHtml).toBe(providerHeroEnHtml);

      for (const html of [providerHomeHtml, providerHeroHtml]) {
        expect(html).toContain("Select Leaf Photo");
        expect(html).toContain("Tomato");
        expect(html).toContain("Eggplant");
        expect(html).toContain("Okra");
        expect(html).toContain("Tomato Bacterial Spot");
        expect(html).toContain("Eggplant Phytophthora Blight");
        expect(html).toContain("Okra Alternaria Leaf Spot");

        expect(html).not.toContain("Bakteryal");
        expect(html).not.toContain("Pumili ng Larawan");
        expect(html).not.toContain("I-scan ang Dahon");
        expect(html).not.toContain("Walang sakit");
      }

      expect(providerHeroHtml).not.toContain("Kamatis");
      expect(providerHeroHtml).not.toContain("Talong");

      expect(providerHomeHtml).toContain("Scan Tomato Leaf ↑");
      expect(providerHomeHtml).toContain("Scan Eggplant Leaf ↑");
      expect(providerHomeHtml).toContain("Scan Okra Leaf ↑");
    });
  });
});
