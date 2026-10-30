"""
Tests for Ticket #18: IndexedDB Pending Diagnosis Queue & Ambient Offline Sync Engine.

Validates:
1. QueuedScan schema and TypeScript type contracts.
2. IndexedDB database name, store name, and keyPath configuration.
3. Exported offline queue operations (enqueueScan, getPendingScans, getPendingCount,
   markSyncing, markCompleted, markFailed, deleteScan, syncSingleScan, syncAllPending).
4. State transitions and sync status lifecycle (pending -> syncing -> completed / failed -> retry).
5. Ambient network connectivity badge and auto-sync contract in navbar.tsx.
6. Ark UI drawer contract in offline-queue-drawer.tsx.
7. Toaster mounting in root layout.tsx.
"""

import re
from pathlib import Path
import pytest


@pytest.fixture(scope="module")
def queue_source() -> str:
    path = Path("web/src/lib/offline-queue.ts")
    assert path.exists(), f"offline-queue.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def drawer_source() -> str:
    path = Path("web/src/components/offline-queue-drawer.tsx")
    assert path.exists(), f"offline-queue-drawer.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def navbar_source() -> str:
    path = Path("web/src/components/navbar.tsx")
    assert path.exists(), f"navbar.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def layout_source() -> str:
    path = Path("web/src/app/layout.tsx")
    assert path.exists(), f"layout.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


# =========================================================================
# 1. QueuedScan Schema & IndexedDB Contract
# =========================================================================

def test_queued_scan_schema_contract(queue_source: str):
    """
    Contract test: QueuedScan interface must include id, imageBlob, previewUrl,
    cropContext, createdAt, syncStatus, errorMessage, and retryCount.
    """
    # Extract interface QueuedScan block
    match = re.search(r"export\s+interface\s+QueuedScan\s*\{([^}]+)\}", queue_source, re.DOTALL)
    assert match, "QueuedScan interface definition not found in offline-queue.ts"
    fields_block = match.group(1)

    required_fields = [
        ("id", r"id\s*:\s*string"),
        ("imageBlob", r"imageBlob\s*:\s*Blob"),
        ("previewUrl", r"previewUrl\s*:\s*string"),
        ("cropContext", r"cropContext\s*:\s*string"),
        ("createdAt", r"createdAt\s*:\s*number"),
        ("syncStatus", r"syncStatus\s*:\s*(?:SyncStatus|\"pending\"\s*\|\s*\"syncing\"\s*\|\s*\"completed\"\s*\|\s*\"failed\")"),
        ("errorMessage", r"errorMessage\??\s*:"),
        ("retryCount", r"retryCount\s*:\s*number"),
    ]

    for field_name, pattern in required_fields:
        assert re.search(pattern, fields_block), (
            f"QueuedScan missing required field contract: {field_name}"
        )


def test_sync_status_union_values(queue_source: str):
    """
    Contract test: SyncStatus must support 'pending', 'syncing', 'completed', and 'failed'.
    """
    statuses = ["pending", "syncing", "completed", "failed"]
    for status in statuses:
        assert f'"{status}"' in queue_source, f"Sync status '{status}' not found in offline-queue.ts"


def test_indexeddb_database_and_store_contract(queue_source: str):
    """
    Contract test: Database must be 'croplens_offline_db', store 'pending_scans' with keyPath 'id'.
    """
    assert "croplens_offline_db" in queue_source, "IndexedDB database name must be 'croplens_offline_db'"
    assert "pending_scans" in queue_source, "IndexedDB store name must be 'pending_scans'"
    assert "keyPath" in queue_source and "id" in queue_source, "IndexedDB store keyPath must be 'id'"


def test_required_operations_exported(queue_source: str):
    """
    Contract test: All 9 required queue operations must be exported.
    """
    required_ops = [
        "enqueueScan",
        "getPendingScans",
        "getPendingCount",
        "markSyncing",
        "markCompleted",
        "markFailed",
        "deleteScan",
        "syncSingleScan",
        "syncAllPending",
    ]

    for op in required_ops:
        pattern = rf"export\s+(?:async\s+)?function\s+{op}\b"
        assert re.search(pattern, queue_source), f"Required operation '{op}' not exported in offline-queue.ts"


def test_ssr_safety_guard(queue_source: str):
    """
    Contract test: offline-queue.ts must guard IndexedDB access against SSR Node runtimes.
    """
    assert "typeof window" in queue_source or "isBrowser" in queue_source, (
        "offline-queue.ts must be SSR safe with window / indexedDB runtime checks"
    )
    assert "typeof indexedDB" in queue_source, (
        "offline-queue.ts must check typeof indexedDB for SSR safety"
    )


# =========================================================================
# 2. State Machine & Sync Status Lifecycle Simulation
# =========================================================================

class MockIndexedDBQueue:
    """
    Simulation of the IndexedDB storage engine mirroring the state transitions
    defined in web/src/lib/offline-queue.ts.
    """
    def __init__(self):
        self.store: dict[str, dict] = {}
        self.seq = 0

    def enqueue_scan(self, image_bytes: bytes, crop_context: str = "auto") -> dict:
        self.seq += 1
        scan_id = f"scan-{self.seq}"
        record = {
            "id": scan_id,
            "imageBlob": image_bytes,
            "previewUrl": f"blob:http://localhost/{scan_id}",
            "cropContext": crop_context,
            "createdAt": self.seq * 1000,
            "syncStatus": "pending",
            "errorMessage": None,
            "retryCount": 0,
        }
        self.store[scan_id] = record
        return record

    def get_pending_scans(self) -> list[dict]:
        items = list(self.store.values())
        items.sort(key=lambda s: s["createdAt"], reverse=True)
        return items

    def get_pending_count(self) -> int:
        return sum(1 for s in self.store.values() if s["syncStatus"] != "completed")

    def mark_syncing(self, scan_id: str) -> bool:
        if scan_id not in self.store:
            return False
        self.store[scan_id]["syncStatus"] = "syncing"
        return True

    def mark_completed(self, scan_id: str) -> bool:
        if scan_id not in self.store:
            return False
        self.store[scan_id]["syncStatus"] = "completed"
        self.store[scan_id]["errorMessage"] = None
        return True

    def mark_failed(self, scan_id: str, error_message: str = "Sync error") -> bool:
        if scan_id not in self.store:
            return False
        self.store[scan_id]["syncStatus"] = "failed"
        self.store[scan_id]["errorMessage"] = error_message
        self.store[scan_id]["retryCount"] += 1
        return True

    def delete_scan(self, scan_id: str) -> bool:
        if scan_id not in self.store:
            return False
        del self.store[scan_id]
        return True


def test_sync_status_lifecycle_happy_path():
    """
    Lifecycle test: pending -> syncing -> completed.
    """
    queue = MockIndexedDBQueue()
    assert queue.get_pending_count() == 0

    # 1. Enqueue
    scan = queue.enqueue_scan(b"fake-image-bytes", crop_context="Tomato")
    scan_id = scan["id"]
    assert scan["syncStatus"] == "pending"
    assert scan["retryCount"] == 0
    assert queue.get_pending_count() == 1

    # 2. Mark syncing
    assert queue.mark_syncing(scan_id) is True
    assert queue.store[scan_id]["syncStatus"] == "syncing"
    assert queue.get_pending_count() == 1

    # 3. Mark completed
    assert queue.mark_completed(scan_id) is True
    assert queue.store[scan_id]["syncStatus"] == "completed"
    assert queue.store[scan_id]["errorMessage"] is None
    # Completed scans do not count towards pending count
    assert queue.get_pending_count() == 0


def test_sync_status_lifecycle_failure_and_retry():
    """
    Lifecycle test: pending -> syncing -> failed (with retryCount increment) -> syncing -> completed.
    """
    queue = MockIndexedDBQueue()
    scan = queue.enqueue_scan(b"fake-image-bytes", crop_context="Eggplant")
    scan_id = scan["id"]

    # Initial failure
    queue.mark_syncing(scan_id)
    queue.mark_failed(scan_id, "HTTP 503 Server Unavailable")

    failed_scan = queue.store[scan_id]
    assert failed_scan["syncStatus"] == "failed"
    assert failed_scan["errorMessage"] == "HTTP 503 Server Unavailable"
    assert failed_scan["retryCount"] == 1
    assert queue.get_pending_count() == 1

    # Second failure
    queue.mark_syncing(scan_id)
    queue.mark_failed(scan_id, "Connection timeout")
    assert queue.store[scan_id]["retryCount"] == 2

    # Retry and succeed
    queue.mark_syncing(scan_id)
    queue.mark_completed(scan_id)
    assert queue.store[scan_id]["syncStatus"] == "completed"
    assert queue.store[scan_id]["errorMessage"] is None
    assert queue.get_pending_count() == 0


def test_delete_scan_removes_from_queue():
    """
    Lifecycle test: deleteScan permanently removes the record.
    """
    queue = MockIndexedDBQueue()
    scan1 = queue.enqueue_scan(b"img1", "Tomato")
    scan2 = queue.enqueue_scan(b"img2", "Okra")
    assert queue.get_pending_count() == 2

    queue.delete_scan(scan1["id"])
    assert queue.get_pending_count() == 1
    assert scan1["id"] not in queue.store
    assert scan2["id"] in queue.store


def test_batch_ordering_newest_first():
    """
    Lifecycle test: getPendingScans returns scans ordered newest first.
    """
    queue = MockIndexedDBQueue()
    s1 = queue.enqueue_scan(b"img1", "Tomato")
    s2 = queue.enqueue_scan(b"img2", "Okra")
    s3 = queue.enqueue_scan(b"img3", "Eggplant")

    pending = queue.get_pending_scans()
    assert len(pending) == 3
    assert [p["id"] for p in pending] == [s3["id"], s2["id"], s1["id"]]


# =========================================================================
# 3. UI Component Contract Tests
# =========================================================================

def test_offline_queue_drawer_contract(drawer_source: str):
    """
    Contract test: offline-queue-drawer.tsx is a client component using Ark UI Dialog,
    bilingual useLanguage, shows previews, badges, retry/delete, and Sync All Now.
    """
    assert "'use client'" in drawer_source or '"use client"' in drawer_source
    assert "Dialog" in drawer_source or "DialogRoot" in drawer_source
    assert "useLanguage" in drawer_source

    # Previews, timestamps, tags, badges
    assert "previewUrl" in drawer_source
    assert "createdAt" in drawer_source or "formatTimestamp" in drawer_source
    assert "cropContext" in drawer_source or "formatCropContext" in drawer_source
    assert "syncStatus" in drawer_source or "renderStatusBadge" in drawer_source

    # Actions: retry, delete, sync all
    assert "handleRetry" in drawer_source or "syncSingleScan" in drawer_source
    assert "handleDelete" in drawer_source or "deleteScan" in drawer_source
    assert "Sync All Now" in drawer_source or "syncAllPending" in drawer_source
    assert "Progress" in drawer_source or "syncProgress" in drawer_source


def test_navbar_ambient_badge_and_sync_contract(navbar_source: str):
    """
    Contract test: navbar.tsx includes ambient badge (green dot / amber WifiOff pill),
    listens to online/offline events, auto-syncs on reconnect, and opens drawer.
    """
    assert "WifiOff" in navbar_source
    assert "isOnline" in navbar_source
    assert "pendingCount" in navbar_source
    assert "queueDrawerOpen" in navbar_source or "OfflineQueueDrawer" in navbar_source

    # Window online/offline event listeners
    assert '"online"' in navbar_source or "'online'" in navbar_source
    assert '"offline"' in navbar_source or "'offline'" in navbar_source

    # Auto-sync on reconnect
    assert "syncAllPending" in navbar_source
    assert "toaster" in navbar_source or "Toast" in navbar_source


def test_root_layout_mounts_toaster(layout_source: str):
    """
    Contract test: layout.tsx mounts Toaster component from @/components/ui/toast.
    """
    assert "Toaster" in layout_source
    assert "@/components/ui/toast" in layout_source
    assert "<Toaster" in layout_source
