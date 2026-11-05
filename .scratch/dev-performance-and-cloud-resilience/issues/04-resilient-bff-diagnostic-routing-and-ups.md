<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-resilient-bff-diagnostic-routing -->
<!-- DSH-CREATED: 2026-11-05T05:08:16.608Z -->
# 04: Resilient BFF Diagnostic Routing and Upstream Fault Tolerance

**What to build:** Harden the Next.js diagnostic BFF route (`web/src/app/api/scan/route.ts`) against remote Python FastAPI inference backend unavailability, cold starts, and connection drops (ADR-0021):

**Blocked by:** 01 (Dev Acceleration and Build Concurrency Optimization)

**Status:** resolved

- [x] BFF `/api/scan` returns structured HTTP 503 JSON payload on `ECONNREFUSED` with `code: 'BACKEND_UNAVAILABLE'`.
- [x] BFF `/api/scan` returns structured HTTP 504 JSON payload on fetch abort timeout with `code: 'BACKEND_TIMEOUT'`.
- [x] Upstream model service errors forward upstream status and messages cleanly without 500 crash traces.
- [x] Prisma diagnostic scan telemetry logging remains robust and non-blocking under storage or database anomalies.

- Intercept connection refused (`ECONNREFUSED`), socket hang-ups, and DNS resolution failures, returning structured HTTP 503 Service Unavailable responses with machine-readable error codes (`{ error: string, code: 'BACKEND_UNAVAILABLE', is_backend_error: true }`).
- Maintain the 60-second fetch AbortSignal timeout to accommodate free/hobby cloud container spin-up, returning structured HTTP 504 Gateway Timeout responses (`{ error: string, code: 'BACKEND_TIMEOUT', is_backend_error: true }`).
- Eliminate unhandled 500 crashes and prevent Node.js runtime stack traces from exposing internal network topology.
- Ensure authenticated Supabase Storage uploads and Prisma telemetry capture fail gracefully without crashing the diagnostic response.

## Comments

### local — 2026-11-05T06:53:23.580Z
Ticket 04 complete: /api/scan hardened against cold starts (504 BACKEND_TIMEOUT), connection refusals/offline backend (503 BACKEND_UNAVAILABLE), upstream errors (clean status forwarding), non-leaking 500 handler, and non-blocking Supabase/Prisma storage.

### local — 2026-11-05T06:53:23.635Z
Completed resilient BFF diagnostic routing and fault tolerance for Ticket 04.




## 进度

- 进度：100%（2026-11-05T14:53:47+08:00）：Hardened BFF /api/scan with resilient routing, 503/504 handlers, clean upstream error forwarding, and non-blocking telemetry
