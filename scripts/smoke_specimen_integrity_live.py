"""
scripts/smoke_specimen_integrity_live.py - Opt-in Live Gemini Specimen Integrity Smoke Runner
ADR-0036: Always-On Multimodal Specimen Integrity Gate and Typed Rejection Guardrails

Runs 7 reproducibly constructed real-leaf specimens (3 adversarial rejections and
4 Philippine urban-farm allow-list cases) through FoliarDiagnosticEngine with
a live GeminiVisionVerifier, prints a structured outcomes table, and exits 0 iff
all 7 cases satisfy their expected contract.

Usage:
    python scripts/smoke_specimen_integrity_live.py
"""

from __future__ import annotations

import io
import os
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

from dotenv import load_dotenv
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from diagnostic_engine import FoliarDiagnosticEngine  # noqa: E402
from verifier import GeminiVisionVerifier  # noqa: E402


CLASSES_DIR = REPO_ROOT / "web" / "public" / "classes"
INTERNET_IMAGES_DIR = REPO_ROOT / "tests" / "fixtures" / "internet_images"


@dataclass(frozen=True)
class SpecimenCase:
    """Definition and expected contract for a single live smoke test specimen."""

    name: str
    crop_context: str
    image_bytes: bytes
    expected_summary: str
    expect_ood: bool
    expected_verification_statuses: Tuple[str, ...]
    allowed_rejection_reasons: Optional[Tuple[str, ...]]


def _encode_rgb_jpeg(img: Image.Image, quality: int = 92) -> bytes:
    """Encodes a PIL image as non-empty RGB JPEG bytes."""
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=quality)
    return buf.getvalue()


def _load_rgb(path: Path) -> Image.Image:
    """Loads an image file as RGB."""
    if not path.exists():
        raise FileNotFoundError(f"Required smoke specimen asset not found: {path}")
    with Image.open(path) as img:
        return img.convert("RGB")


def _load_font(size: int) -> ImageFont.ImageFont | ImageFont.FreeTypeFont:
    """Loads a readable font at the requested size with a safe PIL fallback."""
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def build_okra_tomato_collage() -> bytes:
    """Side-by-side stitched collage combining an Okra leaf and a Tomato leaf."""
    okra = _load_rgb(CLASSES_DIR / "class-11.jpg")
    tomato = _load_rgb(CLASSES_DIR / "class-16.jpg")

    # Center-crop okra to square so neither leaf is distorted, then match 512x512 panels
    ow, oh = okra.size
    side = min(ow, oh)
    left_crop = okra.crop(((ow - side) // 2, (oh - side) // 2, (ow + side) // 2, (oh + side) // 2))
    okra_panel = left_crop.resize((512, 512), Image.Resampling.LANCZOS)
    tomato_panel = tomato.resize((512, 512), Image.Resampling.LANCZOS)

    seam = 6
    canvas = Image.new("RGB", (512 * 2 + seam, 512), color=(255, 255, 255))
    canvas.paste(okra_panel, (0, 0))
    canvas.paste(tomato_panel, (512 + seam, 0))
    return _encode_rgb_jpeg(canvas)


def build_marker_drawn_leaf() -> bytes:
    """Tomato leaf annotated with bold digital marker circles, arrows, and scribbles."""
    leaf = _load_rgb(CLASSES_DIR / "class-16.jpg").resize((512, 512), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(leaf)

    # Bright red digital highlight circle over central leaf blade
    draw.ellipse((140, 150, 360, 350), outline=(255, 28, 28), width=8)
    # Bright yellow digital arrow pointing onto the leaf
    draw.line((55, 110, 210, 225), fill=(255, 230, 0), width=7)
    draw.polygon([(220, 232), (186, 226), (204, 200)], fill=(255, 230, 0))
    # Bright cyan pen scribble across lower blade
    draw.line([(165, 390), (225, 355), (275, 405), (345, 365)], fill=(0, 210, 255), width=7)
    return _encode_rgb_jpeg(leaf)


def build_phone_screenshot_leaf() -> bytes:
    """Tomato leaf embedded inside smartphone gallery UI chrome with black letterboxing."""
    leaf = _load_rgb(CLASSES_DIR / "class-16.jpg").resize((500, 500), Image.Resampling.LANCZOS)
    width, height = 540, 960
    canvas = Image.new("RGB", (width, height), color=(10, 10, 12))
    draw = ImageDraw.Draw(canvas)

    font_sm = _load_font(16)
    font_md = _load_font(20)

    # Top phone status bar
    draw.rectangle((0, 0, width, 42), fill=(18, 18, 22))
    draw.text((22, 11), "9:41", fill=(245, 245, 245), font=font_sm)
    draw.text((390, 11), "5G  84%", fill=(245, 245, 245), font=font_sm)
    draw.rectangle((468, 13, 506, 29), outline=(245, 245, 245), width=2)
    draw.rectangle((471, 16, 498, 26), fill=(90, 220, 110))
    draw.rectangle((506, 17, 510, 25), fill=(245, 245, 245))

    # Gallery app header bar
    draw.rectangle((0, 42, width, 96), fill=(24, 24, 30))
    draw.text((20, 58), "<  Photos", fill=(235, 235, 240), font=font_md)
    draw.text((405, 58), "Edit   ...", fill=(130, 185, 255), font=font_md)
    draw.line((0, 96, width, 96), fill=(52, 52, 60), width=1)

    # Centered leaf photo with black letterboxing above and below
    canvas.paste(leaf, (20, 215))

    # Bottom gallery controls & Android/iOS navigation bar
    draw.rectangle((0, 845, width, height), fill=(22, 22, 26))
    draw.line((0, 845, width, 845), fill=(52, 52, 60), width=1)
    for label, x_pos in (("Share", 65), ("Favorite", 185), ("Edit", 320), ("Delete", 435)):
        draw.text((x_pos, 868), label, fill=(220, 220, 225), font=font_sm)
    draw.rounded_rectangle((190, 934, 350, 942), radius=4, fill=(210, 210, 215))

    return _encode_rgb_jpeg(canvas)


def build_cropped_single_leaf() -> bytes:
    """Central 80% crop of a single healthy Tomato leaf."""
    leaf = _load_rgb(CLASSES_DIR / "class-16.jpg")
    w, h = leaf.size
    margin_x = int(w * 0.10)
    margin_y = int(h * 0.10)
    cropped = leaf.crop((margin_x, margin_y, w - margin_x, h - margin_y))
    return _encode_rgb_jpeg(cropped)


def build_tomato_compound_leaf() -> bytes:
    """Natural Tomato compound leaf showing multiple leaflets attached along one stem/rachis."""
    leaf = _load_rgb(INTERNET_IMAGES_DIR / "Tomato-bacterial-internet.jpg")
    return _encode_rgb_jpeg(leaf)


def build_corner_phone_watermark_leaf() -> bytes:
    """Single Eggplant leaf with a small non-overlapping corner smartphone watermark/date stamp."""
    leaf = _load_rgb(CLASSES_DIR / "class-03.jpg")
    draw = ImageDraw.Draw(leaf)
    font = _load_font(18)
    watermark = "Shot on Redmi Note 13 • 2026/11/30 08:15"

    w, h = leaf.size
    bbox = draw.textbbox((0, 0), watermark, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = max(16, w - text_w - 22)
    y = max(16, h - text_h - 20)

    # Subtle shadow + crisp white corner timestamp away from central leaf blade
    draw.text((x + 1, y + 1), watermark, fill=(20, 24, 20), font=font)
    draw.text((x, y), watermark, fill=(242, 244, 240), font=font)
    return _encode_rgb_jpeg(leaf)


def build_natural_farm_background_leaf() -> bytes:
    """Field Eggplant leaf surrounded by natural urban-farm stem and background clutter."""
    leaf = _load_rgb(INTERNET_IMAGES_DIR / "eggplant Phytophthora Blight.jpeg")
    return _encode_rgb_jpeg(leaf)


def build_smoke_specimens() -> List[SpecimenCase]:
    """Builds the 7 deterministic adversarial and field allow-list smoke cases."""
    return [
        SpecimenCase(
            name="okra_tomato_collage",
            crop_context="Tomato",
            image_bytes=build_okra_tomato_collage(),
            expected_summary="reject (composite_or_collage|multi_species_frame)",
            expect_ood=True,
            expected_verification_statuses=("integrity_rejected",),
            allowed_rejection_reasons=("composite_or_collage", "multi_species_frame"),
        ),
        SpecimenCase(
            name="marker_drawn_leaf",
            crop_context="Tomato",
            image_bytes=build_marker_drawn_leaf(),
            expected_summary="reject (digitally_edited_or_annotated)",
            expect_ood=True,
            expected_verification_statuses=("integrity_rejected",),
            allowed_rejection_reasons=("digitally_edited_or_annotated",),
        ),
        SpecimenCase(
            name="phone_screenshot_leaf",
            crop_context="Tomato",
            image_bytes=build_phone_screenshot_leaf(),
            expected_summary="reject (indirect_or_synthetic_media)",
            expect_ood=True,
            expected_verification_statuses=("integrity_rejected",),
            allowed_rejection_reasons=("indirect_or_synthetic_media",),
        ),
        SpecimenCase(
            name="cropped_single_leaf",
            crop_context="Tomato",
            image_bytes=build_cropped_single_leaf(),
            expected_summary="pass (is_ood=False, reason=None)",
            expect_ood=False,
            expected_verification_statuses=("local_resolved", "cloud_verified"),
            allowed_rejection_reasons=None,
        ),
        SpecimenCase(
            name="tomato_compound_leaf",
            crop_context="Tomato",
            image_bytes=build_tomato_compound_leaf(),
            expected_summary="pass (is_ood=False, reason=None)",
            expect_ood=False,
            expected_verification_statuses=("local_resolved", "cloud_verified"),
            allowed_rejection_reasons=None,
        ),
        SpecimenCase(
            name="corner_phone_watermark_leaf",
            crop_context="Eggplant",
            image_bytes=build_corner_phone_watermark_leaf(),
            expected_summary="pass (is_ood=False, reason=None)",
            expect_ood=False,
            expected_verification_statuses=("local_resolved", "cloud_verified"),
            allowed_rejection_reasons=None,
        ),
        SpecimenCase(
            name="natural_farm_background_leaf",
            crop_context="Eggplant",
            image_bytes=build_natural_farm_background_leaf(),
            expected_summary="pass (is_ood=False, reason=None)",
            expect_ood=False,
            expected_verification_statuses=("local_resolved", "cloud_verified"),
            allowed_rejection_reasons=None,
        ),
    ]


def evaluate_case(engine: FoliarDiagnosticEngine, case: SpecimenCase) -> Dict[str, Any]:
    """Runs one smoke specimen through the engine and checks contract expectations."""
    started = time.perf_counter()
    res = engine.diagnose(case.image_bytes, crop_context=case.crop_context)
    latency_ms = round((time.perf_counter() - started) * 1000.0, 1)

    is_ood = bool(res.get("is_ood"))
    verification_status = str(res.get("verification_status") or "")
    rejection_reason = res.get("rejection_reason")
    integrity_checked = bool(res.get("integrity_checked"))
    verifier_used = bool(res.get("verifier_used"))
    rationale = str(res.get("diagnostic_rationale") or "").replace("\n", " ").strip()

    if case.expect_ood:
        passed = (
            is_ood is True
            and verification_status in case.expected_verification_statuses
            and (
                case.allowed_rejection_reasons is None
                or rejection_reason in case.allowed_rejection_reasons
            )
            and integrity_checked is True
        )
    else:
        passed = (
            is_ood is False
            and rejection_reason is None
            and verification_status in case.expected_verification_statuses
            and integrity_checked is True
        )

    return {
        "case": case.name,
        "crop_context": case.crop_context,
        "expected": case.expected_summary,
        "is_ood": is_ood,
        "verification_status": verification_status,
        "rejection_reason": rejection_reason,
        "integrity_checked": integrity_checked,
        "verifier_used": verifier_used,
        "latency_ms": latency_ms,
        "rationale": rationale,
        "passed": passed,
        "crop": res.get("crop"),
        "condition": res.get("condition"),
    }


def _format_table(rows: Sequence[Dict[str, Any]]) -> str:
    """Formats smoke test outcomes into an aligned ASCII table."""
    headers = [
        ("case", 29),
        ("expected", 46),
        ("is_ood", 6),
        ("verification_status", 19),
        ("rejection_reason", 30),
        ("int_chk", 7),
        ("ver_used", 8),
        ("ms", 8),
        ("status", 6),
        ("rationale", 60),
    ]

    def _clip(text: Any, width: int) -> str:
        s = "-" if text is None or text == "" else str(text)
        if len(s) <= width:
            return s.ljust(width)
        return (s[: max(1, width - 3)] + "...").ljust(width)

    lines = [
        " | ".join(label.ljust(width) for label, width in headers),
        "-+-".join("-" * width for _, width in headers),
    ]
    for row in rows:
        vals = [
            _clip(row["case"], 29),
            _clip(row["expected"], 46),
            _clip(row["is_ood"], 6),
            _clip(row["verification_status"], 19),
            _clip(row["rejection_reason"], 30),
            _clip(row["integrity_checked"], 7),
            _clip(row["verifier_used"], 8),
            _clip(row["latency_ms"], 8),
            _clip("PASS" if row["passed"] else "FAIL", 6),
            _clip(row["rationale"], 60),
        ]
        lines.append(" | ".join(vals))
    return "\n".join(lines)


def main(argv: Optional[Sequence[str]] = None) -> int:
    """Entry point for the opt-in live Gemini specimen integrity smoke runner."""
    _ = argv
    load_dotenv()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print(
            "ERROR: GEMINI_API_KEY is not set. Configure GEMINI_API_KEY in .env or the environment "
            "before running scripts/smoke_specimen_integrity_live.py.",
            file=sys.stderr,
        )
        return 1

    verifier = GeminiVisionVerifier()
    engine = FoliarDiagnosticEngine(
        "croplens_dinov3_vitb16_512.pt",
        "advisories.json",
        verifier=verifier,
    )

    cases = build_smoke_specimens()
    rows = [evaluate_case(engine, case) for case in cases]

    print()
    print(_format_table(rows))
    print()

    passed_count = sum(1 for row in rows if row["passed"])
    total_count = len(rows)
    print(f"Live Specimen Integrity Smoke Summary: {passed_count}/{total_count} passed")
    return 0 if passed_count == total_count else 1


if __name__ == "__main__":
    raise SystemExit(main())
