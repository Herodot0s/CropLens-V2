import fs from "node:fs";
import path from "node:path";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { LanguageProvider } from "@/components/language-provider";

const { mockSegmentIndicator } = vi.hoisted(() => ({
  mockSegmentIndicator: vi.fn(() => null),
}));

(globalThis as any).React = React;

// Only mock external browser/network/auth dependencies — keep ScanPage,
// CropSelectorCard, ViewfinderConsole, and OodWarningDialog real.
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

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

vi.mock("@/components/ui/segment-group", async () => {
  const React = await vi.importActual<typeof import("react")>("react");
  const Ctx = React.createContext<{
    value: string;
    onValueChange?: (details: { value: string }) => void;
  }>({ value: "", onValueChange: undefined });
  const SegmentGroupRoot = ({ value, onValueChange, children, ...props }: any) => (
    <Ctx.Provider value={{ value, onValueChange }}>
      <div data-testid="mock-segment-group" {...props}>
        {children}
      </div>
    </Ctx.Provider>
  );
  const SegmentGroupItem = ({ value, children, ...props }: any) => {
    const ctx = React.useContext(Ctx);
    return (
      <label
        data-part="item"
        data-value={value}
        data-state={ctx.value === value ? "checked" : "unchecked"}
        onClick={() => ctx.onValueChange?.({ value })}
        {...props}
      >
        {children}
      </label>
    );
  };
  const SegmentGroup = Object.assign(SegmentGroupRoot, {
    Root: SegmentGroupRoot,
    Item: SegmentGroupItem,
    ItemText: ({ children, ...p }: any) => <span {...p}>{children}</span>,
    ItemControl: () => null,
    Indicator: mockSegmentIndicator,
    Label: ({ children, ...p }: any) => <span {...p}>{children}</span>,
  });
  return { SegmentGroup };
});

vi.mock("@/components/ui/dialog", () => ({
  DialogRoot: ({ open, children }: any) => (open ? <div>{children}</div> : null),
  DialogBackdrop: () => null,
  DialogPositioner: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  DialogTitle: ({ children, ...p }: any) => <h2 {...p}>{children}</h2>,
  DialogDescription: ({ children, ...p }: any) => <p {...p}>{children}</p>,
  DialogCloseTrigger: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  Portal: ({ children }: any) => <>{children}</>,
}));

function installMinimalDom() {
  class MiniNode {
    childNodes: MiniNode[] = [];
    parentNode: MiniNode | null = null;
    nodeType: number;
    nodeName: string;
    textContentValue = "";
    style: Record<string, string> = {};
    attributes: Record<string, string> = {};
    listeners: Record<string, Array<(ev: any) => void>> = {};
    dataset: Record<string, string> = {};
    className = "";
    type = "";
    name = "";
    value = "";
    disabled = false;
    width = 0;
    height = 0;
    files: any = null;
    onclick: any = null;

    constructor(nodeType: number, nodeName: string) {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
    }

    get tagName() {
      return this.nodeName;
    }
    get textContent(): string {
      if (this.nodeType === 3) return this.textContentValue;
      return this.childNodes.map((c) => c.textContent).join("");
    }
    set textContent(v: string) {
      const str = v == null ? "" : String(v);
      this.textContentValue = str;
      if (this.nodeType === 1) {
        this.childNodes = [];
        if (str !== "") {
          const tn = new MiniNode(3, "#text");
          tn.textContentValue = str;
          tn.parentNode = this;
          this.childNodes.push(tn);
        }
      }
    }
    get nodeValue() {
      return this.textContentValue;
    }
    set nodeValue(v: string) {
      this.textContentValue = v ?? "";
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
      if (k === "disabled") this.disabled = true;
      if (k === "type") this.type = String(v);
    }
    removeAttribute(k: string) {
      delete this.attributes[k];
      if (k === "disabled") this.disabled = false;
    }
    getAttribute(k: string) {
      return this.attributes[k] ?? null;
    }
    addEventListener(type: string, fn: any) {
      this.listeners[type] = this.listeners[type] || [];
      this.listeners[type].push(fn);
    }
    removeEventListener(type: string, fn: any) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
    }
    dispatchEvent(ev: any) {
      const eventObj = ev || { type: "unknown" };
      eventObj.target = eventObj.target || this;
      eventObj.currentTarget = this;
      eventObj.preventDefault = eventObj.preventDefault || (() => {});
      eventObj.stopPropagation = eventObj.stopPropagation || (() => {});
      for (const fn of this.listeners[eventObj.type] || []) {
        fn(eventObj);
      }
      if (this.parentNode && eventObj.bubbles !== false) {
        this.parentNode.dispatchEvent(eventObj);
      }
      return true;
    }
    click() {
      this.dispatchEvent({ type: "click", bubbles: true });
    }
    getContext() {
      return { drawImage: vi.fn() };
    }
    toBlob(cb: (b: Blob) => void) {
      cb(new Blob(["compressed"], { type: "image/jpeg" }));
    }
    getBoundingClientRect() {
      return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 };
    }
    querySelectorAll(pred: (n: MiniNode) => boolean): MiniNode[] {
      const out: MiniNode[] = [];
      for (const c of this.childNodes) {
        if (pred(c)) out.push(c);
        out.push(...c.querySelectorAll(pred));
      }
      return out;
    }
  }

  class MiniElement extends MiniNode {}
  class MiniHTMLElement extends MiniElement {}
  class MiniHTMLInputElement extends MiniHTMLElement {}
  class MiniHTMLTextAreaElement extends MiniHTMLElement {}

  const body = new MiniHTMLElement(1, "BODY");
  const docEl = new MiniHTMLElement(1, "HTML");
  docEl.appendChild(body);

  const doc: any = {
    nodeType: 9,
    documentElement: docEl,
    body,
    activeElement: body,
    defaultView: null,
    createElement(tag: string) {
      const upper = tag.toUpperCase();
      if (upper === "INPUT") return new MiniHTMLInputElement(1, upper);
      if (upper === "TEXTAREA") return new MiniHTMLTextAreaElement(1, upper);
      return new MiniHTMLElement(1, upper);
    },
    createElementNS(_ns: string, tag: string) {
      return new MiniElement(1, tag.toUpperCase());
    },
    createTextNode(text: string) {
      const n = new MiniNode(3, "#text");
      n.textContentValue = text;
      return n;
    },
    createComment(text: string) {
      const n = new MiniNode(8, "#comment");
      n.textContentValue = text;
      return n;
    },
    getElementById: () => null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const win: any = {
    document: doc,
    location: { search: "", href: "http://localhost:3000/scan" },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    getComputedStyle: () => ({}),
    navigator: { onLine: true },
    Node: MiniNode,
    Element: MiniElement,
    HTMLElement: MiniHTMLElement,
    HTMLInputElement: MiniHTMLInputElement,
    HTMLTextAreaElement: MiniHTMLTextAreaElement,
    SVGElement: MiniElement,
    HTMLIFrameElement: class {},
    sessionStorage: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    },
    localStorage: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    },
    URL: {
      createObjectURL: vi.fn(() => "blob:mock-preview"),
      revokeObjectURL: vi.fn(),
    },
  };
  doc.defaultView = win;

  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).window = win;
  (globalThis as any).document = doc;
  Object.defineProperty(globalThis, "navigator", {
    value: win.navigator,
    configurable: true,
    writable: true,
  });
  (globalThis as any).sessionStorage = win.sessionStorage;
  (globalThis as any).localStorage = win.localStorage;
  (globalThis as any).Node = MiniNode;
  (globalThis as any).Element = MiniElement;
  (globalThis as any).HTMLElement = MiniHTMLElement;
  (globalThis as any).HTMLInputElement = MiniHTMLInputElement;
  (globalThis as any).HTMLTextAreaElement = MiniHTMLTextAreaElement;
  (globalThis as any).SVGElement = MiniElement;
  (globalThis as any).HTMLIFrameElement = class {};
  (globalThis as any).URL.createObjectURL = win.URL.createObjectURL;

  (globalThis as any).FileReader = class {
    onload: ((e: any) => void) | null = null;
    readAsDataURL() {
      this.onload?.({ target: { result: "data:image/jpeg;base64,abc" } });
    }
  };

  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag: string) => {
    const el = origCreate(tag);
    if (tag.toLowerCase() === "img") {
      Object.defineProperty(el, "src", {
        set(_v: string) {
          el.width = 512;
          el.height = 512;
          setTimeout(() => el.onload?.(), 0);
        },
        get() {
          return "data:image/jpeg;base64,abc";
        },
      });
    }
    return el;
  };

  return { doc, body };
}

describe("ScanPage crop submission regression across Tomato, Eggplant, and Okra", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it.each(["tomato", "eggplant", "okra"] as const)(
    "submits selected crop '%s' (never '[object Object]') when clicking Diagnose Leaf",
    async (crop) => {
      const { body } = installMinimalDom();
      const container = (globalThis as any).document.createElement("div");
      body.appendChild(container);

      const submittedCrops: Array<FormDataEntryValue | null> = [];
      globalThis.fetch = vi.fn(async (url: any, init?: RequestInit) => {
        if (String(url) === "/api/health") {
          return new Response(
            JSON.stringify({ ok: true, status: "online", model_ready: true }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        const fd = init?.body as FormData;
        submittedCrops.push(fd?.get("crop") ?? null);
        return new Response(
          JSON.stringify({
            crop: crop.charAt(0).toUpperCase() + crop.slice(1),
            condition: "Healthy",
            vernacular_name: "Malusog",
            confidence: 0.94,
            is_ood: false,
            crop_mismatch: false,
            detected_crop: null,
            remediation: { cultural: "Keep clean", organic: "Neem", chemical: "None" },
            verifier_used: false,
            verification_status: "local_resolved",
            advisory_source: "standard",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }) as any;

      const { default: ScanPage } = await import("@/app/scan/page");
      const root = createRoot(container);

      await act(async () => {
        root.render(
          <LanguageProvider initialLanguage="en">
            <ScanPage />
          </LanguageProvider>
        );
      });

      // 1. Select crop in Step 1
      const cropBtn = container.querySelectorAll(
        (n: any) => n.attributes?.["data-value"] === crop
      )[0];
      expect(cropBtn).toBeDefined();
      await act(async () => {
        cropBtn.click();
      });

      // 2. Upload leaf image via Step 2 file input
      const fileInput = container.querySelectorAll(
        (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
      )[0];
      expect(fileInput).toBeDefined();
      const fakeFile = new File(["leaf-bytes"], `${crop}.jpg`, { type: "image/jpeg" });
      await act(async () => {
        fileInput.files = [fakeFile];
        fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
      });

      // 3. Click "Diagnose Leaf" button
      const diagnoseBtn = container.querySelectorAll(
        (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
      )[0];
      expect(
        diagnoseBtn,
        `diagnoseBtn missing; text=${container.textContent.slice(0, 300)} | containerListeners=${Object.keys(container.listeners)} | inputListeners=${Object.keys(fileInput.listeners)} | inputType=${fileInput.type}`
      ).toBeDefined();
      await act(async () => {
        diagnoseBtn.click();
        await new Promise((r) => setTimeout(r, 30));
      });

      expect(submittedCrops.length).toBe(1);
      expect(submittedCrops[0]).toBe(crop);
      expect(submittedCrops[0]).not.toBe("[object Object]");

      await act(async () => {
        root.unmount();
      });
    },
    15_000
  );

  it("submits selected crop (not '[object Object]') when clicking Retry Diagnosis after an error", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const submittedCrops: Array<FormDataEntryValue | null> = [];
    let attempt = 0;
    globalThis.fetch = vi.fn(async (url: any, init?: RequestInit) => {
      if (String(url) === "/api/health") {
        return new Response(
          JSON.stringify({ ok: true, status: "online", model_ready: true }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      attempt++;
      const fd = init?.body as FormData;
      submittedCrops.push(fd?.get("crop") ?? null);
      if (attempt === 1) {
        return new Response(JSON.stringify({ error: "Transient error" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({
          crop: "Okra",
          condition: "Healthy",
          vernacular_name: "Malusog",
          confidence: 0.94,
          is_ood: false,
          crop_mismatch: false,
          detected_crop: null,
          remediation: { cultural: "Keep clean", organic: "Neem", chemical: "None" },
          verifier_used: false,
          verification_status: "local_resolved",
          advisory_source: "standard",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
    });

    const okraBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "okra"
    )[0];
    await act(async () => {
      okraBtn.click();
    });

    const fileInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    const fakeFile = new File(["leaf-bytes"], "okra.jpg", { type: "image/jpeg" });
    await act(async () => {
      fileInput.files = [fakeFile];
      fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
    });

    const diagnoseBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
    )[0];
    await act(async () => {
      diagnoseBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    const retryBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Retry Diagnosis")
    )[0];
    expect(retryBtn).toBeDefined();
    await act(async () => {
      retryBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(submittedCrops).toEqual(["okra", "okra"]);

    await act(async () => {
      root.unmount();
    });
  });

  it("switches crop cleanly and re-submits detected crop when clicking Switch & Diagnose", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const submittedCrops: Array<FormDataEntryValue | null> = [];
    let attempt = 0;
    globalThis.fetch = vi.fn(async (url: any, init?: RequestInit) => {
      if (String(url) === "/api/health") {
        return new Response(
          JSON.stringify({ ok: true, status: "online", model_ready: true }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      attempt++;
      const fd = init?.body as FormData;
      submittedCrops.push(fd?.get("crop") ?? null);
      if (attempt === 1) {
        return new Response(
          JSON.stringify({
            crop: "Eggplant",
            condition: "Crop Mismatch",
            vernacular_name: "Hindi Tugmang Pananim",
            confidence: 0.95,
            is_ood: true,
            crop_mismatch: true,
            detected_crop: "Tomato",
            remediation: { cultural: "Retake", organic: "Retake", chemical: "Retake" },
            verifier_used: true,
            verification_status: "crop_mismatch",
            advisory_source: "none",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          crop: "Tomato",
          condition: "Bacterial Spot",
          vernacular_name: "Bakteryal na Batik",
          confidence: 0.92,
          is_ood: false,
          crop_mismatch: false,
          detected_crop: null,
          remediation: { cultural: "Prune", organic: "Neem", chemical: "Copper" },
          verifier_used: false,
          verification_status: "local_resolved",
          advisory_source: "standard",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
    });

    const eggplantBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "eggplant"
    )[0];
    await act(async () => {
      eggplantBtn.click();
    });

    const fileInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    const fakeFile = new File(["leaf-bytes"], "tomato.jpg", { type: "image/jpeg" });
    await act(async () => {
      fileInput.files = [fakeFile];
      fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
    });

    const diagnoseBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
    )[0];
    await act(async () => {
      diagnoseBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    const switchBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Switch to Tomato & Diagnose")
    )[0];
    expect(switchBtn).toBeDefined();
    await act(async () => {
      switchBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(submittedCrops).toEqual(["eggplant", "tomato"]);

    await act(async () => {
      root.unmount();
    });
  });

  it.each(["tomato", "eggplant", "okra"] as const)(
    "stages image first with selectedCrop=null, shows staged prompt, and immediately submits '%s' upon tapping crop pill",
    async (crop) => {
      const { body } = installMinimalDom();
      const container = (globalThis as any).document.createElement("div");
      body.appendChild(container);

      const submittedCrops: Array<FormDataEntryValue | null> = [];
      globalThis.fetch = vi.fn(async (url: any, init?: RequestInit) => {
        if (String(url) === "/api/health") {
          return new Response(
            JSON.stringify({ ok: true, status: "online", model_ready: true }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        const fd = init?.body as FormData;
        submittedCrops.push(fd?.get("crop") ?? null);
        return new Response(
          JSON.stringify({
            crop: crop.charAt(0).toUpperCase() + crop.slice(1),
            condition: "Healthy",
            vernacular_name: "Malusog",
            confidence: 0.94,
            is_ood: false,
            crop_mismatch: false,
            detected_crop: null,
            remediation: { cultural: "Keep clean", organic: "Neem", chemical: "None" },
            verifier_used: false,
            verification_status: "local_resolved",
            advisory_source: "standard",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }) as any;

      const { default: ScanPage } = await import("@/app/scan/page");
      const root = createRoot(container);

      await act(async () => {
        root.render(
          <LanguageProvider initialLanguage="en">
            <ScanPage />
          </LanguageProvider>
        );
      });

      // 1. Camera & Gallery buttons are enabled immediately while selectedCrop === null
      const cameraBtn = container.querySelectorAll(
        (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Open Camera Viewfinder")
      )[0];
      const galleryBtn = container.querySelectorAll(
        (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Upload from Gallery")
      )[0];
      expect(cameraBtn).toBeDefined();
      expect(galleryBtn).toBeDefined();
      expect(cameraBtn.disabled).toBe(false);
      expect(galleryBtn.disabled).toBe(false);

      // 2. Stage photo BEFORE selecting a crop
      const fileInput = container.querySelectorAll(
        (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
      )[0];
      expect(fileInput).toBeDefined();
      expect(fileInput.disabled).toBe(false);
      const fakeFile = new File(["leaf-bytes"], `${crop}-first.jpg`, { type: "image/jpeg" });
      await act(async () => {
        fileInput.files = [fakeFile];
        fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
      });

      // Staged preview + prompt are shown; Diagnose Leaf remains disabled until crop is tapped
      const stagedPrompt = container.querySelectorAll(
        (n: any) => n.attributes?.["data-testid"] === "staged-crop-required-prompt"
      )[0];
      expect(stagedPrompt).toBeDefined();
      const diagnoseBtn = container.querySelectorAll(
        (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
      )[0];
      expect(diagnoseBtn).toBeDefined();
      expect(diagnoseBtn.disabled).toBe(true);
      expect(submittedCrops).toEqual([]);

      // 3. Tapping crop pill immediately runs executeDiagnosis(crop)
      const cropBtn = container.querySelectorAll(
        (n: any) => n.attributes?.["data-value"] === crop
      )[0];
      expect(cropBtn).toBeDefined();
      await act(async () => {
        cropBtn.click();
        await new Promise((r) => setTimeout(r, 30));
      });

      expect(submittedCrops).toEqual([crop]);

      await act(async () => {
        root.unmount();
      });
    },
    15_000
  );

  it("proactively displays backend-offline-notice when GET /api/health reports offline", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    globalThis.fetch = vi.fn(async (url: any) => {
      if (String(url) === "/api/health") {
        return new Response(
          JSON.stringify({ ok: false, status: "offline", model_ready: false }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    const offlineNotice = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "backend-offline-notice"
    )[0];
    expect(offlineNotice).toBeDefined();
    expect(offlineNotice.textContent).toContain("Leaf Analyzer Server is Offline");
    expect(offlineNotice.textContent).toContain("Test with Demo Leaf Instead");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders /scan pre-scan intake (header, CropSelectorCard, ViewfinderConsole offline notice) strictly in English when initialLanguage='fil'", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    globalThis.fetch = vi.fn(async (url: any) => {
      if (String(url) === "/api/health") {
        return new Response(
          JSON.stringify({ ok: false, status: "offline", model_ready: false }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="fil">
          <ScanPage />
        </LanguageProvider>
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    const text = container.textContent || "";
    expect(text).toContain("Scan a Leaf");
    expect(text).toContain("Select Crop");
    expect(text).toContain("Tomato");
    expect(text).toContain("Eggplant");
    expect(text).toContain("Okra");
    expect(text).toContain("Open Camera Viewfinder");
    expect(text).toContain("Leaf Analyzer Server is Offline");

    expect(text).not.toContain("Kamatis");
    expect(text).not.toContain("Talong");
    expect(text).not.toContain("Piliin ang Pananim");
    expect(text).not.toContain("Offline Ngayon");

    await act(async () => {
      root.unmount();
    });
  });
});

describe("CropSelectorCard styling isolation and SegmentGroup indicator regression", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scopes /history SegmentGroup indicator CSS to .history-segment-group so it never leaks to /scan", () => {
    const historyCssPath = path.resolve(__dirname, "../app/history/_components/history.css");
    const historyPagePath = path.resolve(__dirname, "../app/history/page.tsx");
    const historyCss = fs.readFileSync(historyCssPath, "utf-8");
    const historyPageSrc = fs.readFileSync(historyPagePath, "utf-8");

    const segmentRuleLines = historyCss
      .split(/\r?\n/)
      .filter(
        (line) =>
          line.includes('[data-scope="segment-group"]') || line.includes('[data-part="indicator"]')
      );

    expect(segmentRuleLines.length).toBeGreaterThan(0);
    for (const line of segmentRuleLines) {
      expect(line.trim().startsWith(".history-segment-group")).toBe(true);
    }

    expect(historyCss).not.toMatch(/^\s*\[data-scope="segment-group"\]/m);
    expect(historyPageSrc).toMatch(/<SegmentGroup[\s\S]*?className="[^"]*history-segment-group/);
  });

  it("renders Eggplant selected state without SegmentGroup.Indicator and preserves #2a2e2a + white contrast classes", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const { CropSelectorCard } = await import("@/app/scan/_components/CropSelectorCard");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <CropSelectorCard selectedCrop="eggplant" onCropChange={vi.fn()} />
        </LanguageProvider>
      );
    });

    expect(mockSegmentIndicator).not.toHaveBeenCalled();

    const eggplantItem = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "eggplant"
    )[0];
    expect(eggplantItem).toBeDefined();
    expect(eggplantItem.attributes?.["data-state"]).toBe("checked");

    const itemClasses = eggplantItem.className || eggplantItem.attributes?.class || "";
    expect(itemClasses).toContain("data-[state=checked]:bg-[#2a2e2a]");
    expect(itemClasses).toContain("data-[state=checked]:text-white");

    await act(async () => {
      root.unmount();
    });
  });

  it("pre-populates selectedCrop from sessionStorage('croplens_selected_crop') when ?crop= is absent, while keeping ?crop= precedence and rejecting 'auto'", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    globalThis.fetch = vi.fn(async (url: any) => {
      if (String(url) === "/api/health") {
        return new Response(
          JSON.stringify({ ok: true, status: "online", model_ready: true }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");

    // 1. No ?crop= query param, sessionStorage has "eggplant" -> pre-selects eggplant
    (globalThis as any).window.location.search = "";
    vi.mocked((globalThis as any).sessionStorage.getItem).mockImplementation((key: string) =>
      key === "croplens_selected_crop" ? "eggplant" : null
    );

    const root1 = createRoot(container);
    await act(async () => {
      root1.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    const eggplantFromStorage = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "eggplant"
    )[0];
    expect(eggplantFromStorage?.attributes?.["data-state"]).toBe("checked");

    await act(async () => {
      root1.unmount();
    });

    // 2. ?crop=okra takes precedence over sessionStorage("eggplant")
    (globalThis as any).window.location.search = "?crop=okra";
    const root2 = createRoot(container);
    await act(async () => {
      root2.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    const okraFromQuery = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "okra"
    )[0];
    const eggplantOverridden = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "eggplant"
    )[0];
    expect(okraFromQuery?.attributes?.["data-state"]).toBe("checked");
    expect(eggplantOverridden?.attributes?.["data-state"]).toBe("unchecked");

    await act(async () => {
      root2.unmount();
    });

    // 3. Invalid / "auto" value in sessionStorage leaves selectedCrop unselected
    (globalThis as any).window.location.search = "";
    vi.mocked((globalThis as any).sessionStorage.getItem).mockImplementation((key: string) =>
      key === "croplens_selected_crop" ? "auto" : null
    );

    const root3 = createRoot(container);
    await act(async () => {
      root3.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage />
        </LanguageProvider>
      );
      await new Promise((r) => setTimeout(r, 30));
    });

    for (const crop of ["tomato", "eggplant", "okra"]) {
      const item = container.querySelectorAll(
        (n: any) => n.attributes?.["data-value"] === crop
      )[0];
      expect(item?.attributes?.["data-state"]).toBe("unchecked");
    }

    await act(async () => {
      root3.unmount();
    });
  });
});

describe("ScanPage async advisory handoff, abort/race guard, and fail-open", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("triggers async POST /api/scan/[id]/advisory for borderline pending scans and aborts stale requests on resetScan", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const { supabase } = await import("@/lib/supabase");
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "test-token", user: { id: "user-1" } } },
    } as any);

    let capturedAdvisorySignal: AbortSignal | null | undefined;
    let resolveAdvisory: ((res: Response) => void) | null = null;
    const advisoryCalls: string[] = [];

    globalThis.fetch = vi.fn((url: any, init?: RequestInit) => {
      const urlStr = String(url);
      if (urlStr === "/api/health") {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, status: "online", model_ready: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        );
      }
      if (urlStr === "/api/scan") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              scan_id: "scan-borderline-1",
              crop: "Tomato",
              condition: "Septoria Leaf Spot",
              vernacular_name: "Septoria Leaf Spot sa Kamatis",
              confidence: 0.91,
              is_ood: false,
              crop_mismatch: false,
              detected_crop: null,
              remediation: { cultural: "Prune", organic: "Neem", chemical: "Follow label" },
              verifier_used: true,
              verification_status: "cloud_verified",
              advisory_source: "pending",
              specimen_advisory: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      if (urlStr === "/api/scan/scan-borderline-1/advisory") {
        advisoryCalls.push(urlStr);
        capturedAdvisorySignal = init?.signal;
        return new Promise<Response>((resolve) => {
          resolveAdvisory = resolve;
        });
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage initialIsAuthenticated={true} />
        </LanguageProvider>
      );
    });

    const tomatoBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "tomato"
    )[0];
    await act(async () => {
      tomatoBtn.click();
    });

    const fileInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    await act(async () => {
      fileInput.files = [new File(["leaf"], "leaf.jpg", { type: "image/jpeg" })];
      fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
    });

    const diagnoseBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
    )[0];
    await act(async () => {
      diagnoseBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(advisoryCalls).toEqual(["/api/scan/scan-borderline-1/advisory"]);
    expect(capturedAdvisorySignal).toBeDefined();
    expect(capturedAdvisorySignal?.aborted).toBe(false);

    // Loading skeleton is active while pending
    const skeleton = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "advisory-loading-skeleton"
    )[0];
    expect(skeleton).toBeDefined();

    // Click "Scan Another Leaf" (resetScan) before advisory resolves -> aborts in-flight advisory
    const resetBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "scan-another-leaf-btn"
    )[0];
    expect(resetBtn).toBeDefined();
    await act(async () => {
      resetBtn.click();
    });

    expect(capturedAdvisorySignal?.aborted).toBe(true);

    // Late-resolving response must be ignored cleanly
    await act(async () => {
      resolveAdvisory?.(
        new Response(
          JSON.stringify({
            scan_id: "scan-borderline-1",
            advisory_source: "specimen",
            specimen_advisory: { foliar_severity_pct: 20 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    // Remains on intake view, never hijacked back into results
    const intakeHeading = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Open Camera Viewfinder")
    )[0];
    expect(intakeHeading).toBeDefined();

    await act(async () => {
      root.unmount();
    });
  });

  it("fails open to standard advisory when async /api/scan/[id]/advisory errors or times out", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const { supabase } = await import("@/lib/supabase");
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "test-token", user: { id: "user-1" } } },
    } as any);

    globalThis.fetch = vi.fn((url: any) => {
      const urlStr = String(url);
      if (urlStr === "/api/health") {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, status: "online", model_ready: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        );
      }
      if (urlStr === "/api/scan") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              scan_id: "scan-timeout-1",
              crop: "Tomato",
              condition: "Bacterial Spot",
              vernacular_name: "Bacterial Spot sa Kamatis",
              confidence: 0.89,
              is_ood: false,
              crop_mismatch: false,
              detected_crop: null,
              remediation: { cultural: "Prune", organic: "Neem", chemical: "Follow label" },
              verifier_used: true,
              verification_status: "cloud_verified",
              advisory_source: "pending",
              specimen_advisory: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      if (urlStr === "/api/scan/scan-timeout-1/advisory") {
        const timeoutErr = new Error("The operation was aborted due to timeout");
        timeoutErr.name = "TimeoutError";
        return Promise.reject(timeoutErr);
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage initialIsAuthenticated={true} />
        </LanguageProvider>
      );
    });

    const tomatoBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "tomato"
    )[0];
    await act(async () => {
      tomatoBtn.click();
    });

    const fileInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    await act(async () => {
      fileInput.files = [new File(["leaf"], "leaf.jpg", { type: "image/jpeg" })];
      fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
    });

    const diagnoseBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
    )[0];
    await act(async () => {
      diagnoseBtn.click();
      await new Promise((r) => setTimeout(r, 40));
    });

    // Loading skeleton is gone and standard advisory sections rendered
    const skeletons = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "advisory-loading-skeleton"
    );
    expect(skeletons).toHaveLength(0);
    expect(container.textContent).toContain("Standard advisory");

    await act(async () => {
      root.unmount();
    });
  });

  it("ignores stale advisory response when a rapid re-scan is triggered via handleCropChange", async () => {
    const { body } = installMinimalDom();
    const container = (globalThis as any).document.createElement("div");
    body.appendChild(container);

    const { supabase } = await import("@/lib/supabase");
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "test-token", user: { id: "user-1" } } },
    } as any);

    let scanAttempt = 0;
    let signal1: AbortSignal | null | undefined;
    let resolveAdv1: ((res: Response) => void) | null = null;
    const advUrls: string[] = [];

    globalThis.fetch = vi.fn((url: any, init?: RequestInit) => {
      const urlStr = String(url);
      if (urlStr === "/api/health") {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, status: "online", model_ready: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        );
      }
      if (urlStr === "/api/scan") {
        scanAttempt++;
        if (scanAttempt === 1) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                scan_id: "scan-1",
                crop: "Eggplant",
                condition: "Crop Mismatch",
                vernacular_name: "Hindi Tugma",
                confidence: 0.9,
                is_ood: true,
                crop_mismatch: true,
                detected_crop: "Tomato",
                remediation: { cultural: "Retake", organic: "Retake", chemical: "Retake" },
                verifier_used: true,
                verification_status: "crop_mismatch",
                advisory_source: "none",
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              scan_id: scanAttempt === 2 ? "scan-2" : "scan-3",
              crop: "Tomato",
              condition: "Bacterial Spot",
              vernacular_name: "Bacterial Spot sa Kamatis",
              confidence: 0.91,
              is_ood: false,
              crop_mismatch: false,
              detected_crop: null,
              remediation: { cultural: "Prune", organic: "Neem", chemical: "Follow label" },
              verifier_used: true,
              verification_status: "cloud_verified",
              advisory_source: "pending",
              specimen_advisory: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      advUrls.push(urlStr);
      if (urlStr === "/api/scan/scan-2/advisory") {
        signal1 = init?.signal;
        return new Promise<Response>((resolve) => {
          resolveAdv1 = resolve;
        });
      }
      if (urlStr === "/api/scan/scan-3/advisory") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              scan_id: "scan-3",
              advisory_source: "specimen",
              specimen_advisory: {
                foliar_severity_pct: 33,
                disease_stage: "mid",
                prioritised_tier: "organic",
                en: {
                  clinical_description: "Scan 3 fresh advisory",
                  symptom_profile: {
                    spot_diameter: "2mm",
                    chlorotic_halo: "Present",
                    concentric_rings: "Absent",
                    sporulation: "None",
                    leaf_texture: "Firm",
                  },
                  lesion_distribution: "Mid-blade",
                  remediation: { cultural: ["Prune"], organic: ["Neem"], chemical: ["Follow label"] },
                },
                fil: {
                  clinical_description: "Scan 3 Taglish advisory",
                  symptom_profile: {
                    spot_diameter: "2mm",
                    chlorotic_halo: "Meron",
                    concentric_rings: "Wala",
                    sporulation: "Wala",
                    leaf_texture: "Matigas",
                  },
                  lesion_distribution: "Gitna ng dahon",
                  remediation: { cultural: ["Putulin"], organic: ["Neem"], chemical: ["Sundin ang label"] },
                },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    }) as any;

    const { default: ScanPage } = await import("@/app/scan/page");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="en">
          <ScanPage initialIsAuthenticated={true} />
        </LanguageProvider>
      );
    });

    const eggplantBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "eggplant"
    )[0];
    await act(async () => {
      eggplantBtn.click();
    });

    const fileInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    await act(async () => {
      fileInput.files = [new File(["leaf"], "leaf.jpg", { type: "image/jpeg" })];
      fileInput.dispatchEvent({ type: "change", target: fileInput, bubbles: true });
    });

    const diagnoseBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Diagnose Leaf")
    )[0];
    await act(async () => {
      diagnoseBtn.click();
      await new Promise((r) => setTimeout(r, 30));
    });

    // Switch to Tomato -> triggers scan-2 (pending advisory)
    const switchBtn1 = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Switch to Tomato & Diagnose")
    )[0];
    await act(async () => {
      switchBtn1.click();
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(advUrls).toEqual(["/api/scan/scan-2/advisory"]);
    expect(signal1?.aborted).toBe(false);

    // Reset, stage a new leaf photo, and run scan-3 immediately via handleCropChange while scan-2 advisory was in flight
    const resetBtn = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "scan-another-leaf-btn"
    )[0];
    await act(async () => {
      resetBtn.click();
    });
    expect(signal1?.aborted).toBe(true);

    const fileInput2 = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.attributes?.type === "file"
    )[0];
    await act(async () => {
      fileInput2.files = [new File(["leaf-2"], "leaf2.jpg", { type: "image/jpeg" })];
      fileInput2.dispatchEvent({ type: "change", target: fileInput2, bubbles: true });
    });

    const tomatoBtn2 = container.querySelectorAll(
      (n: any) => n.attributes?.["data-value"] === "tomato"
    )[0];
    await act(async () => {
      tomatoBtn2.click();
      await new Promise((r) => setTimeout(r, 40));
    });

    // Resolve stale scan-2 advisory AFTER scan-3 completed
    await act(async () => {
      resolveAdv1?.(
        new Response(
          JSON.stringify({
            scan_id: "scan-2",
            advisory_source: "specimen",
            specimen_advisory: {
              foliar_severity_pct: 99,
              disease_stage: "late",
              prioritised_tier: "chemical",
              en: {
                clinical_description: "STALE SCAN 2 SHOULD NEVER RENDER",
                symptom_profile: {
                  spot_diameter: "9mm",
                  chlorotic_halo: "None",
                  concentric_rings: "None",
                  sporulation: "None",
                  leaf_texture: "Dry",
                },
                lesion_distribution: "All",
                remediation: { cultural: ["Stale"], organic: ["Stale"], chemical: ["Stale"] },
              },
              fil: {
                clinical_description: "STALE",
                symptom_profile: {
                  spot_diameter: "9mm",
                  chlorotic_halo: "Wala",
                  concentric_rings: "Wala",
                  sporulation: "Wala",
                  leaf_texture: "Tuyo",
                },
                lesion_distribution: "Lahat",
                remediation: { cultural: ["Stale"], organic: ["Stale"], chemical: ["Stale"] },
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(advUrls).toEqual(["/api/scan/scan-2/advisory", "/api/scan/scan-3/advisory"]);
    expect(container.textContent).toContain("Scan 3 fresh advisory");
    expect(container.textContent).not.toContain("STALE SCAN 2 SHOULD NEVER RENDER");

    await act(async () => {
      root.unmount();
    });
  });
});
