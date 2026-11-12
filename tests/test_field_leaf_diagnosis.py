"""
tests/test_field_leaf_diagnosis.py - Deterministic Feedback Loop for Field Leaf Diagnosis
Phase 1 & Phase 5 Feedback Loop: Tests internet-sourced field photos against FoliarDiagnosticEngine.
Captures raw cosine similarities, peak_cosine vs threshold, uncalibrated/calibrated logits, and final confidence.
"""

import pytest
from pathlib import Path
from PIL import Image
import torch
import torch.nn.functional as F

from diagnostic_engine import FoliarDiagnosticEngine


TEST_IMAGE_DIR = Path("tests/fixtures/internet_images")
IMAGE_BACTERIAL = TEST_IMAGE_DIR / "Tomato-bacterial-internet.jpg"
IMAGE_SEPTORIA = TEST_IMAGE_DIR / "Tomato-septoria leaf spot-internet.jpg"
IMAGE_EGGPLANT = TEST_IMAGE_DIR / "eggplant Phytophthora Blight.jpeg"


@pytest.fixture(scope="module")
def diagnostic_engine():
    assert Path("croplens_dinov3_vitb16_512.pt").exists(), "Model artifact not found"
    assert Path("advisories.json").exists(), "Advisories file not found"
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        logit_scale=48.0,
        device="cpu",
    )
    return engine


def _run_diagnosis_with_instrumentation(engine: FoliarDiagnosticEngine, img_path: Path):
    assert img_path.exists(), f"Test image does not exist: {img_path}"
    img = Image.open(img_path).convert("RGB")

    # 1. Prepare 3-view TTA batch
    views = engine._prepare_views(img)
    batch = torch.stack(views).to(engine.device)

    # 2. Forward pass through TorchScript model
    with torch.no_grad():
        out = engine.model(batch)
        if isinstance(out, (tuple, list)):
            logits_raw, cosines_raw = out[0], out[1]
        else:
            cosines_raw = out
            logits_raw = cosines_raw * 16.0

    # 3. Embedding cosine vector & logits
    avg_cosine = cosines_raw.mean(dim=0)  # shape (24,)
    peak_cosine = float(avg_cosine.max().item())
    argmax_cls = int(avg_cosine.argmax().item())

    # Raw training scale vs calibrated inference scale
    uncalibrated_logits = avg_cosine * 16.0
    calibrated_logits = avg_cosine * engine.logit_scale
    probs = F.softmax(calibrated_logits, dim=-1)
    softmax_confidence = float(probs[argmax_cls].item())

    # 4. Engine diagnose result
    result = engine.diagnose(img)

    # Print required diagnostic instrumentation
    print("\n" + "=" * 70)
    print(f"[TEST HARNESS] Image: {img_path.name}")
    print(f"  Dimensions: {img.size} | Mode: {img.mode}")
    print(f"  Peak Cosine: {peak_cosine:.4f} (Threshold: {engine.ood_threshold})")
    print(f"  Falls Below Threshold: {peak_cosine < engine.ood_threshold}")
    print(f"  Argmax Class ID: {argmax_cls}")
    print(f"  Predicted Crop & Condition: {result['crop']} - {result['condition']}")
    print(f"  Uncalibrated Logit at Argmax: {uncalibrated_logits[argmax_cls].item():.4f}")
    print(f"  Calibrated Logit at Argmax: {calibrated_logits[argmax_cls].item():.4f}")
    print(f"  Final Softmax Confidence: {softmax_confidence:.4f}")
    print(f"  Engine is_ood: {result['is_ood']} | Engine Confidence: {result['confidence']:.4f}")
    print("\n  Raw Cosine Vector (24 classes):")
    for cid in range(24):
        c_info = engine.classes_advisories.get(str(cid), {})
        c_name = f"{c_info.get('crop', '')} - {c_info.get('condition', '')}"
        print(f"    Class {cid:2d} [{c_name:35s}]: cosine={avg_cosine[cid].item():.4f}, uncal_logit={uncalibrated_logits[cid].item():.4f}, cal_logit={calibrated_logits[cid].item():.4f}, prob={probs[cid].item():.4f}")
    print("=" * 70 + "\n")

    return result, peak_cosine, softmax_confidence


def test_tomato_bacterial_diagnosis_in_distribution(diagnostic_engine):
    """
    Test Tomato Bacterial Spot field leaf image.
    Valid in-distribution target disease leaf MUST have is_ood == False and confidence >= 0.70.
    """
    result, peak_cosine, softmax_confidence = _run_diagnosis_with_instrumentation(
        diagnostic_engine, IMAGE_BACTERIAL
    )
    assert not result["is_ood"], (
        f"OOD guardrail incorrectly triggered for in-distribution Tomato Bacterial Spot: "
        f"peak_cosine={peak_cosine:.4f} < {diagnostic_engine.ood_threshold}"
    )
    assert result["crop"] == "Tomato", f"Expected Tomato, got {result['crop']}"
    assert result["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"], (
        f"Expected Bacterial Spot or Septoria Leaf Spot, got {result['condition']}"
    )
    assert result["confidence"] >= 0.70, (
        f"Confidence too low: {result['confidence']:.4f} < 0.70 (softmax={softmax_confidence:.4f})"
    )


def test_tomato_septoria_diagnosis_in_distribution(diagnostic_engine):
    """
    Test Tomato Septoria Leaf Spot field leaf image.
    Valid in-distribution target disease leaf MUST have is_ood == False and confidence >= 0.70.
    """
    result, peak_cosine, softmax_confidence = _run_diagnosis_with_instrumentation(
        diagnostic_engine, IMAGE_SEPTORIA
    )
    assert not result["is_ood"], (
        f"OOD guardrail incorrectly triggered for in-distribution Tomato Septoria: "
        f"peak_cosine={peak_cosine:.4f} < {diagnostic_engine.ood_threshold}"
    )
    assert result["crop"] == "Tomato", f"Expected Tomato, got {result['crop']}"
    assert result["condition"] == "Septoria Leaf Spot", f"Expected Septoria Leaf Spot, got {result['condition']}"
    assert result["confidence"] >= 0.70, (
        f"Confidence too low: {result['confidence']:.4f} < 0.70"
    )


def test_cluttered_field_photo_ood_rejection(diagnostic_engine):
    """
    Test low-resolution / cluttered field photo (Eggplant with heavy background noise).
    Per ADR-0010, non-conforming or degraded inputs must be rejected with is_ood == True.
    """
    result, peak_cosine, softmax_confidence = _run_diagnosis_with_instrumentation(
        diagnostic_engine, IMAGE_EGGPLANT
    )
    assert result["is_ood"] is True, (
        f"Expected OOD rejection for cluttered/ambiguous photo, but got is_ood=False: "
        f"peak_cosine={peak_cosine:.4f}"
    )
    assert result["crop"] == "Unknown", f"Expected Unknown crop for OOD, got {result['crop']}"
    assert "cultural" in result["remediation"], "Recapture advisory missing cultural guidance"
