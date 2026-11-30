"""
tests/test_smoke_specimen_integrity.py - Fast offline unit tests for Ticket 05 live smoke runner.
Verifies all 7 reproducible specimen builders produce valid non-empty RGB JPEG bytes
and that main() exits cleanly with non-zero status when GEMINI_API_KEY is unset
(making zero live Gemini API calls during pytest).
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

import pytest
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = REPO_ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))


EXPECTED_CASE_NAMES = [
    "okra_tomato_collage",
    "marker_drawn_leaf",
    "phone_screenshot_leaf",
    "cropped_single_leaf",
    "tomato_compound_leaf",
    "corner_phone_watermark_leaf",
    "natural_farm_background_leaf",
]


def test_smoke_specimen_builders_return_valid_rgb_jpeg_bytes():
    """All 7 specimen builders return non-empty, decodable RGB JPEG byte payloads."""
    import smoke_specimen_integrity_live as smoke

    cases = smoke.build_smoke_specimens()
    assert [case.name for case in cases] == EXPECTED_CASE_NAMES
    assert len(cases) == 7

    for case in cases:
        raw = case.image_bytes
        assert isinstance(raw, bytes)
        assert len(raw) > 500, f"{case.name} produced suspiciously small JPEG ({len(raw)} bytes)"
        assert raw.startswith(b"\xff\xd8\xff"), f"{case.name} is not a JPEG byte stream"

        with Image.open(io.BytesIO(raw)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw)) as img:
            assert img.format == "JPEG", f"{case.name} format={img.format}"
            assert img.mode == "RGB", f"{case.name} mode={img.mode}"
            w, h = img.size
            assert w >= 128 and h >= 128, f"{case.name} dimensions too small: {(w, h)}"


def test_smoke_specimen_expectations_cover_adversarial_and_allow_list_contracts():
    """Specimen definitions encode the exact ADR-0036 adversarial and field allow-list expectations."""
    import smoke_specimen_integrity_live as smoke

    by_name = {c.name: c for c in smoke.build_smoke_specimens()}

    assert by_name["okra_tomato_collage"].expect_ood is True
    assert set(by_name["okra_tomato_collage"].allowed_rejection_reasons or ()) == {
        "composite_or_collage",
        "multi_species_frame",
    }

    assert by_name["marker_drawn_leaf"].expect_ood is True
    assert by_name["marker_drawn_leaf"].allowed_rejection_reasons == ("digitally_edited_or_annotated",)

    assert by_name["phone_screenshot_leaf"].expect_ood is True
    assert by_name["phone_screenshot_leaf"].allowed_rejection_reasons == ("indirect_or_synthetic_media",)

    for allow_name in (
        "cropped_single_leaf",
        "tomato_compound_leaf",
        "corner_phone_watermark_leaf",
        "natural_farm_background_leaf",
    ):
        assert by_name[allow_name].expect_ood is False
        assert by_name[allow_name].allowed_rejection_reasons is None


def test_smoke_main_exits_nonzero_when_gemini_api_key_missing(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
):
    """main() must exit non-zero with a helpful message and make zero Gemini/engine calls when GEMINI_API_KEY is unset."""
    import smoke_specimen_integrity_live as smoke

    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(smoke, "load_dotenv", lambda *args, **kwargs: False)

    def _forbid(*args, **kwargs):
        raise AssertionError("Should not instantiate engine or verifier when GEMINI_API_KEY is missing")

    monkeypatch.setattr(smoke, "FoliarDiagnosticEngine", _forbid)
    monkeypatch.setattr(smoke, "GeminiVisionVerifier", _forbid)

    exit_code = smoke.main([])
    captured = capsys.readouterr()
    combined_output = f"{captured.out}\n{captured.err}"

    assert exit_code != 0
    assert "GEMINI_API_KEY" in combined_output
