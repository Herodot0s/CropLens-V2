import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health route", () => {
  const originalFetch = global.fetch;
  const prevBackendUrl = process.env.FASTAPI_BACKEND_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.FASTAPI_BACKEND_URL = "https://secret-tunnel.example.com";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (prevBackendUrl === undefined) delete process.env.FASTAPI_BACKEND_URL;
    else process.env.FASTAPI_BACKEND_URL = prevBackendUrl;
  });

  it("returns online status with Cache-Control: no-store when FastAPI model is ready", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: "ok",
            model_ready: true,
            verifier_ready: true,
            device: "cuda",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");

    const data = await res.json();
    expect(data).toMatchObject({
      ok: true,
      status: "online",
      model_ready: true,
      verifier_ready: true,
    });
    expect(JSON.stringify(data)).not.toContain("secret-tunnel.example.com");
  });

  it("returns standby status when FastAPI reports standby (model_ready=false)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: "standby",
            model_ready: false,
            verifier_ready: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({
      ok: false,
      status: "standby",
      model_ready: false,
      verifier_ready: false,
    });
  });

  it("returns offline status when Cloudflare Tunnel returns HTML 530", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<!DOCTYPE html><html><body>Error 1033</body></html>", {
          status: 530,
          headers: { "Content-Type": "text/html" },
        })
      )
    );

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const data = await res.json();
    expect(data).toMatchObject({
      ok: false,
      status: "offline",
      model_ready: false,
      verifier_ready: false,
    });
    expect(JSON.stringify(data)).not.toContain("secret-tunnel.example.com");
  });

  it("returns offline status when upstream fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed: ECONNREFUSED"))
    );

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const data = await res.json();
    expect(data).toMatchObject({
      ok: false,
      status: "offline",
      model_ready: false,
      verifier_ready: false,
    });
  });
});
