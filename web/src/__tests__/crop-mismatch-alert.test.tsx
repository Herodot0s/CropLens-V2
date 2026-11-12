import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";
import {
  en,
  fil,
  translate,
  formatCropMismatchExplanation,
  formatSwitchAndDiagnoseButton,
  getCropDisplayName,
} from "@/lib/i18n";
import {
  OodAlertCard,
  OodWarningDialog,
  CropMismatchAlertCard,
} from "@/app/scan/_components/OodWarningDialog";
import { LanguageProvider } from "@/components/language-provider";

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en") {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

describe("Ticket 07: Crop Mismatch Alert UI & One-Tap Switch Contracts", () => {
  describe("1. Bilingual i18n & Crop Formatting Contracts", () => {
    it("has complete English and Filipino translations for Crop Mismatch copy", () => {
      expect(en["mismatch.title"]).toBeDefined();
      expect(fil["mismatch.title"]).toBeDefined();
      expect(en["mismatch.title"]).toBe("Crop Mismatch Detected");
      expect(fil["mismatch.title"]).toBe("Hindi Tugmang Pananim ang Natukoy");

      expect(en["mismatch.subtitle"]).toBeDefined();
      expect(fil["mismatch.subtitle"]).toBeDefined();

      expect(en["mismatch.advice"]).toBeDefined();
      expect(fil["mismatch.advice"]).toBeDefined();

      expect(en["mismatch.retake"]).toBeDefined();
      expect(fil["mismatch.retake"]).toBeDefined();
      expect(en["mismatch.retake"]).toBe("Retake Photo");
      expect(fil["mismatch.retake"]).toBe("Kumuha Muli ng Larawan");
    });

    it("formats crop mismatch explanation clearly naming selected and detected crop in English", () => {
      const explanation = formatCropMismatchExplanation("Eggplant", "Tomato", "en");
      expect(explanation).toBe("You selected Eggplant, but this leaf appears to be Tomato.");
    });

    it("formats crop mismatch explanation clearly naming selected and detected crop in Filipino", () => {
      const explanation = formatCropMismatchExplanation("Eggplant", "Tomato", "fil");
      expect(explanation).toBe("Pinili mo ang Talong, ngunit ang dahong ito ay mukhang Kamatis.");
    });

    it("formats primary 'Switch to <detected_crop> & Diagnose' button label in English", () => {
      const label = formatSwitchAndDiagnoseButton("Tomato", "en");
      expect(label).toBe("Switch to Tomato & Diagnose");
    });

    it("formats primary 'Switch to <detected_crop> & Diagnose' button label in Filipino", () => {
      const label = formatSwitchAndDiagnoseButton("Tomato", "fil");
      expect(label).toBe("Lumipat sa Kamatis at Suriin");
    });
  });

  describe("2. Crop Mismatch Alert UI (Inline Alert Card)", () => {
    it("renders dedicated Crop Mismatch Alert when isMismatch is true in English", () => {
      const onSwitchAndDiagnose = vi.fn();
      const onRetake = vi.fn();

      const html = renderWithLanguage(
        <OodAlertCard
          isMismatch={true}
          selectedCrop="Eggplant"
          detectedCrop="Tomato"
          onSwitchAndDiagnose={onSwitchAndDiagnose}
          onRetake={onRetake}
        />,
        "en"
      );

      // Dedicated Mismatch Alert elements
      expect(html).toContain("Crop Mismatch Detected");
      expect(html).toContain("You selected Eggplant, but this leaf appears to be Tomato.");
      expect(html).toContain("Switch to Tomato &amp; Diagnose");
      expect(html).toContain("Retake Photo");

      // Generic OOD checklist must NOT be rendered
      expect(html).not.toContain("Recapture Quality Checklist");
      expect(html).not.toContain("Inspect Recapture Checklist");
      expect(html).not.toContain("Unrecognized Foliage / Recapture Advised");
    });

    it("renders dedicated Crop Mismatch Alert when isMismatch is true in Filipino", () => {
      const onSwitchAndDiagnose = vi.fn();
      const onRetake = vi.fn();

      const html = renderWithLanguage(
        <OodAlertCard
          isMismatch={true}
          selectedCrop="Eggplant"
          detectedCrop="Tomato"
          onSwitchAndDiagnose={onSwitchAndDiagnose}
          onRetake={onRetake}
        />,
        "fil"
      );

      expect(html).toContain("Hindi Tugmang Pananim ang Natukoy");
      expect(html).toContain("Pinili mo ang Talong, ngunit ang dahong ito ay mukhang Kamatis.");
      expect(html).toContain("Lumipat sa Kamatis at Suriin");
      expect(html).toContain("Kumuha Muli ng Larawan");

      expect(html).not.toContain("Listahan ng Wastong Pagkuha");
      expect(html).not.toContain("Hindi Makilalang Dahon / Pinapayuhan ang Muling Pagkuha");
    });

    it("renders standalone CropMismatchAlertCard directly with switch and retake actions", () => {
      const onSwitchAndDiagnose = vi.fn();
      const onRetake = vi.fn();

      const html = renderWithLanguage(
        <CropMismatchAlertCard
          selectedCrop="Tomato"
          detectedCrop="Okra"
          onSwitchAndDiagnose={onSwitchAndDiagnose}
          onRetake={onRetake}
        />,
        "en"
      );

      expect(html).toContain("Crop Mismatch Detected");
      expect(html).toContain("You selected Tomato, but this leaf appears to be Okra.");
      expect(html).toContain("Switch to Okra &amp; Diagnose");
      expect(html).toContain("Retake Photo");
    });

    it("renders generic OOD recapture state unchanged when isMismatch is false", () => {
      const html = renderWithLanguage(
        <OodAlertCard
          isMismatch={false}
          onOpenChecklist={() => {}}
          onRetake={() => {}}
        />,
        "en"
      );

      // Must render generic OOD state
      expect(html).toContain("Unrecognized Foliage / Recapture Advised");
      expect(html).toContain("Inspect Recapture Checklist");
      expect(html).toContain("Retake Photo");

      // Must NOT render mismatch switch action
      expect(html).not.toContain("Switch to");
      expect(html).not.toContain("Crop Mismatch Detected");
    });
  });

  describe("3. Crop Mismatch Alert UI (OOD Warning Dialog)", () => {
    it("renders dedicated Crop Mismatch dialog content when isMismatch is true", () => {
      const onSwitchAndDiagnose = vi.fn();
      const onRetake = vi.fn();

      const html = renderWithLanguage(
        <OodWarningDialog
          open={true}
          onOpenChange={() => {}}
          isMismatch={true}
          selectedCrop="Eggplant"
          detectedCrop="Tomato"
          onSwitchAndDiagnose={onSwitchAndDiagnose}
          onRetake={onRetake}
        />,
        "en"
      );

      expect(html).toContain("Crop Mismatch Detected");
      expect(html).toContain("You selected Eggplant, but this leaf appears to be Tomato.");
      expect(html).toContain("Switch to Tomato &amp; Diagnose");
      expect(html).toContain("Retake Photo");

      // Generic checklist must NOT be rendered in mismatch mode
      expect(html).not.toContain("Recapture Quality Checklist");
    });

    it("renders generic OOD recapture checklist dialog when isMismatch is false", () => {
      const html = renderWithLanguage(
        <OodWarningDialog
          open={true}
          onOpenChange={() => {}}
          isMismatch={false}
          onRetake={() => {}}
        />,
        "en"
      );

      expect(html).toContain("Unrecognized Foliage / Recapture Advised");
      expect(html).toContain("Recapture Quality Checklist");
      expect(html).not.toContain("Switch to");
      expect(html).not.toContain("Crop Mismatch Detected");
    });
  });

  describe("4. Scan Page Integration & Contract Invariants", () => {
    const scanPagePath = path.resolve(__dirname, "../app/scan/page.tsx");
    const scanPageSrc = fs.readFileSync(scanPagePath, "utf-8");

    it("detects crop mismatch using crop_mismatch or verification_status === 'crop_mismatch'", () => {
      expect(scanPageSrc).toMatch(/crop_mismatch|verification_status === ["']crop_mismatch["']/);
    });

    it("passes mismatch props (isMismatch, selectedCrop, detectedCrop, onSwitchAndDiagnose) to alert card and dialog", () => {
      expect(scanPageSrc).toContain("isMismatch");
      expect(scanPageSrc).toContain("detectedCrop");
      expect(scanPageSrc).toContain("onSwitchAndDiagnose");
    });

    it("switch action updates selectedCrop to detected crop and re-submits staged image without re-upload", () => {
      expect(scanPageSrc).toMatch(/handleSwitchAndDiagnose/);
      expect(scanPageSrc).toMatch(/setSelectedCrop\([^)]*(?:detected_crop|newCrop)[^)]*\)/i);
      expect(scanPageSrc).toMatch(/executeDiagnosis\([^)]*\)/);
    });

    it("retake photo action resets scan and returns to capture", () => {
      expect(scanPageSrc).toContain("onRetake={resetScan}");
    });
  });
});
