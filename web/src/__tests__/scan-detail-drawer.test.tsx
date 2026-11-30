import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  ScanDetailDrawer,
  getScanFarmerDisplay,
  type AdminScanRecord,
} from "@/components/admin/scan-detail-drawer";
import AdminOverviewPage from "@/app/admin/page";
import AdminScansPage from "@/app/admin/scans/page";

(globalThis as any).React = React;

vi.mock("@/components/ui/dialog", () => ({
  DialogRoot: ({ open, children }: any) => (open ? <div>{children}</div> : null),
  DialogPortal: ({ children }: any) => <>{children}</>,
  DialogBackdrop: () => null,
  DialogPositioner: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  DialogTitle: ({ children, ...p }: any) => <h2 {...p}>{children}</h2>,
  DialogDescription: ({ children, ...p }: any) => <p {...p}>{children}</p>,
  DialogCloseTrigger: ({ children, ...p }: any) => <button {...p}>{children}</button>,
}));

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

vi.mock("@/components/ui/tabs", () => ({
  TabsRoot: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/components/admin/admin-shell", () => ({
  useAdminSession: () => ({ accessToken: "tok-admin-test" }),
}));

vi.mock("@/components/language-provider", () => ({
  useLanguage: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...p }: any) => (
    <a href={href} {...p}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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
    className = "";
    type = "";
    protected _value = "";
    disabled = false;
    selected = false;
    multiple = false;

    get value(): string {
      return this._value;
    }
    set value(v: string) {
      this._value = v;
    }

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
      if (k === "value") this.value = String(v);
      if (k === "id") this.attributes.id = String(v);
    }
    removeAttribute(k: string) {
      delete this.attributes[k];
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
  class MiniHTMLInputElement extends MiniHTMLElement {}
  class MiniHTMLSelectElement extends MiniHTMLElement {
    get options() {
      return this.childNodes.filter((c) => c.nodeName === "OPTION");
    }
    override get value(): string {
      const selectedOpt = this.options.find((o) => o.selected);
      return selectedOpt ? selectedOpt.value : this._value;
    }
    override set value(v: string) {
      this._value = v;
      for (const opt of this.options) {
        opt.selected = opt.value === v;
      }
    }
  }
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
      if (upper === "SELECT") return new MiniHTMLSelectElement(1, upper);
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
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  const win: any = {
    document: doc,
    Node: MiniNode,
    Element: MiniElement,
    HTMLElement: MiniHTMLElement,
    HTMLInputElement: MiniHTMLInputElement,
    HTMLSelectElement: MiniHTMLSelectElement,
    HTMLTextAreaElement: MiniHTMLTextAreaElement,
    SVGElement: MiniElement,
    HTMLIFrameElement: class {},
  };
  doc.defaultView = win;

  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).window = win;
  (globalThis as any).document = doc;
  (globalThis as any).Node = MiniNode;
  (globalThis as any).Element = MiniElement;
  (globalThis as any).HTMLElement = MiniHTMLElement;
  (globalThis as any).HTMLInputElement = MiniHTMLInputElement;
  (globalThis as any).HTMLSelectElement = MiniHTMLSelectElement;
  (globalThis as any).HTMLTextAreaElement = MiniHTMLTextAreaElement;
  (globalThis as any).SVGElement = MiniElement;
  (globalThis as any).HTMLIFrameElement = class {};

  return { doc, body };
}

function makeScan(predictedCrop: string, predictedCondition: string): AdminScanRecord {
  return {
    id: "scan-12345678",
    userId: "user-1",
    imageUrl: "",
    cropContext: predictedCrop,
    predictedCrop,
    predictedCondition,
    confidence: 0.88,
    isOod: false,
    verifierUsed: false,
    verificationStatus: "local_resolved",
    createdAt: "2026-11-15T08:00:00Z",
    review: null,
  };
}

describe("ScanDetailDrawer unified taxonomy crop normalization", () => {
  it("normalizes bilingual Filipino crop names (talong -> Eggplant) and falls back safely to Tomato", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={makeScan("talong", "Cercospora Leaf Spot")}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    const disputeBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Dispute & Correct")
    )[0];
    expect(disputeBtn).toBeDefined();

    await act(async () => {
      disputeBtn.click();
    });

    const cropSelect = container.querySelectorAll(
      (n: any) => n.nodeName === "SELECT" && n.attributes?.id === "review-crop"
    )[0];
    expect(cropSelect).toBeDefined();
    expect(cropSelect.value).toBe("Eggplant");

    const condSelect = container.querySelectorAll(
      (n: any) => n.nodeName === "SELECT" && n.attributes?.id === "review-condition"
    )[0];
    expect(condSelect).toBeDefined();
    expect(condSelect.value).toBe("Cercospora Leaf Spot");

    // Re-render with unknown crop -> safe fallback to Tomato
    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={makeScan("dragonfruit", "Unknown")}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    const disputeBtn2 = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.textContent.includes("Dispute & Correct")
    )[0];
    await act(async () => {
      disputeBtn2.click();
    });

    const cropSelect2 = container.querySelectorAll(
      (n: any) => n.nodeName === "SELECT" && n.attributes?.id === "review-crop"
    )[0];
    const condSelect2 = container.querySelectorAll(
      (n: any) => n.nodeName === "SELECT" && n.attributes?.id === "review-condition"
    )[0];
    expect(cropSelect2.value).toBe("Tomato");
    expect(condSelect2.value).toBe("Healthy");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders anonymized scans as 'Anonymized Farmer' and active blank-name farmers as email or 'Urban Farmer'", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const anonymizedScan: AdminScanRecord = {
      ...makeScan("Tomato", "Early Blight"),
      userId: null,
      user: null,
    };

    expect(getScanFarmerDisplay(anonymizedScan)).toEqual({
      isAnonymized: true,
      primaryLabel: "Anonymized Farmer",
      secondaryLabel: "Account removed",
    });

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={anonymizedScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    expect(container.textContent).toContain("Anonymized Farmer");
    expect(container.textContent).not.toContain("Campus Farmer");
    expect(container.textContent).not.toContain("Campus Handler");

    const emailFallbackScan: AdminScanRecord = {
      ...makeScan("Okra", "Healthy"),
      userId: "user-2",
      user: { fullName: null, email: "farmer@qcu.edu.ph" },
    };

    expect(getScanFarmerDisplay(emailFallbackScan)).toEqual({
      isAnonymized: false,
      primaryLabel: "farmer@qcu.edu.ph",
      secondaryLabel: "farmer@qcu.edu.ph",
    });

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={emailFallbackScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    expect(container.textContent).toContain("farmer@qcu.edu.ph");

    const blankUserScan: AdminScanRecord = {
      ...makeScan("Eggplant", "Healthy"),
      userId: "user-3",
      user: { fullName: "   ", email: "" },
    };

    expect(getScanFarmerDisplay(blankUserScan)).toEqual({
      isAnonymized: false,
      primaryLabel: "Urban Farmer",
      secondaryLabel: "—",
    });

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={blankUserScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    expect(container.textContent).toContain("Urban Farmer");
    expect(container.textContent).not.toContain("Campus Farmer");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders a slim-projection anonymized scan (absent topDiagnoses/specimenAdvisory/remediation) cleanly", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const slimScan: AdminScanRecord = {
      id: "slim-scan-99999999",
      userId: null,
      imageUrl: "",
      cropContext: "Tomato",
      predictedCrop: "Tomato",
      predictedCondition: "Late Blight",
      confidence: 0.91,
      isOod: false,
      cropMismatch: false,
      detectedCrop: null,
      verifierUsed: true,
      verificationStatus: "cloud_verified",
      diagnosticRationale: null,
      advisorySource: "standard",
      verifierDissent: null,
      inferenceLatencyMs: null,
      archivedByUser: false,
      createdAt: "2026-11-18T10:00:00Z",
      user: null,
      review: null,
    };

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={slimScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok"
          onReviewSaved={() => {}}
        />
      );
    });

    expect(container.textContent).toContain("Late Blight");
    expect(container.textContent).toContain("Anonymized Farmer");
    expect(container.textContent).toContain(
      "No ranked differential candidates were recorded for this scan."
    );
    expect(container.textContent).not.toContain("Farmer Advisory Summary");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders anonymized and active blank-name farmer rows cleanly in AdminOverviewPage and AdminScansPage", async () => {
    const { body, doc } = installMinimalDom();
    (globalThis as any).window.location = { search: "" };

    const sampleScans: AdminScanRecord[] = [
      {
        ...makeScan("Tomato", "Early Blight"),
        id: "anon-scan-11111111",
        userId: null,
        user: null,
      },
      {
        ...makeScan("Okra", "Healthy"),
        id: "blank-name-22222222",
        userId: "user-2",
        user: { fullName: null, email: "farmer@qcu.edu.ph" },
      },
      {
        ...makeScan("Eggplant", "Healthy"),
        id: "blank-all-33333333",
        userId: "user-3",
        user: { fullName: "", email: "" },
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/api/admin/telemetry")) {
          return {
            ok: true,
            json: async () => ({
              telemetry: {
                totalScans: 3,
                totalUsers: 2,
                totalFarmers: 1,
                totalAdmins: 1,
                suspendedUsers: 0,
                verifierEscalations: 0,
                verifierEscalationRate: 0,
                outbreakAlerts: 0,
                outbreakSignals: [],
                windowDays: 7,
                minCount: 3,
                avgLatencyMs: 120,
                latency: { p50Ms: 120, p95Ms: 140, meanMs: 120, sampleCount: 3 },
                cascadeBreakdown: {
                  localResolved: 3,
                  cloudVerified: 0,
                  cloudOverridden: 0,
                  verifierDissent: 0,
                  cropMismatch: 0,
                  oodRejected: 0,
                  integrityRejected: 0,
                },
                reviewSummary: {
                  totalReviewed: 0,
                  confirmed: 0,
                  disputed: 0,
                  unusable: 0,
                  pendingReview: 3,
                },
                cropDistribution: [{ crop: "Tomato", count: 1 }],
                conditionFrequency: [{ condition: "Early Blight", crop: "Tomato", count: 1 }],
                recentScans: sampleScans,
              },
            }),
          } as any;
        }
        return {
          ok: true,
          json: async () => ({
            scans: sampleScans,
            pagination: { page: 1, pageSize: 25, totalCount: 3, totalPages: 1 },
          }),
        } as any;
      })
    );

    const overviewContainer = doc.createElement("div");
    body.appendChild(overviewContainer);
    const overviewRoot = createRoot(overviewContainer);

    await act(async () => {
      overviewRoot.render(<AdminOverviewPage />);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(overviewContainer.textContent).toContain("Anonymized Farmer");
    expect(overviewContainer.textContent).toContain("farmer@qcu.edu.ph");
    expect(overviewContainer.textContent).toContain("Urban Farmer");
    expect(overviewContainer.textContent).not.toContain("Campus Handler");

    await act(async () => {
      overviewRoot.unmount();
    });

    const scansContainer = doc.createElement("div");
    body.appendChild(scansContainer);
    const scansRoot = createRoot(scansContainer);

    await act(async () => {
      scansRoot.render(<AdminScansPage />);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(scansContainer.textContent).toContain("Anonymized Farmer");
    expect(scansContainer.textContent).toContain("Account removed");
    expect(scansContainer.textContent).toContain("farmer@qcu.edu.ph");
    expect(scansContainer.textContent).toContain("Urban Farmer");
    expect(scansContainer.textContent).not.toContain("Campus Farmer");

    await act(async () => {
      scansRoot.unmount();
    });
  });

  it("hydrates slim /admin recentScans rows via /api/admin/scans so differential candidates and advisories render intact", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const slimScan: AdminScanRecord = {
      id: "slim-hydrate-11111111",
      userId: "user-1",
      imageUrl: "",
      cropContext: "Tomato",
      predictedCrop: "Tomato",
      predictedCondition: "Late Blight",
      confidence: 0.92,
      isOod: false,
      cropMismatch: false,
      detectedCrop: null,
      verifierUsed: true,
      verificationStatus: "cloud_verified",
      diagnosticRationale: null,
      advisorySource: "specimen",
      verifierDissent: null,
      inferenceLatencyMs: 210,
      archivedByUser: false,
      createdAt: "2026-11-18T10:00:00Z",
      user: { fullName: "Juan Farmer", email: "juan@qcu.edu.ph" },
      review: null,
    };

    const hydratedDetail: AdminScanRecord = {
      ...slimScan,
      topDiagnoses: [
        { crop: "Tomato", condition: "Late Blight", confidence: 0.92 },
        { crop: "Tomato", condition: "Early Blight", confidence: 0.06 },
      ],
      advisorySource: "specimen",
      specimenAdvisory: {
        foliar_severity_pct: 38,
        disease_stage: "Mid",
        en: {
          title: "Late Blight",
          clinical_description: "Water-soaked dark foliar lesions expanding along leaf margins.",
          remediation: {
            cultural: ["Prune heavily blighted leaves immediately."],
            organic: ["Apply copper-based organic foliar protectant."],
            chemical: [],
          },
        },
      },
    };

    let capturedSignal: AbortSignal | undefined;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      capturedSignal = init?.signal ?? undefined;
      return {
        ok: true,
        json: async () => ({
          scans: [hydratedDetail],
          pagination: { page: 1, pageSize: 1, totalCount: 1, totalPages: 1 },
        }),
      } as any;
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(
        <ScanDetailDrawer
          scan={slimScan}
          open={true}
          onOpenChange={() => {}}
          accessToken="tok-admin-hydrate"
          onReviewSaved={() => {}}
        />
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `/api/admin/scans?q=${encodeURIComponent(slimScan.id)}&pageSize=1`
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit)?.headers).toEqual({
      Authorization: "Bearer tok-admin-hydrate",
    });
    expect(container.textContent).toContain("#1 Tomato — Late Blight");
    expect(container.textContent).toContain("#2 Tomato — Early Blight");
    expect(container.textContent).toContain("Farmer Advisory Summary");
    expect(container.textContent).toContain(
      "Water-soaked dark foliar lesions expanding along leaf margins."
    );
    expect(container.textContent).toContain("Severity: 38%");
    expect(container.textContent).toContain("Stage: Mid");
    expect(container.textContent).toContain("specimen");

    await act(async () => {
      root.unmount();
    });
    expect(capturedSignal?.aborted).toBe(true);
  });
});
