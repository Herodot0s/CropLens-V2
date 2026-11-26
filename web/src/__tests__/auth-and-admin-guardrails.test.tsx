import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

(globalThis as any).React = React;

// =========================================================================
// Hoisted Mocks
// =========================================================================

const {
  mockPush,
  mockReplace,
  mockRefresh,
  mockPathname,
  mockGetSession,
  mockOnAuthStateChange,
  mockSignOut,
  mockSignInWithPassword,
  mockSignUp,
  mockResetPasswordForEmail,
  mockUpdateUser,
  authListeners,
} = vi.hoisted(() => {
  if (typeof (globalThis as any).document === "undefined") {
    const bootDoc: any = {
      nodeType: 9,
      oninput: null,
      createElement: () => ({ style: {} }),
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    (globalThis as any).document = bootDoc;
    (globalThis as any).window = { document: bootDoc };
  }
  return {
    mockPush: vi.fn(),
    mockReplace: vi.fn(),
    mockRefresh: vi.fn(),
    mockPathname: { value: "/" },
    mockGetSession: vi.fn(),
    mockOnAuthStateChange: vi.fn(),
    mockSignOut: vi.fn(),
    mockSignInWithPassword: vi.fn(),
    mockSignUp: vi.fn(),
    mockResetPasswordForEmail: vi.fn(),
    mockUpdateUser: vi.fn(),
    authListeners: [] as Array<(event: string, session: any) => void>,
  };
});

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: mockRefresh,
  }),
  usePathname: () => mockPathname.value,
}));

vi.mock("@/app/globals.css", () => ({}));

vi.mock("@/components/ui/toast", () => ({
  Toaster: () => <div data-testid="toaster" />,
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

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signOut: mockSignOut,
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      resetPasswordForEmail: mockResetPasswordForEmail,
      updateUser: mockUpdateUser,
    },
  },
}));

// =========================================================================
// Minimal DOM Harness for React 18 Client Component Tests
// =========================================================================

function installMinimalDom(initialUrl = "http://localhost:3000/") {
  const parsed = new URL(initialUrl);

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
    id = "";
    disabled = false;
    href = "";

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
      const val = String(v);
      this.attributes[k] = val;
      if (k === "id") this.id = val;
      if (k === "class") this.className = val;
      if (k === "disabled") this.disabled = true;
      if (k === "href") this.href = val;
    }
    removeAttribute(k: string) {
      delete this.attributes[k];
      if (k === "disabled") this.disabled = false;
    }
    getAttribute(k: string) {
      if (k === "id" && this.id) return this.id;
      if (k === "class" && this.className) return this.className;
      return this.attributes[k] ?? null;
    }
    getAttributeNames() {
      const names = new Set(Object.keys(this.attributes));
      if (this.id) names.add("id");
      if (this.className) names.add("class");
      return Array.from(names);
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
      eventObj.preventDefault =
        eventObj.preventDefault ||
        (() => {
          eventObj.defaultPrevented = true;
        });
      eventObj.stopPropagation = eventObj.stopPropagation || (() => {});
      for (const fn of this.listeners[eventObj.type] || []) {
        fn(eventObj);
      }
      if (this.parentNode && eventObj.bubbles !== false) {
        this.parentNode.dispatchEvent(eventObj);
      }
      return !eventObj.defaultPrevented;
    }
    click() {
      const ok = this.dispatchEvent({ type: "click", bubbles: true });
      if (
        ok &&
        this.nodeName === "BUTTON" &&
        !this.disabled &&
        (this as any).type !== "button" &&
        (this as any).type !== "reset"
      ) {
        let cur: MiniNode | null = this.parentNode;
        while (cur && cur.nodeName !== "FORM") {
          cur = cur.parentNode;
        }
        if (cur) {
          cur.dispatchEvent({ type: "submit", bubbles: true });
        }
      }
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
  class MiniHTMLButtonElement extends MiniHTMLElement {
    get type() {
      return this.attributes.type ?? "submit";
    }
    set type(v: string) {
      this.attributes.type = String(v);
    }
  }
  class MiniHTMLInputElement extends MiniHTMLElement {
    private _value = "";
    checked = false;
    required = false;
    get value() {
      return this._value;
    }
    set value(v: string) {
      this._value = v == null ? "" : String(v);
    }
    get type() {
      return this.attributes.type ?? "text";
    }
    set type(v: string) {
      this.attributes.type = String(v);
    }
  }
  class MiniHTMLFormElement extends MiniHTMLElement {}

  const body = new MiniHTMLElement(1, "BODY");
  const docEl = new MiniHTMLElement(1, "HTML");
  docEl.appendChild(body);

  const doc: any = {
    nodeType: 9,
    oninput: null,
    documentElement: docEl,
    body,
    activeElement: body,
    defaultView: null,
    createElement(tag: string) {
      const upper = tag.toUpperCase();
      if (upper === "INPUT") return new MiniHTMLInputElement(1, upper);
      if (upper === "BUTTON") return new MiniHTMLButtonElement(1, upper);
      if (upper === "FORM") return new MiniHTMLFormElement(1, upper);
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
    location: {
      origin: parsed.origin,
      href: parsed.href,
      pathname: parsed.pathname,
      search: parsed.search,
      hash: parsed.hash,
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    localStorage: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    },
    Node: MiniNode,
    Element: MiniElement,
    HTMLElement: MiniHTMLElement,
    HTMLInputElement: MiniHTMLInputElement,
    HTMLButtonElement: MiniHTMLButtonElement,
    HTMLFormElement: MiniHTMLFormElement,
    SVGElement: MiniElement,
    HTMLIFrameElement: class {},
  };
  doc.defaultView = win;

  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as any).window = win;
  (globalThis as any).document = doc;
  (globalThis as any).localStorage = win.localStorage;
  (globalThis as any).Node = MiniNode;
  (globalThis as any).Element = MiniElement;
  (globalThis as any).HTMLElement = MiniHTMLElement;
  (globalThis as any).HTMLInputElement = MiniHTMLInputElement;
  (globalThis as any).HTMLButtonElement = MiniHTMLButtonElement;
  (globalThis as any).HTMLFormElement = MiniHTMLFormElement;
  (globalThis as any).SVGElement = MiniElement;
  (globalThis as any).HTMLIFrameElement = class {};

  function setInputValue(input: any, value: string) {
    const desc = Object.getOwnPropertyDescriptor(MiniHTMLInputElement.prototype, "value");
    desc?.set?.call(input, value);
    input.dispatchEvent({ type: "input", bubbles: true });
    input.dispatchEvent({ type: "change", bubbles: true });
  }

  return { doc, body, win, setInputValue };
}

function resetMocks() {
  vi.clearAllMocks();
  authListeners.length = 0;
  mockPathname.value = "/";
  mockGetSession.mockResolvedValue({ data: { session: null } });
  mockOnAuthStateChange.mockImplementation((cb: (event: string, session: any) => void) => {
    authListeners.push(cb);
    return {
      data: {
        subscription: {
          unsubscribe: vi.fn(),
        },
      },
    };
  });
  mockSignOut.mockResolvedValue({ error: null });
}

import ReactDOMServer from "react-dom/server";
import fs from "fs";
import path from "path";
import { LanguageProvider } from "@/components/language-provider";
import { Navbar } from "@/components/navbar";
import RootLayout from "@/app/layout";
import { AdminShell } from "@/components/admin/admin-shell";
import LoginPage from "@/app/auth/login/page";
import RegisterPage from "@/app/auth/register/page";
import ResetPasswordPage from "@/app/auth/reset-password/page";
import HistoryPage from "@/app/history/page";
import ProfilePage from "@/app/profile/page";
import {
  AuthProfileProvider,
  useAuthProfile,
  useOptionalAuthProfile,
} from "@/components/auth-provider";

describe("AuthProfileProvider deduplication, loading, and suspension handling", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("initializes loading: true, deduplicates concurrent profile fetches for the same access token across multiple consumers, and resolves active profile", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    let resolveSession!: (val: any) => void;
    const sessionPromise = new Promise((res) => {
      resolveSession = res;
    });
    mockGetSession.mockReturnValueOnce(sessionPromise);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "admin-1",
          email: "admin@qcu.edu.ph",
          fullName: "QCU Campus Administrator",
          role: "admin",
          status: "active",
        },
      }),
    });
    globalThis.fetch = fetchMock as any;

    const observedStates: Array<{ loading: boolean; role?: string; token?: string | null }> = [];

    function ConsumerA() {
      const ctx = useAuthProfile();
      observedStates.push({
        loading: ctx.loading,
        role: ctx.profile?.role,
        token: ctx.accessToken,
      });
      return <span data-testid="consumer-a">{ctx.loading ? "loading" : ctx.profile?.fullName}</span>;
    }

    function ConsumerB() {
      const ctx = useOptionalAuthProfile();
      return <span data-testid="consumer-b">{ctx?.profile?.role ?? "none"}</span>;
    }

    await act(async () => {
      root.render(
        <AuthProfileProvider>
          <ConsumerA />
          <ConsumerB />
        </AuthProfileProvider>
      );
    });

    expect(observedStates[0]).toEqual({
      loading: true,
      role: undefined,
      token: null,
    });
    expect(container.textContent).toContain("loading");

    const mockSession = {
      access_token: "tok-admin-1",
      user: {
        id: "admin-1",
        email: "admin@qcu.edu.ph",
        user_metadata: { role: "urban_farmer" },
      },
    };

    await act(async () => {
      resolveSession({ data: { session: mockSession } });
      // Also simulate Supabase firing INITIAL_SESSION / SIGNED_IN concurrently with the same token
      for (const listener of authListeners) {
        listener("INITIAL_SESSION", mockSession);
      }
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/profile", {
      headers: { Authorization: "Bearer tok-admin-1" },
    });
    expect(container.textContent).toContain("QCU Campus Administrator");
    expect(container.textContent).toContain("admin");

    await act(async () => {
      root.unmount();
    });
  });

  it("handles 403 ACCOUNT_SUSPENDED by signing out and keeping isSuspended: true", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const mockSession = {
      access_token: "tok-suspended",
      user: { id: "farmer-susp", email: "susp@qcu.edu.ph" },
    };
    mockGetSession.mockResolvedValueOnce({ data: { session: mockSession } });
    mockSignOut.mockImplementation(async () => {
      for (const listener of authListeners) {
        listener("SIGNED_OUT", null);
      }
      return { error: null };
    });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ code: "ACCOUNT_SUSPENDED" }),
    }) as any;

    function StatusReader() {
      const { loading, isSuspended, profile, accessToken } = useAuthProfile();
      return (
        <div>
          {loading ? "loading" : isSuspended ? "suspended" : "active"}|
          {profile ? profile.email : "no-profile"}|
          {accessToken || "no-token"}
        </div>
      );
    }

    await act(async () => {
      root.render(
        <AuthProfileProvider>
          <StatusReader />
        </AuthProfileProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("suspended|no-profile|no-token");

    await act(async () => {
      root.unmount();
    });
  });

  it("falls back safely to urban_farmer without trusting user_metadata.role when profile endpoint fails", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const mockSession = {
      access_token: "tok-500",
      user: {
        id: "farmer-1",
        email: "farmer@qcu.edu.ph",
        user_metadata: { full_name: "Juan Farmer", role: "admin" },
      },
    };
    mockGetSession.mockResolvedValueOnce({ data: { session: mockSession } });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "DB down" }),
    }) as any;

    function RoleReader() {
      const { profile, loading } = useAuthProfile();
      return <span>{loading ? "loading" : `${profile?.fullName}:${profile?.role}`}</span>;
    }

    await act(async () => {
      root.render(
        <AuthProfileProvider>
          <RoleReader />
        </AuthProfileProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toBe("Juan Farmer:urban_farmer");

    await act(async () => {
      root.unmount();
    });
  });

  it("maps createdAt on AuthProfile (server and fallback) and refreshProfile forces fresh fetch for live updates", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const mockSession = {
      access_token: "tok-refresh-1",
      user: {
        id: "farmer-refresh-1",
        email: "maria@qcu.edu.ph",
        created_at: "2026-09-15T10:00:00.000Z",
        user_metadata: { full_name: "Maria Old" },
      },
    };
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          profile: {
            id: "farmer-refresh-1",
            email: "maria@qcu.edu.ph",
            fullName: "Maria Old",
            role: "urban_farmer",
            status: "active",
            createdAt: "2026-09-15T10:05:00.000Z",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          profile: {
            id: "farmer-refresh-1",
            email: "maria@qcu.edu.ph",
            fullName: "Maria Updated",
            role: "urban_farmer",
            status: "active",
            createdAt: "2026-09-15T10:05:00.000Z",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: "temporary error" }),
      });
    globalThis.fetch = fetchMock as any;

    let triggerRefresh!: () => Promise<any>;
    function ProfileReader() {
      const { profile, loading, refreshProfile } = useAuthProfile();
      triggerRefresh = refreshProfile;
      return (
        <div>
          <span data-testid="name">{loading ? "loading" : profile?.fullName}</span>|
          <span data-testid="created">{profile?.createdAt ?? "missing"}</span>
        </div>
      );
    }

    await act(async () => {
      root.render(
        <AuthProfileProvider>
          <ProfileReader />
        </AuthProfileProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toBe("Maria Old|2026-09-15T10:05:00.000Z");

    await act(async () => {
      await triggerRefresh();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(container.textContent).toBe("Maria Updated|2026-09-15T10:05:00.000Z");

    await act(async () => {
      await triggerRefresh();
    });

    // On fallback after 500, createdAt preserves session.user.created_at
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(container.textContent).toBe("Maria Old|2026-09-15T10:00:00.000Z");

    await act(async () => {
      root.unmount();
    });
  });
});

describe("RootLayout and Navbar shared auth integration, loading state, and admin name display", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("RootLayout mounts AuthProfileProvider inside LanguageProvider, keeps pb-24 on main, adds pb-28 md:pb-6 on footer, and sets overflow-x-hidden on body", () => {
    const html = ReactDOMServer.renderToString(
      <RootLayout>
        <div data-testid="page-child">Hello</div>
      </RootLayout>
    );

    expect(html).toContain('lang="en"');
    expect(html).toContain("overflow-x-hidden");
    expect(html).toContain('class="flex-1 pb-24 md:pb-0"');
    expect(html).toContain("pb-28 md:pb-6");
    expect(html).toContain("Leaf Disease &amp; Pest Guide");
    expect(html).toContain("Practical 3-Step IPM Care");
    expect(html).not.toContain("DINOv3 ViT-B/16 Metric Taxonomy");
    // While AuthProfileProvider initializes loading=true, Navbar must NOT flash Sign In
    expect(html).not.toContain("Sign In");
    expect(html).toContain("animate-pulse");
  });

  it("Navbar inside AuthProfileProvider suppresses Sign In flash during loading and widens display name for QCU Campus Administrator", async () => {
    const { body, doc } = installMinimalDom();
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    let resolveSession!: (val: any) => void;
    mockGetSession.mockReturnValueOnce(
      new Promise((res) => {
        resolveSession = res;
      })
    );

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "admin-1",
          email: "admin@qcu.edu.ph",
          fullName: "QCU Campus Administrator",
          role: "admin",
          status: "active",
        },
      }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
          </AuthProfileProvider>
        </LanguageProvider>
      );
    });

    // Before getSession resolves, Sign In must NOT flash
    expect(container.textContent).not.toContain("Sign In");

    await act(async () => {
      resolveSession({
        data: {
          session: {
            access_token: "tok-admin",
            user: { id: "admin-1", email: "admin@qcu.edu.ph" },
          },
        },
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("QCU Campus Administrator");
    expect(container.textContent).toContain("Admin");

    const nameSpans = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "SPAN" && n.textContent.includes("QCU Campus Administrator")
    );
    expect(nameSpans.length).toBeGreaterThanOrEqual(1);
    expect(nameSpans[0].className).toContain("max-w-[220px]");
    expect(nameSpans[0].className).toContain("lg:max-w-[260px]");
    expect(nameSpans[0].className).not.toContain("max-w-[140px]");

    await act(async () => {
      root.unmount();
    });
  });

  it("Navbar redirects non-admin routes to /auth/login?suspended=1 when session is suspended", async () => {
    mockPathname.value = "/scan";
    const { body, doc } = installMinimalDom("http://localhost:3000/scan");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "tok-susp",
          user: { id: "u-susp", email: "susp@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ code: "ACCOUNT_SUSPENDED" }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockPush).toHaveBeenCalledWith("/auth/login?suspended=1");

    await act(async () => {
      root.unmount();
    });
  });
});

describe("AdminShell shared auth deduplication, unauthenticated redirect, and semantic HTML", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("shares AuthProfileProvider with Navbar without duplicate profile fetches, omits nested <main>, and never nests <button> inside <a>", async () => {
    mockPathname.value = "/admin";
    const { body, doc } = installMinimalDom("http://localhost:3000/admin");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "tok-admin-shell",
          user: { id: "admin-1", email: "admin@qcu.edu.ph" },
        },
      },
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "admin-1",
          email: "admin@qcu.edu.ph",
          fullName: "QCU Campus Administrator",
          role: "admin",
          status: "active",
        },
      }),
    });
    globalThis.fetch = fetchMock as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
            <main>
              <AdminShell>
                <div data-testid="admin-content">Dashboard Content</div>
              </AdminShell>
            </main>
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Dashboard Content");

    // Re-rendering AdminShell on navigation to /admin/scans must reuse shared context without refetching
    mockPathname.value = "/admin/scans";
    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
            <main>
              <AdminShell>
                <div data-testid="admin-content">Scans Explorer Content</div>
              </AdminShell>
            </main>
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Scans Explorer Content");

    const mains = container.querySelectorAll((n: any) => n.nodeName === "MAIN");
    expect(mains).toHaveLength(1);

    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });

  it("redirects unauthenticated visitors via router.replace to /auth/login?next=... and renders Redirecting to Sign In... instead of Access Denied", async () => {
    mockPathname.value = "/admin/scans";
    const { body, doc } = installMinimalDom("http://localhost:3000/admin/scans");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValueOnce({ data: { session: null } });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <AdminShell>
              <div>Protected</div>
            </AdminShell>
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockReplace).toHaveBeenCalledWith("/auth/login?next=%2Fadmin%2Fscans");
    expect(container.textContent).toContain("Redirecting to Sign In...");
    expect(container.textContent).not.toContain("Access Denied");
    expect(container.textContent).not.toContain("Protected");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders Access Denied (without redirecting) for signed-in non-admin Urban Farmer accounts with no nested <button> in <Link>", async () => {
    mockPathname.value = "/admin/users";
    const { body, doc } = installMinimalDom("http://localhost:3000/admin/users");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "tok-farmer",
          user: { id: "farmer-1", email: "farmer@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "farmer-1",
          email: "farmer@qcu.edu.ph",
          fullName: "Juan Farmer",
          role: "urban_farmer",
          status: "active",
        },
      }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <AdminShell>
              <div>Protected</div>
            </AdminShell>
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockReplace).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Access Denied");
    expect(container.textContent).toContain("Return to Leaf Scanner");
    expect(container.textContent).not.toContain("Protected");

    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });

  it("renders Account Suspended card with no nested <button> in <Link> when account is suspended", async () => {
    mockPathname.value = "/admin";
    const { body, doc } = installMinimalDom("http://localhost:3000/admin");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "tok-susp-admin",
          user: { id: "admin-susp", email: "susp@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ code: "ACCOUNT_SUSPENDED" }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <AdminShell>
              <div>Protected</div>
            </AdminShell>
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockReplace).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Account Suspended");
    expect(container.textContent).toContain("Return to Sign In");

    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });
});

describe("LoginPage password toggle, Forgot Password link, and safe ?next redirect", () => {
  beforeEach(() => {
    resetMocks();
  });

  it("renders Forgot Password? link to /auth/reset-password and accessible 48px show/hide password toggle", async () => {
    const { body, doc } = installMinimalDom("http://localhost:3000/auth/login");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider>
          <LoginPage />
        </LanguageProvider>
      );
    });

    const forgotLink = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "A" &&
        n.href === "/auth/reset-password" &&
        n.textContent.includes("Forgot Password?")
    );
    expect(forgotLink).toHaveLength(1);

    const passwordInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-password"
    )[0] as any;
    expect(passwordInput).toBeDefined();
    expect(passwordInput.type).toBe("password");

    const toggleBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show password"
    )[0] as any;
    expect(toggleBtn).toBeDefined();
    expect(toggleBtn.type).toBe("button");
    expect(toggleBtn.className).toContain("min-h-[48px]");
    expect(toggleBtn.className).toContain("min-w-[48px]");

    await act(async () => {
      toggleBtn.click();
    });

    expect(passwordInput.type).toBe("text");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Hide password");

    await act(async () => {
      toggleBtn.click();
    });

    expect(passwordInput.type).toBe("password");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Show password");

    const loginSrc = fs.readFileSync(
      path.resolve(__dirname, "../app/auth/login/page.tsx"),
      "utf-8"
    );
    expect(loginSrc).not.toContain("DiagnosticLanguageToggle");
    expect(loginSrc).not.toContain("Campus Email Address");
    expect(loginSrc).toContain("pb-24 md:pb-10");
    expect(container.textContent).toContain("Email Address");
    expect(container.textContent).not.toContain("Campus Email Address");
    const loginEmailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-email"
    )[0] as any;
    expect(loginEmailInput.getAttribute("placeholder")).toBe(
      "farmer@qcu.edu.ph or personal email"
    );

    await act(async () => {
      root.unmount();
    });
  });

  it("honors safe internal ?next=/admin/scans after login and rejects unsafe external ?next values", async () => {
    const { body, doc, win, setInputValue } = installMinimalDom(
      "http://localhost:3000/auth/login?next=%2Fadmin%2Fscans"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockSignInWithPassword.mockResolvedValue({
      data: { session: { access_token: "tok-login", user: { id: "u1" } } },
      error: null,
    });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <LoginPage />
        </LanguageProvider>
      );
    });

    const emailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-email"
    )[0];
    const passwordInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-password"
    )[0];
    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(emailInput, "admin@qcu.edu.ph");
      setInputValue(passwordInput, "secret123");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "admin@qcu.edu.ph",
      password: "secret123",
    });
    expect(mockPush).toHaveBeenCalledWith("/admin/scans");

    // Unsafe protocol-relative //evil.com must fall back to /scan
    mockPush.mockClear();
    win.location.search = "?next=//evil.com";

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockPush).toHaveBeenCalledWith("/scan");

    // Unsafe https://evil.com must fall back to /scan
    mockPush.mockClear();
    win.location.search = "?next=https://evil.com";

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockPush).toHaveBeenCalledWith("/scan");

    await act(async () => {
      root.unmount();
    });
  });
});

describe("RegisterPage password toggles and confirm-password validation", () => {
  beforeEach(() => {
    resetMocks();
  });

  it("renders 48px show/hide toggles for password & confirm-password and blocks mismatched passwords before signUp", async () => {
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/auth/register"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockSignUp.mockResolvedValue({
      data: { session: null, user: { id: "new-farmer" } },
      error: null,
    });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <RegisterPage />
        </LanguageProvider>
      );
    });

    const nameInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-fullname"
    )[0];
    const emailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-email"
    )[0];
    const passInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-password"
    )[0] as any;
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-confirm-password"
    )[0] as any;

    expect(passInput).toBeDefined();
    expect(confirmInput).toBeDefined();
    expect(passInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    const passToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show password"
    )[0] as any;
    const confirmToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show confirm password"
    )[0] as any;

    expect(passToggle).toBeDefined();
    expect(passToggle.className).toContain("min-h-[48px]");
    expect(passToggle.className).toContain("min-w-[48px]");
    expect(confirmToggle).toBeDefined();
    expect(confirmToggle.className).toContain("min-h-[48px]");
    expect(confirmToggle.className).toContain("min-w-[48px]");

    await act(async () => {
      passToggle.click();
      confirmToggle.click();
    });
    expect(passInput.type).toBe("text");
    expect(confirmInput.type).toBe("text");

    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(nameInput, "Juan Dela Cruz");
      setInputValue(emailInput, "juan@qcu.edu.ph");
      setInputValue(passInput, "secret123");
      setInputValue(confirmInput, "different999");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
    });

    expect(mockSignUp).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Passwords do not match");

    await act(async () => {
      setInputValue(confirmInput, "secret123");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignUp).toHaveBeenCalledWith({
      email: "juan@qcu.edu.ph",
      password: "secret123",
      options: {
        data: {
          full_name: "Juan Dela Cruz",
          role: "urban_farmer",
        },
      },
    });

    const registerSrc = fs.readFileSync(
      path.resolve(__dirname, "../app/auth/register/page.tsx"),
      "utf-8"
    );
    expect(registerSrc).not.toContain("DiagnosticLanguageToggle");
    expect(registerSrc).not.toContain("Campus Email Address");
    expect(registerSrc).not.toContain("campus email address");
    expect(registerSrc).toContain("pb-24 md:pb-10");
    expect(container.textContent).toContain("Email Address");
    expect(container.textContent).not.toContain("Campus Email Address");
    expect(emailInput.getAttribute("placeholder")).toBe(
      "farmer@qcu.edu.ph or personal email"
    );

    await act(async () => {
      root.unmount();
    });
  });
});

describe("ResetPasswordPage recovery request and password update modes", () => {
  beforeEach(() => {
    resetMocks();
  });

  it("requests resetPasswordForEmail with /auth/reset-password redirectTo and displays QCU campus-coordinator fallback when SMTP or rate limit fails", async () => {
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/auth/reset-password"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockResetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <ResetPasswordPage />
        </LanguageProvider>
      );
      await Promise.resolve();
    });

    const emailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "reset-email"
    )[0];
    expect(emailInput).toBeDefined();
    expect(container.textContent).toContain("Email Address");
    expect(container.textContent).not.toContain("Campus Email Address");
    expect(container.textContent).not.toMatch(/campus email|campus account/i);
    expect(emailInput.getAttribute("placeholder")).toBe(
      "farmer@qcu.edu.ph or personal email"
    );

    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(emailInput, "farmer@qcu.edu.ph");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockResetPasswordForEmail).toHaveBeenCalledWith(
      "farmer@qcu.edu.ph",
      { redirectTo: "http://localhost:3000/auth/reset-password" }
    );
    expect(container.textContent).toContain("reset");

    // Simulate SMTP / rate-limit failure
    mockResetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: { message: "Email rate limit exceeded" },
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toMatch(/campus coordinator|QCU urban agriculture coordinator/i);

    const resetSrc = fs.readFileSync(
      path.resolve(__dirname, "../app/auth/reset-password/page.tsx"),
      "utf-8"
    );
    expect(resetSrc).not.toContain("DiagnosticLanguageToggle");
    expect(resetSrc).not.toMatch(/campus email/i);
    expect(resetSrc).not.toContain("Campus Email Address");
    expect(resetSrc).not.toContain("campus account");
    expect(resetSrc).toContain("Email Address");
    expect(resetSrc).toContain("farmer@qcu.edu.ph or personal email");
    expect(resetSrc).toContain("verify your account");

    await act(async () => {
      root.unmount();
    });
  });

  it("switches to password update mode on active recovery session, toggles visibility, validates confirmation match, and calls updateUser", async () => {
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/auth/reset-password#type=recovery"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-recovery",
          user: { id: "farmer-1", email: "farmer@qcu.edu.ph" },
        },
      },
    });
    mockUpdateUser.mockResolvedValue({ data: { user: { id: "farmer-1" } }, error: null });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <ResetPasswordPage />
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const newPassInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "reset-new-password"
    )[0] as any;
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "reset-confirm-password"
    )[0] as any;

    expect(newPassInput).toBeDefined();
    expect(confirmInput).toBeDefined();
    expect(newPassInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    const newToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show new password"
    )[0] as any;
    const confirmToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show confirm password"
    )[0] as any;

    expect(newToggle).toBeDefined();
    expect(newToggle.className).toContain("min-h-[48px]");
    expect(newToggle.className).toContain("min-w-[48px]");
    expect(confirmToggle).toBeDefined();
    expect(confirmToggle.className).toContain("min-h-[48px]");
    expect(confirmToggle.className).toContain("min-w-[48px]");

    await act(async () => {
      newToggle.click();
    });
    expect(newPassInput.type).toBe("text");

    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(newPassInput, "NewPass123!");
      setInputValue(confirmInput, "Mismatch123!");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
    });

    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Passwords do not match");

    await act(async () => {
      setInputValue(confirmInput, "NewPass123!");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockUpdateUser).toHaveBeenCalledWith({ password: "NewPass123!" });
    expect(container.textContent).toContain("updated");

    await act(async () => {
      root.unmount();
    });
  });

  it("transitions from request mode to update mode when PASSWORD_RECOVERY auth event fires", async () => {
    const { body, doc } = installMinimalDom(
      "http://localhost:3000/auth/reset-password"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({ data: { session: null } });

    await act(async () => {
      root.render(
        <LanguageProvider>
          <ResetPasswordPage />
        </LanguageProvider>
      );
      await Promise.resolve();
    });

    expect(
      container.querySelectorAll((n: any) => n.nodeName === "INPUT" && n.id === "reset-email")
    ).toHaveLength(1);

    await act(async () => {
      for (const listener of authListeners) {
        listener("PASSWORD_RECOVERY", {
          access_token: "tok-recovery-event",
          user: { id: "farmer-1", email: "farmer@qcu.edu.ph" },
        });
      }
      await Promise.resolve();
    });

    expect(
      container.querySelectorAll(
        (n: any) => n.nodeName === "INPUT" && n.id === "reset-new-password"
      )
    ).toHaveLength(1);

    await act(async () => {
      root.unmount();
    });
  });
});

describe("Ticket 03 Seam 1: Navbar and History /profile navigation and role fallbacks", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("links desktop identity chip and mobile My Profile entry to /profile, uses Urban Farmer / Admin fallbacks without Campus User, and keeps zero nested buttons or language toggles", async () => {
    mockPathname.value = "/profile";
    const { body, doc } = installMinimalDom("http://localhost:3000/profile");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-blank-farmer",
          user: { id: "farmer-blank", email: "" },
        },
      },
    });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "farmer-blank",
          email: "",
          fullName: "   ",
          role: "urban_farmer",
          status: "active",
        },
      }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    // Desktop identity block links to /profile with active state and Urban Farmer fallback (never Campus User)
    expect(container.textContent).not.toContain("Campus User");
    expect(container.textContent).toContain("Urban Farmer");
    expect(container.textContent).not.toContain("Language selector");

    const desktopProfileLinks = container.querySelectorAll(
      (n: any) => n.nodeName === "A" && n.href === "/profile"
    );
    expect(desktopProfileLinks.length).toBeGreaterThanOrEqual(1);
    expect(desktopProfileLinks[0].className).toContain("bg-white/20");

    // Open mobile menu and verify My Profile entry
    const menuBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" && n.getAttribute("aria-label") === "Open menu"
    )[0];
    expect(menuBtn).toBeDefined();

    await act(async () => {
      menuBtn.click();
    });

    const mobileProfileLinks = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "A" &&
        n.href === "/profile" &&
        n.textContent.includes("My Profile")
    );
    expect(mobileProfileLinks).toHaveLength(1);
    expect(mobileProfileLinks[0].className).toContain("min-h-[48px]");

    // Zero <button> nested inside <a>
    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    // Admin blank-name fallback renders "Admin" rather than "Campus User"
    const adminHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <Navbar
          initialProfile={{
            id: "admin-blank",
            email: "",
            fullName: "",
            role: "admin",
          }}
        />
      </LanguageProvider>
    );
    expect(adminHtml).toContain("Admin");
    expect(adminHtml).not.toContain("Campus User");

    // Navbar source must never include DiagnosticLanguageToggle or Campus User
    const navbarSrc = fs.readFileSync(
      path.resolve(__dirname, "../components/navbar.tsx"),
      "utf-8"
    );
    expect(navbarSrc).not.toContain("DiagnosticLanguageToggle");
    expect(navbarSrc).not.toContain("Campus User");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders My Profile link in /history header only when authenticated and never nests <button> inside <a>", () => {
    const authedHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <HistoryPage initialScans={[]} initialIsAuthenticated={true} />
      </LanguageProvider>
    );
    expect(authedHtml).toContain('href="/profile"');
    expect(authedHtml).toContain("My Profile");
    expect(authedHtml).not.toMatch(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<button\b/i);

    const filAuthedHtml = ReactDOMServer.renderToString(
      <LanguageProvider initialLanguage="fil">
        <HistoryPage initialScans={[]} initialIsAuthenticated={true} />
      </LanguageProvider>
    );
    expect(filAuthedHtml).toContain('href="/profile"');
    expect(filAuthedHtml).toContain("Profile Ko");
    expect(filAuthedHtml).not.toContain("Aking Profile");
    expect(filAuthedHtml).not.toContain("My Profile");

    const guestHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <HistoryPage initialScans={[]} initialIsAuthenticated={false} />
      </LanguageProvider>
    );
    expect(guestHtml).not.toContain('href="/profile"');
    expect(guestHtml).not.toContain("My Profile");
  });
});

describe("Ticket 03 Seam 2: /profile auth guard, suspension lockout, botanical summary, and inline fullName sync", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("redirects signed-out guests from /profile to /auth/login?next=/profile without fetching summary", async () => {
    mockPathname.value = "/profile";
    const { body, doc } = installMinimalDom("http://localhost:3000/profile");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({ data: { session: null } });
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockReplace).toHaveBeenCalledWith("/auth/login?next=/profile");
    expect(container.textContent).toContain("Redirecting to Sign In...");
    expect(container.textContent).not.toContain("Personal Scan Summary");
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      root.unmount();
    });
  });

  it("blocks suspended users on /profile, signs out session, and hides profile forms", async () => {
    mockPathname.value = "/profile";
    const { body, doc } = installMinimalDom("http://localhost:3000/profile");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-susp-profile",
          user: { id: "farmer-susp", email: "susp@qcu.edu.ph" },
        },
      },
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ code: "ACCOUNT_SUSPENDED" }),
    });
    globalThis.fetch = fetchMock as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Account Suspended");
    expect(container.textContent).toContain("Return to Sign In");
    expect(container.textContent).not.toContain("Personal Scan Summary");
    expect(container.textContent).not.toContain("Change Password");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.unmount();
    });
  });

  it("renders botanical initials, read-only metadata, Personal Scan Summary, coordinator notice, and updates Navbar live after PATCH /api/auth/profile", async () => {
    mockPathname.value = "/profile";
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/profile"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-farmer-profile",
          user: {
            id: "farmer-1",
            email: "maria@qcu.edu.ph",
            created_at: "2026-09-15T10:05:00.000Z",
          },
        },
      },
    });

    let currentFullName = "Maria Santos";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/auth/profile" && (!init?.method || init.method === "GET")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-1",
              email: "maria@qcu.edu.ph",
              fullName: currentFullName,
              role: "urban_farmer",
              status: "active",
              createdAt: "2026-09-15T10:05:00.000Z",
            },
          }),
        };
      }
      if (url === "/api/auth/profile?include=summary") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-1",
              email: "maria@qcu.edu.ph",
              fullName: currentFullName,
              role: "urban_farmer",
              status: "active",
              createdAt: "2026-09-15T10:05:00.000Z",
            },
            scanSummary: {
              totalScans: 7,
              lastScanAt: "2026-11-18T14:30:00.000Z",
              byCrop: {
                Tomato: 4,
                Eggplant: 2,
                Okra: 1,
              },
            },
          }),
        };
      }
      if (url === "/api/auth/profile" && init?.method === "PATCH") {
        const parsed = JSON.parse(String(init.body));
        currentFullName = parsed.fullName;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-1",
              email: "maria@qcu.edu.ph",
              fullName: currentFullName,
              role: "urban_farmer",
              status: "active",
              createdAt: "2026-09-15T10:05:00.000Z",
            },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    globalThis.fetch = fetchMock as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    // Botanical initials monogram, metadata, and coordinator notice (no self-delete)
    const initialsBadge = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "profile-initials-badge"
    )[0];
    expect(initialsBadge).toBeDefined();
    expect(initialsBadge.textContent).toBe("MS");
    expect(container.textContent).toContain("maria@qcu.edu.ph");
    expect(container.textContent).toContain("Urban Farmer");
    expect(container.textContent).toContain("Active");
    expect(container.textContent).toContain("2026");
    expect(container.textContent).toMatch(/QCU urban agriculture coordinator/i);
    expect(container.textContent).not.toContain("Delete Account");
    expect(container.textContent).not.toContain("Open Admin Console");
    expect(container.textContent).not.toContain("Language selector");

    // Personal Scan Summary counts & View Saved Scans link
    expect(container.textContent).toContain("Personal Scan Summary");
    const totalEl = container.querySelectorAll(
      (n: any) => n.attributes?.["data-testid"] === "profile-total-scans"
    )[0];
    expect(totalEl?.textContent).toContain("7");
    expect(
      container.querySelectorAll(
        (n: any) => n.attributes?.["data-testid"] === "profile-crop-count-tomato"
      )[0]?.textContent
    ).toContain("4");
    expect(
      container.querySelectorAll(
        (n: any) => n.attributes?.["data-testid"] === "profile-crop-count-eggplant"
      )[0]?.textContent
    ).toContain("2");
    expect(
      container.querySelectorAll(
        (n: any) => n.attributes?.["data-testid"] === "profile-crop-count-okra"
      )[0]?.textContent
    ).toContain("1");
    expect(
      container.querySelectorAll(
        (n: any) =>
          n.nodeName === "A" &&
          n.href === "/history" &&
          n.textContent.includes("View Saved Scans")
      )
    ).toHaveLength(1);

    // Inline fullName validation (<2 chars rejected locally without PATCH)
    const nameInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-fullname"
    )[0] as any;
    const saveNameBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.type === "submit" &&
        n.textContent.includes("Save Name")
    )[0];
    expect(nameInput).toBeDefined();
    expect(saveNameBtn).toBeDefined();

    await act(async () => {
      setInputValue(nameInput, "A");
    });
    await act(async () => {
      saveNameBtn.click();
      await Promise.resolve();
    });

    const patchCallsBefore = fetchMock.mock.calls.filter(
      (c) => (c[1] as any)?.method === "PATCH"
    );
    expect(patchCallsBefore).toHaveLength(0);
    expect(container.textContent).toContain("between 2 and 100 characters");

    // Valid name update triggers PATCH /api/auth/profile + refreshProfile() -> Navbar updates
    await act(async () => {
      setInputValue(nameInput, "  Maria Clara Reyes  ");
    });
    await act(async () => {
      saveNameBtn.click();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const patchCallsAfter = fetchMock.mock.calls.filter(
      (c) => (c[1] as any)?.method === "PATCH"
    );
    expect(patchCallsAfter).toHaveLength(1);
    expect(patchCallsAfter[0][0]).toBe("/api/auth/profile");
    expect(JSON.parse(String((patchCallsAfter[0][1] as any).body))).toEqual({
      fullName: "Maria Clara Reyes",
    });

    const navbarNameSpans = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "SPAN" &&
        n.className.includes("max-w-[220px]") &&
        n.textContent.includes("Maria Clara Reyes")
    );
    expect(navbarNameSpans).toHaveLength(1);
    expect(initialsBadge.textContent).toBe("MR");

    // Source contracts on /profile
    const profileSrc = fs.readFileSync(
      path.resolve(__dirname, "../app/profile/page.tsx"),
      "utf-8"
    );
    expect(profileSrc).not.toContain("DiagnosticLanguageToggle");
    expect(profileSrc).toContain("pb-24 md:pb-10");
    expect(profileSrc).toContain("min-h-[48px]");

    // Zero <button> nested inside <a>
    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });
});

describe("Ticket 03 Seam 3: /profile current-password-verified password change and Admin Console shortcut", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("validates password fields, enforces 48px show/hide toggles, verifies current password via signInWithPassword before updateUser, and blocks updateUser on wrong current password", async () => {
    mockPathname.value = "/profile";
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/profile"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-pw-farmer",
          user: { id: "farmer-1", email: "maria@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn(async (url: string) => {
      if (url === "/api/auth/profile") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-1",
              email: "maria@qcu.edu.ph",
              fullName: "Maria Santos",
              role: "urban_farmer",
              status: "active",
              createdAt: "2026-09-15T10:05:00.000Z",
            },
          }),
        };
      }
      if (url === "/api/auth/profile?include=summary") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-1",
              email: "maria@qcu.edu.ph",
              fullName: "Maria Santos",
              role: "urban_farmer",
              status: "active",
              createdAt: "2026-09-15T10:05:00.000Z",
            },
            scanSummary: {
              totalScans: 0,
              lastScanAt: null,
              byCrop: { Tomato: 0, Eggplant: 0, Okra: 0 },
            },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const currentInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-current-password"
    )[0] as any;
    const newInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-new-password"
    )[0] as any;
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-confirm-password"
    )[0] as any;

    expect(currentInput).toBeDefined();
    expect(newInput).toBeDefined();
    expect(confirmInput).toBeDefined();
    expect(currentInput.type).toBe("password");
    expect(newInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    const currentToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show current password"
    )[0] as any;
    const newToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show new password"
    )[0] as any;
    const confirmToggle = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.getAttribute("aria-label") === "Show confirm password"
    )[0] as any;

    for (const btn of [currentToggle, newToggle, confirmToggle]) {
      expect(btn).toBeDefined();
      expect(btn.type).toBe("button");
      expect(btn.className).toContain("min-h-[48px]");
      expect(btn.className).toContain("min-w-[48px]");
    }

    await act(async () => {
      currentToggle.click();
      newToggle.click();
      confirmToggle.click();
    });
    expect(currentInput.type).toBe("text");
    expect(newInput.type).toBe("text");
    expect(confirmInput.type).toBe("text");
    expect(currentToggle.getAttribute("aria-label")).toBe("Hide current password");

    const updatePassBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.type === "submit" &&
        n.textContent.includes("Update Password")
    )[0];
    expect(updatePassBtn).toBeDefined();

    // 1. Short new password blocked locally
    await act(async () => {
      setInputValue(currentInput, "oldpass123");
      setInputValue(newInput, "123");
      setInputValue(confirmInput, "123");
    });
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
    });
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(container.textContent).toContain("at least 6 characters");

    // 2. Mismatched confirm password blocked locally
    await act(async () => {
      setInputValue(newInput, "newpass123");
      setInputValue(confirmInput, "different123");
    });
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
    });
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(container.textContent).toContain("do not match");

    // 3. Wrong current password blocks updateUser
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: "Invalid login credentials" },
    });
    await act(async () => {
      setInputValue(currentInput, "wrong-current");
      setInputValue(newInput, "newpass123");
      setInputValue(confirmInput, "newpass123");
    });
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "maria@qcu.edu.ph",
      password: "wrong-current",
    });
    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(container.textContent).toMatch(/current password is incorrect/i);

    // 4. Valid current password verifies first, then calls updateUser and clears inputs
    const callOrder: string[] = [];
    mockSignInWithPassword.mockImplementationOnce(async () => {
      callOrder.push("signInWithPassword");
      return {
        data: {
          session: {
            access_token: "tok-pw-farmer",
            user: { id: "farmer-1", email: "maria@qcu.edu.ph" },
          },
        },
        error: null,
      };
    });
    mockUpdateUser.mockImplementationOnce(async () => {
      callOrder.push("updateUser");
      return { data: { user: { id: "farmer-1" } }, error: null };
    });

    await act(async () => {
      setInputValue(currentInput, "correct-current");
    });
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(callOrder).toEqual(["signInWithPassword", "updateUser"]);
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: "newpass123" });
    expect(container.textContent).toContain("Your password has been updated.");
    expect(currentInput.value).toBe("");
    expect(newInput.value).toBe("");
    expect(confirmInput.value).toBe("");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders Admin badge and Open Admin Console shortcut on /profile for admins without nested buttons", async () => {
    mockPathname.value = "/profile";
    const { body, doc } = installMinimalDom("http://localhost:3000/profile");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-admin-profile",
          user: { id: "admin-1", email: "admin@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn(async (url: string) => {
      if (url === "/api/auth/profile") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "admin-1",
              email: "admin@qcu.edu.ph",
              fullName: "QCU Campus Administrator",
              role: "admin",
              status: "active",
              createdAt: "2026-08-01T08:00:00.000Z",
            },
          }),
        };
      }
      if (url === "/api/auth/profile?include=summary") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "admin-1",
              email: "admin@qcu.edu.ph",
              fullName: "QCU Campus Administrator",
              role: "admin",
              status: "active",
              createdAt: "2026-08-01T08:00:00.000Z",
            },
            scanSummary: {
              totalScans: 2,
              lastScanAt: "2026-11-10T09:00:00.000Z",
              byCrop: { Tomato: 2, Eggplant: 0, Okra: 0 },
            },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("QCU Campus Administrator");
    expect(container.textContent).toContain("Admin");
    const adminLinks = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "A" &&
        n.href === "/admin" &&
        n.textContent.includes("Open Admin Console")
    );
    expect(adminLinks).toHaveLength(1);
    expect(adminLinks[0].className).toContain("min-h-[48px]");

    const linksWithNestedButtons = container.querySelectorAll((n: any) => {
      if (n.nodeName !== "A") return false;
      return n.querySelectorAll((c: any) => c.nodeName === "BUTTON").length > 0;
    });
    expect(linksWithNestedButtons).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });

  it("sets noValidate on both /profile forms so empty/short inputs render plain-language role=alert validation banners", async () => {
    mockPathname.value = "/profile";
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/profile"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-novalidate",
          user: { id: "farmer-nv", email: "nv@qcu.edu.ph" },
        },
      },
    });
    const fetchMock = vi.fn(async (url: string) => {
      if (url === "/api/auth/profile") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-nv",
              email: "nv@qcu.edu.ph",
              fullName: "Maria Santos",
              role: "urban_farmer",
              status: "active",
            },
          }),
        };
      }
      if (url === "/api/auth/profile?include=summary") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: { id: "farmer-nv", email: "nv@qcu.edu.ph", status: "active" },
            scanSummary: { totalScans: 0, lastScanAt: null, byCrop: { Tomato: 0, Eggplant: 0, Okra: 0 } },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    globalThis.fetch = fetchMock as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const forms = container.querySelectorAll((n: any) => n.nodeName === "FORM");
    expect(forms).toHaveLength(2);
    for (const form of forms) {
      expect(
        "noValidate" in form.attributes ||
          "novalidate" in form.attributes ||
          (form as any).noValidate === true
      ).toBe(true);
    }

    const nameInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-fullname"
    )[0] as any;
    const saveNameBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.type === "submit" &&
        n.textContent.includes("Save Name")
    )[0];

    await act(async () => {
      setInputValue(nameInput, "   ");
    });
    await act(async () => {
      saveNameBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain("between 2 and 100 characters");

    const updatePassBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.type === "submit" &&
        n.textContent.includes("Update Password")
    )[0];
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain("Please enter your current password.");
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
    expect(mockUpdateUser).not.toHaveBeenCalled();

    const alerts = container.querySelectorAll(
      (n: any) => n.getAttribute("role") === "alert"
    );
    expect(alerts.length).toBeGreaterThanOrEqual(2);

    await act(async () => {
      root.unmount();
    });
  });

  it("blocks updateUser and enforces suspension when /api/auth/profile returns 403 ACCOUNT_SUSPENDED after signInWithPassword", async () => {
    mockPathname.value = "/profile";
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/profile"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    const initialSession = {
      access_token: "tok-active-before-susp",
      user: { id: "farmer-susp-pw", email: "susp-pw@qcu.edu.ph" },
    };
    mockGetSession.mockResolvedValue({ data: { session: initialSession } });

    let isNowSuspended = false;
    globalThis.fetch = vi.fn(async (url: string) => {
      if (url === "/api/auth/profile" && isNowSuspended) {
        return {
          ok: false,
          status: 403,
          json: async () => ({ code: "ACCOUNT_SUSPENDED" }),
        };
      }
      if (url === "/api/auth/profile") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: "farmer-susp-pw",
              email: "susp-pw@qcu.edu.ph",
              fullName: "Suspended Mid-Session",
              role: "urban_farmer",
              status: "active",
            },
          }),
        };
      }
      if (url === "/api/auth/profile?include=summary") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: { id: "farmer-susp-pw", email: "susp-pw@qcu.edu.ph", status: "active" },
            scanSummary: { totalScans: 0, lastScanAt: null, byCrop: { Tomato: 0, Eggplant: 0, Okra: 0 } },
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <AuthProfileProvider>
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const currentInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-current-password"
    )[0] as any;
    const newInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-new-password"
    )[0] as any;
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "profile-confirm-password"
    )[0] as any;
    const updatePassBtn = container.querySelectorAll(
      (n: any) =>
        n.nodeName === "BUTTON" &&
        n.type === "submit" &&
        n.textContent.includes("Update Password")
    )[0];

    isNowSuspended = true;
    mockSignInWithPassword.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "tok-verified-now-suspended",
          user: { id: "farmer-susp-pw", email: "susp-pw@qcu.edu.ph" },
        },
      },
      error: null,
    });

    await act(async () => {
      setInputValue(currentInput, "valid-current-pw");
      setInputValue(newInput, "new-pw-123");
      setInputValue(confirmInput, "new-pw-123");
    });
    await act(async () => {
      updatePassBtn.click();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignInWithPassword).toHaveBeenCalledTimes(1);
    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Account Suspended");

    await act(async () => {
      root.unmount();
    });
  });
});

describe("R1 English-Only Boundary Immunity under initialLanguage='fil' (Auth, Navbar, ProfilePage)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("renders LoginPage errors strictly in English under initialLanguage='fil'", async () => {
    const { body, doc, setInputValue } = installMinimalDom("http://localhost:3000/auth/login");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="fil">
          <LoginPage />
        </LanguageProvider>
      );
    });

    const emailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-email"
    )[0];
    const passwordInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "login-password"
    )[0];
    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(emailInput, "farmer@qcu.edu.ph");
      setInputValue(passwordInput, "secret123");
    });

    const errorCases = [
      {
        raw: "Invalid login credentials",
        expected: "Invalid email address or password. Please verify your credentials.",
      },
      {
        raw: "Email not confirmed",
        expected: "Email address has not been confirmed yet. Please check your inbox.",
      },
      {
        raw: "Failed to fetch",
        expected: "Network communication error. Please check your internet connection.",
      },
      {
        raw: "Unexpected error",
        expected: "Failed to sign in. Please verify your credentials.",
      },
    ];

    for (const c of errorCases) {
      mockSignInWithPassword.mockResolvedValueOnce({
        data: { session: null },
        error: { message: c.raw },
      });

      await act(async () => {
        submitBtn.click();
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(container.textContent).toContain(c.expected);
      expect(container.textContent).not.toContain("Pakisuri");
      expect(container.textContent).not.toContain("Maling");
      expect(container.textContent).not.toContain("Hindi pa");
      expect(container.textContent).not.toContain("Hindi makakonekta");
      expect(container.textContent).not.toContain("Nabigong");
    }

    await act(async () => {
      root.unmount();
    });
  });

  it("renders RegisterPage validation and API errors strictly in English under initialLanguage='fil'", async () => {
    const { body, doc, setInputValue } = installMinimalDom("http://localhost:3000/auth/register");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="fil">
          <RegisterPage />
        </LanguageProvider>
      );
    });

    const nameInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-fullname"
    )[0];
    const emailInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-email"
    )[0];
    const passInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-password"
    )[0];
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "register-confirm-password"
    )[0];
    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(nameInput, "Juan Dela Cruz");
      setInputValue(emailInput, "juan@qcu.edu.ph");
      setInputValue(passInput, "secret123");
      setInputValue(confirmInput, "wrong123");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("Passwords do not match. Please verify both password fields.");
    expect(container.textContent).not.toContain("Hindi magkatugma");

    await act(async () => {
      setInputValue(confirmInput, "secret123");
    });

    const apiErrorCases = [
      {
        raw: "User already registered",
        expected: "An account with this email address already exists. Please sign in instead.",
      },
      {
        raw: "Password should be at least 6 characters",
        expected: "Password must be at least 6 characters long.",
      },
      {
        raw: "Invalid email",
        expected: "Please provide a valid email address.",
      },
    ];

    for (const c of apiErrorCases) {
      mockSignUp.mockResolvedValueOnce({
        data: { session: null, user: null },
        error: { message: c.raw },
      });

      await act(async () => {
        submitBtn.click();
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(container.textContent).toContain(c.expected);
      expect(container.textContent).not.toContain("Mayroon nang");
      expect(container.textContent).not.toContain("karakter");
      expect(container.textContent).not.toContain("wastong");
      expect(container.textContent).not.toContain("Nabigong");
    }

    await act(async () => {
      root.unmount();
    });
  });

  it("renders ResetPasswordPage password validation errors strictly in English under initialLanguage='fil'", async () => {
    const { body, doc, setInputValue } = installMinimalDom(
      "http://localhost:3000/auth/reset-password#type=recovery"
    );
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-recovery-fil",
          user: { id: "farmer-1", email: "farmer@qcu.edu.ph" },
        },
      },
    });

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="fil">
          <ResetPasswordPage />
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const newPassInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "reset-new-password"
    )[0];
    const confirmInput = container.querySelectorAll(
      (n: any) => n.nodeName === "INPUT" && n.id === "reset-confirm-password"
    )[0];
    const submitBtn = container.querySelectorAll(
      (n: any) => n.nodeName === "BUTTON" && n.type === "submit"
    )[0];

    await act(async () => {
      setInputValue(newPassInput, "123");
      setInputValue(confirmInput, "123");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("New password must be at least 6 characters long.");
    expect(container.textContent).not.toContain("Dapat hindi bababa");

    await act(async () => {
      setInputValue(newPassInput, "ValidPass123!");
      setInputValue(confirmInput, "DifferentPass!");
    });

    await act(async () => {
      submitBtn.click();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("Passwords do not match. Please verify both password fields.");
    expect(container.textContent).not.toContain("Hindi magkatugma");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders Navbar and ProfilePage strictly in English under initialLanguage='fil'", async () => {
    mockPathname.value = "/profile";
    const { body, doc } = installMinimalDom("http://localhost:3000/profile");
    const container = doc.createElement("div");
    body.appendChild(container);
    const root = createRoot(container);

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: "tok-farmer-fil",
          user: { id: "farmer-1", email: "maria@qcu.edu.ph" },
        },
      },
    });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        profile: {
          id: "farmer-1",
          email: "maria@qcu.edu.ph",
          fullName: "Maria Santos",
          role: "urban_farmer",
          status: "active",
        },
        summary: {
          totalScans: 3,
          distinctConditions: 2,
          latestScanAt: "2026-10-01T12:00:00.000Z",
        },
      }),
    }) as any;

    await act(async () => {
      root.render(
        <LanguageProvider initialLanguage="fil">
          <AuthProfileProvider>
            <Navbar />
            <ProfilePage />
          </AuthProfileProvider>
        </LanguageProvider>
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("Personal Scan Summary");
    expect(container.textContent).toContain("Save Name");
    expect(container.textContent).toContain("Update Password");
    expect(container.textContent).not.toContain("Aking Profile");
    expect(container.textContent).not.toContain("Profile Ko");

    const guestNavbarHtml = ReactDOMServer.renderToString(
      <LanguageProvider initialLanguage="fil">
        <Navbar initialProfile={null} />
      </LanguageProvider>
    );
    expect(guestNavbarHtml).toContain("Sign In");
    expect(guestNavbarHtml).not.toContain("Mag-sign in");

    await act(async () => {
      root.unmount();
    });
  });
});
