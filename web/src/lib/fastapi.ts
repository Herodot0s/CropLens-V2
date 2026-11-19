/**
 * Shared helpers for communicating with the decoupled FastAPI model inference backend
 * (ADR-0021, ADR-0033). Reads environment variables dynamically so runtime/test overrides take effect.
 */

export function getFastApiBaseUrl(): string {
  const raw = (process.env.FASTAPI_BACKEND_URL || "").trim();
  if (!raw) {
    return "http://127.0.0.1:8000";
  }
  return raw.replace(/\/+$/, "");
}

export function getFastApiHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  const apiKey = (process.env.FASTAPI_API_KEY || "").trim();
  if (apiKey) {
    headers["X-CropLens-Api-Key"] = apiKey;
  }
  return headers;
}

export function isHtmlErrorBody(
  contentType: string | null,
  bodyText: string
): boolean {
  if (contentType && contentType.toLowerCase().includes("text/html")) {
    return true;
  }
  const trimmed = (bodyText || "").trim().toLowerCase();
  return trimmed.startsWith("<!doctype html") || trimmed.startsWith("<html");
}

export interface ClassifiedUpstreamError {
  status: number;
  code: "BACKEND_TIMEOUT" | "BACKEND_UNAVAILABLE" | "UPSTREAM_SERVICE_ERROR";
  error: string;
}

export function classifyFastApiUpstreamError(
  status: number,
  contentType: string | null,
  bodyText: string,
  statusText: string
): ClassifiedUpstreamError {
  const isHtml = isHtmlErrorBody(contentType, bodyText);

  if (status === 504 || status === 524) {
    return {
      status: 504,
      code: "BACKEND_TIMEOUT",
      error:
        "The leaf analyzer server timed out. Please retry or test with a sample leaf.",
    };
  }

  if (
    status === 502 ||
    (status >= 520 && status <= 530) ||
    (status === 503 && isHtml)
  ) {
    return {
      status: 503,
      code: "BACKEND_UNAVAILABLE",
      error:
        "The leaf analyzer server is currently offline or unreachable. Test with a sample leaf instead.",
    };
  }

  const safeDetail = isHtml
    ? statusText || "Upstream gateway error"
    : (bodyText || "").trim().slice(0, 300) || statusText;

  return {
    status,
    code: "UPSTREAM_SERVICE_ERROR",
    error: `Model service error: ${safeDetail}`,
  };
}
