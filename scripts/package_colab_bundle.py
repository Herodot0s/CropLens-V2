"""
scripts/package_colab_bundle.py - Package Manifest-Referenced Assets for Google Colab
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0016, ADR-0029
"""

import io
import csv
import time
import tarfile
import argparse
from pathlib import Path
from typing import Optional, Dict, Any, List, Tuple
from PIL import Image


CORE_CODE_FILES = [
    "train.py",
    "dataset.py",
    "evaluate.py",
    "export.py",
    "prepare_manifest.py",
    "models/__init__.py",
    "models/dinov3.py",
    "models/classifier.py",
]


def _add_bytes_to_tar(tar: tarfile.TarFile, arcname: str, payload: bytes) -> None:
    info = tarfile.TarInfo(name=arcname)
    info.size = len(payload)
    info.mtime = int(time.time())
    tar.addfile(info, io.BytesIO(payload))


def _resize_image_bytes(
    image_path: Path,
    max_short_edge: int,
    jpeg_quality: int = 95,
) -> Tuple[Optional[bytes], bool]:
    """
    Returns (resized_jpeg_bytes, was_resized).
    If min(width, height) <= max_short_edge, returns (None, False) so the original
    file can be archived verbatim without re-encoding.
    """
    with Image.open(image_path) as img:
        w, h = img.size
        short_edge = min(w, h)
        if short_edge <= max_short_edge:
            return None, False

        scale = max_short_edge / float(short_edge)
        new_w = max(1, int(round(w * scale)))
        new_h = max(1, int(round(h * scale)))
        rgb = img.convert("RGB").resize((new_w, new_h), Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        rgb.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
        return buf.getvalue(), True


def package_colab_bundle(
    manifest_path: str = "manifest.csv",
    output_path: str = "croplens_colab_bundle.tar",
    base_dir: str = ".",
    backbone_path: str = "dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth",
    include_backbone: bool = True,
    max_train_short_edge: int = 800,
    max_eval_short_edge: int = 512,
    jpeg_quality: int = 95,
    limit_per_class: Optional[int] = None,
    dry_run: bool = False,
) -> Dict[str, Any]:
    root = Path(base_dir)
    manifest_file = Path(manifest_path)
    if not manifest_file.is_absolute():
        manifest_file = root / manifest_file

    if not manifest_file.exists():
        raise FileNotFoundError(f"Manifest not found: {manifest_file}")

    with open(manifest_file, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or ["image_path", "crop", "condition", "class_id", "split"]
        all_rows = list(reader)

    if limit_per_class is not None and limit_per_class > 0:
        selected_rows: List[Dict[str, str]] = []
        counts: Dict[Tuple[str, str], int] = {}
        for row in all_rows:
            key = (row["split"], row["class_id"])
            c = counts.get(key, 0)
            if c < limit_per_class:
                selected_rows.append(row)
                counts[key] = c + 1
    else:
        selected_rows = all_rows

    missing_files: List[str] = []
    seen_paths = set()
    unique_items: List[Tuple[Path, str, str]] = []
    for row in selected_rows:
        rel_path = row["image_path"].replace("\\", "/")
        if rel_path in seen_paths:
            continue
        seen_paths.add(rel_path)
        src_path = root / rel_path
        if not src_path.exists():
            missing_files.append(rel_path)
            continue
        unique_items.append((src_path, rel_path, row["split"]))

    if missing_files:
        preview = ", ".join(missing_files[:5])
        raise FileNotFoundError(f"{len(missing_files)} manifest images missing (first few: {preview})")

    resized_count = 0
    verbatim_count = 0
    raw_bytes = 0
    packaged_bytes = 0

    if dry_run:
        for src_path, rel_path, split in unique_items:
            raw_bytes += src_path.stat().st_size
            edge_cap = max_train_short_edge if split == "train" else max_eval_short_edge
            with Image.open(src_path) as img:
                w, h = img.size
                if min(w, h) > edge_cap:
                    resized_count += 1
                else:
                    verbatim_count += 1
        return {
            "dry_run": True,
            "total_images": len(unique_items),
            "resized_count": resized_count,
            "verbatim_count": verbatim_count,
            "raw_source_gb": round(raw_bytes / (1024 ** 3), 3),
        }

    out_tar = Path(output_path)
    if not out_tar.is_absolute():
        out_tar = root / out_tar
    out_tar.parent.mkdir(parents=True, exist_ok=True)

    start_time = time.perf_counter()
    with tarfile.open(out_tar, "w") as tar:
        # 1. Write manifest.csv (filtered if limit_per_class is active)
        if limit_per_class is not None and limit_per_class > 0:
            buf = io.StringIO()
            writer = csv.DictWriter(buf, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(selected_rows)
            _add_bytes_to_tar(tar, "manifest.csv", buf.getvalue().encode("utf-8"))
        else:
            tar.add(manifest_file, arcname="manifest.csv")

        # 2. Core code files & local baseline report for side-by-side comparison
        for rel_code in CORE_CODE_FILES:
            code_path = root / rel_code
            if code_path.exists():
                tar.add(code_path, arcname=rel_code)

        # Include scripts/compare_gpu_runs.py if present so Colab can generate comparison inline
        compare_script = root / "scripts/compare_gpu_runs.py"
        if compare_script.exists():
            tar.add(compare_script, arcname="scripts/compare_gpu_runs.py")

        local_metrics = root / "reports/metrics.json"
        if local_metrics.exists():
            tar.add(local_metrics, arcname="reports/metrics.json")
            tar.add(local_metrics, arcname="reports/metrics_local_rtx3070.json")

        # 3. Pretrained backbone weights
        if include_backbone:
            bb_path = Path(backbone_path)
            if not bb_path.is_absolute():
                bb_path = root / bb_path
            if bb_path.exists():
                print(f"Adding pretrained backbone ({bb_path.stat().st_size / (1024 ** 2):.1f} MB): {bb_path.name}")
                tar.add(bb_path, arcname=bb_path.name)
            else:
                print(f"Warning: Backbone checkpoint not found at {bb_path}; skipping.")

        # 4. Clean manifest-referenced images
        total_imgs = len(unique_items)
        for idx, (src_path, rel_path, split) in enumerate(unique_items, start=1):
            raw_bytes += src_path.stat().st_size
            edge_cap = max_train_short_edge if split == "train" else max_eval_short_edge
            resized_bytes, was_resized = _resize_image_bytes(
                src_path, max_short_edge=edge_cap, jpeg_quality=jpeg_quality
            )
            if was_resized and resized_bytes is not None:
                _add_bytes_to_tar(tar, rel_path, resized_bytes)
                resized_count += 1
                packaged_bytes += len(resized_bytes)
            else:
                tar.add(src_path, arcname=rel_path)
                verbatim_count += 1
                packaged_bytes += src_path.stat().st_size

            if idx % 1000 == 0 or idx == total_imgs:
                print(
                    f"Packaged [{idx}/{total_imgs}] | Resized: {resized_count} | "
                    f"Verbatim: {verbatim_count} | Images size: {packaged_bytes / (1024 ** 2):.1f} MB"
                )

    elapsed_s = round(time.perf_counter() - start_time, 2)
    bundle_size_mb = round(out_tar.stat().st_size / (1024 ** 2), 2)
    print(f"Bundle created: {out_tar} ({bundle_size_mb:.1f} MB) in {elapsed_s:.1f}s")

    return {
        "dry_run": False,
        "output_path": str(out_tar),
        "total_images": len(unique_items),
        "resized_count": resized_count,
        "verbatim_count": verbatim_count,
        "raw_source_mb": round(raw_bytes / (1024 ** 2), 2),
        "packaged_images_mb": round(packaged_bytes / (1024 ** 2), 2),
        "bundle_size_mb": bundle_size_mb,
        "elapsed_s": elapsed_s,
    }


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Package CropLens V2 Colab bundle (.tar)")
    parser.add_argument("--manifest", type=str, default="manifest.csv")
    parser.add_argument("--output", type=str, default="croplens_colab_bundle.tar")
    parser.add_argument("--base-dir", type=str, default=".")
    parser.add_argument("--backbone", type=str, default="dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth")
    parser.add_argument("--no-backbone", action="store_true", default=False)
    parser.add_argument("--max-train-short-edge", type=int, default=800)
    parser.add_argument("--max-eval-short-edge", type=int, default=512)
    parser.add_argument("--jpeg-quality", type=int, default=95)
    parser.add_argument("--limit-per-class", type=int, default=None)
    parser.add_argument("--dry-run", action="store_true", default=False)
    return parser


def main() -> None:
    parser = build_arg_parser()
    args = parser.parse_args()
    summary = package_colab_bundle(
        manifest_path=args.manifest,
        output_path=args.output,
        base_dir=args.base_dir,
        backbone_path=args.backbone,
        include_backbone=not args.no_backbone,
        max_train_short_edge=args.max_train_short_edge,
        max_eval_short_edge=args.max_eval_short_edge,
        jpeg_quality=args.jpeg_quality,
        limit_per_class=args.limit_per_class,
        dry_run=args.dry_run,
    )
    if args.dry_run:
        print(summary)


if __name__ == "__main__":
    main()
