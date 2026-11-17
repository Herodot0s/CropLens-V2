import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi } from "vitest";
import { ScanDetailDrawer, type AdminScanRecord } from "@/components/admin/scan-detail-drawer";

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
});
