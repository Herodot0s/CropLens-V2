import { NextResponse } from "next/server";
import { getFastApiBaseUrl } from "@/lib/fastapi";

export const dynamic = "force-dynamic";
export const maxDuration = 10;

export async function GET() {
  const checkedAt = new Date().toISOString();
  const offlinePayload = {
    ok: false,
    status: "offline" as const,
    model_ready: false,
    verifier_ready: false,
    checked_at: checkedAt,
  };

  try {
    const res = await fetch(`${getFastApiBaseUrl()}/api/health`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(offlinePayload, {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const json = await res.json().catch(() => null);
    if (!json || typeof json !== "object") {
      return NextResponse.json(offlinePayload, {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const modelReady = Boolean((json as Record<string, unknown>).model_ready);
    const rawStatus = (json as Record<string, unknown>).status;
    const status = modelReady
      ? ("online" as const)
      : rawStatus === "standby"
      ? ("standby" as const)
      : ("offline" as const);

    return NextResponse.json(
      {
        ok: modelReady,
        status,
        model_ready: modelReady,
        verifier_ready: Boolean(
          (json as Record<string, unknown>).verifier_ready
        ),
        checked_at: checkedAt,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(offlinePayload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
