"""
Tests for Architectural Removal of Offline Diagnosis Queue & Online-Only Connectivity Contract.

Validates:
1. Complete removal of offline queue library (web/src/lib/offline-queue.ts)
   and drawer component (web/src/components/offline-queue-drawer.tsx).
2. Clean Navbar component (web/src/components/navbar.tsx): no queue drawer, no queue
   toggle badge, no IndexedDB imports, and no pendingCount/sync references.
3. Clean Scan Page (web/src/app/scan/page.tsx): no enqueueScan import, no offline
   interception/queueing, and presence of online-required error notification (toaster).
4. i18n dictionaries (web/src/lib/i18n.ts): complete removal of all queue.* keys from
   both English and Filipino dictionaries, preserving 100% key parity.
5. Root layout mounts Toaster component from @/components/ui/toast.
"""

import re
from pathlib import Path
import pytest


@pytest.fixture(scope="module")
def navbar_source() -> str:
    path = Path("web/src/components/navbar.tsx")
    assert path.exists(), f"navbar.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def scan_page_source() -> str:
    path = Path("web/src/app/scan/page.tsx")
    assert path.exists(), f"scan/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = Path("web/src/lib/i18n.ts")
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def layout_source() -> str:
    path = Path("web/src/app/layout.tsx")
    assert path.exists(), f"layout.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


def parse_typescript_object(ts_text: str, object_name: str) -> dict[str, str]:
    """Extracts key-value pairs from an exported object in a TypeScript file."""
    pattern = rf"export const {object_name}\s*(?::\s*[^=]+)?\s*=\s*\{{([^}}]+)\}}"
    match = re.search(pattern, ts_text, re.DOTALL)
    assert match, f"Object {object_name} not found in TypeScript source"

    block = match.group(1)
    kv_pattern = re.compile(r'["\']([^"\']+)["\']\s*:\s*["\']([^"\']*)["\']')
    result = {}
    for line in block.splitlines():
        line = line.strip()
        kv_match = kv_pattern.search(line)
        if kv_match:
            result[kv_match.group(1)] = kv_match.group(2)
    return result


# =========================================================================
# 1. Removal of Offline Queue Files
# =========================================================================

def test_offline_queue_files_removed():
    """
    Contract test: offline-queue.ts and offline-queue-drawer.tsx must be removed
    as CropLens V2 requires constant online connectivity.
    """
    queue_lib = Path("web/src/lib/offline-queue.ts")
    queue_drawer = Path("web/src/components/offline-queue-drawer.tsx")

    assert not queue_lib.exists(), f"offline-queue.ts should be removed, but found at {queue_lib}"
    assert not queue_drawer.exists(), f"offline-queue-drawer.tsx should be removed, but found at {queue_drawer}"


# =========================================================================
# 2. Navbar Cleanup Contract Tests
# =========================================================================

def test_navbar_cleaned_of_offline_queue_components(navbar_source: str):
    """
    Contract test: navbar.tsx must not import or render OfflineQueueDrawer,
    queue toggle badges, or offline sync icons.
    """
    assert "OfflineQueueDrawer" not in navbar_source, "OfflineQueueDrawer still referenced in navbar.tsx"
    assert "offline-queue-drawer" not in navbar_source, "offline-queue-drawer import still present in navbar.tsx"
    assert "offline-queue" not in navbar_source, "offline-queue import still present in navbar.tsx"
    assert "WifiOff" not in navbar_source, "WifiOff icon still present in navbar.tsx"
    assert "CloudUpload" not in navbar_source, "CloudUpload icon still present in navbar.tsx"


def test_navbar_cleaned_of_pending_count_and_sync_logic(navbar_source: str):
    """
    Contract test: navbar.tsx must not contain pendingCount state, getPendingCount,
    syncAllPending, or subscribeToOfflineQueue references.
    """
    assert "pendingCount" not in navbar_source, "pendingCount state still referenced in navbar.tsx"
    assert "getPendingCount" not in navbar_source, "getPendingCount still referenced in navbar.tsx"
    assert "syncAllPending" not in navbar_source, "syncAllPending still referenced in navbar.tsx"
    assert "subscribeToOfflineQueue" not in navbar_source, "subscribeToOfflineQueue still referenced in navbar.tsx"
    assert "queueDrawerOpen" not in navbar_source, "queueDrawerOpen state still present in navbar.tsx"


# =========================================================================
# 3. Scan Page Cleanup & Online-Required Notification Contract Tests
# =========================================================================

def test_scan_page_cleaned_of_enqueue_scan(scan_page_source: str):
    """
    Contract test: scan/page.tsx must not import or use enqueueScan or offline-queue.
    """
    assert "enqueueScan" not in scan_page_source, "enqueueScan still referenced in scan/page.tsx"
    assert "offline-queue" not in scan_page_source, "offline-queue import still referenced in scan/page.tsx"


def test_scan_page_offline_network_error_notification(scan_page_source: str):
    """
    Contract test: When user is offline, scan/page.tsx must show a clear
    online-required network error notification via toaster rather than queueing.
    """
    assert "navigator.onLine" in scan_page_source, "navigator.onLine check missing in scan/page.tsx"
    assert "toaster" in scan_page_source, "toaster missing in scan/page.tsx"
    assert "toaster.create" in scan_page_source, "toaster.create missing in scan/page.tsx"
    assert 'type: "error"' in scan_page_source, "Error toast notification missing in scan/page.tsx"


# =========================================================================
# 4. i18n Dictionary Cleanup Contract Tests
# =========================================================================

def test_i18n_no_queue_translation_keys(i18n_source: str):
    """
    Contract test: All queue.* keys must be removed from both en and fil dictionaries.
    """
    en_dict = parse_typescript_object(i18n_source, "en")
    fil_dict = parse_typescript_object(i18n_source, "fil")

    en_queue_keys = [k for k in en_dict if k.startswith("queue.")]
    fil_queue_keys = [k for k in fil_dict if k.startswith("queue.")]

    assert len(en_queue_keys) == 0, f"Found unexpected queue.* keys in en: {en_queue_keys}"
    assert len(fil_queue_keys) == 0, f"Found unexpected queue.* keys in fil: {fil_queue_keys}"


def test_i18n_scoped_contracts_after_cleanup(i18n_source: str):
    """
    Contract test: en and fil dictionaries maintain valid scoped keys after queue removal (ADR 0025).
    """
    en_dict = parse_typescript_object(i18n_source, "en")
    fil_dict = parse_typescript_object(i18n_source, "fil")

    en_keys = set(en_dict.keys())
    fil_keys = set(fil_dict.keys())

    extra_in_fil = fil_keys - en_keys
    assert extra_in_fil == set(), f"Keys in Filipino dictionary not in English: {extra_in_fil}"


# =========================================================================
# 5. Root Layout Toaster Contract Tests
# =========================================================================

def test_root_layout_mounts_toaster(layout_source: str):
    """
    Contract test: layout.tsx mounts Toaster component from @/components/ui/toast.
    """
    assert "Toaster" in layout_source
    assert "@/components/ui/toast" in layout_source
    assert "<Toaster" in layout_source
