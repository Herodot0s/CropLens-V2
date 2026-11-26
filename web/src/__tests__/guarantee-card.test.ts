import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "fs";
import path from "path";
import { en, fil, translate } from "@/lib/i18n";
import HomePage from "@/app/page";

// Mock subcomponents of the home page so we isolate the page structure and guarantee cards
vi.mock("@/app/_components", () => ({
  HeroIntakeConsole: () => React.createElement("div", { "data-testid": "hero-intake-console" }),
  PhotographyDirectives: () => React.createElement("div", { "data-testid": "photography-directives" }),
  SupportedCropsRoster: () => React.createElement("div", { "data-testid": "supported-crops-roster" }),
}));

// Mock useLanguage to provide real translation lookups
vi.mock("@/components/language-provider", () => ({
  useLanguage: () => ({
    appLanguage: "en",
    diagnosticLanguage: "en",
    t: (key: string, fallback?: string) => translate(key, "en", fallback),
    tDiagnostic: (key: string, fallback?: string) => translate(key, "en", fallback),
    setDiagnosticLanguage: vi.fn(),
    toggleDiagnosticLanguage: vi.fn(),
    language: "en",
    setLanguage: vi.fn(),
    toggleLanguage: vi.fn(),
  }),
}));

describe("Ticket 01 UI Contract: Dual-Stage AI Verification Guarantee Card", () => {
  const pagePath = path.resolve(__dirname, "../app/page.tsx");
  const pageSource = fs.readFileSync(pagePath, "utf-8");

  describe("Source Code & Component Contract", () => {
    it("does not import or reference WifiOff icon anywhere in page.tsx", () => {
      expect(pageSource).not.toContain("WifiOff");
    });

    it("does not contain obsolete offline claims in page.tsx markup or keys", () => {
      expect(pageSource).not.toMatch(/Offline Mode/i);
      expect(pageSource).not.toMatch(/Zero Data Consumption/i);
    });

    it("retains required canonical dictionary keys in GUARANTEE_CARDS", () => {
      expect(pageSource).toContain('"home.guarantees.offlineTitle"');
      expect(pageSource).toContain('"home.guarantees.offlineDesc"');
      expect(pageSource).toContain('"home.telemetry.controlsTitle"');
      expect(pageSource).not.toContain("tDiagnostic");
      expect(pageSource).not.toContain("diagnosticLanguage");
    });
  });

  describe("Dictionary & i18n Contract", () => {
    it("retains canonical guarantee keys and updates English copy to Dual-Stage AI Verification", () => {
      expect(en["home.guarantees.offlineTitle"]).toBe("Dual-Stage AI Verification");
      expect(en["home.guarantees.offlineDesc"]).toContain("Two-step AI leaf check");
      expect(en["home.guarantees.offlineDesc"]).not.toContain("DINOv3");
      expect(en["home.telemetry.controlsTitle"]).toMatch(/Verification/i);
      expect(en["home.telemetry.controlsVal"]).toBe("Dual-Stage AI Verification");
    });

    it("ensures zero offline claims remain in dictionary translations", () => {
      const keysToCheck = [
        "home.guarantees.offlineTitle",
        "home.guarantees.offlineDesc",
        "home.telemetry.controlsTitle",
        "home.telemetry.controlsVal",
      ] as const;

      for (const key of keysToCheck) {
        const enVal = translate(key, "en");
        const filVal = translate(key, "fil");

        expect(enVal).not.toMatch(/Offline Mode/i);
        expect(enVal).not.toMatch(/Zero Data Consumption/i);
        expect(filVal).not.toMatch(/Offline Mode/i);
        expect(filVal).not.toMatch(/Zero Data Consumption/i);
      }
    });

    it("resolves Dual-Stage AI Verification and all home.guarantees/home.telemetry keys identically to English in fil lookups", () => {
      const enTitle = translate("home.guarantees.offlineTitle", "en");
      const filTitle = translate("home.guarantees.offlineTitle", "fil");

      expect(enTitle).toBe("Dual-Stage AI Verification");
      expect(filTitle).toBe("Dual-Stage AI Verification");

      const homeBoundaryKeys = Object.keys(en).filter(
        (k) => k.startsWith("home.guarantees.") || k.startsWith("home.telemetry.")
      ) as Array<keyof typeof en>;
      expect(homeBoundaryKeys.length).toBeGreaterThan(0);
      for (const key of homeBoundaryKeys) {
        expect(translate(key, "fil")).toBe(en[key]);
      }
    });
  });

  describe("Rendered HTML UI Contract", () => {
    it("renders the Dual-Stage AI Verification card and does not render offline or ML jargon claims", () => {
      const html = renderToStaticMarkup(React.createElement(HomePage));

      // Dual-Stage AI Verification must be present in rendered HTML
      expect(html).toContain("Dual-Stage AI Verification");
      expect(html).toContain("Two-step AI leaf check");

      // Offline mode and ML jargon claims must be strictly absent
      expect(html).not.toContain("DINOv3");
      expect(html).not.toContain("Offline Mode");
      expect(html).not.toContain("Zero Data Consumption");
      expect(html).not.toContain("lucide-wifi-off");
      expect(html).not.toContain("(Soon) Public Access");
      expect(html).toContain("Public Access");
    });
  });

  describe("Ticket 01 Copy & Manifest Hygiene", () => {
    it("removes (Soon) from home.telemetry.lossTitle, removes dead common.offline key, and sets active brand colors in manifest.json", () => {
      expect(en["home.telemetry.lossTitle"]).toBe("Public Access");
      expect(en["home.telemetry.lossTitle"]).not.toContain("(Soon)");
      expect((en as Record<string, string>)["common.offline"]).toBeUndefined();
      expect((fil as Record<string, string>)["common.offline"]).toBeUndefined();

      const manifest = JSON.parse(
        fs.readFileSync(path.resolve(__dirname, "../../public/manifest.json"), "utf-8")
      );
      expect(manifest.background_color).toBe("#faf9f5");
      expect(manifest.theme_color).toBe("#15803d");
    });
  });
});
