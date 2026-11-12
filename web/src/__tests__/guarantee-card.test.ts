import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "fs";
import path from "path";
import { en, translate } from "@/lib/i18n";
import HomePage from "@/app/page";

// Mock subcomponents of the home page so we isolate the page structure and guarantee cards
vi.mock("@/app/_components", () => ({
  HeroIntakeConsole: () => React.createElement("div", { "data-testid": "hero-intake-console" }),
  PhotographyDirectives: () => React.createElement("div", { "data-testid": "photography-directives" }),
  HerbariumSpecimenTray: () => React.createElement("div", { "data-testid": "herbarium-specimen-tray" }),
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
    });
  });

  describe("Dictionary & i18n Contract", () => {
    it("retains canonical guarantee keys and updates English copy to Dual-Stage AI Verification", () => {
      expect(en["home.guarantees.offlineTitle"]).toBe("Dual-Stage AI Verification");
      expect(en["home.guarantees.offlineDesc"]).toContain("DINOv3");
      expect(en["home.guarantees.offlineDesc"]).toContain("Cloud Diagnostic Verifier");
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

    it("resolves Dual-Stage AI Verification in both en and fil lookups", () => {
      const enTitle = translate("home.guarantees.offlineTitle", "en");
      const filTitle = translate("home.guarantees.offlineTitle", "fil");

      expect(enTitle).toBe("Dual-Stage AI Verification");
      expect(filTitle).toContain("Verification");
    });
  });

  describe("Rendered HTML UI Contract", () => {
    it("renders the Dual-Stage AI Verification card and does not render offline claims", () => {
      const html = renderToStaticMarkup(React.createElement(HomePage));

      // Dual-Stage AI Verification must be present in rendered HTML
      expect(html).toContain("Dual-Stage AI Verification");
      expect(html).toContain("DINOv3");
      expect(html).toContain("Cloud Diagnostic Verifier");

      // Offline mode claims must be strictly absent
      expect(html).not.toContain("Offline Mode");
      expect(html).not.toContain("Zero Data Consumption");
      expect(html).not.toContain("lucide-wifi-off");
    });
  });
});
