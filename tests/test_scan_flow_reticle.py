"""
tests/test_scan_flow_reticle.py - Unit & Contract Test Suite for Ticket #19.

Validates:
1. Target crop selector built using Ark UI SegmentGroup with 48px hit areas (auto/tomato/eggplant/okra).
2. Optical FoliarReticle overlay components:
   - 4 corner framing brackets
   - Central elliptical leaf target zone
   - Cardinal tick crosshairs (North, South, East, West)
   - Center bullseye lesion dot
   - Dynamic alignment prompt badge
   - High-contrast botanical styling & subtle animated scanline
3. PhotographyGuidelines Ark UI Accordion:
   - Single leaf framing (excluding soil/canopy)
   - Non-foliar organ avoidance (fruits/flowers trigger OOD)
   - Outdoor daylight illumination & distance (15-30cm)
   - Bilingual contract via useLanguage()
4. Out-of-Distribution (OOD) rejection state:
   - Ark UI Dialog / warning modal
   - Structured reason & recapture checklist in active language
5. Offline capture handling wiring:
   - Online-required error notification when attempting offline
   - Toast notification contract via toaster.create
"""

import re
from pathlib import Path
import pytest


@pytest.fixture(scope="module")
def reticle_source() -> str:
    path = Path("web/src/components/foliar-reticle.tsx")
    assert path.exists(), f"foliar-reticle.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def guidelines_source() -> str:
    path = Path("web/src/components/photography-guidelines.tsx")
    assert path.exists(), f"photography-guidelines.tsx missing at {path}"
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


# =========================================================================
# 1. Foliar Reticle Overlay Contract Tests
# =========================================================================

def test_foliar_reticle_file_and_client_directive(reticle_source: str):
    """FoliarReticle must be a client component."""
    assert '"use client"' in reticle_source or "'use client'" in reticle_source
    assert "export function FoliarReticle" in reticle_source
    assert 'data-testid="foliar-reticle"' in reticle_source


def test_foliar_reticle_corner_framing_brackets(reticle_source: str):
    """
    Reticle must render 4 corner framing brackets:
    top-left, top-right, bottom-left, bottom-right.
    """
    corners = [
        "reticle-corner-tl",
        "reticle-corner-tr",
        "reticle-corner-bl",
        "reticle-corner-br",
    ]
    for corner in corners:
        assert corner in reticle_source, f"Missing corner framing bracket: {corner}"


def test_foliar_reticle_central_elliptical_target_zone(reticle_source: str):
    """
    Reticle must contain a central elliptical target zone calibrated
    for foliar leaf blade alignment.
    """
    assert "reticle-target-ellipse" in reticle_source
    assert "<ellipse" in reticle_source
    # Ellipse should have rx and ry attributes
    assert "rx=" in reticle_source
    assert "ry=" in reticle_source


def test_foliar_reticle_cardinal_tick_crosshairs(reticle_source: str):
    """
    Reticle must render cardinal tick crosshairs for North, South, East, and West.
    """
    cardinal_ticks = [
        "reticle-crosshair-north",
        "reticle-crosshair-south",
        "reticle-crosshair-west",
        "reticle-crosshair-east",
    ]
    for tick in cardinal_ticks:
        assert tick in reticle_source, f"Missing cardinal tick crosshair: {tick}"


def test_foliar_reticle_center_bullseye_dot(reticle_source: str):
    """
    Reticle must render a center bullseye dot for lesion targeting.
    """
    assert "reticle-bullseye" in reticle_source
    assert "<circle" in reticle_source


def test_foliar_reticle_dynamic_alignment_prompt_badge(reticle_source: str):
    """
    Reticle must feature a dynamic alignment prompt badge.
    """
    assert "reticle-prompt-badge" in reticle_source
    assert "displayPrompt" in reticle_source or "prompt" in reticle_source


def test_foliar_reticle_animated_scanline_and_botanical_styling(reticle_source: str):
    """
    Reticle must include an animated scanline and high-contrast botanical styling.
    """
    assert "reticle-scanline" in reticle_source
    assert "animate-foliar-scan" in reticle_source or "foliar-scan-sweep" in reticle_source
    # High contrast botanical colors / shadows
    assert "emerald" in reticle_source or "botanical" in reticle_source
    assert "drop-shadow" in reticle_source or "filter=" in reticle_source


# =========================================================================
# 2. Photography Guidelines Accordion Contract Tests
# =========================================================================

def test_photography_guidelines_file_and_client_directive(guidelines_source: str):
    """PhotographyGuidelines must be a client component."""
    assert '"use client"' in guidelines_source or "'use client'" in guidelines_source
    assert "export function PhotographyGuidelines" in guidelines_source
    assert 'data-testid="photography-guidelines-accordion"' in guidelines_source


def test_photography_guidelines_uses_ark_ui_accordion(guidelines_source: str):
    """
    Guidelines component must use Ark UI Accordion primitive.
    """
    assert "@/components/ui/accordion" in guidelines_source or "@ark-ui/react" in guidelines_source
    assert "Accordion" in guidelines_source
    assert "AccordionItem" in guidelines_source
    assert "AccordionItemTrigger" in guidelines_source
    assert "AccordionItemContent" in guidelines_source


def test_photography_guidelines_field_condition_items(guidelines_source: str):
    """
    Guidelines must provide collapsible items for:
    1. Single leaf framing (excluding soil/canopy)
    2. Non-foliar organ avoidance (fruits/flowers trigger OOD)
    3. Outdoor daylight illumination & distance (15-30cm)
    """
    assert "guideline-item-single-leaf" in guidelines_source or "single-leaf" in guidelines_source
    assert "guideline-item-avoid-organs" in guidelines_source or "avoid-organs" in guidelines_source
    assert "guideline-item-lighting-distance" in guidelines_source or "lighting-distance" in guidelines_source


def test_photography_guidelines_bilingual_contract(guidelines_source: str, i18n_source: str):
    """
    Guidelines must integrate useLanguage() and bind to bilingual translation keys.
    """
    assert "useLanguage" in guidelines_source
    assert "t(" in guidelines_source

    required_keys = [
        "guidelines.title",
        "guidelines.singleLeafTitle",
        "guidelines.avoidOrgansTitle",
        "guidelines.lightingDistanceTitle",
    ]
    for key in required_keys:
        assert f'"{key}"' in i18n_source or f"'{key}'" in i18n_source, (
            f"Missing i18n dictionary key: {key}"
        )


# =========================================================================
# 3. Scan Page Crop Selector (Ark UI SegmentGroup) Contract Tests
# =========================================================================

def test_scan_page_imports_and_uses_segment_group(scan_page_source: str):
    """
    Scan page must import and use Ark UI SegmentGroup for crop selection.
    """
    assert "@/components/ui/segment-group" in scan_page_source
    assert "SegmentGroup" in scan_page_source
    assert "SegmentGroup.Item" in scan_page_source or "SegmentGroupItem" in scan_page_source


def test_scan_page_segment_group_crop_values(scan_page_source: str):
    """
    SegmentGroup must support 4 target crop values: auto, tomato, eggplant, okra.
    """
    crops = ["auto", "tomato", "eggplant", "okra"]
    for crop in crops:
        assert f'"{crop}"' in scan_page_source or f"'{crop}'" in scan_page_source, (
            f"Crop choice '{crop}' missing in scan page"
        )


def test_scan_page_segment_group_touch_target_contracts(scan_page_source: str):
    """
    SegmentGroup crop items must implement field-touch-target hit areas (48px min-height).
    """
    assert "field-touch-target" in scan_page_source
    assert "min-h-[48px]" in scan_page_source


# =========================================================================
# 4. Scan Page Reticle & Guidelines Integration Tests
# =========================================================================

def test_scan_page_integrates_foliar_reticle(scan_page_source: str):
    """
    Scan page must mount FoliarReticle over live camera video and captured image preview.
    """
    assert "@/components/foliar-reticle" in scan_page_source
    assert "<FoliarReticle" in scan_page_source

    # Check reticle is rendered over video element
    assert "<video" in scan_page_source

    # Check reticle is rendered over captured image preview
    assert "imagePreview" in scan_page_source


def test_scan_page_integrates_photography_guidelines(scan_page_source: str):
    """
    Scan page must mount PhotographyGuidelines beneath the viewfinder.
    """
    assert "@/components/photography-guidelines" in scan_page_source
    assert "<PhotographyGuidelines" in scan_page_source


# =========================================================================
# 5. Out-of-Distribution (OOD) Dialog Contract Tests
# =========================================================================

def test_scan_page_ood_dialog_contract(scan_page_source: str, i18n_source: str):
    """
    Out-of-Distribution state must be surfaced via Ark UI Dialog warning modal
    with structured reason and recapture checklist.
    """
    assert "@/components/ui/dialog" in scan_page_source
    assert "DialogRoot" in scan_page_source or "Dialog.Root" in scan_page_source
    assert "DialogContent" in scan_page_source or "Dialog.Content" in scan_page_source
    assert "DialogTitle" in scan_page_source or "Dialog.Title" in scan_page_source
    assert "DialogDescription" in scan_page_source or "Dialog.Description" in scan_page_source

    # OOD detection triggers dialog state
    assert "is_ood" in scan_page_source
    assert "isOodDialogOpen" in scan_page_source

    # Structured recapture checklist keys in i18n
    checklist_keys = [
        "ood.title",
        "ood.reason",
        "ood.checklistTitle",
        "ood.checkSingleLeaf",
        "ood.checkNoFruit",
        "ood.checkLighting",
        "ood.checkDistance",
        "ood.recapture",
    ]
    for key in checklist_keys:
        assert f'"{key}"' in i18n_source, f"Missing OOD checklist key: {key}"


# =========================================================================
# 6. Offline Fallback & Online-Required Notification Contract Tests
# =========================================================================

def test_scan_page_offline_online_required_notice(scan_page_source: str):
    """
    Captures attempted while offline or encountering network errors must display
    a clear online-required toaster notification instead of offline queue diversion.
    """
    assert "enqueueScan" not in scan_page_source
    assert "@/lib/offline-queue" not in scan_page_source
    assert "toaster" in scan_page_source
    assert "toaster.create" in scan_page_source

    # Navigator offline detection and network error detection
    assert "navigator.onLine" in scan_page_source
    assert "compressImage" in scan_page_source
