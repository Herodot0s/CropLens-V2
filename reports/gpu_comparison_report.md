# CropLens V2: Local GPU vs. Google Colab Benchmark Report

- **Local Baseline**: `Local RTX 3070 (8GB)` (`reports/metrics.json`)
- **Cloud Run**: `NVIDIA L4` (`reports/metrics_colab.json`)

## 1. Executive Summary & Model Acceptance Gate Verdict

| Model Acceptance Gate Metric | Target | Local GPU | Google Colab GPU | Delta |
| :--- | :---: | :---: | :---: | :---: |
| **Top-1 Accuracy** | >= 95.00% | 96.38% | 99.21% | +2.83 pp |
| **Macro F1** | >= 90.00% | 93.17% | 98.51% | +5.34 pp |
| **Per-Class Recall Floor** | >= 80.00% | 76.92% | 88.57% | +11.65 pp |
| **Minority-5 F1** (5 lowest-support classes) | — | 87.55% | 97.51% | +9.96 pp |
| **Overall Acceptance Gate** | All 3 Met | **FAILED** | **PASSED** | CLEARED GATE |

## 2. Hardware & Training Telemetry Comparison

| Configuration / Telemetry Field | Local RTX 3070 Baseline | Google Colab Run |
| :--- | :--- | :--- |
| **Accelerator** | Local RTX 3070 (8GB) | NVIDIA L4 |
| **Total VRAM** | 8,192 MB (ADR-0003) | 22563 MB |
| **Peak Training VRAM** | <= 5,500 MB (ADR-0003) | 10320 MB |
| **Batch Size** | 8 (default) | 32 |
| **Max Train Samples / Class** | 1500 (default) | 3000 |
| **Fine-Tune Epochs** | 8 (default) | 12 |
| **Effective Backbone / Head LR** | 1.00e-04 / 1.00e-03 | 2.00e-04 / 2.00e-03 |
| **Checkpoint Selection** | val_acc (legacy) | gate |
| **Avg Fine-Tune Epoch Time** | Not logged | 854.1 s/epoch |
| **Total Training Time** | Not logged | 10915.7 s |

## 3. 24-Class Per-Class Recall & F1 Delta Table

Classes marked with `[*]` were key recall bottlenecks in the local RTX 3070 baseline.

| ID | Crop | Condition | Support | Local Recall | Colab Recall | Recall Delta | Local F1 | Colab F1 | Colab Gate (>=80%) |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 0 | Eggplant | Aphids | 22 | 81.82% | 100.00% | +18.18 pp | 80.00% | 93.62% | PASS |
| 1 | Eggplant | Cercospora Leaf Spot `[*]` | 13 | 76.92% | 92.31% | +15.39 pp | 76.92% | 92.31% | PASS |
| 2 | Eggplant | Flea Beetles `[*]` | 35 | 80.00% | 88.57% | +8.57 pp | 88.89% | 93.94% | PASS |
| 3 | Eggplant | Fresh Eggplant Leaf | 26 | 100.00% | 100.00% | +0.00 pp | 100.00% | 100.00% | PASS |
| 4 | Eggplant | Leaf Wilt | 8 | 100.00% | 100.00% | +0.00 pp | 84.21% | 100.00% | PASS |
| 5 | Eggplant | Phytophthora Blight | 42 | 100.00% | 100.00% | +0.00 pp | 98.82% | 97.67% | PASS |
| 6 | Eggplant | Powdery Mildew | 21 | 95.24% | 95.24% | +0.00 pp | 90.91% | 95.24% | PASS |
| 7 | Eggplant | Tobacco Mosaic Virus | 41 | 97.56% | 97.56% | +0.00 pp | 95.24% | 98.77% | PASS |
| 8 | Okra | Alternaria Leaf Spot `[*]` | 32 | 81.25% | 100.00% | +18.75 pp | 89.66% | 100.00% | PASS |
| 9 | Okra | Cercospora Leaf Spot | 21 | 100.00% | 100.00% | +0.00 pp | 85.71% | 100.00% | PASS |
| 10 | Okra | Downy Mildew | 21 | 100.00% | 100.00% | +0.00 pp | 100.00% | 100.00% | PASS |
| 11 | Okra | Healthy | 31 | 83.87% | 100.00% | +16.13 pp | 86.67% | 100.00% | PASS |
| 12 | Okra | Leaf Curly Virus | 21 | 100.00% | 100.00% | +0.00 pp | 100.00% | 100.00% | PASS |
| 13 | Okra | Phyllosticta Leaf Spot | 22 | 95.45% | 100.00% | +4.55 pp | 93.33% | 100.00% | PASS |
| 14 | Tomato | Bacterial Spot | 436 | 96.33% | 97.71% | +1.38 pp | 96.00% | 98.16% | PASS |
| 15 | Tomato | Early Blight | 348 | 96.84% | 99.43% | +2.59 pp | 95.87% | 98.72% | PASS |
| 16 | Tomato | Healthy | 405 | 99.26% | 99.75% | +0.49 pp | 99.26% | 99.38% | PASS |
| 17 | Tomato | Late Blight | 432 | 95.37% | 99.54% | +4.17 pp | 97.28% | 99.42% | PASS |
| 18 | Tomato | Leaf Mold | 339 | 97.05% | 98.82% | +1.77 pp | 98.06% | 99.11% | PASS |
| 19 | Tomato | Mosaic Virus | 266 | 99.25% | 99.25% | +0.00 pp | 98.32% | 99.44% | PASS |
| 20 | Tomato | Septoria Leaf Spot | 409 | 97.56% | 98.53% | +0.97 pp | 97.08% | 98.77% | PASS |
| 21 | Tomato | Spider Mites | 385 | 99.48% | 100.00% | +0.52 pp | 93.30% | 100.00% | PASS |
| 22 | Tomato | Target Spot `[*]` | 369 | 85.64% | 100.00% | +14.36 pp | 91.86% | 99.86% | PASS |
| 23 | Tomato | Yellow Leaf Curl Virus | 788 | 98.86% | 99.75% | +0.89 pp | 98.73% | 99.81% | PASS |

## 4. Production Promotion Command

All three Model Acceptance Gate targets passed on the Google Colab artifact. Promote it locally with:

```powershell
# 1. Promote Colab TorchScript artifact to production runtime path (after copying from Google Drive)
Copy-Item croplens_dinov3_vitb16_512_colab.pt croplens_dinov3_vitb16_512.pt -Force
Copy-Item reports/metrics_colab.json reports/metrics.json -Force

# 2. Verify local RTX 3070 inference parity & diagnostic test suite
C:\Users\Brittol\AppData\Local\Python\bin\python.exe -m pytest tests/test_diagnostic_engine.py tests/test_train.py -v
```
