import math
from pathlib import Path
import pytest
from PIL import Image
import torch

from models.dinov3 import DinoVisionTransformer, load_dinov3_vitb16
from models.classifier import ArcMarginCosineClassifier, ClassBalancedFocalLoss
from dataset import FoliarSafeAugmentation, FoliarLeafDataset, build_sqrt_sampler
from train import configure_parameter_unfreezing, build_optimizer_and_llrd


def test_dinov3_512_forward_pass():
    model = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=2)
    model.eval()
    x = torch.randn(2, 3, 512, 512)
    with torch.no_grad():
        out = model(x)
    assert out.shape == (2, 768)


def test_arcmargin_head_properties():
    head = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)
    features = torch.randn(4, 768)
    targets = torch.tensor([0, 5, 12, 23])

    # Eval mode
    head.eval()
    with torch.no_grad():
        logits, cosine = head(features)
    assert logits.shape == (4, 24)
    assert cosine.shape == (4, 24)
    # Cosine similarities must be within [-1.0, 1.0]
    assert torch.all(cosine >= -1.0) and torch.all(cosine <= 1.0)

    # Train mode
    head.train()
    train_logits, train_cosine = head(features, targets=targets)
    assert train_logits.shape == (4, 24)
    assert train_cosine.shape == (4, 24)


def test_class_balanced_focal_loss():
    samples_per_class = [100] * 12 + [500] * 12
    criterion = ClassBalancedFocalLoss(samples_per_class=samples_per_class, beta=0.999, gamma=2.0)

    logits = torch.randn(4, 24, requires_grad=True)
    targets = torch.tensor([0, 1, 15, 23])
    loss = criterion(logits, targets)

    assert loss.dim() == 0  # scalar
    assert loss.item() > 0.0
    loss.backward()
    assert logits.grad is not None


def test_foliar_safe_augmentation_strict_hue():
    aug = FoliarSafeAugmentation(is_train=True, img_size=512)
    # Create green image
    img = Image.new("RGB", (300, 300), color=(34, 139, 34))  # Forest green
    tensor = aug(img)

    assert tensor.shape == (3, 512, 512)
    assert tensor.dtype == torch.float32


def test_parameter_unfreezing_and_llrd():
    model = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=12)
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24)

    configure_parameter_unfreezing(model, unfreeze_from_block=8)

    # Blocks 0..7 must have requires_grad == False
    for i in range(8):
        for p in model.blocks[i].parameters():
            assert not p.requires_grad, f"Block {i} should be frozen"

    # Blocks 8..11 must have requires_grad == True
    for i in range(8, 12):
        for p in model.blocks[i].parameters():
            assert p.requires_grad, f"Block {i} should be trainable"

    assert all(p.requires_grad for p in model.norm.parameters())

    optimizer = build_optimizer_and_llrd(model, classifier, base_lr=1e-4, head_lr=1e-3, decay_rate=0.75)
    # Check LLRD decaying rates across groups
    # Group 0 (block 8): lr = 1e-4 * 0.75^3
    assert math.isclose(optimizer.param_groups[0]["lr"], 1e-4 * (0.75 ** 3), rel_tol=1e-5)
    # Group 3 (block 11): lr = 1e-4 * 0.75^0 = 1e-4
    assert math.isclose(optimizer.param_groups[3]["lr"], 1e-4, rel_tol=1e-5)
    # Last group (classifier): head_lr = 1e-3
    assert math.isclose(optimizer.param_groups[-1]["lr"], 1e-3, rel_tol=1e-5)


def test_8_stage_llrd_and_deeper_unfreezing():
    """
    Ticket 12: Verify deeper unfreezing (blocks 4..11, 8 transformer blocks)
    and 8-stage Layer-Wise Learning Rate Decay (LLRD) with decay_rate=0.75.
    """
    model = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=12)
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24)

    # Default configure_parameter_unfreezing should unfreeze from block 4
    configure_parameter_unfreezing(model)

    # Patch embeddings and prefix tokens must remain frozen
    for p in model.patch_embed.parameters():
        assert not p.requires_grad, "Patch embedding parameters should be frozen"
    assert not model.cls_token.requires_grad, "cls_token should be frozen"
    assert not model.storage_tokens.requires_grad, "storage_tokens should be frozen"
    assert not model.mask_token.requires_grad, "mask_token should be frozen"

    # Blocks 0..3 must have requires_grad == False (4 lower blocks frozen)
    for i in range(4):
        for p in model.blocks[i].parameters():
            assert not p.requires_grad, f"Block {i} should be frozen"

    # Blocks 4..11 must have requires_grad == True (8 upper blocks trainable)
    for i in range(4, 12):
        for p in model.blocks[i].parameters():
            assert p.requires_grad, f"Block {i} should be trainable"

    # Final LayerNorm must be trainable
    assert all(p.requires_grad for p in model.norm.parameters()), "LayerNorm should be trainable"

    # Build optimizer with 8-stage LLRD (defaults to unfreeze_from_block=4)
    optimizer = build_optimizer_and_llrd(model, classifier, base_lr=1e-4, head_lr=1e-3, decay_rate=0.75)

    # 8 transformer blocks + 1 norm group + 1 classifier group = 10 param groups
    assert len(optimizer.param_groups) == 10

    # Block 4 gets base_lr * (0.75^7) up to Block 11 getting base_lr * (0.75^0)
    for block_idx in range(4, 12):
        group_idx = block_idx - 4
        stage = 11 - block_idx  # Block 4 -> 7, Block 11 -> 0
        expected_lr = 1e-4 * (0.75 ** stage)
        actual_lr = optimizer.param_groups[group_idx]["lr"]
        assert math.isclose(actual_lr, expected_lr, rel_tol=1e-5), (
            f"Block {block_idx} (group {group_idx}) expected lr {expected_lr}, got {actual_lr}"
        )

    # Norm group gets base_lr
    assert math.isclose(optimizer.param_groups[8]["lr"], 1e-4, rel_tol=1e-5)

    # Classifier group gets head_lr
    assert math.isclose(optimizer.param_groups[9]["lr"], 1e-3, rel_tol=1e-5)

    # Also verify explicit unfreeze_from_block=4 parameter produces identical configuration
    optimizer_explicit = build_optimizer_and_llrd(
        model, classifier, base_lr=1e-4, head_lr=1e-3, decay_rate=0.75, unfreeze_from_block=4
    )
    assert len(optimizer_explicit.param_groups) == 10
    assert math.isclose(optimizer_explicit.param_groups[0]["lr"], 1e-4 * (0.75 ** 7), rel_tol=1e-5)


def test_botanical_cutout_properties():
    """
    Ticket 12: Verify botanical pathology Cutout/GridMask with patch sizes 16x16 to 32x32,
    zero chromatic distortion (normalized tensor value 0.0), preserving foliar pigment ratios
    while forcing distributed lesion attention.
    """
    aug = FoliarSafeAugmentation(is_train=True, img_size=512, cutout_prob=1.0)

    # 1. Verify single patch cutout dimensions and zero chromatic distortion
    sample = torch.empty(3, 512, 512).uniform_(0.5, 2.0)
    original = sample.clone()

    masked = aug.apply_botanical_cutout(
        sample,
        min_patch_size=16,
        max_patch_size=32,
        num_patches=1,
    )

    zero_mask_c0 = (masked[0] == 0.0)
    zero_mask_c1 = (masked[1] == 0.0)
    zero_mask_c2 = (masked[2] == 0.0)

    # Zero chromatic distortion: all channels in cutout mask must be simultaneously 0.0
    assert torch.equal(zero_mask_c0, zero_mask_c1), "Cutout channels must match (zero chromatic distortion)"
    assert torch.equal(zero_mask_c1, zero_mask_c2), "Cutout channels must match (zero chromatic distortion)"

    # Patch size must be within [16x16, 32x32] bounds
    num_zero_pixels = zero_mask_c0.sum().item()
    assert num_zero_pixels >= 16 * 16, f"Masked area {num_zero_pixels} < minimum 16x16 (256)"
    assert num_zero_pixels <= 32 * 32, f"Masked area {num_zero_pixels} > maximum 32x32 (1024)"

    # Check that bounded rectangle dimensions match 16..32
    rows = torch.where(zero_mask_c0.any(dim=1))[0]
    cols = torch.where(zero_mask_c0.any(dim=0))[0]
    patch_height = (rows[-1] - rows[0] + 1).item()
    patch_width = (cols[-1] - cols[0] + 1).item()
    assert 16 <= patch_height <= 32, f"Patch height {patch_height} not in [16, 32]"
    assert 16 <= patch_width <= 32, f"Patch width {patch_width} not in [16, 32]"

    # Preserving foliar pigment ratios: unmasked pixels must remain exactly unchanged
    unmasked = ~zero_mask_c0
    assert torch.allclose(masked[:, unmasked], original[:, unmasked]), "Unmasked pixels must remain bit-exact"

    # 2. Verify GridMask regularizer
    grid_sample = torch.empty(3, 512, 512).uniform_(0.5, 2.0)
    grid_orig = grid_sample.clone()
    grid_masked = aug.apply_gridmask(grid_sample, patch_size=16, grid_size=64, offset_h=0, offset_w=0)

    grid_zero = (grid_masked[0] == 0.0)
    assert grid_zero.any(), "GridMask should ablate periodic patches"
    assert torch.equal(grid_masked[0] == 0.0, grid_masked[1] == 0.0)
    assert torch.equal(grid_masked[1] == 0.0, grid_masked[2] == 0.0)
    assert torch.allclose(grid_masked[:, ~grid_zero], grid_orig[:, ~grid_zero])

    # 3. Verify eval mode (is_train=False) never applies cutout
    eval_aug = FoliarSafeAugmentation(is_train=False, img_size=512)
    img = Image.new("RGB", (256, 256), color=(40, 160, 40))
    eval_tensor = eval_aug(img)
    assert eval_tensor.shape == (3, 512, 512)
    # No pixel across all 3 channels should be exactly 0.0
    assert not (eval_tensor == 0.0).all(dim=0).any(), "Eval mode must not apply cutout"
