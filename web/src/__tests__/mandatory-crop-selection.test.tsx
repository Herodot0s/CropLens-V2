import React from "react";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { CropSelectorCard, CropChoice } from "@/app/scan/_components/CropSelectorCard";
import { ViewfinderConsole } from "@/app/scan/_components/ViewfinderConsole";
import { LanguageProvider } from "@/components/language-provider";
import { en, fil } from "@/lib/i18n";
import { toCropChoice } from "@/lib/taxonomy";

function renderWithLanguage(ui: React.ReactElement, lang: "en" | "fil" = "en") {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

function isButtonDisabled(html: string, buttonText: string): boolean {
  const match = html.match(
    new RegExp(`<button\\s+([^>]*?)>(?:(?!<button)[\\s\\S])*?${buttonText}[\\s\\S]*?<\\/button>`)
  );
  if (!match) {
    throw new Error(`Button containing "${buttonText}" not found in HTML`);
  }
  const attrsWithoutClass = match[1].replace(/class="[^"]*"/g, "");
  return /\bdisabled\b/.test(attrsWithoutClass);
}

describe("Ticket 06: Mandatory Step 1 Crop Selection Contracts", () => {
  describe("1. CropSelectorCard rendering and choices", () => {
    it("renders ONLY tomato, eggplant, and okra — no 'auto' option anywhere", () => {
      const html = renderWithLanguage(
        <CropSelectorCard selectedCrop={null as any} onCropChange={() => {}} />
      );

      // Must render canonical crops
      expect(html).toContain("Tomato");
      expect(html).toContain("Eggplant");
      expect(html).toContain("Okra");

      // Must NOT render Auto-Detect or All Supported Crops
      expect(html).not.toContain("Auto-Detect");
      expect(html).not.toContain("All Supported Crops");
      expect(html).not.toContain('value="auto"');
    });

    it("renders in a balanced 3-column grid", () => {
      const html = renderWithLanguage(
        <CropSelectorCard selectedCrop="tomato" onCropChange={() => {}} />
      );
      expect(html).toContain("grid-cols-3");
    });

    it("renders italicized Linnaean binomials for all three crops", () => {
      const html = renderWithLanguage(
        <CropSelectorCard selectedCrop={null as any} onCropChange={() => {}} />
      );

      // Italicized Linnaean binomials
      expect(html).toContain("Solanum lycopersicum");
      expect(html).toContain("Solanum melongena");
      expect(html).toContain("Abelmoschus esculentus");
      expect(html).toMatch(/<span[^>]*class="[^"]*italic[^"]*"[^>]*>[^<]*Solanum lycopersicum/);
      expect(html).toMatch(/<span[^>]*class="[^"]*italic[^"]*"[^>]*>[^<]*Solanum melongena/);
      expect(html).toMatch(/<span[^>]*class="[^"]*italic[^"]*"[^>]*>[^<]*Abelmoschus esculentus/);
    });

    it("renders localized labels in Filipino without 'auto'", () => {
      const htmlFil = renderWithLanguage(
        <CropSelectorCard selectedCrop={null as any} onCropChange={() => {}} />,
        "fil"
      );

      expect(htmlFil).toContain("Kamatis");
      expect(htmlFil).toContain("Talong");
      expect(htmlFil).toContain("Okra");
      expect(htmlFil).not.toContain("Awtomatiko");
      expect(htmlFil).not.toContain('value="auto"');
    });

    it("displays an inline prompt when no crop is selected", () => {
      const htmlUnselected = renderWithLanguage(
        <CropSelectorCard selectedCrop={null as any} onCropChange={() => {}} />
      );
      expect(htmlUnselected).toContain("step1-crop-required-prompt");

      const htmlSelected = renderWithLanguage(
        <CropSelectorCard selectedCrop="tomato" onCropChange={() => {}} />
      );
      expect(htmlSelected).not.toContain("step1-crop-required-prompt");
    });
  });

  describe("2. ViewfinderConsole crop gating", () => {
    it("when selectedCrop is null, shows inline prompt and disables camera & upload triggers", () => {
      const html = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop={null as any}
          imagePreview={null}
          loading={false}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );

      // Must show Step 2 prompt
      expect(html).toContain("step2-crop-required-prompt");

      // Buttons must be disabled
      expect(isButtonDisabled(html, "Open Camera Viewfinder")).toBe(true);
      expect(isButtonDisabled(html, "Upload from Gallery")).toBe(true);
    });

    it("when selectedCrop is selected, camera & upload triggers are enabled and prompt is hidden", () => {
      const html = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop="okra"
          imagePreview={null}
          loading={false}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );

      expect(html).not.toContain("step2-crop-required-prompt");
      expect(isButtonDisabled(html, "Open Camera Viewfinder")).toBe(false);
      expect(isButtonDisabled(html, "Upload from Gallery")).toBe(false);
    });

    it("when image is staged but selectedCrop is null, diagnose trigger is disabled", () => {
      const html = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop={null as any}
          imagePreview="https://example.com/leaf.jpg"
          loading={false}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );

      // Diagnose button must be disabled
      expect(isButtonDisabled(html, "Diagnose Leaf")).toBe(true);
    });

    it("when image is staged and selectedCrop is selected, diagnose trigger is enabled", () => {
      const html = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop="eggplant"
          imagePreview="https://example.com/leaf.jpg"
          loading={false}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );

      expect(isButtonDisabled(html, "Diagnose Leaf")).toBe(false);
    });
  });

  describe("3. Scan Page Contract and Source Integrity", () => {
    const scanPagePath = path.resolve(__dirname, "../app/scan/page.tsx");
    const scanPageSrc = fs.readFileSync(scanPagePath, "utf-8");

    it("initializes selectedCrop state to null (not 'auto')", () => {
      // Must not initialize with useState("auto")
      expect(scanPageSrc).not.toMatch(/useState<[^>]*>\(["']auto["']\)/);
      expect(scanPageSrc).toMatch(/useState<(?:CropChoice|null)[^>]*>\(null\)/);
    });

    it("contains NO 'auto' option anywhere in the scan workstation UI", () => {
      expect(scanPageSrc).not.toContain('selectedCrop === "auto"');
      expect(scanPageSrc).not.toContain('selectedCrop !== "auto"');
      expect(scanPageSrc).not.toContain('"auto"');
    });

    it("always appends explicit target crop context to scan submission FormData", () => {
      // Must unconditionally append crop context or require selectedCrop / effectiveCrop
      expect(scanPageSrc).not.toContain('if (selectedCrop !== "auto") formData.append("crop"');
      expect(scanPageSrc).toMatch(/formData\.append\(["']crop["'],\s*(?:effectiveCrop|selectedCrop)\)/);
    });

    it("supports query parameter pre-selection (?crop=okra, tomato, eggplant) via unified taxonomy", () => {
      expect(scanPageSrc).toMatch(/searchParams\.get\(["']crop["']\)/);
      expect(scanPageSrc).toMatch(/toCropChoice\(cropQuery\)/);
      expect(toCropChoice("tomato")).toBe("tomato");
      expect(toCropChoice("kamatis")).toBe("tomato");
      expect(toCropChoice("eggplant")).toBe("eggplant");
      expect(toCropChoice("talong")).toBe("eggplant");
      expect(toCropChoice("okra")).toBe("okra");
      expect(toCropChoice("auto")).toBeNull();
    });
  });

  describe("4. Dictionary Prompt Keys (English & Filipino parity)", () => {
    it("has Step 1 and Step 2 crop selection prompts in en and fil", () => {
      expect(en["crop.selectPrompt"]).toBeDefined();
      expect(en["crop.step2Prompt"]).toBeDefined();
      expect(fil["crop.selectPrompt"]).toBeDefined();
      expect(fil["crop.step2Prompt"]).toBeDefined();

      expect(en["crop.selectPrompt"].length).toBeGreaterThan(10);
      expect(en["crop.step2Prompt"].length).toBeGreaterThan(10);
      expect(fil["crop.selectPrompt"]?.length).toBeGreaterThan(10);
      expect(fil["crop.step2Prompt"]?.length).toBeGreaterThan(10);
    });
  });
});
