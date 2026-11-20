"""
scripts/build_presentation_showcase.py - Curate a live-demo-ready, model-verified
presentation showcase directory from unseen test-split specimens and verified edge/guardrail fixtures.

Zero train/val leakage: all 24-class samples are sourced strictly from manifest.csv (split == "test").
Uses FoliarDiagnosticEngine(verifier=None) with production defaults so zero Gemini API quota is consumed.
"""

from __future__ import annotations

import csv
import json
import os
import re
import shutil
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image
import torch
import torch.nn.functional as F

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from diagnostic_engine import FoliarDiagnosticEngine

SHOWCASE_DIR = REPO_ROOT / "presentation_showcase"
MANIFEST_PATH = REPO_ROOT / "manifest.csv"
ADVISORIES_PATH = REPO_ROOT / "advisories.json"
ARTIFACT_PATH = REPO_ROOT / "croplens_dinov3_vitb16_512.pt"
INTERNET_FIXTURES_DIR = REPO_ROOT / "tests" / "fixtures" / "internet_images"
FRESH_EGGPLANT_DIR = REPO_ROOT / "Datasets" / "Eggplant Dataset" / "Original Dataset" / "Fresh Eggplant"
DEFECT_EGGPLANT_DIR = REPO_ROOT / "Datasets" / "Eggplant Dataset" / "Augmented Dataset" / "Defect Eggplant"

MAX_FAST_UPLOAD_BYTES = 3_500_000
TARGET_PER_CLASS = 3
TOMATO_SAMPLE_CAP = 40
EARLY_STOP_TOP_HITS = 8

CROP_DIR_MAP = {
    "Eggplant": "01_Eggplant",
    "Okra": "02_Okra",
    "Tomato": "03_Tomato",
}

ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


@dataclass
class EvaluatedCandidate:
    """Holds verification telemetry for one candidate specimen."""

    source_path: Path
    class_id: int
    crop: str
    condition: str
    file_size_bytes: int
    width: int
    height: int
    auto_crop: str
    auto_condition: str
    auto_confidence: float
    auto_margin: float
    auto_is_ood: bool
    crop_confidence: float
    crop_margin: float
    crop_is_ood: bool
    exact_match: bool
    ranking_key: Tuple[Any, ...]


@dataclass
class CuratedClassFile:
    """Represents a single curated file copied into presentation_showcase."""

    class_id: int
    crop: str
    condition: str
    vernacular_name: str
    folder_rel: str
    filename: str
    dest_path: Path
    source_rel: str
    file_size_bytes: int
    width: int
    height: int
    auto_confidence: float
    crop_confidence: float
    auto_margin: float


def slugify(text: str) -> str:
    """Converts a class or condition name into a filesystem-safe underscore slug."""
    return re.sub(r"[^A-Za-z0-9]+", "_", text).strip("_")


def format_size(num_bytes: int) -> str:
    """Formats byte counts cleanly in KB or MB."""
    if num_bytes >= 1024 * 1024:
        return f"{num_bytes / (1024 * 1024):.2f} MB"
    return f"{num_bytes / 1024:.1f} KB"


def compute_margin(result: Dict[str, Any]) -> float:
    """Computes top-1 minus top-2 confidence margin from diagnostic top_diagnoses."""
    tops = result.get("top_diagnoses") or []
    if len(tops) >= 2:
        return float(tops[0]["confidence"]) - float(tops[1]["confidence"])
    if len(tops) == 1:
        return 1.0
    return 0.0


def evaluate_specimen(
    engine: FoliarDiagnosticEngine,
    img_path: Path,
    class_id: int,
    expected_crop: str,
    expected_condition: str,
) -> EvaluatedCandidate:
    """Runs Auto and Crop-Selected local inference and scores suitability for live demo."""
    file_size = img_path.stat().st_size
    with Image.open(img_path) as im:
        width, height = im.size

    res_auto = engine.diagnose(img_path, crop_context=None)
    res_crop = engine.diagnose(img_path, crop_context=expected_crop)

    auto_margin = compute_margin(res_auto)
    crop_margin = compute_margin(res_crop)

    auto_match = (
        not res_auto["is_ood"]
        and not res_auto.get("crop_mismatch", False)
        and res_auto["crop"].lower() == expected_crop.lower()
        and res_auto["condition"].lower() == expected_condition.lower()
    )
    crop_match = (
        not res_crop["is_ood"]
        and not res_crop.get("crop_mismatch", False)
        and res_crop["crop"].lower() == expected_crop.lower()
        and res_crop["condition"].lower() == expected_condition.lower()
    )
    exact_match = auto_match and crop_match

    auto_conf = float(res_auto["confidence"])
    crop_conf = float(res_crop["confidence"])
    fast_upload = file_size <= MAX_FAST_UPLOAD_BYTES
    high_local_conf = auto_conf >= 0.85 and crop_conf >= 0.85 and auto_margin >= 0.50
    min_dim_ok = min(width, height) >= 256

    ranking_key = (
        int(fast_upload),
        int(high_local_conf),
        min(auto_conf, crop_conf),
        auto_margin,
        int(min_dim_ok),
        -file_size,
    )

    return EvaluatedCandidate(
        source_path=img_path,
        class_id=class_id,
        crop=expected_crop,
        condition=expected_condition,
        file_size_bytes=file_size,
        width=width,
        height=height,
        auto_crop=str(res_auto["crop"]),
        auto_condition=str(res_auto["condition"]),
        auto_confidence=auto_conf,
        auto_margin=auto_margin,
        auto_is_ood=bool(res_auto["is_ood"]),
        crop_confidence=crop_conf,
        crop_margin=crop_margin,
        crop_is_ood=bool(res_crop["is_ood"]),
        exact_match=exact_match,
        ranking_key=ranking_key,
    )


def load_test_manifest(manifest_path: Path) -> Dict[int, List[Path]]:
    """Loads unseen test-split image paths grouped by class_id."""
    grouped: Dict[int, List[Path]] = defaultdict(list)
    with manifest_path.open("r", newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            if row.get("split") != "test":
                continue
            cid = int(row["class_id"])
            img_path = REPO_ROOT / row["image_path"]
            if img_path.exists():
                grouped[cid].append(img_path)
    for cid in grouped:
        grouped[cid].sort(key=lambda p: p.as_posix())
    return grouped


def select_candidates_for_class(
    crop: str,
    paths: List[Path],
) -> List[Path]:
    """Builds the ordered candidate list for a class (small files first for Okra/Eggplant, stride-sampled for Tomato)."""
    if crop == "Tomato":
        if len(paths) <= TOMATO_SAMPLE_CAP:
            return paths
        step = len(paths) / TOMATO_SAMPLE_CAP
        return [paths[int(i * step)] for i in range(TOMATO_SAMPLE_CAP)]

    # Eggplant and Okra: prioritize files <= 3.5 MB first so fast-uploading specimens are evaluated early
    small_first = sorted(paths, key=lambda p: (p.stat().st_size > MAX_FAST_UPLOAD_BYTES, p.as_posix()))
    return small_first


def check_crop_conflict(
    engine: FoliarDiagnosticEngine,
    img_path: Path,
    wrong_crop: str,
) -> Dict[str, Any]:
    """
    Computes the exact unmasked taxonomic conflict signals from diagnostic_engine.py
    when a user selects `wrong_crop` in the UI for `img_path`.
    """
    with Image.open(img_path) as im:
        img = im.convert("RGB")
    views = engine._prepare_views(img)
    batch = torch.stack(views).to(engine.device)
    with torch.no_grad():
        out = engine.model(batch)
        cosines = out[1] if isinstance(out, (tuple, list)) else out
    avg_cosine = cosines.mean(dim=0)
    scaled_logits = avg_cosine * engine.logit_scale
    unmasked_probs = F.softmax(scaled_logits, dim=-1)
    crop_scores = engine.aggregate_crop_probabilities(unmasked_probs)

    target_crop = engine.normalize_crop_name(wrong_crop)
    target_cids = engine.get_crop_classes(target_crop)
    target_mass = crop_scores.get(target_crop, 0.0)
    other_crops = [c for c in engine.known_crops if c.lower() != target_crop.lower()]
    best_other_crop = max(other_crops, key=lambda c: crop_scores.get(c, 0.0))
    mass_lead = crop_scores.get(best_other_crop, 0.0) - target_mass

    global_peak_cid = int(avg_cosine.argmax().item())
    global_best_crop = engine.class_crop_map.get(global_peak_cid, "")
    global_peak_cosine = float(avg_cosine[global_peak_cid].item())
    target_peak_cid = max(target_cids, key=lambda cid: float(avg_cosine[cid].item()))
    target_peak_cosine = float(avg_cosine[target_peak_cid].item())
    cosine_margin = global_peak_cosine - target_peak_cosine

    conflict_triggered = (
        mass_lead >= 0.20
        or (global_best_crop.lower() != target_crop.lower() and cosine_margin >= 0.05)
    )
    return {
        "wrong_crop": target_crop,
        "detected_crop": global_best_crop,
        "mass_lead": round(mass_lead, 4),
        "cosine_margin": round(cosine_margin, 4),
        "conflict_triggered": conflict_triggered,
    }


def collect_ood_candidates(
    engine: FoliarDiagnosticEngine,
) -> List[Dict[str, Any]]:
    """Scans non-foliar eggplant fruit directories for the lowest-cosine is_ood=True specimens."""
    scan_specs = [
        (FRESH_EGGPLANT_DIR, 50, "Fresh Eggplant Fruit"),
        (DEFECT_EGGPLANT_DIR, 30, "Defect Eggplant Fruit"),
    ]
    ood_hits: List[Dict[str, Any]] = []

    for directory, limit, label in scan_specs:
        if not directory.exists():
            continue
        files = sorted(
            [p for p in directory.iterdir() if p.is_file() and p.suffix.lower() in ALLOWED_EXTS],
            key=lambda p: p.name,
        )[:limit]
        for p in files:
            res = engine.diagnose(p, crop_context=None)
            if res["is_ood"]:
                peak_cos = float(res["confidence"])
                tier = (
                    "Tier 1 Hard OOD (< 0.25 - rejected locally)"
                    if peak_cos < engine.hard_ood_threshold
                    else "Tier 2 Borderline OOD ([0.25, 0.50) - rejected locally if no verifier, or escalated & confirmed OOD by Gemini)"
                )
                with Image.open(p) as im:
                    w, h = im.size
                ood_hits.append({
                    "source_path": p,
                    "source_label": label,
                    "peak_cosine": peak_cos,
                    "tier": tier,
                    "file_size_bytes": p.stat().st_size,
                    "width": w,
                    "height": h,
                })
        # If we already found Tier 1 Hard OOD specimens in Fresh Eggplant, no need to scan Defect Eggplant
        if any(hit["peak_cosine"] < engine.hard_ood_threshold for hit in ood_hits):
            break

    ood_hits.sort(key=lambda h: (h["peak_cosine"], h["file_size_bytes"], h["source_path"].name))
    return ood_hits


def curate_showcase() -> None:
    """Executes end-to-end showcase creation, verification, and guide generation."""
    if not ARTIFACT_PATH.exists():
        raise FileNotFoundError(f"Model artifact not found: {ARTIFACT_PATH}")
    if not ADVISORIES_PATH.exists():
        raise FileNotFoundError(f"Advisories file not found: {ADVISORIES_PATH}")
    if not MANIFEST_PATH.exists():
        raise FileNotFoundError(f"Manifest file not found: {MANIFEST_PATH}")

    with ADVISORIES_PATH.open("r", encoding="utf-8") as fh:
        advisories_data = json.load(fh)
    classes_meta: Dict[str, Dict[str, Any]] = advisories_data["classes"]

    print("[1/5] Loading FoliarDiagnosticEngine (verifier=None, production defaults)...")
    engine = FoliarDiagnosticEngine(
        artifact_path=str(ARTIFACT_PATH),
        advisories_path=str(ADVISORIES_PATH),
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        logit_scale=20.0,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        verifier=None,
    )
    print(f"      Device: {engine.device} | Classes: {len(classes_meta)}")

    # Clean/recreate output directory idempotently
    if SHOWCASE_DIR.exists():
        shutil.rmtree(SHOWCASE_DIR)
    SHOWCASE_DIR.mkdir(parents=True, exist_ok=True)

    test_by_class = load_test_manifest(MANIFEST_PATH)

    print("[2/5] Curating 3 unseen test-split images for each of the 24 classes...")
    curated_by_class: Dict[int, List[CuratedClassFile]] = defaultdict(list)
    cascade_test_candidates: List[EvaluatedCandidate] = []

    for cid_str in sorted(classes_meta.keys(), key=lambda x: int(x)):
        cid = int(cid_str)
        meta = classes_meta[cid_str]
        crop = meta["crop"].strip()
        condition = meta["condition"].strip()
        vernacular = meta.get("vernacular_name", "").strip()

        candidate_paths = select_candidates_for_class(crop, test_by_class.get(cid, []))
        passing: List[EvaluatedCandidate] = []
        top_fast_hits = 0

        for img_path in candidate_paths:
            ev = evaluate_specimen(engine, img_path, cid, crop, condition)
            if not ev.auto_is_ood and (ev.auto_confidence < 0.75 or ev.auto_margin < 0.15):
                cascade_test_candidates.append(ev)

            if ev.exact_match:
                passing.append(ev)
                if (
                    ev.file_size_bytes <= MAX_FAST_UPLOAD_BYTES
                    and ev.auto_confidence >= 0.85
                    and ev.crop_confidence >= 0.85
                    and ev.auto_margin >= 0.50
                ):
                    top_fast_hits += 1
                    if crop != "Tomato" and top_fast_hits >= EARLY_STOP_TOP_HITS:
                        break

        if len(passing) < TARGET_PER_CLASS:
            raise RuntimeError(
                f"Class {cid} ({crop} - {condition}) only had {len(passing)} passing test images "
                f"(needed {TARGET_PER_CLASS})."
            )

        passing.sort(key=lambda c: c.ranking_key, reverse=True)
        chosen = passing[:TARGET_PER_CLASS]

        crop_dir = CROP_DIR_MAP[crop]
        cond_slug = slugify(condition)
        class_dir_rel = f"{crop_dir}/{cid:02d}_{cond_slug}"
        class_dir = SHOWCASE_DIR / class_dir_rel
        class_dir.mkdir(parents=True, exist_ok=True)

        for idx, ev in enumerate(chosen, start=1):
            ext = ev.source_path.suffix.lower() or ".jpg"
            filename = f"{slugify(crop)}_{cond_slug}_{idx:02d}{ext}"
            dest_path = class_dir / filename
            shutil.copy2(ev.source_path, dest_path)

            curated_by_class[cid].append(
                CuratedClassFile(
                    class_id=cid,
                    crop=crop,
                    condition=condition,
                    vernacular_name=vernacular,
                    folder_rel=class_dir_rel,
                    filename=filename,
                    dest_path=dest_path,
                    source_rel=ev.source_path.relative_to(REPO_ROOT).as_posix(),
                    file_size_bytes=ev.file_size_bytes,
                    width=ev.width,
                    height=ev.height,
                    auto_confidence=ev.auto_confidence,
                    crop_confidence=ev.crop_confidence,
                    auto_margin=ev.auto_margin,
                )
            )

        print(
            f"      Class {cid:2d} [{crop:8s} | {condition:24s}]: "
            f"3 curated (top auto={chosen[0].auto_confidence:.4f}, size={format_size(chosen[0].file_size_bytes)})"
        )

    print("[3/5] Curating 04_Special_Demo_Scenarios...")
    special_root = SHOWCASE_DIR / "04_Special_Demo_Scenarios"

    # 3a. Real-World Field Internet images
    field_dir = special_root / "01_RealWorld_Field_Internet"
    field_dir.mkdir(parents=True, exist_ok=True)

    src_septoria_field = INTERNET_FIXTURES_DIR / "Tomato-septoria leaf spot-internet.jpg"
    dst_septoria_field = field_dir / "Tomato_Septoria_Leaf_Spot_Field_LocalEdge.jpg"
    shutil.copy2(src_septoria_field, dst_septoria_field)
    res_sep_field = engine.diagnose(dst_septoria_field, crop_context=None)

    src_bacterial_field = INTERNET_FIXTURES_DIR / "Tomato-bacterial-internet.jpg"
    dst_bacterial_field = field_dir / "Tomato_Bacterial_Spot_Field_HybridCascade.jpg"
    shutil.copy2(src_bacterial_field, dst_bacterial_field)
    res_bac_field = engine.diagnose(dst_bacterial_field, crop_context=None)

    # 3b. Guardrail OOD Non-Leaf specimens
    ood_dir = special_root / "02_Guardrail_OOD_NonLeaf"
    ood_dir.mkdir(parents=True, exist_ok=True)
    ood_hits = collect_ood_candidates(engine)
    if len(ood_hits) < 2:
        raise RuntimeError(f"Expected >= 2 OOD non-leaf candidates, found {len(ood_hits)}")
    curated_ood: List[Dict[str, Any]] = []
    for idx, hit in enumerate(ood_hits[:2], start=1):
        ext = hit["source_path"].suffix.lower() or ".jpg"
        dst_ood = ood_dir / f"{idx:02d}_OOD_NonLeaf_Eggplant_Fruit{ext}"
        shutil.copy2(hit["source_path"], dst_ood)
        curated_ood.append({
            **hit,
            "filename": dst_ood.name,
            "dest_path": dst_ood,
            "source_rel": hit["source_path"].relative_to(REPO_ROOT).as_posix(),
        })

    # 3c. Guardrail Crop Mismatch specimens
    mismatch_dir = special_root / "03_Guardrail_Crop_Mismatch"
    mismatch_dir.mkdir(parents=True, exist_ok=True)

    okra_healthy_src = curated_by_class[11][0]
    okra_mismatch_dst = mismatch_dir / f"01_Okra_Healthy__Select_Tomato_In_UI{okra_healthy_src.dest_path.suffix.lower()}"
    shutil.copy2(okra_healthy_src.dest_path, okra_mismatch_dst)
    okra_conflict = check_crop_conflict(engine, okra_mismatch_dst, "Tomato")

    eggplant_aphids_src = curated_by_class[0][0]
    eggplant_mismatch_dst = mismatch_dir / f"02_Eggplant_Aphids__Select_Okra_In_UI{eggplant_aphids_src.dest_path.suffix.lower()}"
    shutil.copy2(eggplant_aphids_src.dest_path, eggplant_mismatch_dst)
    eggplant_conflict = check_crop_conflict(engine, eggplant_mismatch_dst, "Okra")

    # 3d. Hybrid Cascade Trigger specimens
    cascade_dir = special_root / "04_Hybrid_Cascade_Trigger"
    cascade_dir.mkdir(parents=True, exist_ok=True)
    cascade_field_dst = cascade_dir / "01_Field_Tomato_Bacterial_Spot_Conf59_Triggers_Cascade.jpg"
    shutil.copy2(src_bacterial_field, cascade_field_dst)

    cascade_test_specimen_info: Optional[Dict[str, Any]] = None
    if cascade_test_candidates:
        # Prefer small file that is an exact class match (or at least valid non-OOD) with confidence near threshold
        cascade_test_candidates.sort(
            key=lambda c: (
                int(c.file_size_bytes <= MAX_FAST_UPLOAD_BYTES),
                int(c.exact_match),
                -abs(c.auto_confidence - 0.65),
            ),
            reverse=True,
        )
        best_casc = cascade_test_candidates[0]
        ext = best_casc.source_path.suffix.lower() or ".jpg"
        casc_name = f"02_TestSplit_{slugify(best_casc.crop)}_{slugify(best_casc.condition)}_Triggers_Cascade{ext}"
        casc_dst = cascade_dir / casc_name
        shutil.copy2(best_casc.source_path, casc_dst)
        cascade_test_specimen_info = {
            "filename": casc_name,
            "crop": best_casc.crop,
            "condition": best_casc.condition,
            "auto_crop": best_casc.auto_crop,
            "auto_condition": best_casc.auto_condition,
            "auto_confidence": best_casc.auto_confidence,
            "auto_margin": best_casc.auto_margin,
            "file_size_bytes": best_casc.file_size_bytes,
            "source_rel": best_casc.source_path.relative_to(REPO_ROOT).as_posix(),
        }

    print("[4/5] Curating 00_Quick_Demo_Flow (10-step guided presentation sequence)...")
    quick_dir = SHOWCASE_DIR / "00_Quick_Demo_Flow"
    quick_dir.mkdir(parents=True, exist_ok=True)

    quick_specs = [
        ("01_Okra_Healthy_Baseline", curated_by_class[11][0].dest_path),
        ("02_Eggplant_Aphids_Pest", curated_by_class[0][0].dest_path),
        ("03_Eggplant_Leaf_Wilt_MinorityClass", curated_by_class[4][0].dest_path),
        ("04_Okra_Leaf_Curly_Virus_Viral", curated_by_class[12][0].dest_path),
        ("05_Tomato_Bacterial_Spot_PairA", curated_by_class[14][0].dest_path),
        ("06_Tomato_Septoria_Leaf_Spot_PairB", curated_by_class[20][0].dest_path),
        ("07_RealWorld_Field_Tomato_Septoria_LocalEdge", dst_septoria_field),
        ("08_RealWorld_Field_Tomato_Bacterial_HybridCascade", dst_bacterial_field),
        ("09_Guardrail_CropMismatch_Okra_UploadAsTomato", okra_mismatch_dst),
        ("10_Guardrail_OOD_NonLeaf_EggplantFruit", curated_ood[0]["dest_path"]),
    ]

    quick_files: List[Path] = []
    for base_name, src_file in quick_specs:
        ext = src_file.suffix.lower() or ".jpg"
        dst_file = quick_dir / f"{base_name}{ext}"
        shutil.copy2(src_file, dst_file)
        quick_files.append(dst_file)

    print("[5/5] Writing presentation_showcase/SHOWCASE_GUIDE.md...")
    guide_text = build_showcase_guide(
        curated_by_class=curated_by_class,
        quick_files=quick_files,
        res_sep_field=res_sep_field,
        res_bac_field=res_bac_field,
        curated_ood=curated_ood,
        okra_conflict=okra_conflict,
        eggplant_conflict=eggplant_conflict,
        cascade_test_specimen_info=cascade_test_specimen_info,
    )
    guide_path = SHOWCASE_DIR / "SHOWCASE_GUIDE.md"
    guide_path.write_text(guide_text, encoding="utf-8")

    # Independent verification pass on every copied class image
    print("[Verify] Re-validating all 72 curated class images and quick-demo assets...")
    verified_count = 0
    for cid, files in sorted(curated_by_class.items()):
        for item in files:
            with Image.open(item.dest_path) as im:
                im.verify()
            r_auto = engine.diagnose(item.dest_path, crop_context=None)
            r_crop = engine.diagnose(item.dest_path, crop_context=item.crop)
            assert not r_auto["is_ood"] and not r_crop["is_ood"], f"OOD error on {item.dest_path}"
            assert r_auto["crop"] == item.crop and r_auto["condition"] == item.condition, (
                f"Auto mismatch on {item.dest_path}: got {r_auto['crop']} / {r_auto['condition']}"
            )
            assert r_crop["crop"] == item.crop and r_crop["condition"] == item.condition, (
                f"Crop mismatch on {item.dest_path}: got {r_crop['crop']} / {r_crop['condition']}"
            )
            verified_count += 1

    for qf in quick_files:
        with Image.open(qf) as im:
            im.verify()

    print(
        f"[Done] Curated and verified {verified_count} class images across {len(curated_by_class)} classes, "
        f"{len(quick_files)} quick-demo files, and special demo scenarios in {SHOWCASE_DIR}"
    )


def build_showcase_guide(
    curated_by_class: Dict[int, List[CuratedClassFile]],
    quick_files: List[Path],
    res_sep_field: Dict[str, Any],
    res_bac_field: Dict[str, Any],
    curated_ood: List[Dict[str, Any]],
    okra_conflict: Dict[str, Any],
    eggplant_conflict: Dict[str, Any],
    cascade_test_specimen_info: Optional[Dict[str, Any]],
) -> str:
    """Renders the presenter cheat sheet and verified 24-class inventory."""
    c_healthy_okra = curated_by_class[11][0]
    c_egg_aphids = curated_by_class[0][0]
    c_egg_wilt = curated_by_class[4][0]
    c_okra_curly = curated_by_class[12][0]
    c_tom_bac = curated_by_class[14][0]
    c_tom_sep = curated_by_class[20][0]

    lines: List[str] = [
        "# CropLens V2 — Presentation Showcase & Live Demo Guide",
        "",
        "All **24-class foliar specimens** in `01_Eggplant/`, `02_Okra/`, `03_Tomato/`, and steps `01–06` of `00_Quick_Demo_Flow/` are sourced **strictly from the held-out `test` split** in `manifest.csv` (zero train/validation leakage) and verified live against `croplens_dinov3_vitb16_512.pt`.",
        "",
        "---",
        "",
        "## 1. Pre-Presentation Readiness Checklist",
        "",
        "1. Launch the local GPU inference backend + Cloudflare Tunnel via [`start-inference.bat`](../start-inference.bat).",
        "2. Verify FastAPI health (`GET http://127.0.0.1:8000/api/health` or your proxied `/api/health`) returns:",
        "   - `\"status\": \"ok\"`",
        "   - `\"model_ready\": true`",
        "   - `\"device\": \"cuda\"` (NVIDIA RTX 3070)",
        "   - `\"classes_loaded\": 24`",
        "   - `\"verifier_ready\": true` (**required** before demoing Hybrid Cloud Cascade in step `08`, Crop Mismatch Rejection in step `09`, or live Gemini Specimen Advisories — confirm `GEMINI_API_KEY` is set in root `.env`).",
        "3. Open the CropLens V2 Redwood Botanical Web UI (`http://localhost:3000` or your deployed Vercel URL).",
        "4. Keep the **`00_Quick_Demo_Flow/`** folder open in your file picker for the main 3-minute walkthrough, and use `01_Eggplant/`, `02_Okra/`, `03_Tomato/` during panelist Q&A if anyone asks to test a specific disease.",
        "",
        "---",
        "",
        "## 2. Recommended 3-Minute Live Demo Script (`00_Quick_Demo_Flow/`)",
        "",
        "| Step | Filename in `00_Quick_Demo_Flow/` | UI Crop Setting | Verified Local Confidence | Expected Outcome | Panelist Talking Point |",
        "| :---: | :--- | :--- | :---: | :--- | :--- |",
        f"| **01** | `{quick_files[0].name}` | **Auto-Detect** | **{c_healthy_okra.auto_confidence:.2%}** | `Okra` — `Healthy` (`local_resolved`) | Healthy baseline from unseen test split; `<25 ms` local RTX 3070 edge inference, `$0` cloud cost. |",
        f"| **02** | `{quick_files[1].name}` | **Auto-Detect** | **{c_egg_aphids.auto_confidence:.2%}** | `Eggplant` — `Aphids` (`local_resolved`) | Pest detection + bilingual English/Tagalog (*Aphids sa Talong*) FPA-grounded IPM remediation. |",
        f"| **03** | `{quick_files[2].name}` | **Auto-Detect** | **{c_egg_wilt.auto_confidence:.2%}** | `Eggplant` — `Leaf Wilt` (`local_resolved`) | **Minority-5 class** (only 69 training / 8 test samples) — proves logit-adjusted ArcFace recall. |",
        f"| **04** | `{quick_files[3].name}` | **Auto-Detect** | **{c_okra_curly.auto_confidence:.2%}** | `Okra` — `Leaf Curly Virus` (`local_resolved`) | Viral vector warning (whiteflies) with organic & DA-registered preventive guidance. |",
        f"| **05** | `{quick_files[4].name}` | **Auto-Detect** (or `Tomato`) | **{c_tom_bac.auto_confidence:.2%}** | `Tomato` — `Bacterial Spot` (`local_resolved`) | **Lesion pair A**: angular water-soaked bacterial lesions (`Xanthomonas`). |",
        f"| **06** | `{quick_files[5].name}` | **Auto-Detect** (or `Tomato`) | **{c_tom_sep.auto_confidence:.2%}** | `Tomato` — `Septoria Leaf Spot` (`local_resolved`) | **Lesion pair B**: circular fungal spots with dark pycnidia centers — disambiguated locally at high confidence. |",
        f"| **07** | `{quick_files[6].name}` | **Auto-Detect** | **{float(res_sep_field['confidence']):.2%}** | `Tomato` — `Septoria Leaf Spot` (`local_resolved`) | **Real-world internet field photo** (cluttered natural background) resolved accurately on local edge without cloud! |",
        f"| **08** | `{quick_files[7].name}` | **Auto-Detect** (or `Tomato`) | **{float(res_bac_field['confidence']):.2%}** *(edge `< 75%`)* | Escalates to **Gemini Cloud Cascade** (`cloud_verified`) | Edge confidence is `{float(res_bac_field['confidence']):.2%}` (`< 0.75` threshold) & predicts Septoria on a Bacterial Spot field photo → **triggers Hybrid Cascade** (requires `verifier_ready: true`). |",
        f"| **09** | `{quick_files[8].name}` | **Select `Tomato`** *(intentionally wrong!)* | Mass lead `{okra_conflict['mass_lead']:.2f}` | **Crop Mismatch Rejection** (`crop_mismatch: true`, detected `Okra`) | Demonstrates ADR-0020/0027 cross-crop safety check: prevents silent wrong-crop advisory when farmer selects wrong crop (requires `verifier_ready: true`). |",
        f"| **10** | `{quick_files[9].name}` | **Auto-Detect** | Peak cosine `{curated_ood[0]['peak_cosine']:.4f}` | **OOD Non-Leaf Rejection** (`is_ood: true`) | Eggplant **fruit** (non-foliar) falls below `0.50` cosine guardrail → rejects non-leaf uploads safely. |",
        "",
        "---",
        "",
        "## 3. Full 24-Class Verified Inventory (Unseen `test` Split — 3 Images per Class)",
        "",
        "Every file below passed both **Auto-Detect** and **Crop-Selected** inference with `is_ood == False` and `crop_mismatch == False`.",
        "",
        "| ID | Crop | Condition | Vernacular Name | Folder | File 01 (Auto / Crop Conf, Size) | File 02 (Auto / Crop Conf, Size) | File 03 (Auto / Crop Conf, Size) |",
        "|:--:|------|-----------|-----------------|--------|----------------------------------|----------------------------------|----------------------------------|",
    ]

    for cid in sorted(curated_by_class.keys()):
        items = curated_by_class[cid]
        first = items[0]
        file_cells = [
            f"`{it.filename}` ({it.auto_confidence:.2%}/{it.crop_confidence:.2%}, {format_size(it.file_size_bytes)})"
            for it in items
        ]
        lines.append(
            f"| {cid:02d} | {first.crop} | {first.condition} | {first.vernacular_name} | `{first.folder_rel}/` | "
            + " | ".join(file_cells)
            + " |"
        )

    lines.extend([
        "",
        "---",
        "",
        "## 4. Special Scenarios (`04_Special_Demo_Scenarios/`) & Caution Notes",
        "",
        "### A. Real-World Field Internet Photos (`01_RealWorld_Field_Internet/`)",
        f"- **`Tomato_Septoria_Leaf_Spot_Field_LocalEdge.jpg`**: Verified local-edge prediction `Tomato / Septoria Leaf Spot` at **{float(res_sep_field['confidence']):.2%}** (`is_ood: false`, `local_resolved`). Safe for Auto-Detect or Tomato mode.",
        f"- **`Tomato_Bacterial_Spot_Field_HybridCascade.jpg`**: Local edge alone predicts `{res_bac_field['crop']} / {res_bac_field['condition']}` at **{float(res_bac_field['confidence']):.2%}** (`< 0.75` cascade threshold). Use **strictly** to demonstrate **Hybrid Cloud Cascade escalation** when `verifier_ready: true`.",
        "",
        "### B. Excluded Fixture Warning",
        "- **`tests/fixtures/internet_images/eggplant Phytophthora Blight.jpeg` was intentionally EXCLUDED**: live check showed local edge misclassifies it in Auto mode as `Tomato / Late Blight` (`99.87%`) and in Eggplant mode as `Eggplant / Leaf Wilt` (`61.35%`). Do **not** use this file during live presentation.",
        "",
        "### C. OOD Non-Leaf Guardrail (`02_Guardrail_OOD_NonLeaf/`)",
    ])

    for ood_item in curated_ood:
        lines.append(
            f"- **`{ood_item['filename']}`** (from `{ood_item['source_rel']}`, {format_size(ood_item['file_size_bytes'])}, `{ood_item['width']}x{ood_item['height']}`): "
            f"Peak cosine = **`{ood_item['peak_cosine']:.4f}`** -> {ood_item['tier']}."
        )

    lines.extend([
        "",
        "### D. Crop Mismatch Rejection (`03_Guardrail_Crop_Mismatch/`)",
        "- **Requirement**: Crop Mismatch Rejection (`crop_mismatch: true`) requires `verifier_ready: true` (`GEMINI_API_KEY` active on FastAPI); when `verifier` is `None`, the engine resolves locally inside the user-selected crop mask.",
        f"- **`01_Okra_Healthy__Select_Tomato_In_UI{okra_conflict and curated_by_class[11][0].dest_path.suffix.lower()}`**: Upload with crop selector set to **`Tomato`**. Local unmasked check detects `{okra_conflict['detected_crop']}` (mass lead `{okra_conflict['mass_lead']:.4f}`, cosine margin `{okra_conflict['cosine_margin']:.4f}`, `local_crop_conflict={okra_conflict['conflict_triggered']}`).",
        f"- **`02_Eggplant_Aphids__Select_Okra_In_UI{curated_by_class[0][0].dest_path.suffix.lower()}`**: Upload with crop selector set to **`Okra`**. Local unmasked check detects `{eggplant_conflict['detected_crop']}` (mass lead `{eggplant_conflict['mass_lead']:.4f}`, cosine margin `{eggplant_conflict['cosine_margin']:.4f}`, `local_crop_conflict={eggplant_conflict['conflict_triggered']}`).",
        "",
        "### E. Hybrid Cascade Trigger (`04_Hybrid_Cascade_Trigger/`)",
        f"- **`01_Field_Tomato_Bacterial_Spot_Conf59_Triggers_Cascade.jpg`**: Field photo scoring `{float(res_bac_field['confidence']):.2%}` (`< 0.75` cascade threshold).",
    ])

    if cascade_test_specimen_info is not None:
        lines.append(
            f"- **`{cascade_test_specimen_info['filename']}`** (from `{cascade_test_specimen_info['source_rel']}`, {format_size(cascade_test_specimen_info['file_size_bytes'])}): "
            f"True label `{cascade_test_specimen_info['crop']} / {cascade_test_specimen_info['condition']}`, local edge outputs `{cascade_test_specimen_info['auto_crop']} / {cascade_test_specimen_info['auto_condition']}` at "
            f"`{cascade_test_specimen_info['auto_confidence']:.2%}` (margin `{cascade_test_specimen_info['auto_margin']:.4f}`) -> triggers cloud escalation."
        )
    else:
        lines.append("- Note: All sampled unseen `test`-split specimens resolved above the `0.75` confidence and `0.15` margin gates locally, so `01_Field_Tomato_Bacterial_Spot_Conf59_Triggers_Cascade.jpg` is the primary cascade trigger demo.")

    lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    curate_showcase()
