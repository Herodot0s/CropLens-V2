import React, { act } from "react";
(globalThis as any).React = React;

import { createRoot } from "react-dom/client";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "@/app/api/scans/route";
import { getAuthenticatedUser, supabase } from "@/lib/supabase";
import { prisma } from "@/lib/prisma";
import { LanguageProvider } from "@/components/language-provider";
import { en, fil } from "@/lib/i18n";
import { toaster } from "@/components/ui/toast";
import HistoryPage, { type HistoryScanRecord } from "@/app/history/page";
import { HistoryHeroTrio } from "@/app/history/_components/HistoryHeroTrio";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

vi.mock("@/components/ui/segment-group", async () => {
  const React = await import("react");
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
    Indicator: () => null,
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
    style: Record<string, any> = {
      setProperty(k: string, v: string) {
        this[k] = v;
      },
      removeProperty(k: string) {
        delete this[k];
      },
    };
    attributes: Record<string, string> = {};
    listeners: Record<string, Array<(ev: any) => void>> = {};
    dataset: Record<string, string> = {};
    className = "";
    type = "";
    name = "";
    value = "";
    disabled = false;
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
      return new MiniHTMLElement(1, tag.toUpperCase());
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
    location: { search: "", href: "http://localhost:3000/history" },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    getComputedStyle: () => ({}),
    Node: MiniNode,
    Element: MiniElement,
    HTMLElement: MiniHTMLElement,
    SVGElement: MiniElement,
    HTMLIFrameElement: class {},
    localStorage: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    },
  };
  doc.defaultView = win;

  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).window = win;
  (globalThis as any).document = doc;
  (globalThis as any).localStorage = win.localStorage;
  (globalThis as any).Node = MiniNode;
  (globalThis as any).Element = MiniElement;
  (globalThis as any).HTMLElement = MiniHTMLElement;
  (globalThis as any).SVGElement = MiniElement;
  (globalThis as any).HTMLIFrameElement = class {};

  const container = doc.createElement("div");
  body.appendChild(container);
  return { container };
}

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ");
}

function makeDeferred<T>() {
  let resolve!: (val: T) => void;
  let reject!: (err: any) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

vi.mock("@/lib/supabase", () => ({
  getAuthenticatedUser: vi.fn(),
  getAdminClient: vi.fn(),
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: vi.fn(),
    },
    diagnosticScan: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("Ticket 03 & 06: History Guest Gate, Abort-Safe Filtering, and Crop Sanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Slice 1: GET /api/scans sanitizes legacy [object object] predictedCrop", () => {
    it("maps [object object] predictedCrop to canonical cropContext or Unknown before building standardAdvisory", async () => {
      vi.mocked(getAuthenticatedUser).mockResolvedValue({
        id: "farmer-1",
        email: "farmer@qcu.edu.ph",
      } as any);
      vi.mocked(prisma.profile.findUnique).mockResolvedValue({
        id: "farmer-1",
        role: "urban_farmer",
        status: "active",
      } as any);

      vi.mocked(prisma.diagnosticScan.findMany).mockResolvedValue([
        {
          id: "scan-legacy-obj-1",
          userId: "farmer-1",
          imageUrl: "https://example.com/leaf1.jpg",
          cropContext: "Tomato",
          predictedCrop: "[object object]",
          predictedCondition: "Early Blight",
          confidence: 0.88,
          isOod: false,
          topDiagnoses: [],
          remediation: { cultural: "Prune lower leaves" },
          verifierUsed: false,
          verificationStatus: "crop_mismatch",
          diagnosticRationale: null,
          createdAt: "2026-11-18T00:00:00Z",
          advisorySource: "standard",
          specimenAdvisory: null,
        },
        {
          id: "scan-legacy-obj-2",
          userId: "farmer-1",
          imageUrl: "https://example.com/leaf2.jpg",
          cropContext: "auto",
          predictedCrop: "[object Object]",
          predictedCondition: "Out of Distribution / Non-Target Foliage",
          confidence: 0.25,
          isOod: false,
          topDiagnoses: [],
          remediation: {},
          verifierUsed: false,
          verificationStatus: "ood_rejected",
          diagnosticRationale: null,
          createdAt: "2026-11-18T00:01:00Z",
          advisorySource: "standard",
          specimenAdvisory: null,
        },
      ] as any);

      const req = new Request("http://localhost:3000/api/scans", { method: "GET" });
      const res = await GET(req);
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.scans).toHaveLength(2);
      expect(body.scans[0].predictedCrop).toBe("Tomato");
      expect(body.scans[0].standardAdvisory.crop).toBe("Tomato");
      expect(body.scans[0].standardAdvisory.condition).toBe("Early Blight");

      expect(body.scans[1].predictedCrop).toBe("Unknown");
      expect(body.scans[1].standardAdvisory.crop).toBe("Unknown");
    });
  });

  describe("Slice 2: Guest Sign-In Callout vs Authenticated Empty State and Zero Link>Button Nesting", () => {
    it("renders guest sign-in callout (and never empty-scans copy or nested <a><button>) for signed-out guests", () => {
      const html = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage initialScans={[]} initialIsAuthenticated={false} />
        </LanguageProvider>
      );

      expect(html).toContain('data-testid="history-guest-callout"');
      expect(html).toContain("ephemeral");
      expect(html).toContain("Diagnostic Scan Records");
      expect(html).toContain("Urban Farmer");
      expect(html).toContain('href="/auth/login?next=/history"');
      expect(html).toContain("Sign In");
      expect(html).toContain('href="/scan"');
      expect(html).toContain("Scan a Leaf");
      expect(html).not.toContain("You haven't scanned any crop foliage yet");
      expect(html).not.toContain("You haven&#x27;t scanned any crop foliage yet");

      // Zero <a ...>...<button ...></a> nesting across the page
      expect(html).not.toMatch(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<button\b/i);
    });

    it("renders guest sign-in callout in conversational QC Taglish from i18n when diagnostic language is FIL", () => {
      const filGuestHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HistoryPage initialScans={[]} initialIsAuthenticated={false} />
        </LanguageProvider>
      );

      expect(filGuestHtml).toContain('data-testid="history-guest-callout"');
      expect(filGuestHtml).toContain("Mag-sign in para ma-save ang mga Scan");
      expect(filGuestHtml).toContain(
        "Pansamantala lang ang mga guest scan sa /scan at mawawala pagkatapos ng session mo. Naka-save ang mga Diagnostic Scan Record sa bawat naka-sign in na Urban Farmer account."
      );
      expect(filGuestHtml).toContain("Mag-sign In");
      expect(filGuestHtml).toContain("Mag-scan ng Dahon");
      expect(filGuestHtml).not.toContain("Ang mga guest scan sa");
      expect(filGuestHtml).not.toContain("ephemeral");
      expect(filGuestHtml).not.toMatch(/\b(?:Tagalog|Taglish)\b/i);
      expect(stripHtmlTags(filGuestHtml)).not.toMatch(/\blunas\b/i);
    });

    it("renders authenticated empty state when signed in with zero scans and zero <a><button> nesting", () => {
      const html = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage initialScans={[]} initialIsAuthenticated={true} />
        </LanguageProvider>
      );

      expect(html).not.toContain('data-testid="history-guest-callout"');
      expect(html.replace(/&#x27;/g, "'")).toContain(
        "You haven't scanned any crop foliage yet"
      );
      expect(html).not.toMatch(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<button\b/i);
    });
  });

  describe("Slice 3: Client Mount Auth Detection & Abort-Safe Rapid Crop Filter Switching", () => {
    let originalFetch: any;

    beforeEach(() => {
      originalFetch = globalThis.fetch;
    });

    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    it("mounts into guest callout when getSession resolves with null session", async () => {
      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: null },
      } as any);

      const root = createRoot(container);
      await act(async () => {
        root.render(
          <LanguageProvider initialLanguage="en">
            <HistoryPage />
          </LanguageProvider>
        );
      });

      const callouts = container.querySelectorAll(
        (n: any) => n.attributes?.["data-testid"] === "history-guest-callout"
      );
      expect(callouts).toHaveLength(1);
      expect(container.textContent).not.toContain("You haven't scanned any crop foliage yet");

      await act(async () => {
        root.unmount();
      });
    });

    it("aborts prior in-flight requests and ignores stale/aborted responses during rapid crop-filter switches", async () => {
      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { access_token: "test-token-123" } },
      } as any);

      const fetchCalls: Array<{
        url: string;
        signal?: AbortSignal;
        deferred: ReturnType<typeof makeDeferred<any>>;
      }> = [];

      globalThis.fetch = vi.fn((url: any, init?: any) => {
        const deferred = makeDeferred<any>();
        fetchCalls.push({
          url: String(url),
          signal: init?.signal,
          deferred,
        });
        return deferred.promise;
      }) as any;

      const root = createRoot(container);
      await act(async () => {
        root.render(
          <LanguageProvider initialLanguage="en">
            <HistoryPage />
          </LanguageProvider>
        );
      });

      expect(fetchCalls).toHaveLength(1);
      expect(fetchCalls[0].url).toBe("/api/scans");
      expect(fetchCalls[0].signal).toBeDefined();
      expect(fetchCalls[0].signal?.aborted).toBe(false);

      // Rapidly switch to Tomato before "all" finishes
      const tomatoItem = container.querySelectorAll(
        (n: any) => n.attributes?.["data-value"] === "tomato"
      )[0];
      expect(tomatoItem).toBeDefined();

      await act(async () => {
        tomatoItem.click();
      });

      expect(fetchCalls).toHaveLength(2);
      expect(fetchCalls[1].url).toBe("/api/scans?crop=tomato");
      expect(fetchCalls[0].signal?.aborted).toBe(true);
      expect(fetchCalls[1].signal?.aborted).toBe(false);

      // Rapidly switch to Okra before Tomato finishes
      const okraItem = container.querySelectorAll(
        (n: any) => n.attributes?.["data-value"] === "okra"
      )[0];
      expect(okraItem).toBeDefined();

      await act(async () => {
        okraItem.click();
      });

      expect(fetchCalls).toHaveLength(3);
      expect(fetchCalls[2].url).toBe("/api/scans?crop=okra");
      expect(fetchCalls[1].signal?.aborted).toBe(true);
      expect(fetchCalls[2].signal?.aborted).toBe(false);

      // Simulate aborted request #1 rejecting with AbortError and superseded #2 resolving late with 0 scans
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";

      await act(async () => {
        fetchCalls[0].deferred.reject(abortErr);
        fetchCalls[2].deferred.resolve({
          ok: true,
          json: async () => ({
            scans: [
              {
                id: "okra-scan-1",
                userId: "farmer-1",
                imageUrl: "https://example.com/okra.jpg",
                cropContext: "Okra",
                predictedCrop: "Okra",
                predictedCondition: "Cercospora Leaf Spot",
                confidence: 0.91,
                isOod: false,
                topDiagnoses: [],
                remediation: { cultural: "Remove infected leaves" },
                verifierUsed: false,
                verificationStatus: "local_resolved",
                createdAt: "2026-11-18T00:00:00Z",
                advisorySource: "standard",
                specimenAdvisory: null,
                standardAdvisory: null,
              },
            ],
          }),
        });
      });

      // Now stale call #2 resolves late with empty array -> must be ignored by sequence guard
      await act(async () => {
        fetchCalls[1].deferred.resolve({
          ok: true,
          json: async () => ({ scans: [] }),
        });
      });

      expect(container.textContent).toContain("Cercospora Leaf Spot");
      expect(container.textContent).toContain("1 saved scans");
      expect(container.textContent).not.toContain("No Saved Scans Yet");
      expect(container.textContent).not.toContain("Loading saved leaf scans...");

      await act(async () => {
        root.unmount();
      });
    });
  });

  function makeScan(overrides: Partial<HistoryScanRecord> = {}): HistoryScanRecord {
    return {
      id: "scan-s4-1",
      userId: "user-1",
      imageUrl: "https://example.com/leaf.jpg",
      cropContext: "Tomato",
      predictedCrop: "Tomato",
      predictedCondition: "Early Blight",
      vernacularName: "Early Blight sa Kamatis",
      confidence: 0.91,
      isOod: false,
      topDiagnoses: [],
      remediation: {
        cultural: "Remove lower leaves",
        organic: "Apply copper spray",
        chemical: "Consult municipal agriculturist",
      },
      verifierUsed: true,
      verificationStatus: "verified",
      createdAt: "2026-11-18T00:00:00Z",
      advisorySource: "specimen",
      specimenAdvisory: {
        foliar_severity_pct: 25,
        disease_stage: "early",
        prioritised_tier: "cultural",
        en: {
          clinical_description: "Early concentric spots.",
          symptom_profile: {
            spot_diameter: "4 mm",
            chlorotic_halo: "Present",
            concentric_rings: "Present",
            sporulation: "Absent",
            leaf_texture: "Dry",
          },
          lesion_distribution: "Lower leaves",
          remediation: {
            cultural: ["Remove lower leaves."],
            organic: ["Apply copper spray."],
            chemical: ["Consult agriculturist."],
          },
        },
        fil: {
          clinical_description: "Maagang pabilog na batik.",
          symptom_profile: {
            spot_diameter: "4 mm",
            chlorotic_halo: "Meron",
            concentric_rings: "Meron",
            sporulation: "Wala",
            leaf_texture: "Tuyo",
          },
          lesion_distribution: "Mga dahon sa ibaba",
          remediation: {
            cultural: ["Alisin ang mga dahon sa ibaba."],
            organic: ["Mag-spray ng copper."],
            chemical: ["Magtanong sa agriculturist."],
          },
        },
      },
      standardAdvisory: {
        crop: "Tomato",
        crop_fil: "Kamatis",
        condition: "Early Blight",
        condition_en: "Early Blight",
        condition_fil: "Early Blight sa Kamatis",
        vernacular_name: "Early Blight sa Kamatis",
        scientific_name: "Alternaria solani Sorauer",
        en: {
          title: "Early Blight",
          scientific_name: "Alternaria solani Sorauer",
          clinical_description: "Dark brown spots.",
          symptom_profile: {},
          remediation: { cultural: ["Prune"], organic: ["Copper"], chemical: ["Consult"] },
        },
        fil: {
          title: "Early Blight sa Kamatis",
          scientific_name: "Alternaria solani Sorauer",
          clinical_description: "Maitim na batik.",
          symptom_profile: {},
          remediation: { cultural: ["Alisin"], organic: ["Copper"], chemical: ["Magtanong"] },
        },
      },
      ...overrides,
    };
  }

  describe("Slice 4: Sanitized Crop Display, Vernacular Deduplication, and FIL Modal Labels", () => {

    it("sanitizes legacy [object object] predictedCrop on cards and modal and filters under canonical crop", async () => {
      const legacyTomato = makeScan({
        id: "scan-obj-tomato",
        cropContext: "Tomato",
        predictedCrop: "[object object]",
      });
      const legacyUnknown = makeScan({
        id: "scan-obj-unknown",
        cropContext: "auto",
        predictedCrop: "[object Object]",
        predictedCondition: "Out of Distribution / Non-Target Foliage",
        isOod: true,
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });

      const html = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage
            initialScans={[legacyTomato, legacyUnknown]}
            initialModalScan={legacyTomato}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );

      expect(html).not.toContain("[object object]");
      expect(html).not.toContain("[object Object]");
      expect(html).toContain("Tomato");
      expect(html).toContain("Unknown");

      // Also verify crop filter works on sanitized predictedCrop in client mode
      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { access_token: "tok" } },
      } as any);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ scans: [legacyTomato, legacyUnknown] }),
      }) as any;

      try {
        const root = createRoot(container);
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <HistoryPage />
            </LanguageProvider>
          );
        });

        const tomatoItem = container.querySelectorAll(
          (n: any) => n.attributes?.["data-value"] === "tomato"
        )[0];
        await act(async () => {
          tomatoItem.click();
        });

        expect(container.textContent).toContain("1 saved scans");
        expect(container.textContent).not.toContain("[object object]");

        await act(async () => {
          root.unmount();
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("suppresses duplicate vernacularName subtitle, hides pipeline badges & verifier rationale, renders compact mobile rows, and localizes FIL controls & modal labels", () => {
      const filScan = makeScan({ id: "scan-fil-1" });
      const filHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HistoryPage
            initialScans={[filScan]}
            initialModalScan={filScan}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );

      // Compact mobile row + desktop card + bottom dock clearance + language toggle
      expect(filHtml).toContain('data-testid="history-record-scan-fil-1"');
      expect(filHtml).toContain("flex sm:hidden");
      expect(filHtml).toContain("min-h-[76px]");
      expect(filHtml).toContain("hidden sm:flex");
      expect(filHtml).toContain("pb-24 md:pb-8");
      expect(filHtml).toContain('data-testid="diagnostic-language-toggle"');

      // Duplicate vernacular subtitle must not render under conditionTitle
      expect(filHtml).not.toMatch(
        /<p[^>]*class="[^"]*text-ink\/75[^"]*"[^>]*>Early Blight sa Kamatis<\/p>/
      );
      expect(filHtml).not.toMatch(/<span>Early Blight sa Kamatis<\/span>/);

      // Farmer views must omit pipeline badges and Cloud Verifier Rationale
      expect(filHtml).not.toContain("On-Device DINOv3");
      expect(filHtml).not.toContain("Cloud Verified");
      expect(filHtml).not.toContain("Sinuri ng Cloud Verifier");
      expect(filHtml).not.toContain("Cloud Verifier Rationale");
      expect(filHtml).not.toContain("Paliwanag ng Cloud Verifier");
      expect(filHtml).not.toContain("Solanum lycopersicum");

      // FIL controls & modal labels localized in canonical QC Taglish
      expect(filHtml).toContain("Mga Naka-save na Scan");
      expect(filHtml).toContain("History ng Pag-scan");
      expect(filHtml).toContain("Piliin ang Tanim");
      expect(filHtml).toContain("Lahat ng Tanim");
      expect(filHtml).toContain("Profile Ko");
      expect(filHtml).toContain("Kamatis");
      expect(filHtml).toContain("Talong");
      expect(filHtml).toContain("Mag-scan ng Dahon");
      expect(filHtml).toContain("Detalye");
      expect(filHtml).toContain("naka-save na scan");
      expect(filHtml).toContain("Lala ng Damage sa Dahon");
      expect(filHtml).toContain("Stage ng Sakit");
      expect(filHtml).toContain("Kalat ng Spots");
      expect(filHtml).toContain("1x na Fit");
      expect(filHtml).toContain("I-zoom 2x");
      expect(filHtml).toContain("Mga Pwedeng Gawin");
      expect(filHtml).toContain("Antas ng Confidence");
      expect(filHtml).toContain("Isara");
      expect(filHtml).not.toContain("Salain sa Pananim");
      expect(filHtml).not.toContain("Lahat ng Pananim");
      expect(filHtml).not.toContain("Aking Profile");
      expect(filHtml).not.toContain("Lala ng Sakit sa Dahon");
      expect(filHtml).not.toContain("Kalat ng mga Batik");
      expect(filHtml).not.toContain(">1x Fit<");
      expect(filHtml).not.toContain(">2x Zoom<");
      expect(filHtml).not.toContain("Foliar Severity");
      expect(filHtml).not.toContain("Disease Stage");
      expect(filHtml).not.toContain("Lesion Distribution");
      expect(filHtml).not.toMatch(/\b(?:Tagalog|Taglish)\b/i);
      expect(
        stripHtmlTags(filHtml).replace(/hindi garantisadong diagnosis o lunas/gi, "")
      ).not.toMatch(/\blunas\b/i);

      // OOD modal badge must localize to "Hindi Ma-recognize (OOD)" in FIL mode
      const oodFilScan = makeScan({
        id: "scan-ood-fil-1",
        predictedCrop: "Unknown",
        cropContext: "auto",
        predictedCondition: "Out of Distribution / Non-Target Foliage",
        vernacularName: "Hindi Ma-recognize ang Dahon",
        isOod: true,
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });
      const oodFilHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HistoryPage
            initialScans={[oodFilScan]}
            initialModalScan={oodFilScan}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );
      expect(oodFilHtml).toContain("Hindi Ma-recognize (OOD)");
      expect(oodFilHtml).toContain("Hindi Ma-recognize ang Dahon");
      expect(oodFilHtml).not.toContain("Out-of-Distribution");

      // EN mode when vernacularName matches conditionTitle (e.g. "Early Blight") and without open modal
      const sameNameEnScan = makeScan({
        id: "scan-same-en",
        vernacularName: "Early Blight",
      });
      const enHtmlNoModal = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage
            initialScans={[sameNameEnScan]}
            initialModalScan={null}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );
      expect(enHtmlNoModal).toContain("Scan History");
      expect(enHtmlNoModal).toContain("Saved Leaf Scans");
      expect(enHtmlNoModal).not.toContain("Alternaria solani Sorauer");
      expect(enHtmlNoModal).not.toContain("Solanum lycopersicum");
      expect(enHtmlNoModal).not.toContain("On-Device DINOv3");
      expect(enHtmlNoModal).not.toContain("Cloud Verified");
      expect(enHtmlNoModal).not.toContain("Specimen Advisory");
      expect(enHtmlNoModal).not.toMatch(
        /<p[^>]*class="[^"]*text-ink\/75[^"]*"[^>]*>Early Blight<\/p>/
      );
      expect(enHtmlNoModal).not.toMatch(/<span>Early Blight<\/span>/);
    });
  });

  describe("Slice 5: Band 2 Guest Visibility, Adaptive HistoryHeroTrio, and Modal Prev/Next Stepping", () => {
    it("hides Band 2 crop filter console on guest state and renders it when authenticated", () => {
      const guestHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage initialScans={[]} initialIsAuthenticated={false} />
        </LanguageProvider>
      );
      expect(guestHtml).not.toContain('aria-label="Crop Filter"');
      expect(guestHtml).not.toContain('data-testid="mock-segment-group"');
      expect(guestHtml).not.toContain("saved scans");

      const authHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage initialScans={[]} initialIsAuthenticated={true} />
        </LanguageProvider>
      );
      expect(authHtml).toContain('aria-label="Crop Filter"');
      expect(authHtml).toContain('data-testid="mock-segment-group"');
      expect(authHtml.replace(/<!-- -->/g, "")).toContain("0 saved scans");
    });

    it("renders HistoryHeroTrio for 0, 1, 2, and 3 photo plates with zero visible text inside", () => {
      const tDiag = (_k: string, d?: string) => d ?? _k;
      const onInspect = vi.fn();

      const noPhoto = makeScan({ id: "trio-0", imageUrl: "" });
      const html0 = ReactDOMServer.renderToString(
        <HistoryHeroTrio
          scans={[noPhoto]}
          diagnosticLanguage="en"
          tDiag={tDiag}
          onInspect={onInspect}
        />
      );
      expect(html0).toBe("");

      const s1 = makeScan({ id: "trio-1", imageUrl: "https://example.com/1.jpg" });
      const s2 = makeScan({ id: "trio-2", imageUrl: "https://example.com/2.jpg" });
      const s3 = makeScan({ id: "trio-3", imageUrl: "https://example.com/3.jpg" });
      const s4 = makeScan({ id: "trio-4", imageUrl: "https://example.com/4.jpg" });

      const html1 = ReactDOMServer.renderToString(
        <HistoryHeroTrio
          scans={[s1]}
          diagnosticLanguage="en"
          tDiag={tDiag}
          onInspect={onInspect}
        />
      );
      expect(html1.match(/<button\b/g)).toHaveLength(1);
      expect(html1.match(/<img\b/g)).toHaveLength(1);
      expect(html1).toContain("max-w-[440px]");
      expect(html1.replace(/<[^>]*>/g, "")).toBe("");

      const html2 = ReactDOMServer.renderToString(
        <HistoryHeroTrio
          scans={[s1, s2]}
          diagnosticLanguage="en"
          tDiag={tDiag}
          onInspect={onInspect}
        />
      );
      expect(html2.match(/<button\b/g)).toHaveLength(2);
      expect(html2.match(/<img\b/g)).toHaveLength(2);
      expect(html2).toContain("grid-cols-2");
      expect(html2.replace(/<[^>]*>/g, "")).toBe("");

      const html3 = ReactDOMServer.renderToString(
        <HistoryHeroTrio
          scans={[s1, s2, s3, s4]}
          diagnosticLanguage="en"
          tDiag={tDiag}
          onInspect={onInspect}
        />
      );
      expect(html3.match(/<button\b/g)).toHaveLength(3);
      expect(html3.match(/<img\b/g)).toHaveLength(3);
      expect(html3).toContain("sm:col-span-7");
      expect(html3).toContain("sm:col-span-5");
      expect(html3.replace(/<[^>]*>/g, "")).toBe("");
    });

    it("renders icon-only history-modal-prev/next stepping for multiple scans and omits them for <= 1 scan", async () => {
      const s1 = makeScan({
        id: "step-1",
        predictedCondition: "Early Blight",
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });
      const s2 = makeScan({
        id: "step-2",
        predictedCrop: "Eggplant",
        cropContext: "Eggplant",
        predictedCondition: "Powdery Mildew",
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });
      const s3 = makeScan({
        id: "step-3",
        predictedCrop: "Okra",
        cropContext: "Okra",
        predictedCondition: "Cercospora Leaf Spot",
        advisorySource: "standard",
        specimenAdvisory: null,
        standardAdvisory: null,
      });

      const singleHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage
            initialScans={[s1]}
            initialModalScan={s1}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );
      expect(singleHtml).not.toContain('data-testid="history-modal-prev"');
      expect(singleHtml).not.toContain('data-testid="history-modal-next"');

      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { access_token: "tok" } },
      } as any);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ scans: [s1, s2, s3] }),
      }) as any;

      try {
        const root = createRoot(container);
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <HistoryPage
                initialScans={[s1, s2, s3]}
                initialModalScan={s1}
                initialIsAuthenticated={true}
              />
            </LanguageProvider>
          );
        });

        const prevBtn = container.querySelectorAll(
          (n: any) => n.attributes?.["data-testid"] === "history-modal-prev"
        )[0];
        const nextBtn = container.querySelectorAll(
          (n: any) => n.attributes?.["data-testid"] === "history-modal-next"
        )[0];
        expect(prevBtn).toBeDefined();
        expect(nextBtn).toBeDefined();
        expect(prevBtn.textContent).toBe("");
        expect(nextBtn.textContent).toBe("");

        const getDialogTitle = () =>
          container.querySelectorAll((n: any) => n.tagName === "H2")[0]?.textContent;

        expect(getDialogTitle()).toBe("Early Blight");

        await act(async () => {
          nextBtn.click();
        });
        expect(getDialogTitle()).toBe("Powdery Mildew");

        await act(async () => {
          prevBtn.click();
        });
        expect(getDialogTitle()).toBe("Early Blight");

        await act(async () => {
          prevBtn.click();
        });
        expect(getDialogTitle()).toBe("Cercospora Leaf Spot");

        await act(async () => {
          nextBtn.click();
        });
        expect(getDialogTitle()).toBe("Early Blight");

        await act(async () => {
          root.unmount();
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });

  describe("Slice 6: Non-Destructive Archival Copy and Inspection Image Layout", () => {
    it("uses non-destructive archival copy and Archive icon on HistoryRecordCard and archive error toasts in EN and FIL", async () => {
      expect(en["history.delete"]).toBe("Archive Scan");
      expect(en["history.deleteConfirm"]).toBe(
        "Archive this scan from your personal history? The leaf photo and campus record remain safely preserved."
      );
      expect(fil["history.delete"]).toBe("I-archive ang Scan");
      expect(fil["history.deleteConfirm"]).toBe(
        "I-archive ba ang scan na ito mula sa history mo? Mananatiling naka-save ang photo ng dahon at campus record."
      );

      const scan = makeScan({ id: "scan-archive-1" });
      const enHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage initialScans={[scan]} initialIsAuthenticated={true} />
        </LanguageProvider>
      );
      expect(enHtml).toContain('aria-label="Archive Scan"');
      expect(enHtml).toContain("lucide-archive");
      expect(enHtml).not.toContain("Delete Scan");
      expect(enHtml).not.toContain("lucide-trash-2");

      const filHtml = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="fil">
          <HistoryPage initialScans={[scan]} initialIsAuthenticated={true} />
        </LanguageProvider>
      );
      expect(filHtml).toContain('aria-label="I-archive ang Scan"');
      expect(filHtml).not.toContain("Burahin ang Scan");

      // Client archive error toast check
      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { access_token: "tok" } },
      } as any);
      const originalFetch = globalThis.fetch;
      const originalConfirm = (globalThis as any).confirm;
      const confirmMock = vi.fn(() => true);
      (globalThis as any).confirm = confirmMock;
      (globalThis as any).window.confirm = confirmMock;

      globalThis.fetch = vi.fn(async (_url: any, init?: any) => {
        if (init?.method === "DELETE") {
          return { ok: false, status: 500, json: async () => ({}) } as any;
        }
        return { ok: true, json: async () => ({ scans: [scan] }) } as any;
      }) as any;

      try {
        const root = createRoot(container);
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <HistoryPage />
            </LanguageProvider>
          );
        });

        const archiveBtn = container.querySelectorAll(
          (n: any) => n.attributes?.["aria-label"] === "Archive Scan"
        )[0];
        expect(archiveBtn).toBeDefined();

        await act(async () => {
          archiveBtn.click();
          await Promise.resolve();
          await Promise.resolve();
        });

        expect(confirmMock).toHaveBeenCalledWith(
          "Archive this scan from your personal history? The leaf photo and campus record remain safely preserved."
        );
        expect(toaster.create).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Archive Error",
            description: "Failed to archive scan record",
            type: "error",
          })
        );

        await act(async () => {
          root.unmount();
        });
      } finally {
        globalThis.fetch = originalFetch;
        (globalThis as any).confirm = originalConfirm;
      }
    });

    it("renders HistoryInspectionDialog image frame with absolute inset-0 inner container and h-full w-full object-contain (preserving 1x/2x zoom)", async () => {
      const scan = makeScan({ id: "scan-img-layout" });
      const html = ReactDOMServer.renderToString(
        <LanguageProvider initialLanguage="en">
          <HistoryPage
            initialScans={[scan]}
            initialModalScan={scan}
            initialIsAuthenticated={true}
          />
        </LanguageProvider>
      );

      expect(html).toContain(
        "relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-canvas-soft border border-hairline shadow-none"
      );
      expect(html).toContain(
        "absolute inset-0 overflow-auto flex items-center justify-center p-2"
      );
      expect(html).toContain("h-full w-full object-contain");
      expect(html).not.toContain("max-h-80 w-auto object-contain");

      // Toggle zoom 1x -> 2x in DOM
      const { container } = installMinimalDom();
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { access_token: "tok" } },
      } as any);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ scans: [scan] }),
      }) as any;

      try {
        const root = createRoot(container);
        await act(async () => {
          root.render(
            <LanguageProvider initialLanguage="en">
              <HistoryPage
                initialScans={[scan]}
                initialModalScan={scan}
                initialIsAuthenticated={true}
              />
            </LanguageProvider>
          );
        });

        const zoomBtn = container.querySelectorAll(
          (n: any) => n.tagName === "BUTTON" && n.textContent.includes("Zoom 2x")
        )[0];
        expect(zoomBtn).toBeDefined();

        await act(async () => {
          zoomBtn.click();
        });

        expect(container.textContent).toContain("2x Zoom");
        expect(container.textContent).toContain("Fit 1x");

        await act(async () => {
          root.unmount();
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
});
