import React from "react";
(globalThis as any).React = React;

import fs from "fs";
import path from "path";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAllDiagnosticClasses } from "@/lib/advisory-server";
import {
  filterDiagnosticClasses,
  findDeepLinkedClass,
  type DiagnosticClassCatalogEntry,
} from "@/lib/advisory";
import {
  ClassesCatalogClient,
  getSteppedClassEntry,
} from "@/app/classes/_components/ClassesCatalogClient";
import {
  SupportedCropsRoster,
  OKRA_CONDITIONS,
  OKRA_CATEGORIES,
} from "@/app/_components/SupportedCropsRoster";
import { Navbar } from "@/components/navbar";
import { BottomActionDock } from "@/components/bottom-action-dock";
import { LanguageContext, type LanguageContextValue } from "@/components/language-provider";
import { translate } from "@/lib/i18n";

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
  usePathname: () => "/classes",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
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
    setDiagnosticLanguage: vi.fn(),
    toggleDiagnosticLanguage: vi.fn(),
    t: (key: string, fallback?: string) => translate(key, "en", fallback),
    tDiagnostic: (key: string, fallback?: string) => translate(key, lang, fallback),
    language: lang,
    setLanguage: vi.fn(),
    toggleLanguage: vi.fn(),
  };
}

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ");
}

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en"): string {
  return ReactDOMServer.renderToString(
    <LanguageContext.Provider value={createLanguageContextValue(lang)}>
      {ui}
    </LanguageContext.Provider>
  );
}

describe("Diagnostic Class Catalog (/classes) & Real Leaf Specimens", () => {
  let allClasses: DiagnosticClassCatalogEntry[];

  beforeEach(() => {
    vi.clearAllMocks();
    allClasses = getAllDiagnosticClasses();
  });

  describe("1. Server Catalog Normalization & Real Specimen Images", () => {
    it("loads all 24 Diagnostic Classes (0..23) with expected per-crop breakdown", () => {
      expect(allClasses).toHaveLength(24);
      expect(allClasses.map((c) => c.classId)).toEqual(
        Array.from({ length: 24 }, (_, idx) => idx)
      );

      expect(allClasses.filter((c) => c.crop === "Eggplant")).toHaveLength(8);
      expect(allClasses.filter((c) => c.crop === "Okra")).toHaveLength(6);
      expect(allClasses.filter((c) => c.crop === "Tomato")).toHaveLength(10);
    });

    it("preserves crop-specific advisories for shared condition names (Eggplant vs Okra Cercospora, Okra vs Tomato Healthy)", () => {
      const eggplantCercospora = allClasses.find((c) => c.classId === 1)!;
      const okraCercospora = allClasses.find((c) => c.classId === 9)!;
      expect(eggplantCercospora.crop).toBe("Eggplant");
      expect(okraCercospora.crop).toBe("Okra");
      expect(eggplantCercospora.scientific_name).toContain("melongenae");
      expect(okraCercospora.scientific_name).toContain("abelmoschi");
      expect(eggplantCercospora.condition_fil).not.toBe(okraCercospora.condition_fil);

      const okraHealthy = allClasses.find((c) => c.classId === 11)!;
      const tomatoHealthy = allClasses.find((c) => c.classId === 16)!;
      expect(okraHealthy.scientific_name).toContain("Abelmoschus");
      expect(tomatoHealthy.scientific_name).toContain("Solanum lycopersicum");
    });

    it("verifies all 24 real Reference Specimen Images exist on disk under web/public/classes/", () => {
      const publicDir = path.resolve(__dirname, "../../public");
      for (const entry of allClasses) {
        expect(entry.imagePath).toMatch(/^\/classes\/class-\d{2}\.jpg$/);
        const absImgPath = path.join(publicDir, entry.imagePath.replace(/^\//, ""));
        expect(fs.existsSync(absImgPath), `Missing real leaf photo: ${absImgPath}`).toBe(true);
        const sizeBytes = fs.statSync(absImgPath).size;
        expect(sizeBytes).toBeGreaterThan(5 * 1024);
      }
    });
  });

  describe("2. Filtering, Bilingual Search & Deep-Link Resolution", () => {
    it("filters accurately by crop, category, and bilingual search query", () => {
      expect(filterDiagnosticClasses(allClasses, { crop: "okra" })).toHaveLength(6);
      expect(filterDiagnosticClasses(allClasses, { crop: "eggplant" })).toHaveLength(8);
      expect(filterDiagnosticClasses(allClasses, { crop: "tomato" })).toHaveLength(10);

      expect(filterDiagnosticClasses(allClasses, { category: "Healthy" })).toHaveLength(3);
      expect(filterDiagnosticClasses(allClasses, { category: "Bacterial" })).toHaveLength(2);
      expect(filterDiagnosticClasses(allClasses, { category: "Viral & Pests" })).toHaveLength(7);
      expect(filterDiagnosticClasses(allClasses, { category: "Fungal" })).toHaveLength(12);

      // Filipino vernacular search
      const kutoHits = filterDiagnosticClasses(allClasses, { search: "Kuto" });
      expect(kutoHits.some((c) => c.classId === 0)).toBe(true);

      // Scientific binomial search
      const ralstoniaHits = filterDiagnosticClasses(allClasses, { search: "Ralstonia" });
      expect(ralstoniaHits.map((c) => c.classId)).toEqual([4]);
    });

    it("resolves deep-linked classes by classId or crop+condition including Eggplant Healthy", () => {
      const okraCercospora = findDeepLinkedClass(allClasses, {
        cropParam: "Okra",
        conditionParam: "Cercospora Leaf Spot",
      });
      expect(okraCercospora?.classId).toBe(9);

      const eggplantCercospora = findDeepLinkedClass(allClasses, {
        cropParam: "Eggplant",
        conditionParam: "Cercospora Leaf Spot",
      });
      expect(eggplantCercospora?.classId).toBe(1);

      const eggplantHealthy = findDeepLinkedClass(allClasses, {
        cropParam: "Eggplant",
        conditionParam: "Healthy",
      });
      expect(eggplantHealthy?.classId).toBe(3);

      const byId = findDeepLinkedClass(allClasses, { classIdParam: "15" });
      expect(byId?.condition).toBe("Early Blight");
    });
  });

  describe("3. UI Rendering, Mobile Ergonomics & Bilingual Switching", () => {
    it("renders all 24 plant condition cards and compact mobile rows with real leaf images, plain-language copy, and zero Latin binomials on cards", () => {
      const html = renderWithLanguage(<ClassesCatalogClient classes={allClasses} />, "en");

      expect(html).toContain("Leaf Disease &amp; Pest Guide");
      expect(html).toContain("QCU Urban Farming Guide • 24 Plant Conditions");
      expect(html).toContain("Showing 24 of 24 Plant Conditions");
      expect(html).toContain("View Symptoms &amp; Care");
      expect(html).not.toContain(">Diagnostic Class Catalog<");
      expect(html).not.toContain("Inspect Class &amp; IPM");
      expect(html).toContain('data-testid="diagnostic-language-toggle"');
      expect(html).toContain("min-h-[48px]");
      expect(html).toContain("min-h-[84px]");
      expect(html).toContain("flex sm:hidden");
      expect(html).toContain("hidden sm:flex");
      expect(html).toContain("field-touch-target");
      expect(html).toContain("pb-24 md:pb-16");

      // Scientific Latin binomials must NOT appear on catalog cards when modal is closed
      expect(html).not.toContain("Alternaria solani");
      expect(html).not.toContain("Cercospora abelmoschi");
      expect(html).not.toContain("Xanthomonas perforans");

      for (let i = 0; i < 24; i++) {
        const padded = String(i).padStart(2, "0");
        expect(html).toContain(`data-testid="class-card-${i}"`);
        expect(html).toContain(`src="/classes/class-${padded}.jpg"`);
      }
    });

    it("renders Filipino vernacular titles, descriptions, and fully localized FIL supporting controls in QC Taglish", () => {
      const html = renderWithLanguage(<ClassesCatalogClient classes={allClasses} />, "fil");

      expect(html).toContain("Gabay sa Sakit at Peste sa Dahon");
      expect(html).toContain("QCU Urban Farming Guide • 24 Kondisyon ng Halaman");
      expect(html).toContain("Maghanap ng sakit, peste, Filipino, o tanim...");
      expect(html).toContain("Lahat ng Tanim");
      expect(html).toContain("Kamatis");
      expect(html).toContain("Talong");
      expect(html).toContain("Lahat ng Uri");
      expect(html).toContain("Fungal (Amag)");
      expect(html).toContain("Virus at Peste");
      expect(html).toContain("Bacteria");
      expect(html).toContain("Healthy na Dahon");
      expect(html).toContain("24 sa 24 na kondisyon");
      expect(html).toContain("Tingnan ang Sintomas at Pag-aalaga");
      expect(html).toContain("Laki ng Spots:");
      expect(html).toContain("Texture ng Dahon:");
      expect(html).toContain("May hawak kang dahon mula sa taniman?");
      expect(html).toContain("I-scan ang Dahon ng Kamatis →");

      expect(html).toContain("Aphids sa Talong (Kuto sa Halaman)");
      expect(html).toContain("Cercospora Leaf Spot sa Okra");
      expect(html).toContain("Early Blight sa Kamatis");

      // Zero legacy textbook terms, "Tagalog", "Taglish", or "lunas" on catalog surface
      expect(html).not.toMatch(/\b(?:Tagalog|Taglish)\b/i);
      expect(html).not.toContain("Spot / Sintomas:");
      expect(html).not.toContain("Lahat ng Pananim");
      expect(html).not.toContain("Nagpapakita ng 24 sa 24 Kondisyon");
      expect(stripHtmlTags(html)).not.toMatch(/\blunas\b/i);
    });

    it("renders full Detail Inspection Modal content with z-[60] clearance, Latin binomial in header, and localized FIL footer CTAs", () => {
      const html = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={9} />,
        "en"
      );

      expect(html).toContain('data-testid="class-detail-modal"');
      expect(html).toContain("z-[60]");
      expect(html).toContain("pt-4 pb-4");
      expect(html).toContain("max-h-[88dvh]");
      expect(html).toContain("Standard advisory");
      expect(html).toContain("Cercospora abelmoschi / Cercospora malayensis");
      expect(html).toContain("Botanical Physical Symptom Profile");
      expect(html).not.toContain("Suggested IPM Actions (3-Tier IPM)");
      expect(html).not.toContain("Mga Mungkahing Hakbang (3-Tier IPM)");
      expect(html.match(/Suggested IPM Actions/g) ?? []).toHaveLength(1);
      expect(html).toContain("Permitted DA / FPA Active Ingredients");
      expect(html).toContain(
        "No synthetic chemical active ingredients required or registered for this condition."
      );
      expect(html).toContain('data-testid="modal-scan-crop-cta"');
      expect(html).toContain("Scan Okra Leaf");
      expect(html).toContain("Switch condition details and care steps between English and Filipino");

      const filModalHtml = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={9} />,
        "fil"
      );
      expect(filModalHtml).toContain("Isara");
      expect(filModalHtml).toContain("Bumalik");
      expect(filModalHtml).toContain("Susunod");
      expect(filModalHtml).toContain("I-scan ang Dahon ng Okra →");
      expect(filModalHtml).toContain("Fungal (Amag)");
      expect(filModalHtml).toContain("Palitan ang detalye at care steps sa English o Filipino");
      expect(filModalHtml).toContain("1x na Fit");
      expect(filModalHtml).toContain("Tungkol sa Sakit o Peste");
      expect(filModalHtml).toContain("Mga Pinapayagang Active Ingredients (DA / FPA)");
      expect(filModalHtml).toContain("Na-review ng FPA");
      expect(filModalHtml).toContain(
        "Hindi kailangan ng chemical pesticide o fungicide para sa kondisyong ito."
      );
      expect(filModalHtml).not.toMatch(/\b(?:Tagalog|Taglish)\b/i);
      expect(filModalHtml).not.toContain("Tungkol sa Sakit / Peste");
      expect(filModalHtml).not.toContain(">FPA Reviewed<");
      expect(filModalHtml).not.toContain(">1x Fit<");
      expect(
        stripHtmlTags(filModalHtml).replace(/hindi garantisadong diagnosis o lunas/gi, "")
      ).not.toMatch(/\blunas\b/i);

      const okraAlternariaHtml = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={8} />,
        "en"
      );
      expect(okraAlternariaHtml).toContain("Chlorothalonil");
    });

    it("renders single Suggested IPM Actions heading without inline citation chips on remediation bullets while keeping Sources & Review and allowlist citations", () => {
      const html = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={8} />,
        "en"
      );

      expect(html).not.toContain("Suggested IPM Actions (3-Tier IPM)");
      expect(html.match(/Suggested IPM Actions/g) ?? []).toHaveLength(1);

      const summaryStart = html.indexOf("Condition Overview");
      const matrixStart = html.indexOf('data-testid="symptom-contrast-matrix"');
      const remediationStart = html.indexOf('data-testid="phased-remediation"');
      const allowlistStart = html.indexOf("Permitted DA / FPA Active Ingredients");
      const sourcesStart = html.indexOf('data-testid="advisory-sources-section"');

      expect(summaryStart).toBeGreaterThan(-1);
      expect(matrixStart).toBeGreaterThan(summaryStart);
      expect(remediationStart).toBeGreaterThan(matrixStart);
      expect(allowlistStart).toBeGreaterThan(remediationStart);
      expect(sourcesStart).toBeGreaterThan(allowlistStart);

      const clinicalSection = html.slice(summaryStart, matrixStart);
      expect(clinicalSection).toContain('data-testid="citation-chip-da-rfo2-okra-2017"');
      expect(clinicalSection).toContain("[2 · DA-RFO 02 2017]");
      expect(clinicalSection).toContain('data-testid="citation-chip-da-ati7-okra-2020"');
      expect(clinicalSection).toContain("[3 · DA-ATI 7 2020]");
      expect(clinicalSection).toContain('data-testid="citation-chip-da-bar-uplb-pests-diseases-2015"');
      expect(clinicalSection).toContain("[4 · DA-BAR 2015]");

      const matrixSection = html.slice(matrixStart, remediationStart);
      expect(matrixSection).not.toContain('data-testid="citation-chip-list"');
      expect(matrixSection).not.toContain("citation-chip-");

      // ADR-0035: Remediation bullets render compact [1] [2] footnote badges without verbose CitationChipList clutter
      const remediationSection = html.slice(remediationStart, allowlistStart);
      expect(remediationSection).not.toContain('data-testid="citation-chip-list"');
      expect(remediationSection).not.toContain("citation-chip-");
      expect(remediationSection).toContain('data-testid="directive-citation-badge-');
      expect(remediationSection).toContain(">[1]</button>");

      const sourcesSection = html.slice(sourcesStart);
      expect(sourcesSection).toContain("Philippine Sources");
      expect(sourcesSection).not.toContain("Pending review");

      const allowlistSection = html.slice(allowlistStart, sourcesStart);
      expect(allowlistSection).toContain("Chlorothalonil");
      expect(allowlistSection).toContain('data-testid="citation-chip-fpa-registered-pesticides-2026"');
      expect(allowlistSection).toContain("[1 · FPA 2026]");
      expect(allowlistSection).toContain('href="https://fpa.da.gov.ph/resources/reports/registered-products/"');

      const filHtml = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={8} />,
        "fil"
      );
      expect(filHtml).not.toContain("Mga Mungkahing Hakbang");
      expect(filHtml.match(/Mga Pwedeng Gawin/g) ?? []).toHaveLength(1);
      const filRemStart = filHtml.indexOf('data-testid="phased-remediation"');
      const filAllowStart = filHtml.indexOf("Mga Pinapayagang Active Ingredients (DA / FPA)");
      expect(filAllowStart).toBeGreaterThan(filRemStart);
      expect(filHtml.slice(filRemStart, filAllowStart)).not.toContain("citation-chip-");
      expect(filHtml).toContain('data-testid="citation-chip-fpa-registered-pesticides-2026"');
    });

    it("wires Scan CTA in ClassesCatalogClient to pre-stage crop and route to /scan", () => {
      const src = fs.readFileSync(
        path.resolve(__dirname, "../app/classes/_components/ClassesCatalogClient.tsx"),
        "utf-8"
      );
      expect(src).toContain('sessionStorage.setItem("croplens_selected_crop", crop)');
      expect(src).toContain("router.push(`/scan?crop=${crop.toLowerCase()}`)");
    });
  });

  describe("4. Navigation Activation & Homepage Okra Reconciliation", () => {
    it("activates Classes link in Navbar and BottomActionDock without Soon badge", () => {
      const navHtml = renderWithLanguage(<Navbar />);
      const dockHtml = renderWithLanguage(<BottomActionDock />);

      expect(navHtml).toContain('href="/classes"');
      expect(navHtml).toContain("Classes");
      expect(navHtml).not.toContain(">Soon<");

      expect(dockHtml).toContain('data-testid="dock-classes-button"');
      expect(dockHtml).toContain('href="/classes"');
      expect(dockHtml).toContain("Classes");
      expect(dockHtml).not.toContain('aria-disabled="true"');
    });

    it("reconciles Okra conditions to Cercospora Leaf Spot and links homepage pills to /classes", () => {
      expect(OKRA_CONDITIONS).toContain("Cercospora Leaf Spot");
      expect(OKRA_CONDITIONS).not.toContain("Powdery Mildew");
      expect(OKRA_CATEGORIES[0].conditions).toContain("Cercospora Leaf Spot");
      expect(OKRA_CATEGORIES[0].conditions).not.toContain("Powdery Mildew");

      const html = renderWithLanguage(<SupportedCropsRoster />);
      expect(html).toContain('/classes?crop=Tomato&amp;condition=Early%20Blight');
      expect(html).toContain('/classes?crop=Okra&amp;condition=Downy%20Mildew');
      expect(html).toContain("bg-crop-tomato-bg");
      expect(html).toContain("bg-crop-eggplant-bg");
      expect(html).toContain("bg-crop-okra-bg");
      expect(html).toContain("bg-etiology-healthy-accent");
      expect(html).toContain("bg-etiology-fungal-accent");
      expect(html).toContain("bg-etiology-bacterial-accent");
      expect(html).toContain("bg-etiology-viral-accent");
    });
  });

  describe("5. Botanical Colorization, Chromatic Framing & Context-Aware Morphology", () => {
    it("renders the canvas-soft taxonomic summary strip and closing band-forest field dispatch bar on /classes", () => {
      const html = renderWithLanguage(<ClassesCatalogClient classes={allClasses} />, "en");

      expect(html).toContain('data-testid="classes-taxonomic-strip"');
      expect(html).toContain("bg-canvas-soft");
      expect(html).toContain("Healthy Leaves");

      expect(html).toContain('data-testid="classes-field-dispatch-band"');
      expect(html).toContain("bg-band-forest");
      expect(html).toContain('data-testid="dispatch-scan-tomato"');
      expect(html).toContain('data-testid="dispatch-scan-eggplant"');
      expect(html).toContain('data-testid="dispatch-scan-okra"');
    });

    it("renders semantic Etiology Category and Crop Species color tokens across all 24 catalog cards", () => {
      const html = renderWithLanguage(<ClassesCatalogClient classes={allClasses} />, "en");

      expect(html).toContain("bg-etiology-healthy-bg");
      expect(html).toContain("bg-etiology-fungal-bg");
      expect(html).toContain("bg-etiology-bacterial-bg");
      expect(html).toContain("bg-etiology-viral-bg");

      expect(html).toContain("bg-crop-tomato-bg");
      expect(html).toContain("bg-crop-eggplant-bg");
      expect(html).toContain("bg-crop-okra-bg");
    });

    it("renders Curated Reference provenance instead of Confirmed Diagnosis and semantic 3-tier IPM headers in Detail Inspection Modal", () => {
      const html = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={9} />,
        "en"
      );

      expect(html).toContain('data-testid="symptom-matrix-reference-badge"');
      expect(html).toContain("Typical for this disease · Curated reference");
      expect(html).not.toContain("Confirmed Diagnosis");

      expect(html).toContain("bg-etiology-healthy-bg");
      expect(html).toContain("bg-etiology-fungal-bg");
      expect(html).toContain("bg-etiology-bacterial-bg");
    });

    it("supports in-modal Prev/Next class navigation, keyboard arrow stepping, distilled dividers, and mobile/desktop responsiveness", () => {
      const catalogHtml = renderWithLanguage(<ClassesCatalogClient classes={allClasses} />, "en");
      expect(catalogHtml).toContain('data-testid="filter-category-all"');
      expect(catalogHtml).toContain('data-testid="filter-category-fungal"');
      expect(catalogHtml).toContain('data-testid="filter-category-viral-pests"');
      expect(catalogHtml).toContain('data-testid="filter-category-bacterial"');
      expect(catalogHtml).toContain('data-testid="filter-category-healthy"');
      expect(catalogHtml).toContain("grid-cols-2");
      expect(catalogHtml).not.toContain("summary-category-");

      const html = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialSelectedClassId={9} />,
        "en"
      );

      const expectedIndex = allClasses.findIndex((c) => c.classId === 9);
      expect(html).toContain('data-testid="modal-prev-class"');
      expect(html).toContain('data-testid="modal-next-class"');
      expect(html).toContain('data-testid="modal-class-position"');
      expect(html).toContain(`${expectedIndex + 1} / ${allClasses.length}`);
      expect(html).toContain('data-testid="modal-zoom-status"');
      expect(html).toContain("1x Fit");
      expect(html).toContain("backdrop-blur-none");
      expect(html).toContain("block sm:table-cell");

      const okraClasses = filterDiagnosticClasses(allClasses, { crop: "okra" });
      expect(okraClasses.length).toBe(6);

      const firstOkra = okraClasses[0];
      const secondOkra = okraClasses[1];
      const lastOkra = okraClasses[okraClasses.length - 1];

      expect(getSteppedClassEntry(okraClasses, firstOkra, 1)?.classId).toBe(secondOkra.classId);
      expect(getSteppedClassEntry(okraClasses, firstOkra, -1)?.classId).toBe(lastOkra.classId);
      expect(getSteppedClassEntry(okraClasses, lastOkra, 1)?.classId).toBe(firstOkra.classId);

      const clientSrc = fs.readFileSync(
        path.resolve(__dirname, "../app/classes/_components/ClassesCatalogClient.tsx"),
        "utf-8"
      );
      expect(clientSrc).toContain('e.key === "ArrowRight"');
      expect(clientSrc).toContain('e.key === "ArrowLeft"');
      expect(clientSrc).toContain("px-4 sm:px-8");
      expect(clientSrc).toContain("overflow-x-hidden");
      expect(clientSrc).not.toContain("summary-category-");
    });

    it("computes dynamic faceted category and crop counts when filtering across crops and categories", () => {
      const tomatoHtml = renderWithLanguage(
        <ClassesCatalogClient classes={allClasses} initialCrop="tomato" />,
        "en"
      );

      expect(tomatoHtml).toMatch(
        /data-testid="filter-category-all"[\s\S]*?<span[^>]*>10<\/span><span>All Categories<\/span>/
      );
      expect(tomatoHtml).toMatch(
        /data-testid="filter-category-fungal"[\s\S]*?<span[^>]*>5<\/span><span>Fungal<\/span>/
      );
      expect(tomatoHtml).toMatch(
        /data-testid="filter-category-viral-pests"[\s\S]*?<span[^>]*>3<\/span><span>Viral &amp; Pests<\/span>/
      );
      expect(tomatoHtml).toMatch(
        /data-testid="filter-category-bacterial"[\s\S]*?<span[^>]*>1<\/span><span>Bacterial<\/span>/
      );
      expect(tomatoHtml).toMatch(
        /data-testid="filter-category-healthy"[\s\S]*?<span[^>]*>1<\/span><span>Healthy Leaves<\/span>/
      );
      expect(tomatoHtml).not.toMatch(
        /data-testid="filter-category-bacterial"[\s\S]*?>2<\/span>/
      );

      const tomatoBacterialHtml = renderWithLanguage(
        <ClassesCatalogClient
          classes={allClasses}
          initialCrop="tomato"
          initialCategory="Bacterial"
        />,
        "en"
      );

      expect(tomatoBacterialHtml).toContain("Showing 1 of 24 Plant Conditions");
      expect(tomatoBacterialHtml).toMatch(
        /data-testid="filter-crop-all"[\s\S]*?<span[^>]*>2<\/span><\/button>/
      );
      expect(tomatoBacterialHtml).toMatch(
        /data-testid="filter-crop-tomato"[\s\S]*?<span[^>]*>1<\/span><\/button>/
      );
      expect(tomatoBacterialHtml).toMatch(
        /data-testid="filter-crop-eggplant"[\s\S]*?<span[^>]*>1<\/span><\/button>/
      );
      expect(tomatoBacterialHtml).toMatch(
        /data-testid="filter-crop-okra"[\s\S]*?<span[^>]*>0<\/span><\/button>/
      );
    });
  });
});
