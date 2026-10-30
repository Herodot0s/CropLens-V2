<!-- DSH-IDEMPOTENCY-KEY: deck-56652f88-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:08.552Z -->
# IndexedDB Pending Diagnosis Queue & Ambient Offline Sync Engine

## Parent
#14

## What to build
Build a client-side offline staging engine in `web/src/lib/offline-queue.ts` backed by browser IndexedDB to safely store leaf captures (`id`, `imageBlob`, `previewUrl`, `cropContext`, `createdAt`, `syncStatus`, `errorMessage`) when network connectivity is lost. Add an ambient network connectivity indicator in `web/src/components/navbar.tsx` (green when online, amber chip with queued count when offline) and an Ark UI drawer displaying queued items with thumbnail previews, retry options, and a manual "Sync All Now" trigger. Implement an automatic background synchronization worker that sequentially pushes queued scans to `/api/scan` upon reconnection and surfaces sync completion toasts.

## Acceptance criteria
- [ ] `web/src/lib/offline-queue.ts` implements IndexedDB storage operations (`enqueueScan`, `getPendingScans`, `markSyncing`, `markCompleted`, `markFailed`, `deleteScan`).
- [ ] Ambient network status badge in `web/src/components/navbar.tsx` responds to `window.online` and `window.offline` events and displays queued count.
- [ ] Ark UI drawer component renders pending scan queue with image previews, timestamps, crop species tags, and sync status badges.
- [ ] Auto-sync triggers automatically upon network reconnection, uploading pending scans sequentially and firing Ark UI toast notices.
- [ ] Manual "Sync All Now" button triggers batch upload and reports progress.

## 进度

Status: ready-for-agent
Blocked by: #15, #17
Labels: ready-for-agent

## Comments


## Answer

