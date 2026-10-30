<!-- DSH-IDEMPOTENCY-KEY: deck-9fcbc4ef-5977333 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 01 -->
<!-- created: 2026-10-28T15:06:34.980Z -->
# DINOv3 Foliar Representation & ArcMargin Fine-Tuning Pipeline

## What to build
Implement the core model fine-tuning engine (`train.py`) adapting Meta's DINOv3 ViT-B/16 backbone (`dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth`) to 512x512 native input resolution (1,024 spatial tokens) using 2D Axial RoPE positional interpolation (ADR-0003, ADR-0007).

Incorporate foliar-safe color-preserving augmentations ($\Delta\text{Hue} = 0.0$, dihedral flips, micro-cutout) (ADR-0008), square-root class frequency sampling ($p_y \propto \sqrt{N_y}$) to mitigate class imbalance (ADR-0004), and Class-Balanced Focal Loss with an Angular Margin Cosine Classifier (ArcMargin head, $s=16.0, m=0.30$) (ADR-0009). Execute training with Ampere BF16/TF32 mixed precision, 2-epoch linear head warmup, and 4-stage layer-wise learning rate decay (ADR-0012), saving model checkpoints and training history.

## Acceptance criteria
- [ ] PyTorch training module loads DINOv3 ViT-B/16 checkpoint and interpolates 2D RoPE embeddings to 512x512 resolution without runtime errors.
- [ ] Foliar-safe data loaders implement dihedral rotations, micro-cutout, and strict color preservation (zero hue shift).
- [ ] Sqrt class sampler and Class-Balanced Focal Loss + ArcMargin cosine classifier head are active during training.
- [ ] Training executes within the 8GB VRAM envelope under BF16 mixed precision.
- [ ] 2-epoch warmup and 4-stage LLRD scheduler successfully produce saved model checkpoints (`best_model.pth` and `best_classifier.pth`).

## 进度

- 进度：100%（2026-10-28T23:34:45+08:00）：DINOv3 foliar representation and ArcMargin training pipeline implemented and verified (uncommitted)

Status: resolved
Blocked by: #02
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:34:46.460Z
Completed Ticket #03. Implemented DINOv3 ViT-B/16 backbone with 2D Axial RoPE positional embeddings (512x512 resolution, 1,024 patches) in models/dinov3.py. Built ArcMargin Cosine Classifier head (s=16.0, m=0.30) and Class-Balanced Focal Loss in models/classifier.py adhering to ADR-0004 and ADR-0009. Implemented foliar-safe color-preserving augmentations (zero hue shift, dihedral flips, micro-cutout) and sqrt class frequency sampling in dataset.py. Completed train.py with 2-epoch linear warmup, 4-stage LLRD scheduler, and checkpoint generation (checkpoints/best_model.pth and checkpoints/best_classifier.pth). Tests in tests/test_train.py all pass. Fallback mode: uncommitted.


## Answer

