<!-- DSH-IDEMPOTENCY-KEY: deck-4e9dae41-5977333 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 01 -->
<!-- created: 2026-10-28T15:07:06.328Z -->
# Offline-First Mobile PWA with Pending Diagnosis Queue & Static Asset Hosting

## What to build
Build the mobile-first Progressive Web App (PWA) client served directly by the unified FastAPI server from `static/` (ADR-0015, ADR-0018).

The frontend provides an intuitive mobile interface with camera capture and photo upload, client-side canvas image resizing capped at 768px (ADR-0006), bilingual Tagalog and English display, and tiered IPM remedy cards. An offline Service Worker caches application assets (`index.html`, styles, scripts, icons), and an IndexedDB Pending Diagnosis Queue stores captured leaf images and timestamps when offline, automatically syncing with `POST /api/predict` once internet connectivity is restored.

## Acceptance criteria
- [ ] Mobile UI (`static/index.html`, `static/app.js`, `static/styles.css`) is responsive, accessible, and supports direct camera capture or photo gallery selection.
- [ ] Client-side canvas compression downsizes images to max 768px before transmission.
- [ ] Service worker (`static/sw.js`) and web app manifest (`static/manifest.json`) enable offline PWA installation and caching.
- [ ] IndexedDB Pending Diagnosis Queue reliably stores offline captures and queues them for deferred synchronization upon network recovery.
- [ ] Unified FastAPI server mounts and serves `static/` alongside the `/api` routes in a single coordinated process.
- [ ] End-to-end integration test or browser test verifies offline queueing, image compression, and diagnosis rendering.

## 进度

- 进度：100%（2026-10-28T23:47:34+08:00）：Offline-first mobile PWA with pending diagnosis queue and static asset hosting verified (uncommitted)

Status: resolved
Blocked by: #06
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:47:35.917Z
Completed Ticket #07. Built responsive offline-first Progressive Web App (PWA) client served directly by unified FastAPI server from static/ per ADR-0015 and ADR-0018. Implemented camera capture and gallery input, client-side canvas image compression capped at 768px per ADR-0006, high-contrast mobile UI with bilingual Tagalog/English foliar condition cards, confidence meters, and tiered IPM remedy cards per ADR-0011. Implemented Service Worker (static/sw.js) caching shell assets and IndexedDB Pending Diagnosis Queue (croplens_db) persisting captures when offline and auto-syncing with POST /api/predict upon network recovery. Tested with FastAPI TestClient in tests/test_pwa.py with 100% test pass. Fallback mode: uncommitted.


## Answer

