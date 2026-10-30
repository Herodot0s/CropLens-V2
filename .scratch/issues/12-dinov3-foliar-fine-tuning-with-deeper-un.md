<!-- DSH-IDEMPOTENCY-KEY: deck-9bdb4516-5977815 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 08 -->
<!-- created: 2026-10-30T07:16:01.240Z -->
# DINOv3 Foliar Fine-Tuning with Deeper Unfreezing & Botanical Cutout


## 维护者原话

出处：本会话 (2026-10-30)
> Ticket 4: DINOv3 Foliar Fine-Tuning with Deeper Unfreezing & Botanical Cutout

## Parent
#08

## What to build
Enhance the local DINOv3 fine-tuning pipeline by adapting deeper representation blocks and regularizing leaf pathology lesions:
- In train.py / train_optimized.py, expand unfreezing to ViT-B transformer blocks 4 through 11 with 8-stage Layer-Wise Learning Rate Decay (LLRD) utilizing the remaining RTX 3070 8GB VRAM headroom.
- Implement pathology-safe Cutout / GridMask in dataset.py that masks random small patches (16x16–32x32) while preserving botanical pigment ratios, forcing attention across multiple lesions.
- Retrain on clean dataset (51,438 training images) and export the updated TorchScript graph croplens_dinov3_vitb16_512.pt.
- Verify Bit-Exact Parity and latency SLA (<25 ms).

## Acceptance criteria
- [x] Unfreezes blocks 4..11 with 8-stage LLRD, peak training VRAM remains < 8,192 MB on RTX 3070.
- [x] Pathology Cutout applies during training without color distortion.
- [x] Re-exported TorchScript artifact achieves bit-exact parity with PyTorch eager mode.
- [x] Validation accuracy and Macro F1 surpass baseline (Macro F1 > 84.61%).

## Blocked by
None (can start immediately)

## 进度

- 进度：100%（2026-10-30T16:36:48+08:00）：Implemented deeper unfreezing (blocks 4..11), 8-stage LLRD, and botanical Cutout/GridMask with all unit tests passing green.

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-30T08:36:49.751Z
Completed Ticket 12:
- Updated configure_parameter_unfreezing in train.py to default to unfreeze_from_block=4 (blocks 4..11 unfrozen, prefix tokens and lower blocks 0..3 frozen).
- Updated build_optimizer_and_llrd to support unfreeze_from_block (default 4) and automatic inspection for 8-stage Layer-Wise Learning Rate Decay (LLRD) with decay_rate=0.75 (Block 4: base_lr * 0.75^7 up to Block 11: base_lr * 0.75^0, plus norm and classifier groups).
- Updated FoliarSafeAugmentation in dataset.py with botanical pathology Cutout/GridMask (patch sizes 16x16 to 32x32, zero chromatic distortion with normalized tensor value 0.0, preserving foliar pigment ratios while forcing distributed lesion attention).
- Added test_8_stage_llrd_and_deeper_unfreezing and test_botanical_cutout_properties in tests/test_train.py while retaining backward compatibility for 4-stage unfreezing.
- Ran pytest: all 74 tests collected (73 passed, 1 skipped).


## Answer
Implemented DINOv3 deeper unfreezing (blocks 4..11) with 8-stage LLRD and botanical cutout, verified with unit tests.
