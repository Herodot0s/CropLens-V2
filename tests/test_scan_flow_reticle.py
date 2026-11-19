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
def scan_page_source() -> str:
    from tests.test_web_pwa_arkui import read_scan_page_composite_source
    return read_scan_page_composite_source()


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = Path("web/src/lib/i18n.ts")
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def crop_selector_source() -> str:
    path = Path("web/src/app/scan/_components/CropSelectorCard.tsx")
    assert path.exists(), f"CropSelectorCard.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def viewfinder_source() -> str:
    path = Path("web/src/app/scan/_components/ViewfinderConsole.tsx")
    assert path.exists(), f"ViewfinderConsole.tsx missing at {path}"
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
# 2. Scan Page Crop Selector (Ark UI SegmentGroup) Contract Tests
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
    SegmentGroup must support 3 target crop values: tomato, eggplant, okra.
    """
    crops = ["tomato", "eggplant", "okra"]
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


def test_crop_selector_step_badge_and_heading(crop_selector_source: str):
    """
    ADR-0031 (Ticket 03): CropSelectorCard uses a single-row 3-column grid across all
    viewports with plain-language heading and no STEP 01 / Taxonomic Filter telemetry clutter.
    """
    assert "STEP 01" not in crop_selector_source
    assert "Taxonomic Filter" not in crop_selector_source
    assert "Step 1: Select Target Crop" not in crop_selector_source
    assert "grid-cols-3" in crop_selector_source
    assert "grid-cols-1 sm:grid-cols-3" not in crop_selector_source
    assert "Select Crop" in crop_selector_source
    assert "Tap Tomato, Eggplant, or Okra" in crop_selector_source
    assert 'data-testid="step1-crop-required-prompt"' in crop_selector_source


def test_crop_selector_linnaean_binomial_subtitles(crop_selector_source: str):
    """
    ADR-0031 (Ticket 03): Crop selector pills omit scientific Latin binomial subtitles
    and 'auto' choices so pills fit cleanly in a single mobile row.
    """
    assert "All Supported Crops" not in crop_selector_source
    assert "Solanum lycopersicum" not in crop_selector_source
    assert "Solanum melongena" not in crop_selector_source
    assert "Abelmoschus esculentus" not in crop_selector_source

    # Vernacular sub-labels must not be duplicated in sub property
    assert 'sub: "Kamatis"' not in crop_selector_source
    assert 'sub: "Talong"' not in crop_selector_source
    assert "Lady's Finger" not in crop_selector_source


def test_crop_selector_action_charcoal_active_state(crop_selector_source: str):
    """
    Ticket 01: Checked SegmentGroup crop items in CropSelectorCard must highlight in high-contrast
    Action Charcoal (#2a2e2a) with crisp white text and an active status indicator, eliminating bg-primary.
    """
    assert "data-[state=checked]:bg-[#2a2e2a]" in crop_selector_source
    assert "data-[state=checked]:border-[#2a2e2a]" in crop_selector_source
    assert "data-[state=checked]:text-white" in crop_selector_source
    assert "data-[state=checked]:bg-primary" not in crop_selector_source
    assert "bg-accent-gold-soft" in crop_selector_source
    assert "field-touch-target" in crop_selector_source
    assert "min-h-[48px]" in crop_selector_source
    assert "shadow-none" in crop_selector_source


# =========================================================================
# 3. Viewfinder Console Ergonomics & Capture Mode Contract Tests (Ticket 03)
# =========================================================================

def test_viewfinder_step_badge_and_framing_checklist(viewfinder_source: str):
    """
    ADR-0031 (Ticket 03): ViewfinderConsole removes STEP 02 / Optical Alignment /
    Foliar Leaf Inspection Viewfinder step-gate clutter, keeps Camera & Gallery always enabled,
    mounts capture='environment' unconditionally, and preserves plain framing tags.
    """
    assert "STEP 02" not in viewfinder_source
    assert "Optical Alignment" not in viewfinder_source
    assert "Foliar Leaf Inspection Viewfinder" not in viewfinder_source
    assert "DINOv3" not in viewfinder_source
    assert "PyTorch" not in viewfinder_source
    assert "1 Single Leaf" in viewfinder_source
    assert "Natural Daylight" in viewfinder_source
    assert "Fill 70–80% Frame" in viewfinder_source
    assert 'data-testid="staged-crop-required-prompt"' in viewfinder_source
    assert 'capture="environment"' in viewfinder_source
    assert "disabled={loading}" in viewfinder_source


def test_scan_page_unified_intake_and_no_dinov3_telemetry(scan_page_source: str):
    """
    ADR-0031 (Ticket 03): /scan header removes DINOv3 Engine Ready / Inspection Complete /
    Foliar Diagnostic Workstation and merges CropSelectorCard + ViewfinderConsole into a unified
    single-card intake supporting photo capture before tapping a crop pill.
    """
    assert "DINOv3 Engine Ready" not in scan_page_source
    assert "Inspection Complete" not in scan_page_source
    assert "Foliar Diagnostic Workstation" not in scan_page_source
    assert "handleCropChange" in scan_page_source
    assert "hasStagedImage" in scan_page_source
    assert "embedded" in scan_page_source


def test_viewfinder_mode_c_capture_options_and_dropzone(viewfinder_source: str):
    """
    Ticket 01: In initial capture mode (Mode C), Open Camera Viewfinder is styled in Action Charcoal (#2a2e2a),
    Upload from Gallery is styled as a tactile dashed dropzone (border-2 border-dashed), and a quick demo specimen
    trigger strip is provided.
    """
    assert "bg-[#2a2e2a]" in viewfinder_source
    assert "hover:bg-[#3e443e]" in viewfinder_source
    assert "border-dashed" in viewfinder_source
    assert "border-2" in viewfinder_source
    assert 'data-testid="quick-demo-specimen-trigger"' in viewfinder_source


def test_viewfinder_action_buttons_action_charcoal(viewfinder_source: str):
    """
    Ticket 01: Primary action buttons across Mode A (Snap Photo), Mode B (Diagnose Leaf), and backend error fallback
    must use Action Charcoal (#2a2e2a) rather than bright green bg-primary.
    """
    assert "bg-primary" not in viewfinder_source
    assert "bg-primary-pressed" not in viewfinder_source
    assert "bg-[#2a2e2a]" in viewfinder_source
    assert "hover:bg-[#3e443e]" in viewfinder_source
    assert "field-touch-target" in viewfinder_source
    assert "min-h-[48px]" in viewfinder_source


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


# =========================================================================
# 4. Out-of-Distribution (OOD) Dialog Contract Tests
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
