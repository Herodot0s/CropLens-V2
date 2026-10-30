"""
prepare_manifest.py - Ground Truth Manifest & Leak-Free Dataset Partitioning
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0001, ADR-0002, ADR-0016
"""

import os
import csv
import random
from pathlib import Path
from typing import List, Dict, Any, Tuple

CLASS_TAXONOMY: List[Dict[str, Any]] = [
    {"class_id": 0, "crop": "Eggplant", "condition": "Aphids"},
    {"class_id": 1, "crop": "Eggplant", "condition": "Cercospora Leaf Spot"},
    {"class_id": 2, "crop": "Eggplant", "condition": "Flea Beetles"},
    {"class_id": 3, "crop": "Eggplant", "condition": "Fresh Eggplant Leaf"},
    {"class_id": 4, "crop": "Eggplant", "condition": "Leaf Wilt"},
    {"class_id": 5, "crop": "Eggplant", "condition": "Phytophthora Blight"},
    {"class_id": 6, "crop": "Eggplant", "condition": "Powdery Mildew"},
    {"class_id": 7, "crop": "Eggplant", "condition": "Tobacco Mosaic Virus"},
    {"class_id": 8, "crop": "Okra", "condition": "Alternaria Leaf Spot"},
    {"class_id": 9, "crop": "Okra", "condition": "Cercospora Leaf Spot"},
    {"class_id": 10, "crop": "Okra", "condition": "Downy Mildew"},
    {"class_id": 11, "crop": "Okra", "condition": "Healthy"},
    {"class_id": 12, "crop": "Okra", "condition": "Leaf Curly Virus"},
    {"class_id": 13, "crop": "Okra", "condition": "Phyllosticta Leaf Spot"},
    {"class_id": 14, "crop": "Tomato", "condition": "Bacterial Spot"},
    {"class_id": 15, "crop": "Tomato", "condition": "Early Blight"},
    {"class_id": 16, "crop": "Tomato", "condition": "Healthy"},
    {"class_id": 17, "crop": "Tomato", "condition": "Late Blight"},
    {"class_id": 18, "crop": "Tomato", "condition": "Leaf Mold"},
    {"class_id": 19, "crop": "Tomato", "condition": "Mosaic Virus"},
    {"class_id": 20, "crop": "Tomato", "condition": "Septoria Leaf Spot"},
    {"class_id": 21, "crop": "Tomato", "condition": "Spider Mites"},
    {"class_id": 22, "crop": "Tomato", "condition": "Target Spot"},
    {"class_id": 23, "crop": "Tomato", "condition": "Yellow Leaf Curl Virus"},
]

TAXONOMY_MAP: Dict[Tuple[str, str], int] = {
    (item["crop"], item["condition"]): item["class_id"]
    for item in CLASS_TAXONOMY
}

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def normalize_okra_folder(folder_name: str) -> str:
    fn = folder_name.lower().strip()
    if "alternaria" in fn:
        return "Alternaria Leaf Spot"
    elif "cercospora" in fn:
        return "Cercospora Leaf Spot"
    elif "downy" in fn:
        return "Downy Mildew"
    elif "healthy" in fn:
        return "Healthy"
    elif "curly" in fn:
        return "Leaf Curly Virus"
    elif "phyllosticta" in fn:
        return "Phyllosticta Leaf Spot"
    raise ValueError(f"Unknown Okra folder: {folder_name}")


def normalize_tomato_folder(folder_name: str) -> str:
    fn = folder_name.lower().strip()
    if "bacterial_spot" in fn:
        return "Bacterial Spot"
    elif "early_blight" in fn:
        return "Early Blight"
    elif "healthy" in fn:
        return "Healthy"
    elif "late_blight" in fn:
        return "Late Blight"
    elif "leaf_mold" in fn:
        return "Leaf Mold"
    elif "mosaic_virus" in fn:
        return "Mosaic Virus"
    elif "septoria_leaf_spot" in fn:
        return "Septoria Leaf Spot"
    elif "spider_mites" in fn:
        return "Spider Mites"
    elif "target_spot" in fn:
        return "Target Spot"
    elif "yellow_leaf_curl_virus" in fn:
        return "Yellow Leaf Curl Virus"
    raise ValueError(f"Unknown Tomato folder: {folder_name}")


def collect_raw_dataset_records(datasets_dir: Path) -> List[Dict[str, Any]]:
    records = []

    # 1. Eggplant: strictly original unaugmented foliar data, excluding fruit defects
    eggplant_orig = datasets_dir / "Eggplant Dataset" / "Original Dataset"
    if eggplant_orig.exists():
        for sub in eggplant_orig.iterdir():
            if not sub.is_dir():
                continue
            folder_name = sub.name.strip()
            # ADR-0001: strictly exclude fruit organs
            if folder_name in ("Defect Eggplant", "Fresh Eggplant"):
                continue

            crop = "Eggplant"
            condition = folder_name  # Aphids, Cercospora Leaf Spot, Flea Beetles, Fresh Eggplant Leaf, Leaf Wilt, Phytophthora Blight, Powdery Mildew, Tobacco Mosaic Virus
            if (crop, condition) not in TAXONOMY_MAP:
                continue

            class_id = TAXONOMY_MAP[(crop, condition)]
            for img_path in sub.iterdir():
                if img_path.is_file() and img_path.suffix.lower() in IMAGE_EXTENSIONS:
                    records.append({
                        "image_path": str(img_path.as_posix()),
                        "crop": crop,
                        "condition": condition,
                        "class_id": class_id,
                    })

    # 2. Okra: pool all splits from unaugmented data
    okra_dir = datasets_dir / "Okra Dataset"
    if okra_dir.exists():
        for split_folder in ("Training", "Validation", "Testing"):
            split_path = okra_dir / split_folder
            if not split_path.exists():
                continue
            for sub in split_path.iterdir():
                if not sub.is_dir():
                    continue
                crop = "Okra"
                condition = normalize_okra_folder(sub.name)
                class_id = TAXONOMY_MAP[(crop, condition)]
                for img_path in sub.iterdir():
                    if img_path.is_file() and img_path.suffix.lower() in IMAGE_EXTENSIONS:
                        records.append({
                            "image_path": str(img_path.as_posix()),
                            "crop": crop,
                            "condition": condition,
                            "class_id": class_id,
                        })

    # 3. Tomato: pool all unaugmented splits
    tomato_dir = datasets_dir / "Tamato Dataset"
    if tomato_dir.exists():
        for split_folder in ("train", "val", "test"):
            split_path = tomato_dir / split_folder
            if not split_path.exists():
                continue
            for sub in split_path.iterdir():
                if not sub.is_dir():
                    continue
                crop = "Tomato"
                condition = normalize_tomato_folder(sub.name)
                class_id = TAXONOMY_MAP[(crop, condition)]
                for img_path in sub.iterdir():
                    if img_path.is_file() and img_path.suffix.lower() in IMAGE_EXTENSIONS:
                        records.append({
                            "image_path": str(img_path.as_posix()),
                            "crop": crop,
                            "condition": condition,
                            "class_id": class_id,
                        })

    return records


def build_stratified_manifest(records: List[Dict[str, Any]], seed: int = 42) -> List[Dict[str, Any]]:
    """
    Builds stratified 80% train / 10% val / 10% test split per class.
    Guarantees zero overlap across partitions (ADR-0002, ADR-0016).
    """
    by_class: Dict[int, List[Dict[str, Any]]] = {}
    for r in records:
        by_class.setdefault(r["class_id"], []).append(r)

    manifest: List[Dict[str, Any]] = []
    rng = random.Random(seed)

    for cid in sorted(by_class.keys()):
        class_records = list(by_class[cid])
        # Sort first for deterministic reproducibility before shuffle
        class_records.sort(key=lambda x: x["image_path"])
        rng.shuffle(class_records)

        n = len(class_records)
        n_test = max(1, int(round(n * 0.10)))
        n_val = max(1, int(round(n * 0.10)))
        n_train = n - n_val - n_test

        train_set = class_records[:n_train]
        val_set = class_records[n_train:n_train + n_val]
        test_set = class_records[n_train + n_val:]

        for r in train_set:
            manifest.append({**r, "split": "train"})
        for r in val_set:
            manifest.append({**r, "split": "val"})
        for r in test_set:
            manifest.append({**r, "split": "test"})

    return manifest


def save_manifest(manifest: List[Dict[str, Any]], output_csv: Path = Path("manifest.csv")) -> None:
    fieldnames = ["image_path", "crop", "condition", "class_id", "split"]
    with open(output_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in manifest:
            writer.writerow(row)


def validate_manifest(manifest_csv: Path = Path("manifest.csv")) -> Dict[str, Any]:
    if not manifest_csv.exists():
        raise FileNotFoundError(f"Manifest file not found: {manifest_csv}")

    rows = []
    with open(manifest_csv, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            rows.append({
                "image_path": r["image_path"],
                "crop": r["crop"],
                "condition": r["condition"],
                "class_id": int(r["class_id"]),
                "split": r["split"],
            })

    total = len(rows)
    assert total > 0, "Manifest is empty"

    # 1. Check all 24 classes present
    cids = {r["class_id"] for r in rows}
    assert cids == set(range(24)), f"Missing class IDs: {set(range(24)) - cids}"

    # 2. Check splits and zero leakage
    train_paths = {r["image_path"] for r in rows if r["split"] == "train"}
    val_paths = {r["image_path"] for r in rows if r["split"] == "val"}
    test_paths = {r["image_path"] for r in rows if r["split"] == "test"}

    assert len(train_paths & val_paths) == 0, "Leakage detected between train and val"
    assert len(train_paths & test_paths) == 0, "Leakage detected between train and test"
    assert len(val_paths & test_paths) == 0, "Leakage detected between val and test"

    # 3. Check every class exists in all 3 splits
    summary_by_class = {}
    for cid in range(24):
        c_train = [r for r in rows if r["class_id"] == cid and r["split"] == "train"]
        c_val = [r for r in rows if r["class_id"] == cid and r["split"] == "val"]
        c_test = [r for r in rows if r["class_id"] == cid and r["split"] == "test"]
        assert len(c_train) > 0, f"Class {cid} has 0 train images"
        assert len(c_val) > 0, f"Class {cid} has 0 val images"
        assert len(c_test) > 0, f"Class {cid} has 0 test images"
        summary_by_class[cid] = {
            "train": len(c_train),
            "val": len(c_val),
            "test": len(c_test),
            "total": len(c_train) + len(c_val) + len(c_test)
        }

    return {
        "total_images": total,
        "train_count": len(train_paths),
        "val_count": len(val_paths),
        "test_count": len(test_paths),
        "classes_count": len(cids),
        "per_class": summary_by_class,
    }


def main():
    datasets_dir = Path("Datasets")
    print("Collecting raw unaugmented dataset records...")
    records = collect_raw_dataset_records(datasets_dir)
    print(f"Total raw foliar image records collected: {len(records)}")

    print("Building stratified 80/10/10 leak-free manifest...")
    manifest = build_stratified_manifest(records, seed=42)

    output_csv = Path("manifest.csv")
    print(f"Saving manifest to {output_csv}...")
    save_manifest(manifest, output_csv)

    print("Validating manifest integrity...")
    stats = validate_manifest(output_csv)
    print(f"Manifest verified: {stats['total_images']} images across {stats['classes_count']} classes.")
    print(f"Train: {stats['train_count']} ({stats['train_count']/stats['total_images']:.1%}) | "
          f"Val: {stats['val_count']} ({stats['val_count']/stats['total_images']:.1%}) | "
          f"Test: {stats['test_count']} ({stats['test_count']/stats['total_images']:.1%})")


if __name__ == "__main__":
    main()
