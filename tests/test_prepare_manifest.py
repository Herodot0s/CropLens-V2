import os
import csv
from pathlib import Path
import pytest

from prepare_manifest import (
    CLASS_TAXONOMY,
    collect_raw_dataset_records,
    build_stratified_manifest,
    validate_manifest,
)


def test_taxonomy_has_24_classes():
    assert len(CLASS_TAXONOMY) == 24
    class_ids = [entry["class_id"] for entry in CLASS_TAXONOMY]
    assert sorted(class_ids) == list(range(24))

    crops = {entry["crop"] for entry in CLASS_TAXONOMY}
    assert crops == {"Eggplant", "Okra", "Tomato"}

    eggplant_classes = [e for e in CLASS_TAXONOMY if e["crop"] == "Eggplant"]
    okra_classes = [e for e in CLASS_TAXONOMY if e["crop"] == "Okra"]
    tomato_classes = [e for e in CLASS_TAXONOMY if e["crop"] == "Tomato"]

    assert len(eggplant_classes) == 8
    assert len(okra_classes) == 6
    assert len(tomato_classes) == 10


def test_collect_records_ignores_augmented_and_fruit_defects():
    datasets_dir = Path("Datasets")
    if not datasets_dir.exists():
        pytest.skip("Datasets directory not found")

    records = collect_raw_dataset_records(datasets_dir)
    assert len(records) > 0

    # Ensure no augmented dataset paths
    for r in records:
        assert "Augmented Dataset" not in r["image_path"], f"Augmented dataset found: {r['image_path']}"
        assert "Defect Eggplant" not in r["image_path"], f"Fruit defect found: {r['image_path']}"
        assert "Fresh Eggplant/" not in r["image_path"] and "Fresh Eggplant\\" not in r["image_path"] or "Fresh Eggplant Leaf" in r["image_path"], f"Fruit organ found: {r['image_path']}"

    # Ensure all 24 classes are collected
    present_class_ids = {r["class_id"] for r in records}
    assert present_class_ids == set(range(24))


def test_stratified_split_and_zero_leakage():
    datasets_dir = Path("Datasets")
    if not datasets_dir.exists():
        pytest.skip("Datasets directory not found")

    records = collect_raw_dataset_records(datasets_dir)
    manifest = build_stratified_manifest(records, seed=42)

    # Check columns
    for row in manifest:
        assert "image_path" in row
        assert "crop" in row
        assert "condition" in row
        assert "class_id" in row
        assert "split" in row
        assert row["split"] in ("train", "val", "test")

    # Check zero leakage across splits
    train_paths = {row["image_path"] for row in manifest if row["split"] == "train"}
    val_paths = {row["image_path"] for row in manifest if row["split"] == "val"}
    test_paths = {row["image_path"] for row in manifest if row["split"] == "test"}

    assert len(train_paths.intersection(val_paths)) == 0
    assert len(train_paths.intersection(test_paths)) == 0
    assert len(val_paths.intersection(test_paths)) == 0

    # Validate split ratios approximately 80/10/10
    total = len(manifest)
    train_ratio = len(train_paths) / total
    val_ratio = len(val_paths) / total
    test_ratio = len(test_paths) / total

    assert 0.78 <= train_ratio <= 0.82
    assert 0.08 <= val_ratio <= 0.12
    assert 0.08 <= test_ratio <= 0.12

    # Validate every class exists in all 3 splits
    for cid in range(24):
        c_train = [r for r in manifest if r["class_id"] == cid and r["split"] == "train"]
        c_val = [r for r in manifest if r["class_id"] == cid and r["split"] == "val"]
        c_test = [r for r in manifest if r["class_id"] == cid and r["split"] == "test"]
        assert len(c_train) > 0, f"Class {cid} has empty train split"
        assert len(c_val) > 0, f"Class {cid} has empty val split"
        assert len(c_test) > 0, f"Class {cid} has empty test split"


def test_manifest_csv_file_on_disk():
    manifest_path = Path("manifest.csv")
    if not manifest_path.exists():
        pytest.skip("manifest.csv not yet generated")

    stats = validate_manifest(manifest_path)
    assert stats["total_images"] == 45351
    assert stats["classes_count"] == 24

    # Sample check paths exist on disk
    with open(manifest_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            if i % 500 == 0:  # Sample check every 500th image
                p = Path(row["image_path"])
                assert p.exists(), f"Image path does not exist on disk: {p}"

