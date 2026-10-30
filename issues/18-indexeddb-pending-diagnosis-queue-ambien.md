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

- 进度：100%（2026-10-31T02:14:32+08:00）：Completed IndexedDB pending diagnosis queue, Ark UI drawer, ambient network badge, reconnect auto-sync, and contract tests.

Status: resolved
Blocked by: #15, #17
Labels: ready-for-agent

## Comments


### local — 2026-10-30T18:14:32.802Z
Implemented Ticket #18: IndexedDB Pending Diagnosis Queue & Ambient Offline Sync Engine:
1. Created `web/src/lib/offline-queue.ts`:
   - Defined `QueuedScan`, `SyncStatus`, `EnqueueScanInput`, `BatchSyncProgress`, `BatchSyncResult`.
   - Native IndexedDB (`croplens_offline_db`, store `pending_scans`, `keyPath: 'id'`).
   - Implemented operations: `enqueueScan`, `getPendingScans`, `getPendingCount`, `markSyncing`, `markCompleted`, `markFailed`, `deleteScan`, `syncSingleScan`, `syncAllPending`.
   - SSR safe with `isBrowser()` guards.
   - Reactive cross-component event dispatcher and subscriber (`subscribeToOfflineQueue`).
2. Created `web/src/components/offline-queue-drawer.tsx`:
   - Client component using Ark UI `Dialog` styled as a slide-over drawer.
   - Thumbnail previews, timestamps, crop species tags, sync status badges (`pending`, `syncing`, `completed`, `failed`), retry and delete triggers.
   - Header with 'Sync All Now' batch upload trigger and progress bar.
   - Bilingual support via `useLanguage()` with 100% key parity in `en` and `fil`.
3. Updated `web/src/components/navbar.tsx`:
   - Ambient network badge: green dot when online and 0 pending; pulsing amber pill with `WifiOff` and pending queued count when offline/pending.
   - Clicking badge opens `OfflineQueueDrawer`.
   - Window listeners for `online` and `offline` events.
   - Auto-sync on reconnection with sequential upload to `/api/scan` and Ark UI toast notices.
4. Updated `web/src/app/layout.tsx`:
   - Mounted `<Toaster />` from `@/components/ui/toast`.
5. Created `tests/test_offline_queue.py`:
   - 12 comprehensive contract and state-machine lifecycle tests.
6. Verification:
   - `npm run i18n:verify`: 100% key parity (121 keys in en and fil).
   - `pytest`: 107 passed across the test suite.
   - `npm run build`: Exit code 0, all routes compiled and bundled cleanly.


## Answer

