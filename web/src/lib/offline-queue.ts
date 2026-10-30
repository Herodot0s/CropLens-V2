/**
 * CropLens V2 - IndexedDB Pending Diagnosis Queue & Ambient Offline Sync Engine
 * 
 * Provides client-side offline staging backed by browser IndexedDB to safely store
 * leaf captures and metadata when network connectivity is lost, with ambient
 * sequential synchronization on reconnection.
 */

import { supabase } from "@/lib/supabase";

export type SyncStatus = "pending" | "syncing" | "completed" | "failed";

export interface QueuedScan {
  id: string;
  imageBlob: Blob;
  previewUrl: string;
  cropContext: string;
  createdAt: number;
  syncStatus: SyncStatus;
  errorMessage?: string;
  retryCount: number;
}

export interface EnqueueScanInput {
  id?: string;
  imageBlob: Blob;
  previewUrl?: string;
  cropContext?: string;
  createdAt?: number;
  syncStatus?: SyncStatus;
  errorMessage?: string;
  retryCount?: number;
}

export interface BatchSyncProgress {
  total: number;
  completed: number;
  failed: number;
  currentId?: string;
}

export interface BatchSyncResult {
  total: number;
  synced: number;
  failed: number;
  errors: Array<{ id: string; error: string }>;
}

export const OFFLINE_DB_NAME = "croplens_offline_db";
export const PENDING_STORE_NAME = "pending_scans";
const DB_VERSION = 1;

export const QUEUE_EVENT_NAME = "croplens:offline-queue-changed";

/**
 * Check whether the current execution runtime supports IndexedDB and DOM APIs (SSR safe).
 */
export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

/**
 * Dispatch queue modification event to notify subscribers (Navbar, Drawer, etc.)
 */
function notifyQueueChanged(): void {
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent(QUEUE_EVENT_NAME));
    } catch (e) {
      // Ignore in non-browser or mock environments
    }
  }
}

/**
 * Subscribe to offline queue changes across components.
 */
export function subscribeToOfflineQueue(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = () => {
    callback();
  };
  window.addEventListener(QUEUE_EVENT_NAME, handler);
  return () => {
    window.removeEventListener(QUEUE_EVENT_NAME, handler);
  };
}

/**
 * Open the IndexedDB database instance with the required object store.
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isBrowser()) {
      return reject(new Error("IndexedDB is not available in non-browser environment"));
    }
    const request = indexedDB.open(OFFLINE_DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PENDING_STORE_NAME)) {
        db.createObjectStore(PENDING_STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Failed to open IndexedDB"));
  });
}

/**
 * Enqueue a new foliar scan into local IndexedDB storage.
 */
export async function enqueueScan(input: EnqueueScanInput): Promise<QueuedScan> {
  const id =
    input.id ||
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `scan_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);

  const createdAt = input.createdAt ?? Date.now();
  const cropContext = input.cropContext || "auto";
  const syncStatus: SyncStatus = input.syncStatus || "pending";
  const retryCount = input.retryCount ?? 0;

  let previewUrl = input.previewUrl;
  if (!previewUrl && typeof URL !== "undefined" && input.imageBlob instanceof Blob) {
    try {
      previewUrl = URL.createObjectURL(input.imageBlob);
    } catch {
      previewUrl = "";
    }
  }

  const record: QueuedScan = {
    id,
    imageBlob: input.imageBlob,
    previewUrl: previewUrl || "",
    cropContext,
    createdAt,
    syncStatus,
    errorMessage: input.errorMessage,
    retryCount,
  };

  if (!isBrowser()) {
    return record;
  }

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readwrite");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error("Failed to enqueue scan into IndexedDB"));
  });

  notifyQueueChanged();
  return record;
}

/**
 * Retrieve all queued foliar scans from IndexedDB, ordered newest first.
 */
export async function getPendingScans(): Promise<QueuedScan[]> {
  if (!isBrowser()) {
    return [];
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readonly");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const records: QueuedScan[] = (req.result || []).map((item: any) => {
        let preview = item.previewUrl;
        if (
          (!preview || preview.startsWith("blob:")) &&
          typeof URL !== "undefined" &&
          item.imageBlob instanceof Blob
        ) {
          try {
            preview = URL.createObjectURL(item.imageBlob);
          } catch {
            // retain existing preview URL
          }
        }
        return {
          ...item,
          previewUrl: preview || "",
        };
      });

      // Sort newest first
      records.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      resolve(records);
    };

    req.onerror = () => reject(req.error || new Error("Failed to fetch pending scans"));
  });
}

/**
 * Retrieve total count of pending, syncing, or failed scans awaiting completion.
 */
export async function getPendingCount(): Promise<number> {
  if (!isBrowser()) {
    return 0;
  }
  const scans = await getPendingScans();
  return scans.filter((s) => s.syncStatus !== "completed").length;
}

/**
 * Transition a scan to 'syncing' status.
 */
export async function markSyncing(id: string): Promise<boolean> {
  if (!isBrowser()) return false;
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readwrite");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.get(id);

    req.onsuccess = () => {
      const record = req.result as QueuedScan | undefined;
      if (!record) {
        resolve(false);
        return;
      }
      record.syncStatus = "syncing";
      const putReq = store.put(record);
      putReq.onsuccess = () => {
        notifyQueueChanged();
        resolve(true);
      };
      putReq.onerror = () => reject(putReq.error);
    };

    req.onerror = () => reject(req.error);
  });
}

/**
 * Transition a scan to 'completed' status upon successful upload.
 */
export async function markCompleted(id: string): Promise<boolean> {
  if (!isBrowser()) return false;
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readwrite");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.get(id);

    req.onsuccess = () => {
      const record = req.result as QueuedScan | undefined;
      if (!record) {
        resolve(false);
        return;
      }
      record.syncStatus = "completed";
      record.errorMessage = undefined;
      const putReq = store.put(record);
      putReq.onsuccess = () => {
        notifyQueueChanged();
        resolve(true);
      };
      putReq.onerror = () => reject(putReq.error);
    };

    req.onerror = () => reject(req.error);
  });
}

/**
 * Transition a scan to 'failed' status and increment retry count.
 */
export async function markFailed(id: string, errorMessage?: string): Promise<boolean> {
  if (!isBrowser()) return false;
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readwrite");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.get(id);

    req.onsuccess = () => {
      const record = req.result as QueuedScan | undefined;
      if (!record) {
        resolve(false);
        return;
      }
      record.syncStatus = "failed";
      record.errorMessage = errorMessage || "Diagnosis sync failed";
      record.retryCount = (record.retryCount || 0) + 1;
      const putReq = store.put(record);
      putReq.onsuccess = () => {
        notifyQueueChanged();
        resolve(true);
      };
      putReq.onerror = () => reject(putReq.error);
    };

    req.onerror = () => reject(req.error);
  });
}

/**
 * Delete a scan from IndexedDB storage.
 */
export async function deleteScan(id: string): Promise<boolean> {
  if (!isBrowser()) return false;
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE_NAME, "readwrite");
    const store = tx.objectStore(PENDING_STORE_NAME);
    const req = store.delete(id);

    req.onsuccess = () => {
      notifyQueueChanged();
      resolve(true);
    };

    req.onerror = () => reject(req.error);
  });
}

/**
 * Synchronize a single queued scan by sending it to /api/scan.
 */
export async function syncSingleScan(id: string): Promise<any> {
  if (!isBrowser()) return null;

  const scans = await getPendingScans();
  const scan = scans.find((s) => s.id === id);
  if (!scan) {
    throw new Error(`Scan with id ${id} not found in offline queue`);
  }

  await markSyncing(id);

  try {
    const formData = new FormData();
    const fileExt = "jpg";
    const fileName = `offline-scan-${scan.id}.${fileExt}`;
    formData.append("file", scan.imageBlob, fileName);

    if (scan.cropContext && scan.cropContext !== "auto") {
      formData.append("crop", scan.cropContext);
    }

    // Attach active session Authorization token if available
    const headers: Record<string, string> = {};
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.access_token) {
        headers["Authorization"] = `Bearer ${data.session.access_token}`;
      }
    } catch {
      // Continue unauthenticated if auth check fails
    }

    const response = await fetch("/api/scan", {
      method: "POST",
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errorMsg =
        errData.error || `Server responded with status code ${response.status}`;
      await markFailed(id, errorMsg);
      throw new Error(errorMsg);
    }

    const diagnosis = await response.json();
    await markCompleted(id);
    return diagnosis;
  } catch (err: any) {
    const errorMsg = err?.message || "Network synchronization failed";
    await markFailed(id, errorMsg);
    throw err;
  }
}

/**
 * Sequentially synchronize all pending and failed scans in the offline queue.
 */
export async function syncAllPending(
  onProgress?: (progress: BatchSyncProgress) => void
): Promise<BatchSyncResult> {
  if (!isBrowser()) {
    return { total: 0, synced: 0, failed: 0, errors: [] };
  }

  const scans = await getPendingScans();
  const eligibleScans = scans.filter(
    (s) => s.syncStatus === "pending" || s.syncStatus === "failed"
  );

  const total = eligibleScans.length;
  let synced = 0;
  let failed = 0;
  const errors: Array<{ id: string; error: string }> = [];

  if (total === 0) {
    return { total: 0, synced: 0, failed: 0, errors: [] };
  }

  if (onProgress) {
    onProgress({ total, completed: 0, failed: 0 });
  }

  for (const scan of eligibleScans) {
    if (onProgress) {
      onProgress({ total, completed: synced, failed, currentId: scan.id });
    }

    try {
      await syncSingleScan(scan.id);
      synced += 1;
    } catch (err: any) {
      failed += 1;
      errors.push({ id: scan.id, error: err?.message || "Sync error" });
    }

    if (onProgress) {
      onProgress({ total, completed: synced, failed });
    }
  }

  return { total, synced, failed, errors };
}

/**
 * Purge completed scans from the offline queue.
 */
export async function purgeCompletedScans(): Promise<number> {
  if (!isBrowser()) return 0;
  const scans = await getPendingScans();
  const completed = scans.filter((s) => s.syncStatus === "completed");
  for (const item of completed) {
    await deleteScan(item.id);
  }
  return completed.length;
}

/**
 * Clear all scans from the offline queue (bulk purge).
 */
export async function clearAllScans(): Promise<number> {
  if (!isBrowser()) return 0;
  const scans = await getPendingScans();
  for (const item of scans) {
    await deleteScan(item.id);
  }
  return scans.length;
}
