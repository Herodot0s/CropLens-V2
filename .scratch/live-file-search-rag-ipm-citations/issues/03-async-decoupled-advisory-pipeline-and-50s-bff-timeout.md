<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Decouple Borderline Advisory Generation into 50s Async BFF Pipeline -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: live-file-search-rag-ipm-citations/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: live-file-search-rag-ticket-03 -->
<!-- DSH-CREATED: 2026-11-27T13:25:00.000Z -->

# 03: Decouple Borderline Advisory Generation into 50s Async BFF Pipeline

**Parent:** [spec.md](../spec.md)

**What to build:** Decouple live `file_search` RAG advisory generation completely from synchronous `/api/scan` prediction (including borderline `Confidence-Gated Cascade` scans) so every signed-in scan receives the full reliability-first `45s` FastAPI / `50s` BFF retrieval budget inside Vercel Hobby's hard `maxDuration = 60` ceiling (ADR-0033):
- Keep visual verification (`allow_override=True`, `generate_advisory=False`) in `diagnostic_engine.py`, `server.py` (`/api/predict`), and `web/src/app/api/scan/route.ts` strictly tool-free and within its fast `10s–15s` borderline verification budget, returning `advisory_source = "pending"` and `specimen_advisory = null` for all signed-in non-OOD scans (confident and borderline alike) when `generate_advisory=True` is requested on `/api/scan`.
- Ensure `POST /api/scan/[id]/advisory` (`web/src/app/api/scan/[id]/advisory/route.ts`) raises its upstream `fetch` timeout from `30000` ms (`30s`) to `50000` ms (`50s`, leaving `10s` headroom inside `maxDuration = 60` for Supabase Storage download and Prisma conditional persistence) and triggers FastAPI `POST /api/advisory` (`generate_advisory` with `file_search` RAG and `45.0s` `DEFAULT_ADVISORY_TIMEOUT`).
- Verify `/scan` client async handoff (`web/src/app/scan/page.tsx`) cleanly fires and awaits `POST /api/scan/[id]/advisory` for both confident and borderline signed-in non-OOD scans without duplicate calls or race conditions, while failing open gracefully to `Standard Advisory` if upstream times out or errors.

**Blocked by:** [02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md](02-gemini-file-search-rag-verifier-and-4-layer-guardrail.md)

**Status:** done

- [x] `diagnostic_engine.py` and `server.py` run borderline visual verification tool-free (`generate_advisory=False`) and emit `advisory_source = "pending"` for deferred async advisory generation
- [x] `web/src/app/api/scan/route.ts` persists `advisorySource = "pending"` for signed-in non-OOD scans (including borderline cloud-verified scans) without blocking on `file_search`
- [x] `web/src/app/api/scan/[id]/advisory/route.ts` enforces `AbortSignal.timeout(50000)` within `maxDuration = 60` and persists `specimenAdvisory` containing `remediation_references` and `retrieved_citations`
- [x] `/scan` client async advisory polling/trigger handles borderline scans seamlessly and fails open to `Standard Advisory` on error/timeout
- [x] Python (`tests/test_server.py`, `tests/test_engine.py`) and Vitest (`scan-crop-submission`, advisory route tests) pass cleanly

## Comments

- Implemented on `feature/live-file-search-rag-ipm-citations` (`2a7c63f3`, abort-guard cleanup in `513c78c4`). `tests/test_diagnostic_engine.py`, `tests/test_server.py`, `web/tests/advisory-route.test.ts`, `web/tests/scan-route.test.ts`, `web/tests/scan-advisory-flow.test.ts`, and `web/src/__tests__/scan-crop-submission.test.tsx` all pass.
