"""
tests/test_differential_prescription.py - Contract Test Suite for Ticket #20.

Validates:
1. Top-3 Differential Diagnosis Candidates displayed inside accessible Ark UI Tabs.
2. Animated Ark UI Progress confidence meters for differential candidates.
3. PhasedRemediation component:
   - 3 distinct IPM phases: Cultural Sanitation, Organic Solutions, DA Chemical Controls
   - Urgency badges: Immediate/Urgent, Medium, Controlled/Licensed
   - Actionable interactive checkboxes for field tracking
   - Bilingual localization via useLanguage()
4. PrescriptionCardDialog modal:
   - Built on Ark UI Dialog primitives
   - Displays QCU Urban Farming header, scan ID, timestamp, crop species, thumbnail image
   - Displays Top-3 differential candidates with confidence progress bars
   - Displays verifier rationale, phased IPM protocol, and field inspector sign-off line
   - "Print Prescription" button calling window.print()
5. @media print compatibility:
   - Print stylesheet rules hiding navigation, buttons, and chrome
   - Clean printable-card container formatting with page-break controls
"""

import re
from pathlib import Path
import pytest


@pytest.fixture(scope="module")
def phased_remediation_source() -> str:
    path = Path("web/src/components/phased-remediation.tsx")
    assert path.exists(), f"phased-remediation.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def prescription_dialog_source() -> str:
    path = Path("web/src/components/prescription-card-dialog.tsx")
    assert path.exists(), f"prescription-card-dialog.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def scan_page_source() -> str:
    from tests.test_web_pwa_arkui import read_scan_page_composite_source
    return read_scan_page_composite_source()


@pytest.fixture(scope="module")
def globals_css_source() -> str:
    path = Path("web/src/app/globals.css")
    assert path.exists(), f"globals.css missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = Path("web/src/lib/i18n.ts")
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


# =========================================================================
# 1. PhasedRemediation Component Contract Tests
# =========================================================================

def test_phased_remediation_client_directive(phased_remediation_source: str):
    """PhasedRemediation must be a client component."""
    assert '"use client"' in phased_remediation_source or "'use client'" in phased_remediation_source
    assert "export function PhasedRemediation" in phased_remediation_source
    assert 'data-testid="phased-remediation"' in phased_remediation_source


def test_phased_remediation_three_ipm_phases(phased_remediation_source: str):
    """
    Component must support 3 step-ordered IPM tiers:
    1. Cultural
    2. Organic
    3. Chemical (last resort)
    """
    # Check phase IDs
    assert '"cultural"' in phased_remediation_source or "'cultural'" in phased_remediation_source
    assert '"organic"' in phased_remediation_source or "'organic'" in phased_remediation_source
    assert '"chemical"' in phased_remediation_source or "'chemical'" in phased_remediation_source

    # Check phase titles / identifiers
    assert "ipm.sanitationTitle" in phased_remediation_source
    assert "ipm.organicTitle" in phased_remediation_source
    assert "ipm.chemicalTitle" in phased_remediation_source


def test_phased_remediation_urgency_badges(phased_remediation_source: str):
    """
    Phases must feature step-ordered badges and honest decision-support disclaimer per ADR-0030:
    - Step 1 · Cultural
    - Step 2 · Organic
    - Step 3 · Chemical (last resort)
    """
    assert "ipm.urgencyImmediate" in phased_remediation_source
    assert "ipm.urgencyMedium" in phased_remediation_source
    assert "ipm.urgencyControlled" in phased_remediation_source
    assert "ipm.heading" in phased_remediation_source
    assert "ipm.ladderInstruction" in phased_remediation_source
    assert "ipm.disclaimer" in phased_remediation_source
    assert "ipm.chemicalEscalation" in phased_remediation_source

    # Check Badge component usage
    assert "Badge" in phased_remediation_source
    assert "destructive" in phased_remediation_source
    assert "warning" in phased_remediation_source
    assert "secondary" in phased_remediation_source


def test_phased_remediation_actionable_interactive_checkboxes(phased_remediation_source: str):
    """
    Per ADR-0030, PhasedRemediation must render read-only numbered steps without
    checkboxes, tracking state, fallback directives, or cure promises.
    """
    # Read-only ordered list without checkboxes, inline citation brackets, or fallback directives
    assert "<ol" in phased_remediation_source
    assert "visibleTiers" in phased_remediation_source
    assert "chemicalWithheldReason" in phased_remediation_source
    assert "CitationChipList" not in phased_remediation_source
    assert "remediation-checkbox" not in phased_remediation_source
    assert "Checkbox" not in phased_remediation_source
    assert "checkedState" not in phased_remediation_source
    assert "toggleItem" not in phased_remediation_source
    assert "localStorage" not in phased_remediation_source
    assert "5ml/L" not in phased_remediation_source
    assert "Gamutan" not in phased_remediation_source


def test_phased_remediation_bilingual_use_language(phased_remediation_source: str):
    """Component must support zero-reload bilingual localization via useLanguage()."""
    assert "useLanguage" in phased_remediation_source
    assert "@/components/language-provider" in phased_remediation_source


def test_phased_remediation_directive_parser_exported(phased_remediation_source: str):
    """Component must export parseDirectives helper to break free-text directives into discrete tasks."""
    assert "export function parseDirectives" in phased_remediation_source


# =========================================================================
# 2. PrescriptionCardDialog Modal Contract Tests
# =========================================================================

def test_prescription_dialog_client_directive(prescription_dialog_source: str):
    """PrescriptionCardDialog must be a client component."""
    assert '"use client"' in prescription_dialog_source or "'use client'" in prescription_dialog_source
    assert "export function PrescriptionCardDialog" in prescription_dialog_source


def test_prescription_dialog_uses_ark_ui_dialog(prescription_dialog_source: str):
    """PrescriptionCardDialog must be built on Ark UI Dialog primitives."""
    assert "@/components/ui/dialog" in prescription_dialog_source
    assert "DialogRoot" in prescription_dialog_source or "Dialog.Root" in prescription_dialog_source
    assert "DialogContent" in prescription_dialog_source or "Dialog.Content" in prescription_dialog_source
    assert "DialogTitle" in prescription_dialog_source or "Dialog.Title" in prescription_dialog_source
    assert "DialogDescription" in prescription_dialog_source or "Dialog.Description" in prescription_dialog_source
    assert "DialogPositioner" in prescription_dialog_source or "Dialog.Positioner" in prescription_dialog_source


def test_prescription_dialog_qcu_header_and_metadata(prescription_dialog_source: str):
    """
    Dialog must render:
    - QCU Urban Farming header (Quezon City University / Center for Urban Agriculture and Innovation)
    - scan ID
    - timestamp
    - crop species
    - thumbnail image
    """
    # QCU Header
    assert "Quezon City University" in prescription_dialog_source
    assert "Urban Agriculture" in prescription_dialog_source or "CUAI" in prescription_dialog_source

    # Scan ID, Timestamp, Crop Species
    assert "scanId" in prescription_dialog_source
    assert "timestamp" in prescription_dialog_source
    assert "crop" in prescription_dialog_source

    # Thumbnail leaf specimen image
    assert "imageUrl" in prescription_dialog_source
    assert "<img" in prescription_dialog_source


def test_prescription_dialog_sole_candidate_with_confidence_bar(prescription_dialog_source: str):
    """
    Dialog must display sole primary diagnosis with confidence band and calibrated Ark UI Progress bar (ADR-0030).
    """
    assert "candidates" in prescription_dialog_source
    assert "Progress" in prescription_dialog_source
    assert "confidence" in prescription_dialog_source
    assert "Primary" in prescription_dialog_source
    assert "Most Likely Condition" in prescription_dialog_source
    assert "resolveActiveAdvisory" in prescription_dialog_source
    assert "Primary Confirmed Diagnosis" not in prescription_dialog_source
    assert "Verifier Confirmed" not in prescription_dialog_source


def test_prescription_dialog_verifier_rationale_and_phased_ipm(prescription_dialog_source: str):
    """
    Dialog must display read-only PhasedRemediation, SymptomContrastMatrix,
    Sources & Review block, z-[60] modal clearance, and field inspector sign-off line
    while omitting Cloud Verifier Rationale / Cloud Verifier Reviewed from farmer views (ADR-0030, ADR-0031).
    """
    # Farmer-facing PrescriptionCardDialog omits Cloud Verifier Rationale & Reviewed badge
    assert "Cloud Verifier Rationale" not in prescription_dialog_source
    assert "rx.modelVerifier" not in prescription_dialog_source
    assert "rx.cloudVerifierReviewed" not in prescription_dialog_source
    assert "z-[60]" in prescription_dialog_source
    assert "max-h-[88dvh]" in prescription_dialog_source

    # Shared read-only PhasedRemediation, SymptomContrastMatrix, and print-visible AdvisorySourcesSection
    assert "resolveActiveAdvisory" in prescription_dialog_source
    assert "<PhasedRemediation" in prescription_dialog_source
    assert "<SymptomContrastMatrix" in prescription_dialog_source
    assert "<AdvisorySourcesSection" in prescription_dialog_source
    assert 'variant="static"' in prescription_dialog_source

    # Removed legacy hard-coded fallback directives & Prescription wording
    assert "5ml/L" not in prescription_dialog_source
    assert "Prescription valid for 14 field days" not in prescription_dialog_source
    assert "Print / Save PDF Prescription" not in prescription_dialog_source

    # Inspector sign-off line
    assert "Inspector" in prescription_dialog_source or "Sign-Off" in prescription_dialog_source or "Signature" in prescription_dialog_source


def test_prescription_dialog_persisted_advisory_contract(prescription_dialog_source: str):
    """
    PrescriptionCardDialog must consume persisted specimenAdvisory / standardAdvisory,
    render Foliar Severity and Disease Stage via resolveActiveAdvisory, and not import remediation-bilingual.
    """
    assert "advisorySource" in prescription_dialog_source
    assert "specimenAdvisory" in prescription_dialog_source
    assert "standardAdvisory" in prescription_dialog_source
    assert "resolveActiveAdvisory" in prescription_dialog_source
    assert (
        "Foliar Severity" in prescription_dialog_source
        or "foliarSeverityDisplay" in prescription_dialog_source
        or "foliar_severity_pct" in prescription_dialog_source
    )
    assert (
        "Disease Stage" in prescription_dialog_source
        or "diseaseStageDisplay" in prescription_dialog_source
        or "disease_stage" in prescription_dialog_source
    )
    assert "remediation-bilingual" not in prescription_dialog_source


def test_prescription_dialog_print_button_and_window_print(prescription_dialog_source: str):
    """
    Dialog must render a 'Print / Save PDF Summary' button calling window.print().
    """
    assert "window.print()" in prescription_dialog_source
    assert "handlePrint" in prescription_dialog_source
    assert "Print" in prescription_dialog_source
    assert "Print / Save PDF Summary" in prescription_dialog_source
    assert "no-print" in prescription_dialog_source


# =========================================================================
# 3. Scan Page Single-Diagnosis & Phased Remediation Integration Tests
# =========================================================================

def test_scan_page_single_diagnosis_architecture(scan_page_source: str):
    """
    Scan page renders direct single-diagnosis architecture without candidate tab clutter (ADR 0024).
    """
    assert "result.condition" in scan_page_source
    assert "result.confidence" in scan_page_source
    assert "@/components/phased-remediation" in scan_page_source


def test_scan_page_calibrated_confidence_telemetry(scan_page_source: str):
    """
    Scan page renders primary diagnosis confidence indicator in the header summary card (ADR 0024).
    """
    assert "formatPercent(result.confidence)" in scan_page_source
    assert "Diagnostic Confidence" in scan_page_source or "rx.confidenceScore" in scan_page_source


def test_scan_page_integrates_phased_remediation(scan_page_source: str):
    """
    Scan page must integrate the PhasedRemediation component for active diagnosis.
    """
    assert "@/components/phased-remediation" in scan_page_source
    assert "<PhasedRemediation" in scan_page_source


def test_scan_page_integrates_prescription_card_dialog(scan_page_source: str):
    """
    Scan page must integrate PrescriptionCardDialog modal with triggering button.
    """
    assert "@/components/prescription-card-dialog" in scan_page_source
    assert "<PrescriptionCardDialog" in scan_page_source
    assert "isPrescriptionDialogOpen" in scan_page_source
    assert "setIsPrescriptionDialogOpen" in scan_page_source


# =========================================================================
# 4. @media print Compatibility Contract Tests
# =========================================================================

def test_globals_css_print_media_rules(globals_css_source: str):
    """
    globals.css must define @media print rules that hide navigation chrome,
    buttons, footers, and tablists, while formatting printable-card cleanly.
    """
    assert "@media print" in globals_css_source

    # Elements hidden in print
    assert "nav" in globals_css_source
    assert "button" in globals_css_source
    assert "footer" in globals_css_source
    assert ".no-print" in globals_css_source
    assert '[role="tablist"]' in globals_css_source

    # Printable card rules
    assert ".printable-card" in globals_css_source
    assert "page-break-inside: avoid" in globals_css_source or "break-inside: avoid" in globals_css_source


def test_prescription_card_dialog_printable_card_class(prescription_dialog_source: str):
    """Prescription card container must include .printable-card class matching @media print rules."""
    assert "printable-card" in prescription_dialog_source
    assert "data-testid=\"prescription-dialog-content\"" in prescription_dialog_source
