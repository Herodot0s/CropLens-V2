<!-- DSH-IDEMPOTENCY-KEY: deck-8794ba3e-5977333 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 01 -->
<!-- created: 2026-10-28T15:06:55.880Z -->
# Unified FastAPI Diagnostic Service with Image Ingestion & Client Compression Contract

## What to build
Build the production REST API service (`server.py`) using FastAPI, providing diagnostic inference and health endpoints (ADR-0006, ADR-0018).

The service exposes `POST /api/predict` accepting multipart leaf image uploads conforming to the client-side compression contract (up to 768px JPEG/PNG), passes the image to the diagnostic engine, and returns structured JSON responses with calibrated confidence and remediation. It provides `GET /api/health` for uptime monitoring, includes thorough input validation, error handling for corrupted uploads, and automated HTTP integration tests.

## Acceptance criteria
- [ ] FastAPI application implements `POST /api/predict` receiving multipart image uploads and returning the standardized diagnostic payload.
- [ ] Implements `GET /api/health` returning system status, model artifact readiness, and device type.
- [ ] Gracefully handles invalid/corrupted files, empty uploads, and non-image payloads with standard HTTP status codes.
- [ ] Verifies client-side compression compatibility (resizing images to 512x512 tensor input without memory leaks).
- [ ] Automated integration tests using `httpx` or `TestClient` validate API routes, payload schemas, and error responses.

## 进度

- 进度：100%（2026-10-28T23:45:01+08:00）：Unified FastAPI diagnostic service with image ingestion and client compression verified (uncommitted)

Status: resolved
Blocked by: #05
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:45:03.015Z
Completed Ticket #06. Implemented production REST API in server.py using FastAPI adhering to ADR-0006 and ADR-0018. Implemented POST /api/predict accepting multipart uploads with client compression contract verification (downscaled up to 768px), rigorous input validation, and standardized ADR-0011 diagnostic response schema. Implemented GET /api/health for system status and readiness monitoring. Tested with FastAPI TestClient in tests/test_server.py with 100% test pass on valid uploads, corrupted inputs, empty files, and 503 fallback standby. Fallback mode: uncommitted.


## Answer

