# Canonical Flat Manifest CSV

Source dataset folders feature inconsistent naming conventions, subdirectories, and typos that complicate data loading and split reproducibility. We decided to generate an immutable, canonical `manifest.csv` referencing relative image paths, verified crops, normalized condition names, diagnostic class IDs, and partition splits (train/val/test). This decouples PyTorch dataset loaders from physical directory layouts and guarantees reproducible, leak-free data partitioning across experiments.
