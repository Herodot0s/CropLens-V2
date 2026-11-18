import React, { act } from "react";
import ReactDOMServer from "react-dom/server";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";
import { CropSelectorCard, CropChoice } from "@/app/scan/_components/CropSelectorCard";
import { ViewfinderConsole } from "@/app/scan/_components/ViewfinderConsole";
import { DiagnosticLanguageToggle } from "@/components/diagnostic-language-toggle";
import HomePage from "@/app/page";
import { HeroIntakeConsole } from "@/app/_components/HeroIntakeConsole";
import { ClassesCatalogClient } from "@/app/classes/_components/ClassesCatalogClient";
import { getAllDiagnosticClasses } from "@/lib/advisory-server";
import { LanguageProvider } from "@/components/language-provider";
import { en, fil } from "@/lib/i18n";
import { toCropChoice } from "@/lib/taxonomy";

(globalThis as any).React = React;

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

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

    it("stacks crop choices in a single column on mobile and expands to 3 columns on sm+", () => {
      const html = renderWithLanguage(
        <CropSelectorCard selectedCrop="tomato" onCropChange={() => {}} />
      );
      expect(html).toContain("grid-cols-1 sm:grid-cols-3");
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

    it("renders mobile-ergonomic capture tile height/wrapping and responsive demo voucher strip", () => {
      const html = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop="tomato"
          imagePreview={null}
          loading={false}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
          onLoadDemoFallback={() => {}}
        />
      );

      const cameraBtnMatch = html.match(/<button\s+[^>]*class="([^"]*)"[^>]*>(?:(?!<button)[\s\S])*?Open Camera Viewfinder[\s\S]*?<\/button>/);
      const uploadBtnMatch = html.match(/<button\s+[^>]*class="([^"]*)"[^>]*>(?:(?!<button)[\s\S])*?Upload from Gallery[\s\S]*?<\/button>/);
      expect(cameraBtnMatch).not.toBeNull();
      expect(uploadBtnMatch).not.toBeNull();

      for (const classes of [cameraBtnMatch![1], uploadBtnMatch![1]]) {
        expect(classes).toContain("h-auto");
        expect(classes).toContain("min-h-[124px]");
        expect(classes).toContain("py-4");
        expect(classes).toContain("whitespace-normal");
        expect(classes).toContain("text-center");
        expect(classes).not.toMatch(/\bh-12\b/);
        expect(classes).not.toContain("whitespace-nowrap");
      }

      const demoTriggerMatch = html.match(/<button[^>]*data-testid="quick-demo-specimen-trigger"[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/);
      expect(demoTriggerMatch).not.toBeNull();
      expect(demoTriggerMatch![1]).toContain("flex-wrap");
      expect(demoTriggerMatch![1]).toContain("sm:flex-nowrap");
      expect(demoTriggerMatch![1]).toContain("gap-2");
      expect(demoTriggerMatch![1]).toContain("text-left");
      expect(demoTriggerMatch![2]).toMatch(/<span[^>]*class="[^"]*whitespace-nowrap[^"]*shrink-0[^"]*"[^>]*>\s*One-Click Test/);
    });

    it("gates cameraInputRef behind selectedCrop and shows subtle pending camera hint when autoTriggerCamera is true", () => {
      const pendingHtml = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop={null}
          imagePreview={null}
          loading={false}
          autoTriggerCamera={true}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );
      expect(pendingHtml).toContain("camera-pending-hint");
      expect(pendingHtml).not.toContain('capture="environment"');

      const armedHtml = renderWithLanguage(
        <ViewfinderConsole
          selectedCrop="tomato"
          imagePreview={null}
          loading={false}
          autoTriggerCamera={true}
          onImageCaptured={() => {}}
          onClearImage={() => {}}
          onDiagnose={() => {}}
        />
      );
      expect(armedHtml).not.toContain("camera-pending-hint");
      expect(armedHtml).toContain('capture="environment"');
    });

    it("launches startCamera() and invokes onCameraTriggered once when selectedCrop becomes non-null", async () => {
      class MiniDomNode {
        childNodes: MiniDomNode[] = [];
        parentNode: MiniDomNode | null = null;
        attributes: Record<string, string> = {};
        listeners: Record<string, Array<(e: any) => void>> = {};
        style: Record<string, string> = {};
        textContentValue = "";
        srcObject: any = null;
        disabled = false;
        type = "";
        constructor(public nodeType: number, public nodeName: string) {}
        get tagName() { return this.nodeName; }
        get firstChild(): MiniDomNode | null { return this.childNodes[0] || null; }
        get nextSibling(): MiniDomNode | null {
          if (!this.parentNode) return null;
          const idx = this.parentNode.childNodes.indexOf(this);
          return idx >= 0 ? this.parentNode.childNodes[idx + 1] || null : null;
        }
        get ownerDocument() { return (globalThis as any).document; }
        set textContent(v: string) { this.textContentValue = v ?? ""; this.childNodes = []; }
        get textContent(): string { return this.nodeType === 3 ? this.textContentValue : this.childNodes.map((c) => c.textContent).join(""); }
        set nodeValue(v: string) { this.textContentValue = v ?? ""; }
        get nodeValue() { return this.textContentValue; }
        appendChild(c: MiniDomNode) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
        insertBefore(c: MiniDomNode, ref: MiniDomNode | null) {
          if (!ref) return this.appendChild(c);
          if (c.parentNode) c.parentNode.removeChild(c);
          c.parentNode = this;
          const i = this.childNodes.indexOf(ref);
          this.childNodes.splice(i === -1 ? this.childNodes.length : i, 0, c);
          return c;
        }
        removeChild(c: MiniDomNode) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
        setAttribute(k: string, v: string) { this.attributes[k] = String(v); if (k === "disabled") this.disabled = true; if (k === "type") this.type = String(v); }
        removeAttribute(k: string) { delete this.attributes[k]; if (k === "disabled") this.disabled = false; }
        getAttribute(k: string) { return this.attributes[k] ?? null; }
        addEventListener(t: string, fn: any) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
        removeEventListener(t: string, fn: any) { this.listeners[t] = (this.listeners[t] || []).filter((f) => f !== fn); }
        dispatchEvent(ev: any) { for (const fn of this.listeners[ev?.type] || []) fn(ev); return true; }
      }

      const prevWindow = (globalThis as any).window;
      const prevDoc = (globalThis as any).document;
      const prevNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
      const prevLocalStorage = (globalThis as any).localStorage;
      const prevAct = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;

      const body = new MiniDomNode(1, "BODY");
      const doc: any = {
        nodeType: 9,
        body,
        documentElement: body,
        activeElement: body,
        defaultView: null,
        createElement: (tag: string) => new MiniDomNode(1, tag.toUpperCase()),
        createElementNS: (_ns: string, tag: string) => new MiniDomNode(1, tag.toUpperCase()),
        createTextNode: (t: string) => { const n = new MiniDomNode(3, "#text"); n.textContentValue = t; return n; },
        createComment: (t: string) => { const n = new MiniDomNode(8, "#comment"); n.textContentValue = t; return n; },
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
      const stopTrack = vi.fn();
      const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] });
      const win: any = {
        document: doc,
        navigator: { mediaDevices: { getUserMedia } },
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        Node: MiniDomNode,
        Element: MiniDomNode,
        HTMLElement: MiniDomNode,
        HTMLInputElement: MiniDomNode,
        HTMLTextAreaElement: MiniDomNode,
        SVGElement: MiniDomNode,
        HTMLIFrameElement: class {},
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
      doc.defaultView = win;

      Object.assign(globalThis, {
        IS_REACT_ACT_ENVIRONMENT: true,
        window: win,
        document: doc,
        localStorage: win.localStorage,
        Node: MiniDomNode,
        Element: MiniDomNode,
        HTMLElement: MiniDomNode,
        HTMLInputElement: MiniDomNode,
        HTMLTextAreaElement: MiniDomNode,
        SVGElement: MiniDomNode,
        HTMLIFrameElement: win.HTMLIFrameElement,
      });
      Object.defineProperty(globalThis, "navigator", { value: win.navigator, configurable: true, writable: true });

      const container = doc.createElement("div");
      body.appendChild(container);
      const root = createRoot(container);
      const onCameraTriggered = vi.fn();

      try {
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <ViewfinderConsole
                selectedCrop={null}
                imagePreview={null}
                loading={false}
                autoTriggerCamera={true}
                onCameraTriggered={onCameraTriggered}
                onImageCaptured={() => {}}
                onClearImage={() => {}}
                onDiagnose={() => {}}
              />
            </LanguageProvider>
          );
        });
        await act(async () => {
          await new Promise((r) => setTimeout(r, 250));
        });

        expect(getUserMedia).not.toHaveBeenCalled();
        expect(onCameraTriggered).not.toHaveBeenCalled();

        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <ViewfinderConsole
                selectedCrop="tomato"
                imagePreview={null}
                loading={false}
                autoTriggerCamera={true}
                onCameraTriggered={onCameraTriggered}
                onImageCaptured={() => {}}
                onClearImage={() => {}}
                onDiagnose={() => {}}
              />
            </LanguageProvider>
          );
        });
        await act(async () => {
          await new Promise((r) => setTimeout(r, 250));
        });

        expect(getUserMedia).toHaveBeenCalledTimes(1);
        expect(onCameraTriggered).toHaveBeenCalledTimes(1);

        await act(async () => {
          root.unmount();
        });
      } finally {
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = prevAct;
        (globalThis as any).window = prevWindow;
        (globalThis as any).document = prevDoc;
        (globalThis as any).localStorage = prevLocalStorage;
        if (prevNav) Object.defineProperty(globalThis, "navigator", prevNav);
      }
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

    it("resetScan() clears selectedCrop, autoTriggerCamera, and staged/selected sessionStorage keys", () => {
      const start = scanPageSrc.indexOf("const resetScan =");
      const end = scanPageSrc.indexOf("const handleSwitchAndDiagnose =", start);
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);

      const resetBody = scanPageSrc.slice(start, end);
      expect(resetBody).toContain("setSelectedCrop(null)");
      expect(resetBody).toContain("setAutoTriggerCamera(false)");
      expect(resetBody).toContain('sessionStorage.removeItem("croplens_demo_session")');
      expect(resetBody).toContain('sessionStorage.removeItem("croplens_staged_image")');
      expect(resetBody).toContain('sessionStorage.removeItem("croplens_selected_crop")');
    });

    it("preserves pending ?trigger=camera intent across Step 1 crop selection and clears it once triggered/captured/demoed", () => {
      expect(scanPageSrc).toContain('onCameraTriggered={() => setAutoTriggerCamera(false)}');

      const fallbackStart = scanPageSrc.indexOf("const handleLoadDemoFallback =");
      const fallbackEnd = scanPageSrc.indexOf("const resetScan =", fallbackStart);
      expect(fallbackStart).toBeGreaterThan(-1);
      expect(fallbackEnd).toBeGreaterThan(fallbackStart);
      const fallbackBody = scanPageSrc.slice(fallbackStart, fallbackEnd);
      expect(fallbackBody).toContain("setAutoTriggerCamera(false)");
      expect(fallbackBody).not.toContain("fetch(");

      const onCapturedStart = scanPageSrc.indexOf("onImageCaptured={(file, preview) => {");
      const onCapturedEnd = scanPageSrc.indexOf("onClearImage=", onCapturedStart);
      expect(onCapturedStart).toBeGreaterThan(-1);
      expect(onCapturedEnd).toBeGreaterThan(onCapturedStart);
      expect(scanPageSrc.slice(onCapturedStart, onCapturedEnd)).toContain("setAutoTriggerCamera(false)");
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

  describe("5. Mobile Ergonomics & Semantic Accessibility Contracts", () => {
    it("DiagnosticLanguageToggle enforces >=44px mobile touch targets even when size='sm'", () => {
      for (const size of ["sm", "default"] as const) {
        const html = renderWithLanguage(<DiagnosticLanguageToggle size={size} />);
        expect(html).toContain('role="group"');
        expect(html).toContain('data-testid="diagnostic-language-toggle"');

        const enMatch = html.match(/<button[^>]*data-testid="toggle-diagnostic-en"[^>]*class="([^"]*)"[^>]*>/);
        const filMatch = html.match(/<button[^>]*data-testid="toggle-diagnostic-fil"[^>]*class="([^"]*)"[^>]*>/);
        expect(enMatch).not.toBeNull();
        expect(filMatch).not.toBeNull();

        for (const classes of [enMatch![1], filMatch![1]]) {
          expect(classes).toContain("min-h-[44px]");
          expect(classes).toContain("min-w-[44px]");
          expect(classes).toContain("sm:min-h-[48px]");
          expect(classes).toContain("px-3");
          expect(classes).toContain("text-xs");
          expect(classes).toContain("field-touch-target");
        }
      }
    });

    it("HomePage prevents 390px horizontal overflow via overflow-x-hidden and min-w-0 hero grid columns", () => {
      const html = renderWithLanguage(<HomePage />);
      expect(html).toMatch(/<div[^>]*class="[^"]*overflow-x-hidden[^"]*"/);
      const minW0Matches = html.match(/col-span-1 lg:col-span-(?:5|7)[^"]*min-w-0/g) ?? [];
      expect(minW0Matches.length).toBe(3);
    });

    it("HeroIntakeConsole does not nest <button> inside [role='button']", () => {
      const html = renderWithLanguage(<HeroIntakeConsole />);
      expect(html).not.toMatch(/role="button"[\s\S]*?<button\b/);
      expect(html).not.toContain('role="button"');
      expect(html).toContain('<button type="button"');
    });

    it("ClassesCatalogClient does not render a nested <main> landmark", () => {
      const html = renderWithLanguage(<ClassesCatalogClient classes={getAllDiagnosticClasses()} />);
      expect(html).not.toMatch(/<main[\s>]/i);
      expect(html).not.toMatch(/<\/main>/i);
      expect(html).toContain('<section aria-label="Diagnostic Class Catalog Grid"');
    });
  });
});
