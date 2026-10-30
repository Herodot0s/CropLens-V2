<!-- DSH-IDEMPOTENCY-KEY: deck-849d02e5-5977333 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 01 -->
<!-- created: 2026-10-28T15:06:27.594Z -->
# Ground Truth Manifest & Leak-Free Dataset Partitioning

## What to build
Build the dataset harmonization and partitioning pipeline (`prepare_manifest.py`) that audits and indexes all raw, unaugmented leaf imagery for Okra, Tomato, and Eggplant across 24 distinct foliar pathology classes.

The script strictly excludes post-harvest fruit defect directories and non-foliar organs per ADR-0001, discards pre-synthesized offline augmentations per ADR-0002, and generates an immutable `manifest.csv` adhering to ADR-0016 with a clean, stratified 80% train, 10% validation, and 10% test split.

## Acceptance criteria
- [ ] `prepare_manifest.py` processes raw image folders in `Datasets/` and discards pre-augmented collections and fruit defect classes.
- [ ] Outputs canonical `manifest.csv` with columns: `image_path`, `crop`, `condition`, `class_id` (0..23), and `split` (`train`, `val`, `test`).
- [ ] All 24 diagnostic classes from GLOSSARY.md / ADR-0001 are represented with correct crop/condition taxonomy.
- [ ] Stratified 80/10/10 split is strictly leak-free with zero overlap across split partitions.
- [ ] Standalone test or verification script confirms manifest integrity, class distribution counts, and absence of broken image paths.

## 进度

- 进度：100%（2026-10-28T23:23:44+08:00）：prepare_manifest.py completed and validated (45,351 images across 24 classes, 0 leakage, uncommitted)

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:23:45.128Z
Completed Ticket #02. Implemented dataset harmonization and partitioning pipeline in prepare_manifest.py adhering to ADR-0001, ADR-0002, ADR-0016. Generated canonical manifest.csv with 45,351 unaugmented images across 24 classes (36,285 train, 4,533 val, 4,533 test) with zero cross-partition leakage. Unit tests in tests/test_prepare_manifest.py pass. Fallback mode: uncommitted.


## Answer

