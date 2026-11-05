# Exploration Map

## Destination
Deployable, field-grade CropLens V2 diagnostic system:
- High-precision DINOv3 ViT-B/16 foliar pathology model for Okra, Tomato, and Eggplant in the Philippines.
- Optimized TorchScript/ONNX inference artifact passing strict Macro F1 and minority recall gates.
- Mobile-friendly FastAPI + PWA web service tailored for Filipino farmers and agronomists.

## Notes
- Hardware: NVIDIA GeForce RTX 3070 (8GB VRAM) and AMD Ryzen 5 5600X CPU.
- Backbone: Meta DINOv3 ViT-B/16 (`dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth`).

## Decisions so far
- **ADR-0001**: Strict foliar scope; eliminated fruit defect and fresh eggplant classes. Retained foliar pests (Aphids, Flea Beetles, Spider Mites). 24 diagnostic classes.
- **ADR-0002**: Discarded 10k pre-augmented images to eliminate test set contamination. Enforcing clean stratified 80/10/10 split on raw images.
- **ADR-0003**: Parameter-efficient fine-tuning (top 4-6 transformer blocks + head) using Ampere BF16/TF32 at high resolution (384px-512px).
- **ADR-0004**: Square-root class sampling ($p_y \propto \sqrt{N_y}$) + Class-Balanced Focal Loss + Cosine classifier to tackle >30:1 imbalance.
- **ADR-0005**: Strict quality gates: Macro F1 $\ge 90\%$, Top-1 Acc $\ge 95\%$, Per-class recall floor $\ge 80\%$.
- **ADR-0006**: Client-server architecture (FastAPI + mobile PWA with client-side image compression to 768px).
- **ADR-0007**: 512×512 input resolution with 2D Axial RoPE positional interpolation.
- **ADR-0008**: Foliar-safe augmentations (strict $\Delta \text{Hue} = 0.0$, dihedral flips, micro-cutout, no Mixup).
- **ADR-0009**: ArcMargin Cosine Classifier head ($s=16.0, m=0.30$) to prevent norm drift and separate spot phenotypes.
- **ADR-0010**: OOD rejection floor based on maximum cosine similarity ($\tau_{\text{reject}} = 0.50$).
- **ADR-0011**: Localized Philippine Department of Agriculture IPM remediation schema (Cultural, Organic, Chemical).
- **ADR-0012**: Two-phase training: 2-epoch head-only warmup + 8-epoch fine-tuning with 4-stage LLRD ($\lambda=0.75$) and Cosine Annealing.
- **ADR-0013**: 3-view Test-Time Augmentation (resize, flip, zoom) averaged in cosine embedding space.
- **ADR-0014**: Bit-exact TorchScript graph tracing (`croplens_dinov3_vitb16_512.pt`) with parity verification.
- **ADR-0015**: Offline-first PWA with Service Worker shell and IndexedDB pending diagnosis queue.
- **ADR-0016**: Canonical flat `manifest.csv` referencing relative image paths, crops, conditions, class IDs, and splits.
- **ADR-0017**: Local zero-dependency metric artifacts (`metrics.json` and `confusion_matrix.png`).
- **ADR-0018**: Single-process FastAPI application serving both REST prediction API and static mobile PWA assets.
- [CropLens Redwood Botanical System App Redesign](issues/map.md): CropLens Redwood Botanical System App Redesign
- [Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics Overhaul](issues/spec.md): Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics Overhaul

## Not yet specified
*(None - the design tree frontier is completely resolved and ready for formal specification.)*

## Out of scope
- Fruit defect grading and non-foliar crop organs.
- Client-side in-browser WebAssembly/WebGPU weight execution (due to mobile RAM/bandwidth limits).
- Third-party cloud tracking platforms (Weights & Biases, MLflow) requiring external network authentication.
