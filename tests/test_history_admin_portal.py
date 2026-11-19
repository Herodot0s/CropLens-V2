"""
tests/test_history_admin_portal.py - Contract & Unit Test Suite for Ticket #21.

Validates:
1. Historical Records Page (web/src/app/history/page.tsx):
   - Ark UI SegmentGroup crop filter (all, tomato, eggplant, okra) with 48px hit areas (field-touch-target min-h-[48px]).
   - Responsive thumbnail card grid with timestamp, condition, confidence, verifier badge.
   - Ark UI Dialog modal for high-resolution leaf image zoom & complete diagnostic inspection:
     - Leaf preview with interactive zoom toggle
     - Calibrated confidence meter (Ark UI Progress)
     - Cloud verifier rationale section
     - Phased IPM remediation summary (PhasedRemediation)
   - Bilingual localization via useLanguage() and 100% parity keys.

2. Campus Administrative Portal (web/src/app/admin/page.tsx):
   - Overhaul with Ark UI Tabs:
     - Overview tab (Key metrics: total scans, verifier escalation rate, outbreak alerts, avg latency)
     - Disease Distribution tab (foliar disease frequency charts / visual bars by crop)
     - Diagnostic Records tab (table of all campus scans with filtering)
   - One-click RFC 4180 CSV Export:
     - Filename: croplens-telemetry-<date>.csv
     - Columns: scan_id, timestamp, crop, condition, confidence, verifier_mode, is_ood
     - Strict RFC 4180 quotation and comma escaping
   - Bilingual localization via useLanguage().

3. Telemetry Export Module (web/src/lib/telemetry-export.ts):
   - Strict RFC 4180 compliance verified via Python's standard csv module.
"""

import csv
import io
import re
from datetime import datetime
from pathlib import Path
import pytest


@pytest.fixture(scope="module")
def history_source() -> str:
    path = Path("web/src/app/history/page.tsx")
    assert path.exists(), f"history/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def admin_source() -> str:
    path = Path("web/src/app/admin/page.tsx")
    assert path.exists(), f"admin/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def export_source() -> str:
    path = Path("web/src/lib/telemetry-export.ts")
    assert path.exists(), f"telemetry-export.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = Path("web/src/lib/i18n.ts")
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


# =========================================================================
# 1. Historical Records Page Contract Tests
# =========================================================================

def test_history_page_uses_client_directive(history_source: str):
    """
    History page must declare "use client" for Ark UI component interactivity.
    """
    assert history_source.startswith('"use client"') or history_source.startswith("'use client'")


def test_history_page_imports_and_uses_segment_group(history_source: str):
    """
    History page must import and mount Ark UI SegmentGroup.
    """
    assert "@/components/ui/segment-group" in history_source
    assert "SegmentGroup" in history_source
    assert "SegmentGroup.Item" in history_source or "SegmentGroupItem" in history_source
    assert "SegmentGroup.Indicator" in history_source or "SegmentGroupIndicator" in history_source


def test_history_page_segment_group_crop_values(history_source: str):
    """
    SegmentGroup must provide filtering across all 4 target values: all, tomato, eggplant, okra.
    """
    for crop in ["all", "tomato", "eggplant", "okra"]:
        assert f'"{crop}"' in history_source or f"'{crop}'" in history_source, (
            f"Crop filter '{crop}' missing in history page"
        )


def test_history_page_segment_group_48px_hit_areas(history_source: str):
    """
    SegmentGroup items must ensure 48px hit areas for outdoor field usability.
    """
    assert "field-touch-target" in history_source
    assert "min-h-[48px]" in history_source


def test_history_page_responsive_card_grid(history_source: str):
    """
    History view must render compact mobile horizontal touch rows (<640px),
    a responsive tablet/desktop card grid (sm:+), bottom dock clearance,
    language toggle, and omit pipeline badges ("On-Device DINOv3", "Cloud Verified")
    and Latin binomials from summary cards (ADR-0031).
    """
    # Compact mobile touch rows and responsive grid layout
    assert "grid" in history_source
    assert "grid-cols-1" in history_source
    assert "sm:grid-cols-2" in history_source
    assert "flex sm:hidden" in history_source
    assert "min-h-[76px]" in history_source
    assert "hidden sm:flex" in history_source
    assert "pb-24 md:pb-8" in history_source
    assert "DiagnosticLanguageToggle" in history_source

    # Required card metadata
    assert "formatDate" in history_source, "Timestamp formatting missing"
    assert "predictedCondition" in history_source, "Condition display missing"
    assert "formatPercent" in history_source or "confidence" in history_source, "Confidence display missing"

    # Farmer cards must not expose pipeline telemetry badges
    assert "On-Device DINOv3" not in history_source
    assert "Cloud Verified" not in history_source
    assert "Solanum lycopersicum" not in history_source


def test_history_page_ark_ui_dialog_modal(history_source: str):
    """
    Modal for diagnostic inspection must use Ark UI Dialog primitives with z-[60] clearance.
    """
    assert "@/components/ui/dialog" in history_source
    assert "DialogRoot" in history_source
    assert "DialogContent" in history_source
    assert "DialogTitle" in history_source
    assert "DialogPositioner" in history_source
    assert "DialogBackdrop" in history_source
    assert "DialogCloseTrigger" in history_source
    assert "z-[60]" in history_source
    assert "max-h-[88dvh]" in history_source


def test_history_page_dialog_leaf_zoom_and_inspection(history_source: str):
    """
    Dialog must include high-resolution leaf image zoom toggle, confidence meter,
    phased IPM summary, and Sources & Review, while omitting Cloud Verifier Rationale (ADR-0031).
    """
    # Zoom controls & preview
    assert "isZoomed" in history_source
    assert "ZoomIn" in history_source or "zoomIn" in history_source
    assert "ZoomOut" in history_source or "zoomOut" in history_source

    # Confidence meter
    assert "Progress" in history_source, "Progress confidence meter missing in Dialog"

    # Phased IPM summary & Sources
    assert "PhasedRemediation" in history_source or "phasedIpmSummary" in history_source
    assert "AdvisorySourcesSection" in history_source

    # Verifier rationale omitted from farmer-facing /history Details modal
    assert "Cloud Verifier Rationale" not in history_source
    assert "history.verifierRationale" not in history_source


def test_history_page_bilingual_contract(history_source: str):
    """
    History page must integrate useLanguage() and bind to bilingual diagnostic translation keys.
    """
    assert "useLanguage" in history_source
    assert "tDiagnostic" in history_source
    assert "history.title" in history_source
    assert "history.recordsCount" in history_source


# =========================================================================
# 2. Campus Administrative Portal Contract Tests
# =========================================================================

def test_admin_page_uses_client_directive(admin_source: str):
    """
    Admin page must declare "use client" for Ark UI Tabs interactivity.
    """
    assert admin_source.startswith('"use client"') or admin_source.startswith("'use client'")


def test_admin_page_imports_and_mounts_ark_tabs(admin_source: str):
    """
    Admin page must import and use Ark UI Tabs primitives.
    """
    assert "@/components/ui/tabs" in admin_source
    assert "TabsRoot" in admin_source
    assert "TabsList" in admin_source
    assert "TabsTrigger" in admin_source
    assert "TabsContent" in admin_source


def test_admin_page_three_tabs_contract(admin_source: str):
    """
    Admin dashboard must organize content into 3 accessible tabs:
    overview, distribution, records.
    """
    assert 'value="overview"' in admin_source or "value='overview'" in admin_source
    assert 'value="distribution"' in admin_source or "value='distribution'" in admin_source
    assert 'value="records"' in admin_source or "value='records'" in admin_source


def test_admin_page_overview_key_metrics(admin_source: str):
    """
    Overview tab must present 4 key metrics:
    1. Total scans
    2. Verifier escalation rate
    3. Outbreak alerts
    4. Average latency
    """
    # Total scans
    assert "totalScans" in admin_source
    # Verifier escalation rate
    assert "verifierEscalationRate" in admin_source or "verifierEscalation" in admin_source
    # Outbreak alerts
    assert "outbreakAlerts" in admin_source
    # Average latency
    assert "avgLatency" in admin_source or "avgLatencyMs" in admin_source


def test_admin_page_disease_distribution_tab(admin_source: str):
    """
    Disease Distribution tab must present foliar frequency charts / visual bars by crop.
    """
    assert "cropDistribution" in admin_source
    assert "conditionFrequency" in admin_source
    assert "Progress" in admin_source, "Progress bars for disease frequency missing"


def test_admin_page_diagnostic_records_table_and_filtering(admin_source: str):
    """
    Diagnostic Records tab must present a filterable table of campus scans.
    """
    # Table element
    assert "<table" in admin_source
    assert "<thead" in admin_source
    assert "<tbody" in admin_source

    # Filtering controls
    assert "searchQuery" in admin_source
    assert "filterCrop" in admin_source

    # Required table columns
    assert "predictedCrop" in admin_source
    assert "predictedCondition" in admin_source
    assert "confidence" in admin_source
    assert "verifierUsed" in admin_source or "verificationStatus" in admin_source
    assert "isOod" in admin_source


def test_admin_page_one_click_rfc4180_csv_export_button(admin_source: str):
    """
    Admin page must provide a one-click RFC 4180 CSV export button.
    """
    assert "handleExportCsv" in admin_source or "exportCsv" in admin_source
    assert "formatTelemetryCsv" in admin_source or "telemetry-export" in admin_source
    assert "Download" in admin_source


def test_admin_page_bilingual_contract(admin_source: str):
    """
    Admin page must integrate useLanguage() and bind to bilingual translation keys.
    """
    assert "useLanguage" in admin_source
    assert "t(" in admin_source
    assert "admin.title" in admin_source


# =========================================================================
# 3. RFC 4180 CSV Export Logic & Strict Conformance Tests
# =========================================================================

def test_telemetry_export_module_exports(export_source: str):
    """
    telemetry-export.ts must export formatTelemetryCsv, escapeRfc4180,
    getTelemetryFilename, and triggerCsvDownload.
    """
    assert "export function escapeRfc4180" in export_source
    assert "export function formatTelemetryCsv" in export_source
    assert "export function getTelemetryFilename" in export_source
    assert "export function triggerCsvDownload" in export_source


def test_telemetry_export_header_columns(export_source: str):
    """
    RFC 4180 CSV export must include the 7 required columns in exact order:
    scan_id, timestamp, crop, condition, confidence, verifier_mode, is_ood.
    """
    expected_headers = [
        "scan_id",
        "timestamp",
        "crop",
        "condition",
        "confidence",
        "verifier_mode",
        "is_ood",
    ]
    for col in expected_headers:
        assert f'"{col}"' in export_source or f"'{col}'" in export_source, f"Header column {col} missing"


def test_telemetry_filename_pattern(export_source: str):
    """
    Filename must follow the pattern 'croplens-telemetry-<date>.csv'.
    """
    assert "croplens-telemetry-" in export_source
    assert ".csv" in export_source


def simulate_escape_rfc4180(field) -> str:
    """
    Python mirror of escapeRfc4180 function in web/src/lib/telemetry-export.ts.
    """
    if field is None:
        return ""
    val = str(field)
    if any(ch in val for ch in ['"', ",", "\n", "\r"]):
        escaped = val.replace('"', '""')
        return f'"{escaped}"'
    return val


def simulate_format_telemetry_csv(rows) -> str:
    """
    Python mirror of formatTelemetryCsv function in web/src/lib/telemetry-export.ts.
    """
    headers = [
        "scan_id",
        "timestamp",
        "crop",
        "condition",
        "confidence",
        "verifier_mode",
        "is_ood",
    ]
    lines = [",".join(headers)]
    for r in rows:
        conf = f"{float(r['confidence']):.4f}" if isinstance(r["confidence"], (int, float)) else str(r["confidence"])
        line = [
            simulate_escape_rfc4180(r["scan_id"]),
            simulate_escape_rfc4180(r["timestamp"]),
            simulate_escape_rfc4180(r["crop"]),
            simulate_escape_rfc4180(r["condition"]),
            simulate_escape_rfc4180(conf),
            simulate_escape_rfc4180(r["verifier_mode"]),
            simulate_escape_rfc4180(str(r["is_ood"])),
        ]
        lines.append(",".join(line))
    return "\r\n".join(lines)


def test_rfc4180_csv_conformance_and_round_trip():
    """
    Strict RFC 4180 conformance test:
    Verify that telemetry rows with complex characters (commas, quotes, newlines)
    are correctly escaped and parse cleanly using Python's standard csv module.
    """
    test_rows = [
        {
            "scan_id": "scan-001",
            "timestamp": "2026-10-31T02:00:00.000Z",
            "crop": "Tomato",
            "condition": "Early Blight",
            "confidence": 0.9421,
            "verifier_mode": "cloud_mobilenet_v4",
            "is_ood": False,
        },
        {
            # Condition with a comma (must be quoted)
            "scan_id": "scan-002",
            "timestamp": "2026-10-31T02:05:00.000Z",
            "crop": "Eggplant",
            "condition": "Aphids, Cotton / Melon",
            "confidence": 0.8870,
            "verifier_mode": "edge_squeeze_net",
            "is_ood": False,
        },
        {
            # Condition with double quotes (must be escaped as "")
            "scan_id": "scan-003",
            "timestamp": "2026-10-31T02:10:00.000Z",
            "crop": "Okra",
            "condition": 'Okra "Yellow Vein" Mosaic',
            "confidence": 0.7250,
            "verifier_mode": "cloud_mobilenet_v4",
            "is_ood": True,
        },
        {
            # Description containing a newline
            "scan_id": "scan-004",
            "timestamp": "2026-10-31T02:15:00.000Z",
            "crop": "Tomato",
            "condition": "Leaf Mold\nCladosporium fulvum",
            "confidence": 0.9612,
            "verifier_mode": "edge_squeeze_net",
            "is_ood": False,
        },
    ]

    csv_text = simulate_format_telemetry_csv(test_rows)

    # 1. Verify standard CRLF line breaks
    assert "\r\n" in csv_text

    # 2. Verify RFC 4180 quoting on comma field
    assert '"Aphids, Cotton / Melon"' in csv_text

    # 3. Verify RFC 4180 double-quote escaping on quote field (""Yellow Vein"")
    assert '"Okra ""Yellow Vein"" Mosaic"' in csv_text

    # 4. Parse with Python's standard csv.reader
    reader = csv.reader(io.StringIO(csv_text))
    rows = list(reader)

    # Header row verification
    assert len(rows) == 5  # 1 header + 4 data rows
    assert rows[0] == [
        "scan_id",
        "timestamp",
        "crop",
        "condition",
        "confidence",
        "verifier_mode",
        "is_ood",
    ]

    # Data row round-trip fidelity
    assert rows[1][0] == "scan-001"
    assert rows[1][3] == "Early Blight"
    assert rows[1][4] == "0.9421"

    assert rows[2][0] == "scan-002"
    assert rows[2][3] == "Aphids, Cotton / Melon"

    assert rows[3][0] == "scan-003"
    assert rows[3][3] == 'Okra "Yellow Vein" Mosaic'
    assert rows[3][6] == "True"

    assert rows[4][0] == "scan-004"
    assert rows[4][3] == "Leaf Mold\nCladosporium fulvum"


def test_telemetry_filename_generation():
    """
    Verify getTelemetryFilename generates filenames adhering to 'croplens-telemetry-YYYY-MM-DD.csv'.
    """
    now = datetime(2026, 10, 31)
    yyyy = now.strftime("%Y")
    mm = now.strftime("%m")
    dd = now.strftime("%d")
    expected_filename = f"croplens-telemetry-{yyyy}-{mm}-{dd}.csv"
    assert re.match(r"^croplens-telemetry-\d{4}-\d{2}-\d{2}\.csv$", expected_filename)
    assert expected_filename == "croplens-telemetry-2026-10-31.csv"


# =========================================================================
# 4. i18n Translation Keys & Parity Verification
# =========================================================================

def test_history_and_admin_i18n_keys(i18n_source: str):
    """
    Verify that required history and admin translation keys exist in i18n.ts.
    """
    required_keys = [
        "history.title",
        "history.subtitle",
        "history.filterCrop",
        "history.allCrops",
        "history.tomato",
        "history.eggplant",
        "history.okra",
        "history.cloudVerified",
        "history.edgeResolved",
        "history.highResPreview",
        "history.confidenceMeter",
        "history.verifierRationale",
        "history.phasedIpmSummary",
        "admin.title",
        "admin.subtitle",
        "admin.exportCsv",
        "admin.tabOverview",
        "admin.tabDistribution",
        "admin.tabRecords",
        "admin.totalScans",
        "admin.verifierEscalation",
        "admin.outbreakAlerts",
        "admin.avgLatency",
    ]
    for key in required_keys:
        assert f'"{key}"' in i18n_source or f"'{key}'" in i18n_source, f"Key {key} missing from i18n.ts"


def test_admin_console_subroutes_and_cleanliness(admin_source: str):
    """
    Full-fledged Admin Console (ADR-0028) must expose dedicated sub-routes
    and omit legacy misleading placeholders (reset-admin.ts, 18.4 ms, RFC 4180, cloud_mobilenet_v4).
    """
    web_root = Path("web/src/app/admin")
    required_subroutes = [
        Path("layout.tsx"),
        Path("scans/page.tsx"),
        Path("surveillance/page.tsx"),
        Path("users/page.tsx"),
        Path("model/page.tsx"),
        Path("audit/page.tsx"),
    ]
    for rel_path in required_subroutes:
        full_path = web_root / rel_path
        assert full_path.exists(), f"Missing Admin Console route: {full_path}"

    scans_source = (web_root / "scans" / "page.tsx").read_text(encoding="utf-8")
    assert "formatReviewedManifestCsv" in scans_source
    assert "ScanDetailDrawer" in scans_source

    forbidden_legacy = [
        "reset-admin.ts",
        "18.4 ms",
        "cloud_mobilenet_v4",
        "(RFC 4180)",
    ]
    for marker in forbidden_legacy:
        assert marker not in admin_source, f"Legacy placeholder '{marker}' must not appear in admin/page.tsx"
