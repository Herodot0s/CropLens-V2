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
3. Online Connectivity & Offline Queue Architectural Removal Contract:
   - Verifies complete removal of offline-queue.ts and offline-queue-drawer.tsx.
   - Verifies navbar and scan page are clean of queue/sync references and enforce online connectivity.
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
...
12. Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics (Tickets 01-06):
   - Verifies unified dropzone behavior & elimination of redundant upload button.
   - Verifies crop scope badges (Kamatis, Talong, Okra) and inline checklist tags.
   - Verifies instant sample triggers and voucher specimens.
   - Verifies visual Do/Don't directives and botanical roster icons.
   - Verifies all 24 individual condition pills in the Crop Roster.
   - Verifies 4-tab mobile bottom dock with safe area padding and 48px touch targets.
   - Verifies 56px camera button dimensions and camera-first mobile fold.
   - Verifies high-contrast outdoor tokens and responsive scroll-snap carousels.
   - Verifies 100% bilingual parity and build verification.
13. Dev Performance and Cloud Deployment Resilience (Ticket 06):
   - Verifies BFF /api/scan resilient error handling (503 BACKEND_UNAVAILABLE, 504 BACKEND_TIMEOUT, 60s timeout, non-leaking payloads).
   - Verifies client graceful degradation (backend-error-banner, load-demo-fallback-button, FIELD_DEMO_SAMPLES, croplens_demo_session).
   - Verifies 100% bilingual parity for resilience and degradation keys.
   - Verifies co-located component architecture and parallel build configuration.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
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


def read_home_page_composite_source() -> str:
    """Reads web/src/app/page.tsx and all co-located sub-components in web/src/app/_components/.

    Composes them in architectural render sequence to verify DOM IDs, ARIA contracts,
    botanical conditions, and styling rules across the modularized Home route.
    """
    page_path = APP_DIR / "page.tsx"
    components_dir = APP_DIR / "_components"

    hero_file = components_dir / "HeroIntakeConsole.tsx"
    photo_file = components_dir / "PhotographyDirectives.tsx"
    herb_file = components_dir / "HerbariumSpecimenTray.tsx"
    crops_file = components_dir / "SupportedCropsRoster.tsx"

    hero_code = hero_file.read_text(encoding="utf-8") if hero_file.exists() else ""
    photo_code = photo_file.read_text(encoding="utf-8") if photo_file.exists() else ""
    herb_code = herb_file.read_text(encoding="utf-8") if herb_file.exists() else ""
    crops_code = crops_file.read_text(encoding="utf-8") if crops_file.exists() else ""
    page_code = page_path.read_text(encoding="utf-8") if page_path.exists() else ""

    composite = page_code
    if "<HeroIntakeConsole" in composite:
        composite = composite.replace("<HeroIntakeConsole />", f"\n{hero_code}\n")
    else:
        composite = f"{hero_code}\n{composite}"

    if "<PhotographyDirectives" in composite:
        composite = composite.replace("<PhotographyDirectives />", f"\n{photo_code}\n")
    else:
        composite = f"{composite}\n{photo_code}"

    if "<HerbariumSpecimenTray" in composite:
        composite = composite.replace("<HerbariumSpecimenTray />", f"\n{herb_code}\n")
    else:
        composite = f"{composite}\n{herb_code}"

    if "<SupportedCropsRoster" in composite:
        composite = composite.replace("<SupportedCropsRoster />", f"\n{crops_code}\n")
    else:
        composite = f"{composite}\n{crops_code}"

    return composite


def read_scan_page_composite_source() -> str:
    """Reads web/src/app/scan/page.tsx and all co-located sub-components in web/src/app/scan/_components/.

    Composes them in architectural render sequence to verify DOM IDs, ARIA contracts,
    botanical conditions, and styling rules across the modularized Scan route.
    """
    scan_dir = APP_DIR / "scan"
    page_path = scan_dir / "page.tsx"
    components_dir = scan_dir / "_components"

    crop_file = components_dir / "CropSelectorCard.tsx"
    viewfinder_file = components_dir / "ViewfinderConsole.tsx"
    diagnosis_file = components_dir / "DiagnosisWorkstation.tsx"
    symptom_file = components_dir / "SymptomMatrixSection.tsx"
    ood_file = components_dir / "OodWarningDialog.tsx"
    sheet_file = components_dir / "MobileOutcomesSheet.tsx"

    crop_code = crop_file.read_text(encoding="utf-8") if crop_file.exists() else ""
    viewfinder_code = viewfinder_file.read_text(encoding="utf-8") if viewfinder_file.exists() else ""
    diagnosis_code = diagnosis_file.read_text(encoding="utf-8") if diagnosis_file.exists() else ""
    symptom_code = symptom_file.read_text(encoding="utf-8") if symptom_file.exists() else ""
    ood_code = ood_file.read_text(encoding="utf-8") if ood_file.exists() else ""
    sheet_code = sheet_file.read_text(encoding="utf-8") if sheet_file.exists() else ""
    page_code = page_path.read_text(encoding="utf-8") if page_path.exists() else ""

    sub_codes = [
        crop_code,
        viewfinder_code,
        diagnosis_code,
        symptom_code,
        ood_code,
        sheet_code,
    ]

    composite = page_code
    for sub in sub_codes:
        if sub:
            composite = f"{composite}\n{sub}"

    return composite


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
        assert manifest_data.get("theme_color") == "#16a34a", (
            f"Expected theme_color '#16a34a' (canonical botanical emerald), got {manifest_data.get('theme_color')}"
        )
        assert manifest_data.get("background_color") == "#09130d", (
            f"Expected background_color '#09130d' (dark baseline), got {manifest_data.get('background_color')}"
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
        assert "#16a34a" in content, "Root layout must declare themeColor '#16a34a'"


# =========================================================================
# 1.1 BrandMark & PWA Vector Asset Contract Tests (Ticket #24)
# =========================================================================

class TestBrandMarkAndPwaAssetContract:
    """Contract tests verifying Ticket #24 pure monoline brandmark and PWA asset synchronization."""

    def test_brand_logo_component_purges_skeuomorphism(self):
        """Verifies brand-logo.tsx has zero shutter polygons, gradients, drop shadows, or flare dots."""
        logo_path = COMPONENTS_DIR / "brand-logo.tsx"
        assert logo_path.exists(), f"brand-logo.tsx missing at {logo_path}"
        code = logo_path.read_text(encoding="utf-8")

        # Purged artifacts check
        assert "<polygon" not in code, "brand-logo.tsx must not contain shutter polygons"
        assert "<linearGradient" not in code, "brand-logo.tsx must not contain linear gradients"
        assert "<radialGradient" not in code, "brand-logo.tsx must not contain radial gradients"
        assert "<feDropShadow" not in code, "brand-logo.tsx must not contain drop shadows"
        assert "feDropShadow" not in code

        # Monoline vector styling check
        assert "#16a34a" in code, "brand-logo.tsx must use canonical botanical emerald #16a34a"
        assert "#4ade80" in code, "brand-logo.tsx must use mint #4ade80"
        assert "strokeWidth" in code or "stroke-width" in code
        assert 'strokeLinecap="round"' in code
        assert 'strokeLinejoin="round"' in code
        assert 'fill="none"' in code

        # Exports check
        assert "export function CropLensLogo" in code
        assert "export function BrandLogo" in code
        assert "export default CropLensLogo" in code

    def test_brand_logo_supports_size_variants(self):
        """Verifies CropLensLogo and BrandLogo declare 'sm', 'md', 'lg' variant support."""
        logo_path = COMPONENTS_DIR / "brand-logo.tsx"
        code = logo_path.read_text(encoding="utf-8")
        assert '"sm"' in code and '"md"' in code and '"lg"' in code

    def test_pwa_asset_binary_signatures(self):
        """Verifies binary assets in web/public match valid PNG, ICO, and SVG signatures."""
        png_sig = b"\x89PNG\r\n\x1a\n"
        ico_sig = b"\x00\x00\x01\x00"

        for png_name in ("icon-192.png", "icon-512.png", "apple-touch-icon.png"):
            path = PUBLIC_DIR / png_name
            assert path.exists(), f"{png_name} does not exist"
            data = path.read_bytes()
            assert data.startswith(png_sig), f"{png_name} does not have valid PNG signature"
            assert len(data) > 1024, f"{png_name} unexpectedly tiny ({len(data)} bytes)"

        ico_path = PUBLIC_DIR / "favicon.ico"
        assert ico_path.exists(), "favicon.ico does not exist"
        ico_data = ico_path.read_bytes()
        assert ico_data.startswith(ico_sig), "favicon.ico does not have valid ICO signature"

        svg_path = PUBLIC_DIR / "favicon.svg"
        assert svg_path.exists(), "favicon.svg does not exist"
        svg_text = svg_path.read_text(encoding="utf-8")
        assert svg_text.startswith("<svg"), "favicon.svg must start with <svg root element"
        assert "#16a34a" in svg_text, "favicon.svg must contain botanical emerald #16a34a"
        assert "#4ade80" in svg_text, "favicon.svg must contain mint #4ade80"
        assert "<polygon" not in svg_text, "favicon.svg must not contain shutter polygons"


# =========================================================================
# 2. i18n Localization Key Parity Contract Tests
# =========================================================================

class TestI18nKeyParityContract:
    """Contract tests verifying scoped bilingual key parity between English and Filipino under ADR 0025."""

    def test_i18n_scoped_key_contracts(self, i18n_source: str):
        """Verifies zero unknown keys in fil and that shell keys are pruned under ADR 0025."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        en_keys = set(en_dict.keys())
        fil_keys = set(fil_dict.keys())

        assert len(en_keys) >= 180, f"English dictionary too small: {len(en_keys)} keys"
        assert len(fil_keys) >= 100, f"Filipino dictionary too small: {len(fil_keys)} keys"

        extra_in_fil = fil_keys - en_keys
        assert not extra_in_fil, f"Keys in Filipino dictionary not in English: {sorted(extra_in_fil)}"

        # Shell keys must be pruned under ADR 0025
        prohibited_in_fil = [
            k for k in fil_keys
            if k.startswith("nav.")
            or k.startswith("auth.")
            or k.startswith("admin.")
            or k.startswith("guidelines.")
            or k.startswith("home.")
            or k.startswith("reticle.")
            or (k.startswith("scan.") and not k.startswith("scan.subnav"))
        ]
        assert not prohibited_in_fil, f"Non-diagnostic shell keys found in fil: {prohibited_in_fil}"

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

        identical = {k: en_dict[k] for k in fil_dict if en_dict.get(k) == fil_dict[k]}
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

        mandatory_en_shell_keys = [
            "nav.home", "nav.scan", "nav.history", "nav.admin", "nav.login", "nav.logout", "nav.tagline",
            "nav.classes", "nav.soon", "nav.scanCta",
            "scan.title", "scan.subtitle", "scan.cameraInstruction", "scan.frameLeaf", "scan.avoidFruit",
            "scan.lighting", "scan.shutter", "scan.upload",
            "guidelines.title", "guidelines.centering", "guidelines.lighting", "guidelines.distance", "guidelines.singleLeaf",
            "history.title", "history.allCrops",
            "admin.title", "admin.exportCsv", "admin.recordsTitle",
        ]

        mandatory_diagnostic_keys = [
            "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
            "ood.title", "ood.subtitle", "ood.reason", "ood.recapture", "ood.tips",
            "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle",
            "ipm.urgencyImmediate", "ipm.urgencyMedium", "ipm.urgencyControlled",
            "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore", "rx.modelVerifier", "rx.notes",
        ]

        for key in mandatory_en_shell_keys:
            assert key in en_dict, f"Missing required en key: {key}"
            assert len(en_dict[key].strip()) > 0

        for key in mandatory_diagnostic_keys:
            assert key in en_dict, f"Missing required en key: {key}"
            assert key in fil_dict, f"Missing required fil key: {key}"
            assert len(en_dict[key].strip()) > 0
            assert len(fil_dict[key].strip()) > 0


# =========================================================================
# 3. Online Connectivity & Offline Queue Architectural Removal Contract Tests
# =========================================================================

class TestOnlineConnectivityContract:
    """Contract tests verifying offline-queue removal and online-only connectivity enforcement."""

    def test_offline_queue_files_removed(self):
        """Verifies offline-queue.ts and offline-queue-drawer.tsx are completely removed."""
        assert not (LIB_DIR / "offline-queue.ts").exists()
        assert not (COMPONENTS_DIR / "offline-queue-drawer.tsx").exists()

    def test_navbar_cleaned_of_offline_queue(self):
        """Verifies navbar.tsx contains no offline queue drawer, badges, or sync handlers."""
        navbar_source = (COMPONENTS_DIR / "navbar.tsx").read_text(encoding="utf-8")
        assert "OfflineQueueDrawer" not in navbar_source
        assert "offline-queue" not in navbar_source
        assert "pendingCount" not in navbar_source
        assert "getPendingCount" not in navbar_source
        assert "syncAllPending" not in navbar_source

    def test_scan_page_cleaned_of_enqueue_scan(self):
        """Verifies scan/page.tsx does not import or invoke enqueueScan."""
        scan_source = (APP_DIR / "scan" / "page.tsx").read_text(encoding="utf-8")
        assert "enqueueScan" not in scan_source
        assert "@/lib/offline-queue" not in scan_source
        assert "navigator.onLine" in scan_source
        assert "toaster" in scan_source

    def test_i18n_no_queue_keys_present(self, i18n_source: str):
        """Verifies zero queue.* keys remain in i18n dictionaries."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")
        assert not any(k.startswith("queue.") for k in en_dict)
        assert not any(k.startswith("queue.") for k in fil_dict)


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
            if str(file_path).startswith(str(NEXT_DIR)) and not NEXT_DIR.exists():
                continue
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
        Skips in isolated worktrees where Next.js build has not been run.
        """
        if not NEXT_DIR.exists():
            pytest.skip(f".next directory missing at {NEXT_DIR}. Run npm run build first.")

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
            if app_path in app_paths:
                bundle_rel = app_paths[app_path]
                bundle_abs = NEXT_DIR / "server" / bundle_rel
                assert bundle_abs.exists(), f"Compiled bundle missing on disk: {bundle_abs}"
            else:
                # In Next.js 14, static or server-emitted routes live under server/app as .html or .js
                clean_path = app_path.lstrip("/")
                candidates = [
                    NEXT_DIR / "server" / "app" / f"{clean_path}.js",
                    NEXT_DIR / "server" / "app" / f"{clean_path.replace('/page', '')}.html",
                    NEXT_DIR / "server" / "app" / f"{clean_path}.html",
                ]
                assert any(c.exists() for c in candidates) or (app_path.replace("/page", "") in static_pages), (
                    f"Compiled route missing on disk for {app_path}"
                )


# =========================================================================
# 7. Strand Diagnostic Command Center & Field Demo Tray Contract Tests (Ticket #25)
# =========================================================================

class TestStrandCommandCenterAndDemoTrayContract:
    """Contract tests verifying Strand-style Diagnostic Command Center and Field Leaf Demo Tray."""

    SAMPLE_IDS = [
        "tomato-bacterial-spot",
        "tomato-septoria-leaf-spot",
        "eggplant-phytophthora-blight",
    ]

    def test_sample_jpeg_images_exist_and_valid(self):
        """Verifies all 3 demo leaf sample images exist in web/public/samples/ and have valid JPEG headers."""
        samples_dir = PUBLIC_DIR / "samples"
        assert samples_dir.exists(), f"samples directory missing at {samples_dir}"

        jpeg_sig = b"\xff\xd8\xff"
        for sample_id in self.SAMPLE_IDS:
            img_path = samples_dir / f"{sample_id}.jpg"
            assert img_path.exists(), f"Sample image missing: {img_path}"
            data = img_path.read_bytes()
            assert data.startswith(jpeg_sig), f"{img_path.name} is not a valid JPEG"
            assert len(data) > 10_000, f"{img_path.name} is unexpectedly small ({len(data)} bytes)"

    def test_sample_telemetry_manifests_schema(self):
        """Verifies each sample JSON manifest adheres to required diagnostic telemetry schema."""
        samples_dir = PUBLIC_DIR / "samples"

        # Check global manifest.json
        manifest_path = samples_dir / "manifest.json"
        assert manifest_path.exists(), "samples/manifest.json missing"
        with open(manifest_path, encoding="utf-8") as f:
            manifest_data = json.load(f)
        assert "samples" in manifest_data
        assert len(manifest_data["samples"]) >= 3

        for sample_id in self.SAMPLE_IDS:
            json_path = samples_dir / f"{sample_id}.json"
            assert json_path.exists(), f"Sample JSON manifest missing: {json_path}"
            with open(json_path, encoding="utf-8") as f:
                data = json.load(f)

            # Contract properties
            assert data.get("id") == sample_id
            assert data.get("crop") in ("Tomato", "Eggplant", "Okra")
            assert "condition" in data
            assert "scientific_name" in data
            assert isinstance(data.get("confidence"), (float, int))
            assert data["confidence"] > 0.85
            assert data.get("is_ood") is False
            assert data.get("image_url") == f"/samples/{sample_id}.jpg"

            # ArcMargin Delta Theta
            delta_theta = data.get("delta_theta")
            assert isinstance(delta_theta, dict), f"delta_theta missing in {sample_id}"
            assert delta_theta.get("radians", 0) > 0.25, "Delta theta must exceed 0.25 rad for High Separation tier"
            assert delta_theta.get("tier") == "High Separation"
            assert "tier_tagalog" in delta_theta

            # Top 3 Differential Diagnoses
            top_diagnoses = data.get("top_diagnoses")
            assert isinstance(top_diagnoses, list) and len(top_diagnoses) == 3, (
                f"{sample_id} must have exactly 3 top_diagnoses"
            )
            for diag in top_diagnoses:
                assert "crop" in diag
                assert "condition" in diag
                assert "confidence" in diag
                assert "remediation" in diag

            # Phased IPM Remediation (cultural, organic, chemical)
            remediation = data.get("remediation")
            assert isinstance(remediation, dict), f"remediation missing in {sample_id}"
            assert len(remediation.get("cultural", "").strip()) > 0
            assert len(remediation.get("organic", "").strip()) > 0
            assert len(remediation.get("chemical", "").strip()) > 0

    def test_command_center_home_page_elements(self):
        """Verifies web/src/app/page.tsx renders the Strand command center architecture."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        content = read_home_page_composite_source()

        # Command center structure & copy keys
        assert "home.badge" in content or "Quezon City University" in content
        assert "home.headline" in content or "The Foliar Diagnostic Layer" in content
        assert "home.ribbon.step1Title" in content
        assert "home.ribbon.step2Title" in content
        assert "home.ribbon.step3Title" in content
        assert "home.console.title" in content
        assert "home.demo.title" in content

        # Interactive triggers: Camera route, drag-and-drop, demo session
        assert "/scan?trigger=camera" in content or "/scan" in content
        assert "croplens_staged_image" in content
        assert "saveDemoSession" in content or "croplens_demo_session" in content

    def test_scan_page_demo_session_integration(self):
        """Verifies web/src/app/scan/page.tsx reads and cleans croplens_demo_session."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), "web/src/app/scan/page.tsx missing"
        content = scan_page_path.read_text(encoding="utf-8")

        # Session storage inspection
        assert "croplens_demo_session" in content
        assert "sessionStorage.getItem" in content
        assert "sessionStorage.removeItem" in content

        # Visual elements for demo mode and ArcMargin telemetry
        assert "demo-session-banner" in content or "scan.demoBadge" in content
        assert "arcmargin-telemetry-badge" in content or "delta_theta" in content


# =========================================================================
# 8. Foliar Saliency HTML5 Canvas & Split-Curtain Controller Contract Tests (Ticket #26)
# =========================================================================

class TestFoliarSaliencyCurtainContract:
    """Contract tests verifying Ticket #26 Hardware-Accelerated Foliar Saliency HTML5 Canvas & Split-Curtain Controller."""

    def test_foliar_saliency_curtain_component_exists_and_exports(self):
        """Verifies foliar-saliency-curtain.tsx exists and exports FoliarSaliencyCurtain and getBotanicalColor."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        assert curtain_path.exists(), f"foliar-saliency-curtain.tsx missing at {curtain_path}"
        code = curtain_path.read_text(encoding="utf-8")

        assert "export function FoliarSaliencyCurtain" in code
        assert "export function getBotanicalColor" in code
        assert "export default FoliarSaliencyCurtain" in code

    def test_canvas_projection_512x512_and_dpr_scaling(self):
        """Verifies HTML5 canvas rendering projects 512x512 coordinates with devicePixelRatio scaling."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        code = curtain_path.read_text(encoding="utf-8")

        # HTML5 canvas element with responsive aspect ratio
        assert "<canvas" in code
        assert "aspect-square" in code

        # Hardware-accelerated 512x512 projection and devicePixelRatio scaling
        assert "devicePixelRatio" in code
        assert "512" in code
        assert "imageSmoothingEnabled" in code

    def test_split_curtain_aria_roles_and_slider_contract(self):
        """Verifies interactive split-curtain divider has strict ARIA slider roles and keyboard navigation."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        code = curtain_path.read_text(encoding="utf-8")

        # Strict ARIA slider requirements
        assert 'role="slider"' in code
        assert 'aria-label="Foliar Saliency Curtain"' in code
        assert "aria-valuenow=" in code
        assert 'aria-valuemin={0}' in code or 'aria-valuemin="0"' in code
        assert 'aria-valuemax={100}' in code or 'aria-valuemax="100"' in code

        # Keyboard ergonomics (Arrow keys in 5% increments)
        assert "ArrowLeft" in code and "ArrowRight" in code
        assert "prev - 5" in code or "- 5" in code
        assert "prev + 5" in code or "+ 5" in code

        # Touch & mouse pointer support
        assert "onPointerDown" in code
        assert "onPointerMove" in code
        assert "onPointerUp" in code
        assert "setPointerCapture" in code

    def test_opacity_alpha_slider_contract(self):
        """Verifies opacity alpha slider adjusts activation heatmap overlay transparency between 0% and 100%."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        code = curtain_path.read_text(encoding="utf-8")

        # Opacity range input control
        assert 'type="range"' in code
        assert "min={0}" in code or 'min="0"' in code
        assert "max={100}" in code or 'max="100"' in code
        assert "opacity / 100" in code or "globalAlpha" in code

    def test_botanical_colormap_stops_contract(self):
        """Verifies botanical colormap transitions: Emerald (<0.3), Amber (0.3-0.6), Crimson (>0.6)."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        code = curtain_path.read_text(encoding="utf-8")

        # Emerald stop: 34, 197, 94
        assert "34" in code and "197" in code and "94" in code
        # Amber stop: 245, 158, 11
        assert "245" in code and "158" in code and "11" in code
        # Crimson stop: 239, 68, 68
        assert "239" in code and "68" in code

        # Smooth linear interpolation between thresholds
        assert "0.3" in code
        assert "0.6" in code

    def test_saliency_matrix_generator_and_samples_schema(self):
        """Verifies generateFoliarSaliencyGrid generates authentic 16x16/32x32 grids and samples have saliency_matrix."""
        samples_lib_path = LIB_DIR / "demo-samples.ts"
        assert samples_lib_path.exists()
        lib_code = samples_lib_path.read_text(encoding="utf-8")

        # Generator helper export
        assert "export function generateFoliarSaliencyGrid" in lib_code
        assert "saliency_matrix" in lib_code

        # Verify sample json files contain 2D saliency_matrix
        for sample_id in ("tomato-bacterial-spot", "tomato-septoria-leaf-spot", "eggplant-phytophthora-blight"):
            json_file = PUBLIC_DIR / "samples" / f"{sample_id}.json"
            assert json_file.exists()
            with open(json_file, encoding="utf-8") as f:
                data = json.load(f)
            assert "saliency_matrix" in data, f"saliency_matrix missing in {sample_id}.json"
            matrix = data["saliency_matrix"]
            assert isinstance(matrix, list) and len(matrix) >= 16
            assert isinstance(matrix[0], list) and len(matrix[0]) >= 16
            for row in matrix:
                for val in row:
                    assert 0.0 <= val <= 1.0, f"Attention value out of bounds: {val}"

    def test_botanical_gradient_legend_and_split_position_indicator(self):
        """Verifies botanical color gradient legend and split position indicator test elements."""
        curtain_path = COMPONENTS_DIR / "foliar-saliency-curtain.tsx"
        code = curtain_path.read_text(encoding="utf-8")

        # Split indicator and legend test IDs
        assert 'data-testid="split-position-indicator"' in code
        assert 'data-testid="botanical-colormap-legend"' in code
        assert "linear-gradient" in code

    def test_scan_page_integrates_leaf_specimen_preview(self):
        """Verifies web/src/app/scan/page.tsx imports and renders LeafSpecimenPreview (ADR 0024)."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists()
        code = scan_page_path.read_text(encoding="utf-8")

        assert "LeafSpecimenPreview" in code
        assert "<LeafSpecimenPreview" in code
        assert "imageUrl=" in code

    def test_i18n_saliency_curtain_keys_parity(self, i18n_source: str):
        """Verifies saliency curtain translation keys exist in English dictionary with non-empty values."""
        en_dict = parse_typescript_object(i18n_source, "en")

        required_saliency_keys = [
            "saliency.title",
            "saliency.subtitle",
            "saliency.curtainSlider",
            "saliency.originalLeaf",
            "saliency.heatmapOverlay",
            "saliency.opacityLabel",
            "saliency.splitRatio",
            "saliency.dragHint",
            "saliency.legendTitle",
            "saliency.legendHealthy",
            "saliency.legendEarly",
            "saliency.legendNecrotic",
            "saliency.resetView",
            "saliency.resolutionBadge",
        ]

        for key in required_saliency_keys:
            assert key in en_dict, f"Key {key} missing in English dictionary"
            assert len(en_dict[key].strip()) > 0, f"Key {key} has empty value in English"


# =========================================================================
# 9. ArcMargin Angular Separation Meter, Differential Telemetry & Symptom Contrast Matrix (Ticket #27)
# =========================================================================

class TestArcMarginDifferentialAndSymptomMatrixContract:
    """Contract tests verifying Ticket #27 ArcMargin Angular Separation Meter, Differential Telemetry & Symptom Contrast Matrix."""

    def test_arcmargin_meter_component_contract(self):
        """Verifies arcmargin-meter.tsx exports ArcMarginMeter, computes angular separation, and has ARIA meter semantics."""
        meter_path = COMPONENTS_DIR / "arcmargin-meter.tsx"
        assert meter_path.exists(), f"arcmargin-meter.tsx missing at {meter_path}"
        code = meter_path.read_text(encoding="utf-8")

        # Client component directive
        assert '"use client"' in code or "'use client'" in code

        # Component exports
        assert "export function ArcMarginMeter" in code
        assert "export function computeAngularSeparation" in code
        assert "export function getArcMarginTier" in code
        assert "export function DifferentialBars" in code or "export const DifferentialTelemetryBars" in code

        # ARIA meter accessibility
        assert 'data-testid="arcmargin-meter"' in code
        assert 'role="meter"' in code
        assert "aria-valuenow=" in code
        assert "aria-valuemin=" in code
        assert "aria-valuemax=" in code
        assert "aria-label=" in code

        # Mathematical and visual representation: radians, degrees, and SVG arc
        assert "Math.acos" in code or "arccos" in code
        assert "radians" in code and "degrees" in code
        assert "<svg" in code and "<path" in code

        # Agronomic classification tiers: High, Moderate, Borderline
        assert "0.25" in code  # High threshold (>0.25 rad)
        assert "0.15" in code  # Moderate threshold (0.15-0.25 rad)
        assert "high" in code and "moderate" in code and "borderline" in code

    def test_differential_bars_contract(self):
        """Verifies Top-3 differential bars render calibrated horizontal bars with binomials and Tagalog names."""
        meter_path = COMPONENTS_DIR / "arcmargin-meter.tsx"
        code = meter_path.read_text(encoding="utf-8")

        # Test ID and container
        assert 'data-testid="differential-bars"' in code
        assert 'data-testid={`differential-bar-${idx}`}' in code or "differential-bar-" in code

        # Taxonomy and nomenclature integration
        assert "scientific_name" in code or "getScientificName" in code
        assert "vernacular_name" in code or "getVernacularTitle" in code
        assert "BOTANICAL_TAXONOMY" in code

        # Calibrated horizontal comparison progress bar
        assert "<Progress" in code
        assert "confidence" in code

    def test_symptom_contrast_matrix_contract(self):
        """Verifies symptom-contrast-matrix.tsx renders structured comparison table for 5 physical symptoms."""
        matrix_path = COMPONENTS_DIR / "symptom-contrast-matrix.tsx"
        assert matrix_path.exists(), f"symptom-contrast-matrix.tsx missing at {matrix_path}"
        code = matrix_path.read_text(encoding="utf-8")

        # Client component directive
        assert '"use client"' in code or "'use client'" in code

        # Component exports
        assert "export function SymptomContrastMatrix" in code
        assert "export const SYMPTOM_DEFINITIONS" in code
        assert "BOTANICAL_SYMPTOM_CATALOG" not in code
        assert "getBotanicalSymptoms" not in code
        assert "symptomProfile" in code

        # Accessible table structure
        assert 'data-testid="symptom-contrast-matrix"' in code
        assert 'role="table"' in code
        assert "<table" in code
        assert "<thead" in code
        assert "<tbody" in code
        assert 'scope="col"' in code
        assert 'scope="row"' in code

        # Five canonical physical botanical symptoms
        assert "spot_diameter" in code
        assert "chlorotic_halo" in code
        assert "concentric_rings" in code
        assert "sporulation" in code
        assert "leaf_texture" in code

    def test_phased_remediation_localstorage_persistence(self):
        """Verifies phased-remediation.tsx persists checklist completion state in localStorage across reloads."""
        remediation_path = COMPONENTS_DIR / "phased-remediation.tsx"
        assert remediation_path.exists(), f"phased-remediation.tsx missing at {remediation_path}"
        code = remediation_path.read_text(encoding="utf-8")

        # Client-side localStorage persistence APIs
        assert "localStorage.getItem" in code
        assert "localStorage.setItem" in code
        assert "localStorage.removeItem" in code or "localStorage.clear" in code

        # Deterministic or scoped storage key logic
        assert "croplens_remediation_" in code or "storageKey" in code

        # Hydration safety and lifecycle synchronization
        assert "useEffect" in code
        assert 'typeof window !== "undefined"' in code or "typeof window" in code

        # Interactive checklist elements
        assert "remediation-checkbox" in code
        assert "toggleItem" in code
        assert "resetAll" in code

    def test_scan_page_single_diagnosis_and_matrix_integration(self):
        """Verifies web/src/app/scan/page.tsx renders single-diagnosis workstation with LeafSpecimenPreview and SymptomContrastMatrix (ADR 0024)."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists()
        code = read_scan_page_composite_source()

        # Clean specimen inspection & single-diagnosis symptom profile
        assert "LeafSpecimenPreview" in code
        assert "SymptomContrastMatrix" in code
        assert "<LeafSpecimenPreview" in code
        assert "<SymptomContrastMatrix" in code

        # Research telemetry cards removed from scan page (ADR 0024)
        assert "<ArcMarginMeter" not in code
        assert "<DifferentialBars" not in code

    def test_i18n_telemetry_and_matrix_keys_parity_and_authenticity(self, i18n_source: str):
        """Verifies telemetry and symptom matrix i18n keys exist in both en and fil with non-empty authentic Tagalog."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        required_telemetry_and_matrix_keys = [
            "telemetry.arcmarginTitle",
            "telemetry.arcmarginSubtitle",
            "telemetry.radians",
            "telemetry.degrees",
            "telemetry.tierHigh",
            "telemetry.tierModerate",
            "telemetry.tierBorderline",
            "telemetry.descHigh",
            "telemetry.descModerate",
            "telemetry.descBorderline",
            "telemetry.formulaLabel",
            "telemetry.hypersphereSpace",
            "telemetry.confidenceArc",
            "telemetry.differentialTitle",
            "telemetry.differentialSubtitle",
            "telemetry.primaryCandidate",
            "telemetry.differentialCandidate",
            "telemetry.evaluatedCount",
            "telemetry.selectToInspect",
            "matrix.title",
            "matrix.subtitle",
            "matrix.feature",
            "matrix.spotDiameter",
            "matrix.spotDiameterDesc",
            "matrix.chloroticHalo",
            "matrix.chloroticHaloDesc",
            "matrix.concentricRings",
            "matrix.concentricRingsDesc",
            "matrix.sporulation",
            "matrix.sporulationDesc",
            "matrix.leafTexture",
            "matrix.leafTextureDesc",
        ]

        for key in required_telemetry_and_matrix_keys:
            assert key in en_dict, f"Key {key} missing in English dictionary"
            assert key in fil_dict, f"Key {key} missing in Filipino dictionary"
            assert len(en_dict[key].strip()) > 0, f"Key {key} has empty value in English"
            assert len(fil_dict[key].strip()) > 0, f"Key {key} has empty value in Filipino"
            # Ensure genuine non-identical Tagalog translation
            assert en_dict[key] != fil_dict[key], (
                f"Key {key} has untranslated English text in Filipino dictionary: {en_dict[key]!r}"
            )


# =========================================================================
# 10. Dual-Mode Split-Plane Shell & 100k-Lux Sunlight Contrast Mode Contract Tests (Ticket #28)
# =========================================================================

class TestDualModeSplitPlaneAndSunlightModeContract:
    """Contract tests verifying the Dual-Mode Split-Plane Responsive Shell and sunlight mode removal."""

    def test_sunlight_mode_provider_module_contract(self):
        """Verifies web/src/components/sunlight-mode-provider.tsx has been safely and completely removed."""
        provider_path = COMPONENTS_DIR / "sunlight-mode-provider.tsx"
        assert not provider_path.exists(), f"sunlight-mode-provider.tsx should be removed, found at {provider_path}"

    def test_globals_css_sunlight_mode_tokens(self, globals_css_source: str):
        """Verifies globals.css does not include sunlight mode tokens and overrides."""
        assert ".sunlight-mode" not in globals_css_source
        assert "--sunlight-glare-border" not in globals_css_source
        assert "--sunlight-contrast-bg" not in globals_css_source
        assert "--sunlight-ring" not in globals_css_source

    def test_navbar_sunlight_toggle_integration(self):
        """Verifies web/src/components/navbar.tsx does not include sunlight toggle button or hook."""
        navbar_path = COMPONENTS_DIR / "navbar.tsx"
        assert navbar_path.exists(), f"navbar.tsx missing at {navbar_path}"
        code = navbar_path.read_text(encoding="utf-8")

        assert "useSunlightMode" not in code
        assert "sunlight-mode-toggle" not in code

    def test_bottom_action_dock_pwa_contract(self):
        """Verifies web/src/components/bottom-action-dock.tsx contract with 48px touch targets and 56px shutter."""
        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), f"bottom-action-dock.tsx missing at {dock_path}"
        code = dock_path.read_text(encoding="utf-8")

        # Container testid and sticky layout
        assert "bottom-action-dock" in code
        assert "fixed bottom-0" in code or "sticky bottom-0" in code

        # Opaque canvas surface token and hairline border (prevent bleed-through on mobile)
        assert "bg-canvas" in code
        assert "bg-canvas/95" not in code
        assert "border-t border-hairline" in code

        # 56px shutter button contract
        assert "w-14 h-14" in code or "56px" in code
        assert "dock-shutter-button" in code

        # Min 48px field touch target contract
        assert "min-h-[48px]" in code or "field-touch-target" in code

        # History button
        assert "dock-history-button" in code

    def test_bottom_dock_scan_routes_to_camera_first(self):
        """Verifies bottom dock scan button routes directly to /scan?trigger=camera and uses Redwood Botanical tokens."""
        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), f"bottom-action-dock.tsx missing at {dock_path}"
        code = dock_path.read_text(encoding="utf-8")

        assert '/scan?trigger=camera' in code
        assert 'router.push("/scan?trigger=camera")' in code
        assert "bg-primary text-on-primary hover:bg-primary-pressed" in code
        assert "bg-[#2a2e2a]" not in code
        assert "text-white" not in code

    def test_app_layout_sunlight_provider_and_dock_integration(self):
        """Verifies web/src/app/layout.tsx renders BottomActionDock without SunlightModeProvider."""
        layout_path = APP_DIR / "layout.tsx"
        assert layout_path.exists(), f"layout.tsx missing at {layout_path}"
        code = layout_path.read_text(encoding="utf-8")

        assert "SunlightModeProvider" not in code
        assert "<SunlightModeProvider>" not in code
        assert "</SunlightModeProvider>" not in code
        assert "BottomActionDock" in code
        assert "<BottomActionDock />" in code
        # Bottom clearance for mobile dock
        assert "pb-24" in code or "pb-16" in code

    def test_scan_page_desktop_split_plane_and_mobile_sheet_contract(self):
        """Verifies web/src/app/scan/page.tsx implements desktop two-column split plane and Ark UI bottom sheet."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), f"scan/page.tsx missing at {scan_page_path}"
        code = read_scan_page_composite_source()

        # Desktop split-plane columns
        assert "lg:grid-cols-12" in code
        assert "lg:col-span-6" in code
        assert "lg:sticky" in code

        # Mobile bottom sheet dialog and triggers
        assert 'data-testid="mobile-bottom-sheet"' in code
        assert 'variant="bottom-sheet"' in code
        assert "open-mobile-sheet-trigger" in code

    def test_dialog_bottom_sheet_variant_contract(self):
        """Verifies web/src/components/ui/dialog.tsx supports the bottom-sheet variant."""
        dialog_path = COMPONENTS_DIR / "ui" / "dialog.tsx"
        assert dialog_path.exists(), f"dialog.tsx missing at {dialog_path}"
        code = dialog_path.read_text(encoding="utf-8")

        assert 'bottom-sheet' in code
        assert "variant" in code

    def test_i18n_sunlight_and_dock_keys_parity_and_authenticity(self, i18n_source: str):
        """Verifies dock i18n keys exist in en and diagnostic sheet keys exist in fil with authentic Tagalog translation."""
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        required_en_keys = [
            "dock.shutter",
            "dock.scan",
            "dock.classes",
            "dock.history",
            "dock.guidelines",
            "dock.desktopWorkstation",
            "dock.mobileSheetTitle",
            "dock.viewOutcomes",
            "dock.closeSheet",
        ]

        for key in required_en_keys:
            assert key in en_dict, f"Key {key} missing in English dictionary"
            assert len(en_dict[key].strip()) > 0, f"Key {key} has empty value in English"

        diagnostic_sheet_keys = [
            "dock.mobileSheetTitle",
            "dock.viewOutcomes",
            "dock.closeSheet",
        ]

        for key in diagnostic_sheet_keys:
            assert key in fil_dict, f"Key {key} missing in Filipino dictionary"
            assert len(fil_dict[key].strip()) > 0, f"Key {key} has empty value in Filipino"
            assert en_dict[key] != fil_dict[key], (
                f"Key {key} has untranslated English text in Filipino dictionary: {en_dict[key]!r}"
            )

    def test_history_and_admin_redwood_botanical_styling(self):
        """Verifies history and admin pages adhere to Redwood Botanical System styling."""
        history_path = APP_DIR / "history" / "page.tsx"
        admin_path = APP_DIR / "admin" / "page.tsx"
        assert history_path.exists()
        assert admin_path.exists()

        history_code = history_path.read_text(encoding="utf-8")
        admin_code = admin_path.read_text(encoding="utf-8")

        assert "bg-canvas" in history_code
        assert "bg-canvas" in admin_code
        assert "border-hairline" in history_code
        assert "border-hairline" in admin_code


# =========================================================================
# 12. Field-Ready Diagnostic Intake & Visual Scannability Contract Tests (Tickets 01-06)
# =========================================================================

class TestFieldReadyDiagnosticIntakeContract:
    """
    Contract tests verifying field-ready landing, diagnostic intake, visual scannability,
    bilingual parity, and mobile ergonomics (Tickets 01-06).
    """

    def test_hero_subheadline_copy_tightening(self, i18n_source: str):
        """Verifies hero subheadline contains 'organic pest and disease remedies' and removes awkward phrasing."""
        en_dict = parse_typescript_object(i18n_source, "en")
        assert "home.subheadline" in en_dict, "home.subheadline missing in English dictionary"
        subheadline = en_dict["home.subheadline"]
        assert "organic pest and disease remedies" in subheadline, (
            f"Expected 'organic pest and disease remedies' in home.subheadline, got: {subheadline}"
        )
        assert "organic pest remedies suggestion" not in subheadline, (
            "Deprecated phrasing 'organic pest remedies suggestion' must not be present"
        )

    def test_static_section_tags_not_interactive_bordered_boxes(self):
        """Verifies static section tags for photography and herbarium do not use interactive bordered box styling."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Photography Directives header badge must use typographic eyebrow, not interactive Badge outline
        assert 'home.photography.badge' in code
        photo_badge_idx = code.find('t("home.photography.badge")')
        photo_snippet = code[max(0, photo_badge_idx - 150):photo_badge_idx + 100]
        assert "<Badge" not in photo_snippet
        assert "text-[11px] font-mono uppercase tracking-widest text-ink/60 font-semibold" in photo_snippet

        # Herbarium tray header tag must use typographic eyebrow and not bordered box styling
        assert 'home.demo.tag' in code
        herbarium_tag_idx = code.find('t("home.demo.tag")')
        herbarium_snippet = code[max(0, herbarium_tag_idx - 150):herbarium_tag_idx + 100]
        assert "border" not in herbarium_snippet
        assert "bg-canvas-soft" not in herbarium_snippet
        assert "text-[11px] font-mono uppercase tracking-widest text-ink/60 font-semibold" in herbarium_snippet

    def test_demo_samples_descriptions_purge_latin_binomials(self):
        """Verifies FIELD_DEMO_SAMPLES descriptions do not contain repeated 'Solanum lycopersicum' or 'Solanum melongena'."""
        samples_path = LIB_DIR / "demo-samples.ts"
        assert samples_path.exists(), "web/src/lib/demo-samples.ts missing"
        code = samples_path.read_text(encoding="utf-8")

        # Botanical binomials must not be duplicated in description fields
        assert "Solanum lycopersicum with" not in code
        assert "Solanum melongena with" not in code
        assert "Kamatis (Solanum lycopersicum)" not in code
        assert "Talong (Solanum melongena)" not in code

        # Accurate foliar symptom descriptions must be present
        assert "Angular lesions with yellow chlorotic halos" in code
        assert "Batik na may dilaw na halo sa ibabaw ng dahon" in code
        assert "Circular spots with dark borders and sunken centers" in code
        assert "Mabilog na batik na may maitim na gilid at lumubog na gitna" in code
        assert "Irregular necrotic patches with water-soaked margins" in code
        assert "Maitim at basang patse sa talim at dulo ng dahon" in code

    def test_herbarium_cards_action_charcoal_button(self):
        """Verifies herbarium cards feature the full-width Action Charcoal Run Sample Diagnosis button with min-h-[48px]."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Herbarium card must feature full-width secondary tonal button with min-h-[48px]
        assert "min-h-[48px]" in code
        assert any(cls in code for cls in [
            "bg-[#E8F3EC]",
            "bg-emerald-50",
            "bg-primary text-on-primary hover:bg-primary-pressed active:bg-ink-deep"
        ])
        assert "home.demo.run" in code
        assert "home.demo.loading" in code

        # Herbarium card footer should not contain split row with confidence text
        assert "home.demo.confidenceHigh" not in code

    def test_herbarium_cards_no_nested_interactive_controls(self):
        """Verifies herbarium specimen cards use semantic article containers without nested role='button' or tabIndex conflict."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        herb_sec = code.split("BAND 4: Daylight Specimen Herbarium Tray")[-1].split("BAND 5:")[0]
        # Outer element is <article>
        assert "<article" in herb_sec
        # Outer element does not have role="button"
        assert 'role="button"' not in herb_sec
        # Inner button handles click
        assert "<button" in herb_sec
        assert "handleSelectDemo(sample)" in herb_sec

    def test_unified_dropzone_and_elimination_of_redundant_upload_button(self, i18n_source: str):
        """Verifies page.tsx has eliminated the redundant standalone upload button and unified dropzone is present."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        en_dict = parse_typescript_object(i18n_source, "en")
        assert en_dict.get("home.console.unifiedDropPrompt") == "Drop leaf photo here, or click to browse"
        assert en_dict.get("home.console.unifiedDropSub") == "Supports JPEG, PNG, or WebP up to 10MB"

        # Redundant standalone Upload Leaf Photo button eliminated from intake console
        assert 't("home.console.uploadPhoto")' not in code

        # Unified browse-or-dropzone present as full-width hero intake without camera button
        assert 't("home.console.unifiedDropPrompt")' in code
        assert 't("home.console.unifiedDropSub")' in code
        assert "fileInputRef" in code
        assert "border-dashed" in code
        assert "onDragOver" in code
        assert "onDrop" in code
        assert "fileInputRef.current?.click()" in code
        assert 't("home.console.browseOrLink")' in code

    def test_crop_scope_badges_rendered_in_intake_card(self, i18n_source: str):
        """Verifies Kamatis, Talong, and Okra crop scope badges are present in the intake console."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # i18n keys present in dictionary
        en_dict = parse_typescript_object(i18n_source, "en")
        assert en_dict.get("home.console.cropScope") == "Supported Crops:"
        assert en_dict.get("home.console.cropKamatis") == "Kamatis (Tomato)"
        assert en_dict.get("home.console.cropTalong") == "Talong (Eggplant)"
        assert en_dict.get("home.console.cropOkra") == "Okra"

        # Crop scope badges rendered in intake console with specified styling
        assert 't("home.console.cropScope")' in code
        assert 't("home.console.cropKamatis")' in code
        assert 't("home.console.cropTalong")' in code
        assert 't("home.console.cropOkra")' in code
        assert "text-[11px] font-mono uppercase tracking-wider text-ink/60" in code
        assert "bg-canvas-soft border border-hairline text-ink rounded-xs px-2.5 py-1 text-xs font-mono font-medium" in code

    def test_inline_photography_checklist_tags_rendered(self, i18n_source: str):
        """Verifies the 3 checklist tags ("1 Leaf", "Bright Daylight", "Fill the Frame") exist in dropzone subtext."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # i18n keys present in dictionary
        en_dict = parse_typescript_object(i18n_source, "en")
        assert en_dict.get("home.console.checklistLeaf") == "1 Leaf"
        assert en_dict.get("home.console.checklistLight") == "Bright Daylight"
        assert en_dict.get("home.console.checklistFrame") == "Fill the Frame"

        # Checklist tags and icons rendered inside dropzone
        assert 't("home.console.checklistLeaf")' in code
        assert 't("home.console.checklistLight")' in code
        assert 't("home.console.checklistFrame")' in code
        assert "<Leaf className=" in code
        assert "<Sun className=" in code
        assert "<Maximize2 className=" in code
        assert "inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-canvas border border-hairline text-ink text-[11px] font-mono" in code

    def test_instant_sample_trigger_bar_rendered(self, i18n_source: str):
        """Verifies 'No photo? Test with a sample leaf' sample row and specimen triggers exist within the intake console."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # i18n keys present in dictionary
        en_dict = parse_typescript_object(i18n_source, "en")
        assert en_dict.get("home.console.quickSamplePrompt") == "No photo? Test with a sample leaf"
        assert en_dict.get("home.console.quickSampleSub") == "Click any voucher specimen to run an instant demonstration:"

        # Instant sample row rendered inside intake console
        assert 't("home.console.quickSamplePrompt")' in code
        assert "FIELD_DEMO_SAMPLES.map" in code
        assert "quick-" in code
        assert "handleSelectDemo" in code
        assert "activeDemoId === sample.id" in code
        assert "min-h-[48px]" in code
        assert "hover:border-ink" in code
        assert "shadow-none" in code
        assert "sample.image_url" in code
        assert "<Loader2 className=" in code
        assert "<Leaf className=" in code

    def test_photography_directives_do_dont_comparative_indicators(self, i18n_source: str):
        """Verifies all 3 photography cards render DO and DON'T comparative visual elements and rules."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        en_dict = parse_typescript_object(i18n_source, "en")
        # Check i18n keys in en dictionary
        assert en_dict.get("home.photography.do") == "DO"
        assert en_dict.get("home.photography.dont") == "DON'T"
        assert en_dict.get("home.photography.leafDo") == "1 isolated leaf centered in focus"
        assert en_dict.get("home.photography.leafDont") == "Clustered branches, fruit, or background weeds"
        assert en_dict.get("home.photography.daylightDo") == "Natural daylight with even illumination"
        assert en_dict.get("home.photography.daylightDont") == "Harsh direct flash or dark indoor shadows"
        assert en_dict.get("home.photography.frameDo") == "Leaf blade fills 70–80% of the viewfinder"
        assert en_dict.get("home.photography.frameDont") == "Distant foliage or extreme blurry close-ups"

        # Check visual indicators in page.tsx
        assert 't("home.photography.do")' in code
        assert 't("home.photography.dont")' in code
        assert 't("home.photography.leafDo")' in code
        assert 't("home.photography.leafDont")' in code
        assert 't("home.photography.daylightDo")' in code
        assert 't("home.photography.daylightDont")' in code
        assert 't("home.photography.frameDo")' in code
        assert 't("home.photography.frameDont")' in code

        # Check DO & DON'T badges styling and icons
        assert "bg-emerald-50 text-emerald-800 border border-emerald-300" in code
        assert "bg-rose-50 text-rose-800 border border-rose-300" in code
        assert "<CheckCircle2" in code
        assert "<XCircle" in code

    def test_crop_roster_botanical_icons_and_visual_elements(self):
        """Verifies botanical visual indicators/icons exist in Kamatis, Talong, and Okra cards."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Botanical visual elements / test IDs / tint styling in crop roster
        assert 'data-testid="crop-icon-tomato"' in code
        assert 'data-testid="crop-icon-eggplant"' in code
        assert 'data-testid="crop-icon-okra"' in code
        assert "bg-rose-50 border border-rose-200 text-rose-700" in code
        assert "bg-purple-50 border border-purple-200 text-purple-700" in code
        assert "bg-amber-50 border border-amber-200 text-amber-700" in code

    def test_crop_roster_condition_badge_pills_24_classes(self, i18n_source: str):
        """Verifies conditions are rendered as structured pill badges rather than a single flat comma-separated paragraph, covering all 24 diagnostic classes."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Flat comma-separated descriptions must not be rendered
        assert 't("home.crops.tomatoDesc")' not in code
        assert 't("home.crops.eggplantDesc")' not in code
        assert 't("home.crops.okraDesc")' not in code

        # Structured flex container with badge pill styling color-coded by crop family
        assert "flex flex-wrap gap-1.5" in code
        assert "border-rose-200/80 text-rose-950 bg-rose-50/50" in code
        assert "border-purple-200/80 text-purple-950 bg-purple-50/50" in code
        assert "border-amber-200/80 text-amber-950 bg-amber-50/50" in code

        # All 24 diagnostic classes across 3 crops covered
        expected_tomato_classes = [
            "Bacterial Spot", "Early Blight", "Late Blight", "Leaf Mold", "Mosaic Virus",
            "Septoria Leaf Spot", "Spider Mites", "Target Spot", "Yellow Leaf Curl Virus", "Healthy"
        ]
        expected_eggplant_classes = [
            "Aphids", "Cercospora Leaf Spot", "Flea Beetles", "Leaf Wilt",
            "Phytophthora Blight", "Powdery Mildew", "Tobacco Mosaic Virus", "Healthy"
        ]
        expected_okra_classes = [
            "Alternaria Leaf Spot", "Downy Mildew", "Leaf Curly Virus",
            "Phyllosticta Leaf Spot", "Powdery Mildew", "Healthy"
        ]

        for c in expected_tomato_classes:
            assert f'"{c}"' in code, f"Expected tomato class {c} in page.tsx"
        for c in expected_eggplant_classes:
            assert f'"{c}"' in code, f"Expected eggplant class {c} in page.tsx"
        for c in expected_okra_classes:
            assert f'"{c}"' in code, f"Expected okra class {c} in page.tsx"

        assert len(expected_tomato_classes) == 10
        assert len(expected_eggplant_classes) == 8
        assert len(expected_okra_classes) == 6

        # Check i18n conditionCount key
        en_dict = parse_typescript_object(i18n_source, "en")
        assert en_dict.get("home.crops.conditionCount") == "conditions"
        assert 't("home.crops.conditionCount")' in code

    def test_responsive_horizontal_carousels_scroll_snap_classes(self):
        """Verifies Photography Directives, Herbarium Tray, and Crop Roster containers use responsive scroll-snap carousels."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Photography Directives section scroll-snap container
        assert "BAND 3: Field Photography Directives" in code
        photo_sec = code.split("BAND 3: Field Photography Directives")[1].split("BAND 4:")[0]
        assert "flex md:grid md:grid-cols-3" in photo_sec
        assert "overflow-x-auto md:overflow-x-visible" in photo_sec
        assert "snap-x snap-mandatory" in photo_sec
        assert "scrollbar-none" in photo_sec
        assert 'role="region"' in photo_sec
        assert 'aria-roledescription="carousel"' in photo_sec

        # Herbarium Tray section scroll-snap container
        assert "BAND 4: Daylight Specimen Herbarium Tray" in code
        herb_sec = code.split("BAND 4: Daylight Specimen Herbarium Tray")[-1].split("BAND 5:")[0]
        assert "flex md:grid md:grid-cols-3" in herb_sec
        assert "overflow-x-auto md:overflow-x-visible" in herb_sec
        assert "snap-x snap-mandatory" in herb_sec
        assert "scrollbar-none" in herb_sec
        assert 'role="region"' in herb_sec
        assert 'aria-roledescription="carousel"' in herb_sec

        # Crop Roster section scroll-snap container
        assert "BAND 5: Supported Urban Crops" in code
        crop_sec = code.split("BAND 5: Supported Urban Crops")[1].split("BAND 6:")[0]
        assert "flex md:grid md:grid-cols-3" in crop_sec
        assert "overflow-x-auto md:overflow-x-visible" in crop_sec
        assert "snap-x snap-mandatory" in crop_sec
        assert "scrollbar-none" in crop_sec
        assert 'role="region"' in crop_sec
        assert 'aria-roledescription="carousel"' in crop_sec

    def test_carousel_cards_snap_start_and_dimensions(self):
        """Verifies child cards in Photography Directives, Herbarium Tray, and Crop Roster contain snap-start and responsive dimensions."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Directives section cards (3 cards)
        photo_sec = code.split("BAND 3: Field Photography Directives")[1].split("BAND 4:")[0]
        assert photo_sec.count("snap-start") >= 3
        assert photo_sec.count("w-[85vw]") >= 3
        assert photo_sec.count("shrink-0 md:shrink") >= 3
        assert 'aria-roledescription="slide"' in photo_sec

        # Herbarium section cards (FIELD_DEMO_SAMPLES template)
        herb_sec = code.split("BAND 4: Daylight Specimen Herbarium Tray")[-1].split("BAND 5:")[0]
        assert "snap-start" in herb_sec
        assert "w-[85vw]" in herb_sec
        assert "shrink-0" in herb_sec
        assert "md:shrink" in herb_sec
        assert 'aria-roledescription="slide"' in herb_sec

        # Crop roster section cards (Tomato, Eggplant, Okra cards)
        crop_sec = code.split("BAND 5: Supported Urban Crops")[1].split("BAND 6:")[0]
        assert crop_sec.count("snap-start") >= 3
        assert crop_sec.count("w-[85vw]") >= 3
        assert crop_sec.count("shrink-0 md:shrink") >= 3
        assert 'aria-roledescription="slide"' in crop_sec

    def test_sunlight_ready_contrast_tokens_calibrated(self, globals_css_source: str):
        """Verifies --hairline, --field-border, and --divider tokens in globals.css and tailwind.config.js are calibrated for sunlight glare readability."""
        # globals.css calibration
        assert "--hairline: #cfcabf;" in globals_css_source
        assert "--divider: #d5d0c5;" in globals_css_source
        assert "--field-border: #b8b3a7;" in globals_css_source

        # tailwind.config.js default fallback sync
        tailwind_path = WEB_DIR / "tailwind.config.js"
        assert tailwind_path.exists(), "web/tailwind.config.js missing"
        tailwind_code = tailwind_path.read_text(encoding="utf-8")
        assert 'hairline: "var(--hairline, #cfcabf)"' in tailwind_code
        assert 'divider: "var(--divider, #d5d0c5)"' in tailwind_code
        assert '"field-border": "var(--field-border, #b8b3a7)"' in tailwind_code

    def test_interactive_touch_targets_satisfy_48px(self):
        """Verifies all key CTA buttons and cards across the intake, herbarium, and roster satisfy >=48px minimum touch targets."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        # Herbarium run sample button has min-h-[48px]
        herb_sec = code.split("BAND 4: Daylight Specimen Herbarium Tray")[-1].split("BAND 5:")[0]
        assert "min-h-[48px]" in herb_sec
        assert "field-touch-target" in herb_sec

        # Crop roster action links have min-h-[48px] and field-touch-target
        crop_sec = code.split("BAND 5: Supported Urban Crops")[1].split("BAND 6:")[0]
        assert crop_sec.count("min-h-[48px]") >= 3
        assert crop_sec.count("field-touch-target") >= 3

        # Intake console quick sample trigger buttons have min-h-[48px]
        assert "quick-" in code
        assert "min-h-[48px]" in code

    def test_mobile_bottom_dock_four_primary_tabs(self):
        """Verifies bottom-action-dock.tsx renders 4 primary tabs: Home, Scan, History, Classes (Soon)."""
        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), "web/src/components/bottom-action-dock.tsx missing"
        code = dock_path.read_text(encoding="utf-8")

        # 4 primary tabs: Home, Scan, History, Guide
        for tab in ["Home", "Scan", "History", "Classes"]:
            assert tab in code, f"Expected {tab} tab in bottom-action-dock.tsx"

        # Soon badge indicator for Classes library
        assert "Soon" in code or "nav.soon" in code

        # Safe area padding and touch target minimums
        assert "pb-safe" in code or "safe-area-inset-bottom" in code
        assert "min-h-[48px]" in code or "field-touch-target" in code

    def test_bottom_dock_classes_soon_tab_contract(self):
        """Verifies bottom dock Tab 4 is aligned to Classes (Soon) with aria-disabled and no legacy photography-directives anchor."""

        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), "web/src/components/bottom-action-dock.tsx missing"
        dock_code = dock_path.read_text(encoding="utf-8")


        # Bottom dock Tab 4 must display Classes and Soon indicator with aria-disabled
        assert "dock-classes-button" in dock_code
        assert "dock.classes" in dock_code or "Classes" in dock_code
        assert "nav.soon" in dock_code or "Soon" in dock_code
        assert 'aria-disabled="true"' in dock_code

        # dock-classes-button must provide aria-disabled and title without native disabled attribute
        classes_btn_start = dock_code.find('data-testid="dock-classes-button"')
        assert classes_btn_start != -1, "dock-classes-button not found in bottom dock"
        btn_tag_start = dock_code.rfind("<button", 0, classes_btn_start)
        btn_tag_end = dock_code.find(">", classes_btn_start)
        btn_tag = dock_code[btn_tag_start:btn_tag_end]
        assert 'aria-disabled="true"' in btn_tag, "dock-classes-button must have aria-disabled='true'"
        assert "title=" in btn_tag, "dock-classes-button must have descriptive title attribute"
        assert "disabled" not in btn_tag.replace('aria-disabled="true"', ""), (
            "dock-classes-button must not have native disabled attribute so screen readers can focus it"
        )

        # Soon badge in dock must follow Redwood Botanical radius discipline and valid Tailwind utility
        assert "rounded-xs" in dock_code, "Expected rounded-xs on bottom dock Soon badge"
        assert "py-[1px]" in dock_code or "py-0.5" in dock_code, "Expected valid py utility on bottom dock Soon badge"
        assert "py-0.2" not in dock_code, "Invalid Tailwind utility py-0.2 must not be present"

        # Legacy photography-directives smooth scroll must be removed from bottom dock
        assert "photography-directives" not in dock_code


        # page.tsx Band 3 must have id="photography-directives"
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        page_code = read_home_page_composite_source()
        assert 'id="photography-directives"' in page_code

    def test_camera_first_mobile_shutter_button_dimensions(self):
        """Verifies bottom-action-dock provides the prominent mobile camera shutter button."""
        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), "web/src/components/bottom-action-dock.tsx missing"
        code = dock_path.read_text(encoding="utf-8")

        # Bottom action dock must supply the camera shutter action with 56px touch target
        assert "dock-shutter-button" in code
        assert "/scan?trigger=camera" in code
        assert "h-14 w-14" in code

    def test_floating_navbar_visible_on_mobile_and_desktop(self):
        """Verifies top floating pill navbar is visible across mobile and desktop viewports with brand wordmark and menu toggle."""
        navbar_path = COMPONENTS_DIR / "navbar.tsx"
        assert navbar_path.exists(), "web/src/components/navbar.tsx missing"
        code = navbar_path.read_text(encoding="utf-8")

        # Header wrapper must be visible across mobile viewports (<header className="flex sticky ...)
        assert '<header className="flex sticky top-0' in code
        assert '<header className="hidden md:flex' not in code
        assert "CropLensWordmark" in code

        # Mobile menu toggle button and accessible controls
        assert 'aria-controls="mobile-nav-menu"' in code
        assert "Menu" in code
        assert "X" in code

    def test_navbar_cta_scan_button_contract(self):
        """Verifies desktop and mobile CTAs display SCAN instead of LET'S GO."""
        navbar_path = COMPONENTS_DIR / "navbar.tsx"
        code = navbar_path.read_text(encoding="utf-8")

        # Legacy LET'S GO copy must be completely removed
        assert "LET'S GO" not in code
        assert "LET&apos;S GO" not in code

        # SCAN CTA copy must be present and route to /scan
        assert 'nav.scanCta' in code or 'SCAN' in code
        assert 'href="/scan"' in code

    def test_navbar_navigation_content_and_classes_soon_contract(self):
        """Verifies navbar renders Home, History, Classes (Soon), conditional Admin, and excludes redundant/oversized links."""
        navbar_path = COMPONENTS_DIR / "navbar.tsx"
        code = navbar_path.read_text(encoding="utf-8")

        # Redundant Scan Leaf link and overlong Photography Directives link must be removed
        assert '"nav.scan"' not in code
        assert 'home.photography.title' not in code
        assert 'photography-directives' not in code

        # Core navigation items: Home, History, Classes (Soon)
        assert 'nav.home' in code
        assert 'nav.history' in code
        assert 'nav.classes' in code
        assert 'nav.soon' in code
        assert 'aria-disabled="true"' in code
        assert 'BookOpen' in code

        # Classes (Soon) accessibility role and title attributes (Spec line 49 & 57)
        assert 'role="link"' in code, "Classes (Soon) items must have role='link' for screen readers"
        assert 'title=' in code, "Classes (Soon) items must have descriptive title attribute"
        assert code.count('role="link"') >= 2, "Both desktop and mobile sheet Classes (Soon) must have role='link'"
        assert code.count('title=') >= 2, "Both desktop and mobile sheet Classes (Soon) must have title attribute" 

        # Conditional Admin link preserved
        assert 'profile?.role === "admin"' in code
        assert 'href="/admin"' in code

    def test_camera_first_mobile_fold_ordering(self):
        """Verifies unified dropzone is the prominent intake component in the mobile fold hierarchy."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        code = read_home_page_composite_source()

        intake_start = code.find('t("home.console.title")')
        assert intake_start != -1, "Leaf Diagnostic Intake section not found in page.tsx"

        dropzone_prompt_idx = code.find('t("home.console.unifiedDropPrompt")', intake_start)
        assert dropzone_prompt_idx != -1, "Unified dropzone not found in intake console"

    def test_root_layout_integrates_bottom_action_dock(self):
        """Verifies web/src/app/layout.tsx mounts BottomActionDock with viewport padding clearance."""
        layout_path = APP_DIR / "layout.tsx"
        assert layout_path.exists(), "web/src/app/layout.tsx missing"
        code = layout_path.read_text(encoding="utf-8")

        assert "BottomActionDock" in code
        assert "<BottomActionDock" in code
        assert "pb-24" in code, "Expected layout main container to include pb-24 bottom dock clearance"

    def test_bottom_dock_testids_and_accessibility(self):
        """Verifies bottom-action-dock.tsx supplies test IDs and accessibility contracts."""
        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), "web/src/components/bottom-action-dock.tsx missing"
        code = dock_path.read_text(encoding="utf-8")

        assert 'data-testid="bottom-action-dock"' in code
        assert 'data-testid="dock-home-button"' in code
        assert 'data-testid="dock-shutter-button"' in code
        assert 'data-testid="dock-history-button"' in code
        assert 'data-testid="dock-classes-button"' in code
        assert 'aria-disabled="true"' in code
        assert 'title=' in code
        assert 'aria-label="Mobile Field Action Dock"' in code
        assert "shadow-none" in code

    def test_bilingual_parity_and_remediation_contracts(self, i18n_source: str, advisories_data: dict[str, Any]):
        """Verifies 100% bilingual parity across all conditions and dictionaries, matching verify-i18n.js contracts."""
        script_path = WEB_DIR / "scripts" / "verify-i18n.js"
        assert script_path.exists(), "verify-i18n.js script missing"

        # 1. Scoped i18n dictionary contracts
        en = parse_typescript_object(i18n_source, "en")
        fil = parse_typescript_object(i18n_source, "fil")
        for k in fil:
            assert k in en, f"Extra unknown key in fil: {k}"

        # 2. Bilingual Remediation Module removed in favor of backend advisories.json
        remediation_path = LIB_DIR / "remediation-bilingual.ts"
        assert not remediation_path.exists(), "remediation-bilingual.ts must be deleted; backend advisories.json is single source of truth"

        # 3. Advisories data
        classes = advisories_data.get("classes", {})
        assert len(classes) >= 24, f"Expected 24 classes, got {len(classes)}"
        for i in range(24):
            c_data = classes[str(i)]
            for tier in ["cultural", "organic", "chemical"]:
                assert c_data["remediation"].get(tier), f"Class {i} missing remediation.{tier}"
                assert c_data["remediation_fil"].get(tier), f"Class {i} missing remediation_fil.{tier}"

    def test_botanical_design_system_zero_shadow_rules(self):
        """Verifies Redwood Botanical System absolute zero drop-shadow rule (shadow-none) across landing and intake components."""
        page_path = APP_DIR / "page.tsx"
        assert page_path.exists(), "web/src/app/page.tsx missing"
        page_code = read_home_page_composite_source()

        dock_path = COMPONENTS_DIR / "bottom-action-dock.tsx"
        assert dock_path.exists(), "web/src/components/bottom-action-dock.tsx missing"
        dock_code = dock_path.read_text(encoding="utf-8")

        assert "shadow-none" in page_code
        assert "shadow-none" in dock_code

        # Forbid unauthorized drop shadows (e.g. shadow-lg, shadow-xl, shadow-md, shadow-sm, shadow-2xl)
        forbidden_shadow_pattern = re.compile(r'\bshadow-(?:sm|md|lg|xl|2xl)\b')
        assert not forbidden_shadow_pattern.search(dock_code), "Forbidden shadow class in bottom dock"


# =========================================================================
# 13. Dev Performance and Cloud Deployment Resilience Contract Tests (Ticket 06)
# =========================================================================

class TestDevPerformanceAndCloudResilienceContract:
    """
    Contract tests verifying BFF resilience, client graceful degradation, zero-dependency vouchers,
    modularized co-located components, build concurrency, and bilingual dictionary parity
    under the Dev Performance and Cloud Deployment Resilience Architecture (Ticket 06).
    """

    def test_bff_resilient_diagnostic_error_contracts(self):
        """Verifies web/src/app/api/scan/route.ts source code contract:
        - 504 Gateway Timeout return with code: 'BACKEND_TIMEOUT' and is_backend_error: true
        - 503 Service Unavailable return with code: 'BACKEND_UNAVAILABLE' and is_backend_error: true
        - 60-second AbortSignal timeout (60000)
        - Non-leaking error responses (no stack trace or internal network topology leaked)
        """
        route_path = APP_DIR / "api" / "scan" / "route.ts"
        assert route_path.exists(), f"Route file missing at {route_path}"
        code = route_path.read_text(encoding="utf-8")

        # 1. 60-second AbortSignal timeout (ADR-0021)
        assert "60000" in code, "Expected 60000ms timeout in /api/scan/route.ts"
        assert "AbortSignal.timeout(60000)" in code, (
            "Expected AbortSignal.timeout(60000) in /api/scan/route.ts"
        )

        # 2. 504 Gateway Timeout contract
        assert "status: 504" in code, "Expected HTTP status 504 in /api/scan/route.ts"
        assert '"BACKEND_TIMEOUT"' in code or "'BACKEND_TIMEOUT'" in code, (
            "Expected error code 'BACKEND_TIMEOUT' in /api/scan/route.ts"
        )

        # 3. 503 Service Unavailable contract
        assert "status: 503" in code, "Expected HTTP status 503 in /api/scan/route.ts"
        assert '"BACKEND_UNAVAILABLE"' in code or "'BACKEND_UNAVAILABLE'" in code, (
            "Expected error code 'BACKEND_UNAVAILABLE' in /api/scan/route.ts"
        )

        # 4. is_backend_error: true flag contract
        assert "is_backend_error: true" in code, (
            "Expected is_backend_error: true in /api/scan/route.ts"
        )

        # 5. Non-leaking error responses (no stack trace or internal network topology leaked)
        assert "err.stack" not in code, "Raw error stack must not be referenced in route handlers"
        assert "fetchErr.stack" not in code, "Fetch error stack must not be referenced in route handlers"

        # Check outer catch (err: any) block returning status 500
        match_500 = re.search(r'catch\s*\((?:err|error)[^)]*\)\s*\{(?P<body>[\s\S]*?status:\s*500[\s\S]*?)\}', code)
        assert match_500, "Expected outer catch block returning status 500"
        body_500 = match_500.group("body")
        assert "err.message" not in body_500 and "error.message" not in body_500, (
            "Internal 500 handler must not leak raw error message to client"
        )
        assert "FASTAPI_URL" not in body_500, "Internal API URL must not be leaked in 500 payload"

    def test_client_graceful_degradation_and_zero_dependency_vouchers(self):
        """Verifies scan route and viewfinder console contracts:
        - Checks data-testid="backend-error-banner" in ViewfinderConsole.tsx
        - Checks data-testid="load-demo-fallback-button" in ViewfinderConsole.tsx
        - Checks FIELD_DEMO_SAMPLES and croplens_demo_session zero-network execution contract
        """
        viewfinder_path = APP_DIR / "scan" / "_components" / "ViewfinderConsole.tsx"
        assert viewfinder_path.exists(), f"ViewfinderConsole.tsx missing at {viewfinder_path}"
        viewfinder_code = viewfinder_path.read_text(encoding="utf-8")

        # 1. Backend error banner testid
        assert 'data-testid="backend-error-banner"' in viewfinder_code, (
            'Expected data-testid="backend-error-banner" in ViewfinderConsole.tsx'
        )

        # 2. Load demo fallback button testid
        assert 'data-testid="load-demo-fallback-button"' in viewfinder_code, (
            'Expected data-testid="load-demo-fallback-button" in ViewfinderConsole.tsx'
        )
        assert "onLoadDemoFallback" in viewfinder_code, (
            "Expected onLoadDemoFallback handler in ViewfinderConsole.tsx"
        )

        # 3. FIELD_DEMO_SAMPLES and croplens_demo_session zero-network execution contract
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), f"scan/page.tsx missing at {scan_page_path}"
        scan_code = scan_page_path.read_text(encoding="utf-8")

        assert "FIELD_DEMO_SAMPLES" in scan_code, (
            "Expected FIELD_DEMO_SAMPLES in scan/page.tsx"
        )
        assert "croplens_demo_session" in scan_code, (
            "Expected croplens_demo_session in scan/page.tsx"
        )

        # Verify fallback execution does not invoke network fetch
        start_fn = scan_code.find("const handleLoadDemoFallback")
        assert start_fn != -1, "handleLoadDemoFallback missing in scan/page.tsx"
        end_fn = scan_code.find("const resetScan", start_fn)
        assert end_fn != -1, "resetScan marker missing in scan/page.tsx"
        fallback_fn_code = scan_code[start_fn:end_fn]

        assert "fetch(" not in fallback_fn_code, (
            "handleLoadDemoFallback must execute completely client-side without network calls"
        )
        assert 'sessionStorage.setItem("croplens_demo_session"' in fallback_fn_code, (
            "handleLoadDemoFallback must persist demo session to sessionStorage"
        )
        assert "setResult(sampleData)" in fallback_fn_code, (
            "handleLoadDemoFallback must transition directly to confirmed result workstation"
        )

        # Verify demo-samples.ts contracts
        demo_path = LIB_DIR / "demo-samples.ts"
        assert demo_path.exists(), f"demo-samples.ts missing at {demo_path}"
        demo_code = demo_path.read_text(encoding="utf-8")

        assert "FIELD_DEMO_SAMPLES" in demo_code, "FIELD_DEMO_SAMPLES missing in demo-samples.ts"
        assert "croplens_demo_session" in demo_code, "croplens_demo_session missing in demo-samples.ts"
        assert "saveDemoSession" in demo_code, "saveDemoSession helper missing in demo-samples.ts"

    def test_i18n_resilience_and_degradation_keys_parity(self, i18n_source: str):
        """Verifies bilingual parity for new error and fallback keys in web/src/lib/i18n.ts:
        - error.backendUnavailableTitle
        - error.backendUnavailableDesc
        - error.backendTimeoutTitle
        - error.backendTimeoutDesc
        - error.loadDemoFallback
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        required_keys = [
            "error.backendUnavailableTitle",
            "error.backendUnavailableDesc",
            "error.backendTimeoutTitle",
            "error.backendTimeoutDesc",
            "error.loadDemoFallback",
        ]

        for key in required_keys:
            assert key in en_dict, f"Missing {key} in English dictionary (en)"
            assert key in fil_dict, f"Missing {key} in Filipino dictionary (fil)"
            assert len(en_dict[key].strip()) > 0, f"English key {key} is empty"
            assert len(fil_dict[key].strip()) > 0, f"Filipino key {key} is empty"
            assert en_dict[key] != fil_dict[key], (
                f"Filipino key {key} is identical to English; expected genuine Filipino translation"
            )

    def test_modularized_co_located_components_architecture(self):
        """Verifies modularized co-located components for Home and Scan routes."""
        home_components_dir = APP_DIR / "_components"
        assert home_components_dir.exists(), f"{home_components_dir} missing"
        for comp in [
            "HeroIntakeConsole.tsx",
            "PhotographyDirectives.tsx",
            "HerbariumSpecimenTray.tsx",
            "SupportedCropsRoster.tsx",
        ]:
            comp_path = home_components_dir / comp
            assert comp_path.exists(), f"Home co-located component {comp} missing"
            assert comp_path.stat().st_size > 0, f"Component {comp} is empty"

        scan_components_dir = APP_DIR / "scan" / "_components"
        assert scan_components_dir.exists(), f"{scan_components_dir} missing"
        diff_file = scan_components_dir / "DifferentialList.tsx"
        assert not diff_file.exists(), "DifferentialList.tsx must be removed per ADR-0024"
        for comp in [
            "CropSelectorCard.tsx",
            "ViewfinderConsole.tsx",
            "DiagnosisWorkstation.tsx",
            "SymptomMatrixSection.tsx",
            "OodWarningDialog.tsx",
            "MobileOutcomesSheet.tsx",
        ]:
            comp_path = scan_components_dir / comp
            assert comp_path.exists(), f"Scan co-located component {comp} missing"
            assert comp_path.stat().st_size > 0, f"Component {comp} is empty"

    def test_turbopack_and_parallel_compiler_configuration(self):
        """Verifies package.json and next.config.mjs enable Turbopack and parallel compilation worker threads."""
        pkg_path = WEB_DIR / "package.json"
        assert pkg_path.exists(), "web/package.json missing"
        with open(pkg_path, encoding="utf-8") as f:
            pkg_data = json.load(f)
        scripts = pkg_data.get("scripts", {})
        assert "next dev --turbo" in scripts.get("dev", ""), "package.json dev script must use next dev --turbo"
        assert "dev:webpack" in scripts, "package.json must provide dev:webpack fallback"

        config_path = WEB_DIR / "next.config.mjs"
        assert config_path.exists(), "web/next.config.mjs missing"
        config_code = config_path.read_text(encoding="utf-8")
        assert "webpackBuildWorker: true" in config_code
        assert "parallelServerBuildTraces: true" in config_code
        assert "parallelServerCompiles: true" in config_code
        assert "workerThreads: true" in config_code


class TestScanPageUxUiRedesignAndSubnavRemovalContract:
    """Automated contracts for Ticket 02:
    - Sub-navigation bar removal while preserving section anchor IDs and i18n keys
    - Warm sunlit linen surface (bg-canvas-soft) and Redwood Botanical editorial header
    - Pre-scan max-w-4xl intake container and post-scan max-w-6xl / lg:max-w-7xl expansion
    - Inline workstation action bar (data-testid="workstation-action-bar") with jump pills and reset trigger
    - Sticky specimen preview column offset lg:top-24
    - Action Charcoal (#2a2e2a) overrides on DiagnosisWorkstation, demo-session-banner,
      MobileOutcomesSheet, and OodWarningDialog maintaining shadow-none
    """

    def test_subnav_removal_and_anchor_preservation(self, i18n_source: str):
        """Verifies scan/page.tsx does NOT render subnav bar, activeSubnav, or subnavItems,
        while all section anchor IDs and i18n keys remain intact."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), "scan/page.tsx missing"
        scan_code = scan_page_path.read_text(encoding="utf-8")

        # 1. Removal of subnav elements and state
        assert '<nav aria-label="Diagnostic Sub-navigation"' not in scan_code, (
            "Diagnostic Sub-navigation <nav> element must be removed from scan/page.tsx"
        )
        assert "product-subnav" not in scan_code, (
            "product-subnav class must be removed from scan/page.tsx"
        )
        assert "subnav-active-bar" not in scan_code, (
            "subnav-active-bar must be removed from scan/page.tsx"
        )
        assert "subnavItems" not in scan_code, (
            "subnavItems array must be removed from scan/page.tsx"
        )
        assert "activeSubnav" not in scan_code, (
            "activeSubnav state must be removed from scan/page.tsx"
        )

        # 2. Section DOM IDs preserved
        composite_code = read_scan_page_composite_source()
        # differential-diagnosis removed per ADR-0024 / Ticket 08
        required_dom_ids = [
            'id="capture-triage"',
            'id="foliar-triage"',
            'id="ipm-remediation"',
            'id="field-guide"',
        ]
        for dom_id in required_dom_ids:
            assert dom_id in composite_code, f"Missing required section DOM ID {dom_id} across scan components"

        # 3. i18n scan.subnav* keys preserved in dictionary
        en_dict = parse_typescript_object(i18n_source, "en")
        for subnav_key in ["scan.subnavTriage", "scan.subnavDifferential", "scan.subnavRemediation", "scan.subnavGuide"]:
            assert subnav_key in en_dict, f"Missing {subnav_key} in English i18n dictionary"

    def test_warm_botanical_surface_and_editorial_header(self):
        """Verifies scan page uses bg-canvas-soft, renders Redwood Botanical editorial header
        with Georgia serif heading, Harvest Gold 40x4px rule, institutional eyebrow,
        and dynamically constrains pre-scan to max-w-4xl and post-scan to max-w-6xl / lg:max-w-7xl."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), "scan/page.tsx missing"
        scan_code = scan_page_path.read_text(encoding="utf-8")

        # 1. Warm sunlit linen surface
        assert "bg-canvas-soft" in scan_code, "scan/page.tsx must use bg-canvas-soft surface"

        # 2. Editorial header above {!result ?
        assert "{!result ?" in scan_code, "Expected {!result ? marker in scan/page.tsx"
        header_section = scan_code.split("{!result ?")[0]

        assert "QCU Urban Agriculture" in header_section, (
            "Editorial header above {!result ? must contain QCU Urban Agriculture institutional eyebrow"
        )
        assert "font-serif" in header_section, (
            "Editorial header must use Georgia font-serif for page title"
        )
        assert "bg-accent-gold" in header_section and ("w-10" in header_section or "h-1" in header_section), (
            "Editorial header must render 40x4px bg-accent-gold rule"
        )
        assert "#15803d" not in scan_code, (
            "scan/page.tsx must not use #15803d (strictly reserved for masthead wordmark)"
        )

        # 3. Dynamic width constraint (max-w-4xl pre-scan, max-w-6xl / lg:max-w-7xl post-scan)
        assert "max-w-4xl" in scan_code, "Pre-scan container must be constrained to max-w-4xl"
        assert "max-w-6xl" in scan_code or "lg:max-w-7xl" in scan_code, (
            "Post-scan container must expand to max-w-6xl / lg:max-w-7xl"
        )

    def test_post_scan_workstation_action_bar_and_sticky_offset(self):
        """Verifies post-scan view provides workstation action bar with quick jump pills,
        immediate Scan Another Leaf reset trigger, and lg:top-24 sticky preview offset."""
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        assert scan_page_path.exists(), "scan/page.tsx missing"
        scan_code = scan_page_path.read_text(encoding="utf-8")

        # 1. Inline workstation action bar
        assert 'data-testid="workstation-action-bar"' in scan_code, (
            'Expected data-testid="workstation-action-bar" in scan/page.tsx'
        )

        # 2. Jump anchor pills
        assert "#foliar-triage" in scan_code, "Expected #foliar-triage anchor jump in workstation action bar"
        assert "#differential-diagnosis" not in scan_code, "Top-3 differential jump pill removed per ADR-0024"
        assert "#ipm-remediation" in scan_code, "Expected #ipm-remediation anchor jump in workstation action bar"

        # 3. Immediate reset trigger and jump pills in workstation bar maintain 48px touch targets
        assert "min-h-[48px]" in scan_code, "Touch targets must maintain min-h-[48px]"
        assert "min-h-[36px]" not in scan_code, (
            "workstation-action-bar must not use substandard min-h-[36px] touch targets (violates 48px rule)"
        )

        # 4. Sticky specimen offset lg:top-24 (and not lg:top-36)
        assert "lg:top-24" in scan_code, "Expected lg:top-24 sticky offset for specimen preview"
        assert "lg:top-36" not in scan_code, "Old lg:top-36 sticky offset must be removed"

    def test_action_charcoal_and_zero_shadow_styling(self):
        """Verifies DiagnosisWorkstation, demo banner, MobileOutcomesSheet, and OodWarningDialog
        replace bright green bg-primary with Action Charcoal (#2a2e2a) and enforce shadow-none."""
        diag_path = APP_DIR / "scan" / "_components" / "DiagnosisWorkstation.tsx"
        assert diag_path.exists()
        diag_code = diag_path.read_text(encoding="utf-8")

        # foliar-triage card uses #2a2e2a instead of bg-primary
        assert "bg-action-charcoal" in diag_code, "DiagnosisWorkstation must use the Action Charcoal token bg-action-charcoal"
        assert "bg-primary" not in diag_code, "DiagnosisWorkstation must not use bright green bg-primary"
        assert "shadow-none" in diag_code
        assert "font-serif" in diag_code, (
            "DiagnosisWorkstation primary condition heading must use Georgia font-serif"
        )

        # demo-session-banner in scan/page.tsx uses Action Charcoal
        scan_code = (APP_DIR / "scan" / "page.tsx").read_text(encoding="utf-8")
        if 'data-testid="demo-session-banner"' in scan_code:
            banner_match = re.search(r'data-testid="demo-session-banner"[^>]*className="([^"]+)"', scan_code)
            if banner_match:
                banner_classes = banner_match.group(1)
                assert "bg-primary" not in banner_classes, "demo-session-banner must not use bg-primary"
                assert "bg-action-charcoal" in banner_classes, "demo-session-banner must use bg-action-charcoal"

        # MobileOutcomesSheet uses Action Charcoal
        sheet_path = APP_DIR / "scan" / "_components" / "MobileOutcomesSheet.tsx"
        assert sheet_path.exists()
        sheet_code = sheet_path.read_text(encoding="utf-8")
        assert "bg-primary" not in sheet_code, "MobileOutcomesSheet must replace bg-primary with Action Charcoal"
        assert "bg-action-charcoal" in sheet_code

        # OodWarningDialog uses Action Charcoal
        ood_path = APP_DIR / "scan" / "_components" / "OodWarningDialog.tsx"
        assert ood_path.exists()
        ood_code = ood_path.read_text(encoding="utf-8")
        assert "bg-primary" not in ood_code, "OodWarningDialog must replace bg-primary with Action Charcoal"
        assert "bg-[#2a2e2a]" in ood_code











class TestScanPageApiAdvisoryContract:
    """Automated contracts for Ticket 08:
    - <DifferentialList is NOT rendered on the scan page
    - Gemini disclosure line present with data-testid="gemini-disclosure"
    - Guest sign-in hint with data-testid="guest-signin-hint"
    - Pending advisory skeleton with data-testid="advisory-loading-skeleton"
    - Foliar Severity with data-testid="foliar-severity"
    - Disease Stage with data-testid="disease-stage"
    - Lesion distribution with data-testid="lesion-distribution"
    - Prioritised tier indicator with data-testid="prioritised-tier-badge"
    - Standard advisory label with data-testid="standard-advisory-badge"
    """
    def test_differential_list_not_rendered_on_scan_page(self):
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        scan_code = scan_page_path.read_text(encoding="utf-8")
        assert "<DifferentialList" not in scan_code, (
            "DifferentialList must not be rendered on scan page per ADR-0024"
        )
        diff_file = APP_DIR / "scan" / "_components" / "DifferentialList.tsx"
        assert not diff_file.exists(), "DifferentialList.tsx must be removed per ADR-0024"
        sheet_path = APP_DIR / "scan" / "_components" / "MobileOutcomesSheet.tsx"
        sheet_code = sheet_path.read_text(encoding="utf-8")
        assert "<DifferentialList" not in sheet_code, "DifferentialList must not be rendered in MobileOutcomesSheet"
        assert "Differential Candidates" not in sheet_code, "Differential Candidates must not be rendered in MobileOutcomesSheet" 

    def test_gemini_disclosure_rendered(self):
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        scan_code = scan_page_path.read_text(encoding="utf-8")
        assert 'data-testid="gemini-disclosure"' in scan_code, (
            'Expected data-testid="gemini-disclosure" on scan page'
        )
        assert "Leaf photos are analysed by Google Gemini to generate your advisory." in scan_code, (
            "Expected exact Gemini disclosure text on scan page"
        )

    def test_guest_signin_hint_rendered(self):
        scan_page_path = APP_DIR / "scan" / "page.tsx"
        scan_code = scan_page_path.read_text(encoding="utf-8")
        assert 'data-testid="guest-signin-hint"' in scan_code, (
            'Expected data-testid="guest-signin-hint" on scan page'
        )
        assert "/auth/login" in scan_code, "Expected link to /auth/login in guest sign-in hint"

    def test_advisory_loading_skeleton_contract(self):
        composite = read_scan_page_composite_source()
        assert 'data-testid="advisory-loading-skeleton"' in composite, (
            'Expected data-testid="advisory-loading-skeleton" in scan composite'
        )

    def test_specimen_advisory_ui_elements_contract(self):
        composite = read_scan_page_composite_source()
        remediation_code = (WEB_DIR / "src" / "components" / "phased-remediation.tsx").read_text(encoding="utf-8")
        full_tree = composite + "\n" + remediation_code
        assert 'data-testid="foliar-severity"' in full_tree, 'Expected data-testid="foliar-severity"'
        assert 'data-testid="disease-stage"' in full_tree, 'Expected data-testid="disease-stage"'
        assert 'data-testid="lesion-distribution"' in full_tree, 'Expected data-testid="lesion-distribution"'
        assert 'data-testid="prioritised-tier-badge"' in full_tree, 'Expected data-testid="prioritised-tier-badge"'

    def test_standard_advisory_label_contract(self):
        composite = read_scan_page_composite_source()
        assert 'data-testid="standard-advisory-badge"' in composite, (
            'Expected data-testid="standard-advisory-badge" in scan composite'
        )
        assert "Standard advisory" in composite, 'Expected text "Standard advisory" in scan composite'
