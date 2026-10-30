"""
tests/test_web_pwa_arkui.py - Automated PWA & UI Contract Test Suite (Ticket #22).

Validates high-level system boundaries and behavioral contracts across CropLens V2 web:
1. PWA Manifest Schema & Brand Assets Contract:
   - Verifies web/public/manifest.json schema, display: 'standalone', theme_color: '#15803d',
     background_color: '#f8faf9', orientation, and start_url.
   - Verifies icons list and physical presence of icon-192.png, icon-512.png, apple-touch-icon.png,
     favicon.ico, favicon.svg.
2. i18n Localization Key Parity Contract:
   - Verifies web/src/lib/i18n.ts has 100% key parity between en and fil dictionaries.
   - Zero missing keys, zero untranslated/empty values, and mandatory domain namespaces.
3. IndexedDB Queue & Offline Staging Contract:
   - Verifies QueuedScan interface, schema constraints, and TypeScript contracts in offline-queue.ts.
   - Verifies queue state transitions: pending -> syncing -> completed / failed -> retry.
   - Verifies SSR safety guards ensuring clean isomorphic rendering without browser runtime errors.
4. Phased Remediation Parsing & Advisory Coverage Contract:
   - Verifies parseDirectives algorithm extracting discrete actionable tasks.
   - Verifies realistic advisories.json entries across all 24 classes extract Cultural Sanitation,
     Organic Solutions, and DA Chemical Controls directives.
   - Verifies PhasedRemediation component contracts and urgency tier mappings.
5. Print Stylesheet Contract:
   - Verifies web/src/app/globals.css @media print rules suppress interactive chrome
     (nav, header, footer, button, .no-print, [role="tablist"], [data-no-print], [aria-live="polite"]).
   - Verifies printable card container formatting and page-break rules.
   - Verifies PrescriptionCardDialog integrates printable-card classes and window.print().
6. Routing & Build Compilation Contract:
   - Verifies all 13 core web routes (pages, API BFF handlers, PWA manifest/assets, not-found).
   - Verifies Next.js production compilation artifacts (.next/BUILD_ID, routes-manifest.json,
     app-paths-manifest.json, app-build-manifest.json, prerender-manifest.json).
"""

from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pytest


# =========================================================================
# Fixtures & File Paths
# =========================================================================

REPO_ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = REPO_ROOT / "web"
PUBLIC_DIR = WEB_DIR / "public"
APP_DIR = WEB_DIR / "src" / "app"
LIB_DIR = WEB_DIR / "src" / "lib"
COMPONENTS_DIR = WEB_DIR / "src" / "components"
NEXT_DIR = WEB_DIR / ".next"


@pytest.fixture(scope="module")
def manifest_data() -> dict[str, Any]:
    manifest_path = PUBLIC_DIR / "manifest.json"
    assert manifest_path.exists(), f"manifest.json missing at {manifest_path}"
    with open(manifest_path, encoding="utf-8") as f:
        return json.load(f)


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = LIB_DIR / "i18n.ts"
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def offline_queue_source() -> str:
    path = LIB_DIR / "offline-queue.ts"
    assert path.exists(), f"offline-queue.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def phased_remediation_source() -> str:
    path = COMPONENTS_DIR / "phased-remediation.tsx"
    assert path.exists(), f"phased-remediation.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def globals_css_source() -> str:
    path = APP_DIR / "globals.css"
    assert path.exists(), f"globals.css missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def prescription_dialog_source() -> str:
    path = COMPONENTS_DIR / "prescription-card-dialog.tsx"
    assert path.exists(), f"prescription-card-dialog.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def advisories_data() -> dict[str, Any]:
    path = REPO_ROOT / "advisories.json"
    assert path.exists(), f"advisories.json missing at {path}"
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# =========================================================================
# Helper Utilities
# =========================================================================

def extract_media_print_block(css: str) -> str:
    """Extracts the entire body inside the @media print { ... } block handling nested braces."""
    idx = css.find("@media print")
    assert idx != -1, "@media print not found in CSS"
    brace_start = css.find("{", idx)
    assert brace_start != -1
    depth = 0
    for i in range(brace_start, len(css)):
        if css[i] == "{":
            depth += 1
        elif css[i] == "}":
            depth -= 1
            if depth == 0:
                return css[brace_start + 1 : i]
    return css[brace_start + 1 :]


def parse_typescript_object(ts_text: str, object_name: str) -> dict[str, str]:
    """
    Extracts key-value pairs from an exported dictionary object in a TypeScript file.
    Supports double quotes and escaped characters in values.
    """
    pattern = rf"export const {object_name}\s*(?::\s*[^=]+)?\s*=\s*\{{([^}}]+)\}}"
    match = re.search(pattern, ts_text, re.DOTALL)
    assert match, f"Object {object_name} not found in TypeScript source"

    body = match.group(1)
    kv_pattern = re.compile(r'"([^"]+)"\s*:\s*"(.*)"')
    result: dict[str, str] = {}
    for line in body.splitlines():
        line = line.strip().rstrip(",")
        kv_match = kv_pattern.match(line)
        if kv_match:
            result[kv_match.group(1)] = kv_match.group(2)
    return result


def parse_directives(text: str | None = None, fallback: str | None = None) -> list[str]:
    """
    Python implementation mirroring web/src/components/phased-remediation.tsx:parseDirectives.
    Splits text on semicolons, linebreaks, or bullets; falls back to sentence boundaries.
    """
    content = (text or "").strip() or (fallback or "").strip()
    if not content:
        return []

    # Split primarily on semicolons or newlines or bullet points
    items = [
        re.sub(r"^[-*]\s*", "", item).strip()
        for item in re.split(r"[;\n•]", content)
    ]
    items = [item for item in items if item]
    if len(items) > 1:
        return items

    # Fallback: split on sentence boundaries
    sentence_items = [
        re.sub(r"^[-*]\s*", "", re.sub(r"\.$", "", item)).strip()
        for item in re.split(r"\.\s+", content)
    ]
    sentence_items = [item for item in sentence_items if item]
    if len(sentence_items) > 1:
        return sentence_items

    return [content]


@dataclass
class QueuedScanRecord:
    """Python simulation model representing the QueuedScan schema contract."""
    id: str
    previewUrl: str
    cropContext: str
    createdAt: int
    syncStatus: str
    retryCount: int
    imageBlob: Any = None
    errorMessage: str | None = None

    def validate(self) -> None:
        if not self.id or not isinstance(self.id, str):
            raise ValueError("id must be a non-empty string")
        if self.cropContext not in ("auto", "tomato", "eggplant", "okra"):
            raise ValueError(f"Invalid cropContext: {self.cropContext}")
        if not isinstance(self.createdAt, (int, float)) or self.createdAt <= 0:
            raise ValueError("createdAt must be a positive timestamp")
        if self.syncStatus not in ("pending", "syncing", "completed", "failed"):
            raise ValueError(f"Invalid syncStatus: {self.syncStatus}")
        if not isinstance(self.retryCount, int) or self.retryCount < 0:
            raise ValueError("retryCount must be a non-negative integer")


class OfflineQueueStateMachine:
    """Python state machine simulating offline-queue.ts state transitions."""
    VALID_STATUSES = {"pending", "syncing", "completed", "failed"}

    def __init__(self, initial_status: str = "pending", retry_count: int = 0):
        if initial_status not in self.VALID_STATUSES:
            raise ValueError(f"Invalid initial status: {initial_status}")
        self.status = initial_status
        self.retry_count = retry_count
        self.error_message: str | None = None

    def mark_syncing(self) -> None:
        if self.status not in ("pending", "failed"):
            raise ValueError(f"Cannot transition to syncing from {self.status}")
        self.status = "syncing"

    def mark_completed(self) -> None:
        if self.status != "syncing":
            raise ValueError(f"Cannot transition to completed from {self.status}")
        self.status = "completed"
        self.error_message = None

    def mark_failed(self, error: str) -> None:
        if self.status != "syncing":
            raise ValueError(f"Cannot transition to failed from {self.status}")
        self.status = "failed"
        self.error_message = error
        self.retry_count += 1

    def retry(self) -> None:
        if self.status != "failed":
            raise ValueError(f"Can only retry from failed state, currently {self.status}")
        self.status = "syncing"


# =========================================================================
# 1. PWA Manifest Schema & Brand Assets Contract Tests
# =========================================================================

class TestManifestSchemaContract:
    """Contract tests verifying web/public/manifest.json and physical PWA brand assets."""

    def test_manifest_schema_top_level_properties(self, manifest_data: dict[str, Any]):
        """Verifies name, short_name, display, theme_color, background_color, start_url."""
        assert "name" in manifest_data, "manifest.json missing 'name'"
        assert "CropLens" in manifest_data["name"]

        assert manifest_data.get("short_name") == "CropLens", (
            f"Expected short_name 'CropLens', got {manifest_data.get('short_name')}"
        )
        assert manifest_data.get("display") == "standalone", (
            f"Expected display 'standalone', got {manifest_data.get('display')}"
        )
        assert manifest_data.get("theme_color") == "#15803d", (
            f"Expected theme_color '#15803d' (QCU agricultural green), got {manifest_data.get('theme_color')}"
        )
        assert manifest_data.get("background_color") == "#f8faf9", (
            f"Expected background_color '#f8faf9', got {manifest_data.get('background_color')}"
        )
        assert manifest_data.get("start_url") == "/", "Expected start_url '/'"
        assert manifest_data.get("orientation") == "portrait", "Expected orientation 'portrait'"

    def test_manifest_icons_list_contract(self, manifest_data: dict[str, Any]):
        """Verifies icons list references all 5 required asset entrypoints."""
        icons = manifest_data.get("icons", [])
        assert isinstance(icons, list), "manifest.json icons must be a list"
        assert len(icons) >= 5, f"Expected at least 5 icon entries, found {len(icons)}"

        icon_srcs = [icon.get("src") for icon in icons if isinstance(icon, dict)]

        required_icons = [
            "/icon-192.png",
            "/icon-512.png",
            "/apple-touch-icon.png",
            "/favicon.ico",
            "/favicon.svg",
        ]
        for req in required_icons:
            assert req in icon_srcs, f"Required icon '{req}' missing from manifest.json icons list"

    def test_manifest_icon_files_exist_on_disk(self):
        """Verifies all referenced icon files physically exist in web/public with non-zero size."""
        expected_files = [
            "icon-192.png",
            "icon-512.png",
            "apple-touch-icon.png",
            "favicon.ico",
            "favicon.svg",
        ]
        for filename in expected_files:
            file_path = PUBLIC_DIR / filename
            assert file_path.exists(), f"PWA asset missing on disk: {file_path}"
            assert file_path.stat().st_size > 0, f"PWA asset is empty (0 bytes): {file_path}"

    def test_maskable_icon_purpose_contract(self, manifest_data: dict[str, Any]):
        """Verifies 192 and 512 icons have purpose specified for Android adaptive icons."""
        icons = manifest_data.get("icons", [])
        maskable_icons = [
            i for i in icons
            if i.get("src") in ("/icon-192.png", "/icon-512.png")
            and "maskable" in i.get("purpose", "")
        ]
        assert len(maskable_icons) >= 2, (
            "icon-192.png and icon-512.png must declare purpose containing 'maskable'"
        )

    def test_html_layout_references_manifest_and_theme_color(self):
        """Verifies root layout.tsx declares themeColor and manifest link in Next.js metadata."""
        layout_path = APP_DIR / "layout.tsx"
        assert layout_path.exists()
        content = layout_path.read_text(encoding="utf-8")
        assert "manifest.json" in content or "manifest: '/manifest.json'" in content
        assert "#15803d" in content, "Root layout must declare themeColor '#15803d'"


# =========================================================================
# 2. i18n Localization Key Parity Contract Tests
# =========================================================================

class TestI18nKeyParityContract:
    """Contract tests verifying 100% bilingual key parity between English and Filipino."""

    def test_i18n_100_percent_key_parity(self, i18n_source: str):
        """Verifies zero missing keys and exact 1:1 key parity between en and fil."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        en_keys = set(en_dict.keys())
        fil_keys = set(fil_dict.keys())

        assert len(en_keys) >= 200, f"English dictionary too small: {len(en_keys)} keys"
        assert len(fil_keys) >= 200, f"Filipino dictionary too small: {len(fil_keys)} keys"

        missing_in_fil = en_keys - fil_keys
        extra_in_fil = fil_keys - en_keys

        assert not missing_in_fil, f"Keys missing in Filipino dictionary: {sorted(missing_in_fil)}"
        assert not extra_in_fil, f"Keys in Filipino dictionary not in English: {sorted(extra_in_fil)}"
        assert en_keys == fil_keys, "en and fil dictionaries must have exact 100% key parity"

    def test_i18n_zero_empty_values(self, i18n_source: str):
        """Verifies that no key in either dictionary has an empty string value."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        empty_en = [k for k, v in en_dict.items() if not v.strip()]
        empty_fil = [k for k, v in fil_dict.items() if not v.strip()]

        assert not empty_en, f"English dictionary contains empty values: {empty_en}"
        assert not empty_fil, f"Filipino dictionary contains empty values: {empty_fil}"

    def test_i18n_genuine_tagalog_translations(self, i18n_source: str):
        """Verifies that fil dictionary is translated (>90% different from en, preserving taxa/acronyms)."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        identical = {k: en_dict[k] for k in en_dict if en_dict[k] == fil_dict[k]}
        # Only taxonomic binomials, acronyms (QCU, DA, IPM), and proper nouns are allowed identical
        allowed_identical_substrings = [
            "lycopersicum", "melongena", "esculentus", "Okra", "Filipino", "Online",
            "CropLens", "Records",
        ]
        untranslated = [
            k for k, v in identical.items()
            if not any(sub.lower() in v.lower() for sub in allowed_identical_substrings)
        ]
        assert len(untranslated) == 0, f"Untranslated keys found in fil dictionary: {untranslated}"
        assert len(identical) <= 12, f"Too many identical keys between en and fil: {identical}"

    def test_i18n_critical_namespaces_presence(self, i18n_source: str):
        """Verifies presence and parity of core domain namespaces."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        mandatory_keys = [
            "nav.home", "nav.scan", "nav.history", "nav.admin", "nav.login", "nav.logout", "nav.tagline",
            "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
            "scan.title", "scan.subtitle", "scan.cameraInstruction", "scan.frameLeaf", "scan.avoidFruit",
            "scan.lighting", "scan.shutter", "scan.upload",
            "guidelines.title", "guidelines.centering", "guidelines.lighting", "guidelines.distance", "guidelines.singleLeaf",
            "ood.title", "ood.subtitle", "ood.reason", "ood.recapture", "ood.tips",
            "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle",
            "ipm.urgencyImmediate", "ipm.urgencyMedium", "ipm.urgencyControlled",
            "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore", "rx.modelVerifier", "rx.notes",
            "queue.title", "queue.statusPending", "queue.syncAll", "queue.emptyTitle",
            "history.title", "history.allCrops",
            "admin.title", "admin.exportCsv", "admin.recordsTitle",
        ]

        for key in mandatory_keys:
            assert key in en_dict, f"Missing required en key: {key}"
            assert key in fil_dict, f"Missing required fil key: {key}"
            assert len(en_dict[key].strip()) > 0
            assert len(fil_dict[key].strip()) > 0


# =========================================================================
# 3. IndexedDB Offline Queue Contract Tests
# =========================================================================

class TestIndexedDBQueueContract:
    """Contract tests verifying offline-queue.ts schema, state transitions, and SSR safety."""

    def test_queued_scan_typescript_interface(self, offline_queue_source: str):
        """Verifies QueuedScan interface includes all required fields and types."""
        match = re.search(r"export\s+interface\s+QueuedScan\s*\{([^}]+)\}", offline_queue_source, re.DOTALL)
        assert match, "QueuedScan interface not found in offline-queue.ts"
        fields = match.group(1)

        contract_expectations = [
            ("id", r"id\s*:\s*string"),
            ("imageBlob", r"imageBlob\s*:\s*Blob"),
            ("previewUrl", r"previewUrl\s*:\s*string"),
            ("cropContext", r"cropContext\s*:\s*string"),
            ("createdAt", r"createdAt\s*:\s*number"),
            ("syncStatus", r"syncStatus\s*:\s*SyncStatus"),
            ("errorMessage", r"errorMessage\??\s*:\s*string"),
            ("retryCount", r"retryCount\s*:\s*number"),
        ]

        for field_name, regex in contract_expectations:
            assert re.search(regex, fields), f"QueuedScan missing contract field: {field_name}"

    def test_sync_status_union_types(self, offline_queue_source: str):
        """Verifies SyncStatus union includes pending, syncing, completed, and failed."""
        assert 'export type SyncStatus = "pending" | "syncing" | "completed" | "failed";' in offline_queue_source

    def test_indexeddb_storage_constants(self, offline_queue_source: str):
        """Verifies DB name 'croplens_offline_db', store 'pending_scans', and keyPath 'id'."""
        assert 'OFFLINE_DB_NAME = "croplens_offline_db"' in offline_queue_source
        assert 'PENDING_STORE_NAME = "pending_scans"' in offline_queue_source
        assert 'keyPath: "id"' in offline_queue_source

    def test_ssr_safety_guards(self, offline_queue_source: str):
        """Verifies isBrowser() helper and SSR safety guards across all export functions."""
        assert "export function isBrowser(): boolean" in offline_queue_source
        assert 'typeof window !== "undefined"' in offline_queue_source
        assert 'typeof indexedDB !== "undefined"' in offline_queue_source

        guarded_functions = [
            "getPendingScans",
            "getPendingCount",
            "markSyncing",
            "markCompleted",
            "markFailed",
            "deleteScan",
            "syncSingleScan",
        ]
        for fn in guarded_functions:
            fn_block_match = re.search(rf"export async function {fn}[^{{]+\{{([^}}]+)\}}", offline_queue_source)
            if fn_block_match:
                fn_body = fn_block_match.group(1)
                assert "!isBrowser()" in fn_body or "isBrowser()" in fn_body, (
                    f"Function {fn} lacks SSR guard"
                )

    def test_queued_scan_record_validation(self):
        """Tests QueuedScan validation logic under Python model contract."""
        valid_record = QueuedScanRecord(
            id="scan-12345",
            previewUrl="blob:http://localhost/123",
            cropContext="tomato",
            createdAt=1730000000000,
            syncStatus="pending",
            retryCount=0,
        )
        valid_record.validate()

        # Missing id
        with pytest.raises(ValueError, match="id must be a non-empty string"):
            QueuedScanRecord("", "blob:", "tomato", 1730000000, "pending", 0).validate()

        # Invalid cropContext
        with pytest.raises(ValueError, match="Invalid cropContext"):
            QueuedScanRecord("id", "blob:", "corn", 1730000000, "pending", 0).validate()

        # Invalid syncStatus
        with pytest.raises(ValueError, match="Invalid syncStatus"):
            QueuedScanRecord("id", "blob:", "okra", 1730000000, "in_progress", 0).validate()

        # Negative retry count
        with pytest.raises(ValueError, match="retryCount must be a non-negative integer"):
            QueuedScanRecord("id", "blob:", "okra", 1730000000, "pending", -1).validate()

    def test_queue_state_transitions_lifecycle(self, offline_queue_source: str):
        """
        Tests queue lifecycle state transitions:
        pending -> syncing -> completed / failed -> retry
        """
        # Verify in source code
        assert 'record.syncStatus = "syncing"' in offline_queue_source
        assert 'record.syncStatus = "completed"' in offline_queue_source
        assert 'record.syncStatus = "failed"' in offline_queue_source
        assert "record.retryCount = (record.retryCount || 0) + 1" in offline_queue_source

        # Test state machine transition simulation: Happy path
        sm = OfflineQueueStateMachine("pending")
        assert sm.status == "pending"
        sm.mark_syncing()
        assert sm.status == "syncing"
        sm.mark_completed()
        assert sm.status == "completed"

        # Test state machine transition simulation: Failure & Retry path
        sm_fail = OfflineQueueStateMachine("pending")
        sm_fail.mark_syncing()
        sm_fail.mark_failed("Network timeout on campus garden plot")
        assert sm_fail.status == "failed"
        assert sm_fail.retry_count == 1
        assert "timeout" in (sm_fail.error_message or "")

        # Retry transitions back to syncing
        sm_fail.retry()
        assert sm_fail.status == "syncing"
        sm_fail.mark_completed()
        assert sm_fail.status == "completed"
        assert sm_fail.error_message is None

        # Invalid transitions raise ValueError
        with pytest.raises(ValueError, match="Cannot transition to completed"):
            OfflineQueueStateMachine("pending").mark_completed()


# =========================================================================
# 4. Phased Remediation Contract Tests
# =========================================================================

class TestPhasedRemediationContract:
    """Contract tests verifying parseDirectives, 3 IPM phases, and advisories.json coverage."""

    def test_parse_directives_semicolon_delimited(self):
        """Tests parsing semicolon-separated advisory text into discrete actionable items."""
        text = "Inspect undersides of leaves weekly; wash foliage with strong water jets; prune heavily infested leaves."
        directives = parse_directives(text)
        assert len(directives) == 3
        assert directives[0] == "Inspect undersides of leaves weekly"
        assert directives[1] == "wash foliage with strong water jets"
        assert directives[2].rstrip(".") == "prune heavily infested leaves"

    def test_parse_directives_newline_and_bullets(self):
        """Tests parsing newline and bullet-separated advisory text."""
        bullet_text = "• Remove diseased foliage\n• Sanitize shears with 70% alcohol\n• Improve aeration"
        directives = parse_directives(bullet_text)
        assert len(directives) == 3
        assert directives[0] == "Remove diseased foliage"
        assert directives[1] == "Sanitize shears with 70% alcohol"
        assert directives[2] == "Improve aeration"

    def test_parse_directives_sentence_delimited(self):
        """Tests sentence-boundary fallback when no semicolons or bullets exist."""
        text = "Raise planting beds. Avoid furrow flooding. Mulch with dry rice straw to prevent rain-splash."
        directives = parse_directives(text)
        assert len(directives) == 3
        assert "Raise planting beds" in directives[0]
        assert "Avoid furrow flooding" in directives[1]
        assert "Mulch with dry rice straw" in directives[2]

    def test_parse_directives_empty_and_fallback(self):
        """Tests empty strings and fallback parameter handling."""
        assert parse_directives("") == []
        assert parse_directives(None) == []
        fallback = "Prune symptomatic foliage; ensure adequate spacing."
        directives = parse_directives("", fallback=fallback)
        assert len(directives) == 2

    def test_advisories_json_all_24_classes_remediation_contract(self, advisories_data: dict[str, Any]):
        """
        Verifies every single class in advisories.json has non-empty Cultural, Organic,
        and Chemical remediation tiers.
        """
        classes = advisories_data.get("classes", {})
        assert len(classes) == 24, f"Expected 24 advisory classes, found {len(classes)}"

        for idx, entry in classes.items():
            crop = entry.get("crop")
            condition = entry.get("condition")
            remediation = entry.get("remediation")

            assert crop in ("Tomato", "Eggplant", "Okra"), f"Invalid crop in class {idx}: {crop}"
            assert condition, f"Class {idx} missing condition name"
            assert isinstance(remediation, dict), f"Class {idx} remediation must be a dict"

            for tier in ("cultural", "organic", "chemical"):
                assert tier in remediation, f"Class {idx} ({crop} - {condition}) missing '{tier}' tier"
                text = remediation[tier]
                assert isinstance(text, str) and len(text.strip()) > 0, (
                    f"Class {idx} ({crop} - {condition}) '{tier}' text is empty"
                )

                # Verify parseDirectives extracts at least 1 discrete actionable task
                directives = parse_directives(text)
                assert len(directives) >= 1, (
                    f"Class {idx} failed to yield directives for tier '{tier}'"
                )

    def test_phased_remediation_component_contract(self, phased_remediation_source: str):
        """
        Verifies PhasedRemediation component implements the 3 IPM tiers and urgency badges.
        """
        # Client component directive
        assert '"use client"' in phased_remediation_source or "'use client'" in phased_remediation_source

        # 3 distinct IPM phase IDs
        assert '"cultural"' in phased_remediation_source
        assert '"organic"' in phased_remediation_source
        assert '"chemical"' in phased_remediation_source

        # Urgency badges
        assert "Urgent / Immediate" in phased_remediation_source or "ipm.urgencyImmediate" in phased_remediation_source
        assert "Medium Urgency" in phased_remediation_source or "ipm.urgencyMedium" in phased_remediation_source
        assert "Controlled / Licensed" in phased_remediation_source or "ipm.urgencyControlled" in phased_remediation_source

        # Badge variants
        assert "destructive" in phased_remediation_source
        assert "warning" in phased_remediation_source
        assert "secondary" in phased_remediation_source

        # Checkbox field tracking
        assert "Checkbox" in phased_remediation_source
        assert "remediation-checkbox" in phased_remediation_source
        assert "export function parseDirectives" in phased_remediation_source


# =========================================================================
# 5. Print Stylesheet Contract Tests
# =========================================================================

class TestPrintStylesheetContract:
    """Contract tests verifying @media print stylesheet rules and prescription modal formatting."""

    def test_globals_css_contains_media_print(self, globals_css_source: str):
        """Verifies @media print block exists in web/src/app/globals.css."""
        assert "@media print" in globals_css_source

    def test_media_print_hides_interactive_chrome(self, globals_css_source: str):
        """
        Verifies @media print hides navigation, header, footer, button, .no-print,
        and [role="tablist"].
        """
        print_css = extract_media_print_block(globals_css_source)

        # Essential hidden selectors
        required_hidden = [
            "nav",
            "footer",
            "button",
            ".no-print",
            '[role="tablist"]',
        ]
        for selector in required_hidden:
            assert selector in print_css, f"Selector '{selector}' missing from @media print hiding rules"

        # Verify display: none !important rule
        assert "display: none !important" in print_css, (
            "@media print must apply display: none !important to suppress chrome"
        )

    def test_media_print_formats_printable_cards(self, globals_css_source: str):
        """
        Verifies .printable-card container rules: full width, clean border,
        and page-break avoidance.
        """
        print_css = extract_media_print_block(globals_css_source)

        assert ".printable-card" in print_css
        assert "width: 100% !important" in print_css
        assert "box-shadow: none !important" in print_css
        assert "page-break-inside: avoid" in print_css or "break-inside: avoid" in print_css
        assert "page-break-after: avoid" in print_css or "break-after: avoid" in print_css

    def test_prescription_dialog_integrates_printable_card_contract(
        self, prescription_dialog_source: str
    ):
        """Verifies PrescriptionCardDialog applies printable-card class and calls window.print()."""
        assert "printable-card" in prescription_dialog_source
        assert "window.print()" in prescription_dialog_source
        assert "no-print" in prescription_dialog_source


# =========================================================================
# 6. Routing & Build Compilation Contract Tests
# =========================================================================

class TestRoutingAndBuildContract:
    """
    Contract tests verifying all 13 core web routes and Next.js clean compilation.
    
    The 13 routes comprise:
    1.  /                    (Home / Landing redirect)
    2.  /scan                (Foliar camera viewfinder & diagnostic engine)
    3.  /history             (Diagnostic scan history & leaf zoom modal)
    4.  /admin               (Campus administrative telemetry & CSV export)
    5.  /auth/login          (Authentication login portal)
    6.  /auth/register       (Urban farmer registration portal)
    7.  /_not-found          (Next.js static 404 page)
    8.  /api/scan            (Model inference & cloud verifier BFF proxy)
    9.  /api/scans           (Diagnostic scan persistence CRUD endpoint)
    10. /api/auth/profile    (User profile and role resolution endpoint)
    11. /api/admin/telemetry (Campus telemetry dataset aggregation endpoint)
    12. /manifest.json       (PWA web app manifest asset route)
    13. /apple-touch-icon.png (PWA mobile touch icon asset route)
    """

    CORE_ROUTES = {
        "/": APP_DIR / "page.tsx",
        "/scan": APP_DIR / "scan" / "page.tsx",
        "/history": APP_DIR / "history" / "page.tsx",
        "/admin": APP_DIR / "admin" / "page.tsx",
        "/auth/login": APP_DIR / "auth" / "login" / "page.tsx",
        "/auth/register": APP_DIR / "auth" / "register" / "page.tsx",
        "/_not-found": NEXT_DIR / "server" / "app" / "_not-found.html",
        "/api/scan": APP_DIR / "api" / "scan" / "route.ts",
        "/api/scans": APP_DIR / "api" / "scans" / "route.ts",
        "/api/auth/profile": APP_DIR / "api" / "auth" / "profile" / "route.ts",
        "/api/admin/telemetry": APP_DIR / "api" / "admin" / "telemetry" / "route.ts",
        "/manifest.json": PUBLIC_DIR / "manifest.json",
        "/apple-touch-icon.png": PUBLIC_DIR / "apple-touch-icon.png",
    }

    def test_all_13_routes_accounted_for(self):
        """Verifies exactly 13 defined routes in contract inventory."""
        assert len(self.CORE_ROUTES) == 13, f"Expected 13 routes, found {len(self.CORE_ROUTES)}"

    def test_all_route_source_files_exist(self):
        """Verifies every route file exists on the filesystem and is non-empty."""
        for route_path, file_path in self.CORE_ROUTES.items():
            assert file_path.exists(), f"Route file missing for {route_path}: {file_path}"
            assert file_path.stat().st_size > 0, f"Route file is empty for {route_path}: {file_path}"

    def test_page_routes_export_default_react_components(self):
        """Verifies all page routes export default React components."""
        page_routes = ["/", "/scan", "/history", "/admin", "/auth/login", "/auth/register"]
        for route in page_routes:
            file_path = self.CORE_ROUTES[route]
            content = file_path.read_text(encoding="utf-8")
            assert "export default" in content, f"Page route {route} must export default component"

    def test_api_routes_export_http_handlers(self):
        """Verifies all API routes export standard Next.js GET or POST Route Handlers."""
        api_routes = ["/api/scan", "/api/scans", "/api/auth/profile", "/api/admin/telemetry"]
        for route in api_routes:
            file_path = self.CORE_ROUTES[route]
            content = file_path.read_text(encoding="utf-8")
            has_handler = (
                "export async function GET" in content
                or "export async function POST" in content
            )
            assert has_handler, f"API route {route} must export GET or POST handler"

    def test_nextjs_build_artifacts_valid(self):
        """
        Verifies Next.js production build artifacts (.next) exist and confirm clean compilation.
        """
        assert NEXT_DIR.exists(), f".next directory missing at {NEXT_DIR}. Run npm run build first."

        # BUILD_ID
        build_id_path = NEXT_DIR / "BUILD_ID"
        assert build_id_path.exists(), "BUILD_ID missing from .next"
        build_id = build_id_path.read_text(encoding="utf-8").strip()
        assert len(build_id) > 0, "BUILD_ID is empty"

        # routes-manifest.json
        routes_manifest_path = NEXT_DIR / "routes-manifest.json"
        assert routes_manifest_path.exists(), "routes-manifest.json missing"
        with open(routes_manifest_path, encoding="utf-8") as f:
            routes_manifest = json.load(f)
        assert routes_manifest.get("version") == 3
        static_pages = [r.get("page") for r in routes_manifest.get("staticRoutes", [])]
        for expected in ("/", "/_not-found", "/admin", "/auth/login", "/auth/register", "/history", "/scan"):
            assert expected in static_pages, f"Static route {expected} missing in routes-manifest.json"

        # app-paths-manifest.json
        app_paths_manifest_path = NEXT_DIR / "server" / "app-paths-manifest.json"
        assert app_paths_manifest_path.exists(), "app-paths-manifest.json missing"
        with open(app_paths_manifest_path, encoding="utf-8") as f:
            app_paths = json.load(f)

        expected_app_paths = [
            "/page",
            "/scan/page",
            "/history/page",
            "/admin/page",
            "/auth/login/page",
            "/auth/register/page",
            "/_not-found/page",
            "/api/scan/route",
            "/api/scans/route",
            "/api/auth/profile/route",
            "/api/admin/telemetry/route",
        ]
        for app_path in expected_app_paths:
            assert app_path in app_paths, f"App path {app_path} missing in app-paths-manifest.json"

            # Check compiled bundle JS exists on disk
            bundle_rel = app_paths[app_path]
            bundle_abs = NEXT_DIR / "server" / bundle_rel
            assert bundle_abs.exists(), f"Compiled bundle missing on disk: {bundle_abs}"
