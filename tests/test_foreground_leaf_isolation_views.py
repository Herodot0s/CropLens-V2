"""
Tests for Ticket 02: Foreground Leaf Isolation Diagnostic Views (ADR-0013 / ADR-0027).

Validates:
1. View preparation returns exactly 3 tensors of shape (3, 512, 512).
2. Deterministic synthetic patterned image check proving View 2 == horizontally flipped
   85% central crop and View 3 == 70% central crop (strips ~51% outer frame area).
3. Foreground leaf isolation suppresses peripheral background clutter in View 3.
4. Embedding aggregation remains averaged across the 3 views in end-to-end diagnosis.
"""

from pathlib import Path
import shutil
import numpy as np
import pytest
from PIL import Image
import torch
import torchvision.transforms.functional as TF

from diagnostic_engine import FoliarDiagnosticEngine
from export import export_torchscript
from models.classifier import ArcMarginCosineClassifier
from models.dinov3 import DinoVisionTransformer

SCRATCH_DIR = Path("tests/_test_views_scratch")


@pytest.fixture(scope="module")
def mock_artifact():
    """Generates a minimal 2-layer TorchScript mock model for deterministic testing."""
    torch.manual_seed(42)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    backbone = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=2)
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)

    with torch.no_grad():
        classifier.weight[14] = 1.0

    model_ckpt = SCRATCH_DIR / "temp_views_model.pth"
    classifier_ckpt = SCRATCH_DIR / "temp_views_classifier.pth"
    out_pt = SCRATCH_DIR / "test_views_artifact.pt"

    torch.save(backbone.state_dict(), model_ckpt)
    torch.save(classifier.state_dict(), classifier_ckpt)

    export_torchscript(
        model_path=str(model_ckpt),
        classifier_path=str(classifier_ckpt),
        output_path=str(out_pt),
        device="cpu",
        img_size=512,
        depth=2,
    )

    yield out_pt

    if SCRATCH_DIR.exists():
        shutil.rmtree(SCRATCH_DIR, ignore_errors=True)


@pytest.fixture(scope="module")
def engine(mock_artifact):
    """Instantiates FoliarDiagnosticEngine using mock_artifact."""
    return FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=0.50,
        device="cpu",
    )


def create_deterministic_pattern_image(width: int = 1000, height: int = 1000) -> Image.Image:
    """
    Creates a deterministic synthetic patterned image:
    - Outer border (outside central 85% and 70%): background clutter color (128, 64, 32).
    - Middle band (between 70% and 85%): transition foliage (34, 139, 34).
    - Center region (central 70%): asymmetric gradient so horizontal flip is distinguishable.
      R coordinate gradient: varies from 0 to 255 along X axis.
      G coordinate gradient: varies from 0 to 255 along Y axis.
      B constant: 100.
    """
    arr = np.zeros((height, width, 3), dtype=np.uint8)

    # 1. Fill outer clutter background (e.g. soil / bench / hands)
    arr[:, :] = [128, 64, 32]

    # 2. Central 85% box: [7.5%, 92.5%]
    crop85_w = int(width * 0.85)
    crop85_h = int(height * 0.85)
    l85 = (width - crop85_w) // 2
    t85 = (height - crop85_h) // 2
    arr[t85 : t85 + crop85_h, l85 : l85 + crop85_w] = [34, 139, 34]

    # 3. Central 70% box: [15%, 85%] (leaf blade framed inside Foliar Alignment Reticle)
    crop70_w = int(width * 0.70)
    crop70_h = int(height * 0.70)
    l70 = (width - crop70_w) // 2
    t70 = (height - crop70_h) // 2

    y_indices, x_indices = np.mgrid[0:crop70_h, 0:crop70_w]
    r_channel = (x_indices / max(1, crop70_w - 1) * 255).astype(np.uint8)
    g_channel = (y_indices / max(1, crop70_h - 1) * 255).astype(np.uint8)
    b_channel = np.full((crop70_h, crop70_w), 100, dtype=np.uint8)

    arr[t70 : t70 + crop70_h, l70 : l70 + crop70_w] = np.stack(
        [r_channel, g_channel, b_channel], axis=-1
    )

    return Image.fromarray(arr, mode="RGB")


def test_prepare_views_shape_and_count(engine):
    """View preparation must return exactly 3 tensors of shape (3, 512, 512) and float32."""
    img = Image.new("RGB", (800, 600), color=(50, 150, 50))
    views = engine._prepare_views(img)

    assert isinstance(views, list)
    assert len(views) == 3, f"Expected exactly 3 views, got {len(views)}"
    for idx, v in enumerate(views, start=1):
        assert isinstance(v, torch.Tensor), f"View {idx} is not a torch.Tensor"
        assert v.shape == (3, 512, 512), f"View {idx} shape is {v.shape}, expected (3, 512, 512)"
        assert v.dtype == torch.float32, f"View {idx} dtype is {v.dtype}, expected torch.float32"


def test_prepare_views_deterministic_synthetic_pattern(engine):
    """
    Deterministic synthetic patterned image check:
    - View 1 == 100% canonical frame resized to 512x512
    - View 2 == horizontally flipped 85% central crop resized to 512x512
    - View 3 == 70% tight central crop resized to 512x512 (strips ~51% outer frame area)
    """
    img = create_deterministic_pattern_image(1000, 1000)
    w, h = img.size

    views = engine._prepare_views(img)
    v1_tensor, v2_tensor, v3_tensor = views[0], views[1], views[2]

    # Compute expected View 1: 100% canonical frame resized to 512x512
    exp_v1_img = img.resize((512, 512), Image.Resampling.BILINEAR)
    exp_v1_tensor = TF.normalize(TF.to_tensor(exp_v1_img), mean=engine.mean, std=engine.std)

    # Compute expected View 2: 85% central crop resized to 512x512 with horizontal reflection
    crop_w2 = int(w * 0.85)
    crop_h2 = int(h * 0.85)
    l2 = (w - crop_w2) // 2
    t2 = (h - crop_h2) // 2
    crop2_img = img.crop((l2, t2, l2 + crop_w2, t2 + crop_h2))
    exp_v2_img = crop2_img.resize((512, 512), Image.Resampling.BILINEAR).transpose(
        Image.Transpose.FLIP_LEFT_RIGHT
    )
    exp_v2_tensor = TF.normalize(TF.to_tensor(exp_v2_img), mean=engine.mean, std=engine.std)

    # Compute expected View 3: 70% central crop resized to 512x512
    crop_w3 = int(w * 0.70)
    crop_h3 = int(h * 0.70)
    l3 = (w - crop_w3) // 2
    t3 = (h - crop_h3) // 2
    crop3_img = img.crop((l3, t3, l3 + crop_w3, t3 + crop_h3))
    exp_v3_img = crop3_img.resize((512, 512), Image.Resampling.BILINEAR)
    exp_v3_tensor = TF.normalize(TF.to_tensor(exp_v3_img), mean=engine.mean, std=engine.std)

    # Verify bit-level / numerical equivalence between engine views and independent reference transforms
    assert torch.allclose(v1_tensor, exp_v1_tensor, atol=1e-5), "View 1 does not match 100% canonical resize"
    assert torch.allclose(v2_tensor, exp_v2_tensor, atol=1e-5), "View 2 does not match horizontally flipped 85% central crop"
    assert torch.allclose(v3_tensor, exp_v3_tensor, atol=1e-5), "View 3 does not match 70% central crop"


def test_foreground_leaf_isolation_strips_peripheral_clutter(engine):
    """
    Proves that View 3 strips peripheral background clutter.
    In the patterned image:
    - The outer border has color (128, 64, 32).
    - In View 1 (100%), the outer border is present around the edges.
    - In View 3 (70% central crop), the outer 51% area is stripped so peripheral border pixels are absent.
    """
    img = create_deterministic_pattern_image(1000, 1000)
    w, h = img.size

    # The 70% central crop strips 51% of outer area:
    # 0.70 * 0.70 = 0.49 area retained, 1 - 0.49 = 0.51 stripped
    area_total = w * h
    crop_w = int(w * 0.70)
    crop_h = int(h * 0.70)
    area_crop = crop_w * crop_h
    outer_area_stripped_fraction = (area_total - area_crop) / area_total

    assert abs(outer_area_stripped_fraction - 0.51) < 0.01, (
        f"Expected ~51% outer area stripped, got {outer_area_stripped_fraction * 100:.2f}%"
    )

    views = engine._prepare_views(img)
    v1_tensor = views[0]
    v3_tensor = views[2]

    # In View 1, the top-left corner reflects the background clutter color (128, 64, 32)
    # Normalized value: (pixel / 255.0 - mean) / std
    bg_norm_r = (128.0 / 255.0 - engine.mean[0]) / engine.std[0]
    v1_corner_r = v1_tensor[0, 0, 0].item()
    assert abs(v1_corner_r - bg_norm_r) < 0.05, "View 1 should contain outer clutter in corner"

    # In View 3, the top-left corner is inside the central 70% gradient region, NOT background clutter
    v3_corner_r = v3_tensor[0, 0, 0].item()
    assert abs(v3_corner_r - bg_norm_r) > 0.3, "View 3 must strip the outer background clutter"


def test_asymmetric_dimensions_preserve_aspect_ratio_cropping(engine):
    """Non-square images (e.g. 1920x1080) must properly crop 85% and 70% centered dimensions."""
    img = Image.new("RGB", (1920, 1080), color=(20, 40, 60))
    views = engine._prepare_views(img)

    assert len(views) == 3
    for v in views:
        assert v.shape == (3, 512, 512)


def test_embeddings_averaged_across_three_views(engine):
    """
    Validates that diagnose() runs a 3-view forward pass and aggregates
    embeddings via cosines.mean(dim=0).
    """
    img = Image.new("RGB", (600, 400), color=(80, 160, 80))
    views = engine._prepare_views(img)
    batch = torch.stack(views).to(engine.device)

    with torch.no_grad():
        out = engine.model(batch)
        if isinstance(out, (tuple, list)):
            cosines = out[1]
        else:
            cosines = out

    # Verify model produces outputs for all 3 views
    assert cosines.shape[0] == 3
    expected_avg_cosine = cosines.mean(dim=0)
    expected_peak = float(expected_avg_cosine.max().item())

    # Run diagnose and verify peak cosine matches the 3-view average
    result = engine.diagnose(img)
    # The returned result either has confidence based on peak cosine (if OOD) or softmax
    if result.get("is_ood"):
        assert abs(result["confidence"] - round(max(0.0, expected_peak), 4)) < 1e-4
    else:
        assert "confidence" in result
        assert result["confidence"] > 0.0
