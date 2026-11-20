"""
tests/test_field_leaf_diagnosis.py - Deterministic Feedback Loop for Field Leaf Diagnosis
Phase 1 & Phase 5 Feedback Loop: Tests internet-sourced field photos against FoliarDiagnosticEngine.
Captures raw cosine similarities, peak_cosine vs threshold, uncalibrated/calibrated logits, and final confidence.
"""

import pytest
from pathlib import Path
from PIL import Image, ImageDraw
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


def test_cluttered_field_photo_ood_rejection(diagnostic_engine, tmp_path):
    """
    Test Out-of-Distribution rejection (ADR-0010) and Hierarchical Crop Gating (ADR-0020):
    1. Non-foliar imagery (sky/concrete scene) must be rejected with is_ood == True,
       crop == 'Unknown', and recapture cultural guidance.
    2. Out-of-sample Eggplant field photo (eggplant Phytophthora Blight.jpeg) evaluated
       under crop_context='Eggplant' without a cloud verifier must fail open to
       Hierarchical Crop Gating (is_ood=False, crop_mismatch=False, crop='Eggplant')
       rather than emitting a false local Tomato mismatch alert.
    """
    non_foliar_path = tmp_path / "non_foliar_scene.jpg"
    non_foliar = Image.new("RGB", (512, 512), color=(180, 195, 215))
    draw = ImageDraw.Draw(non_foliar)
    draw.rectangle([0, 260, 512, 512], fill=(120, 115, 110))
    draw.rectangle([80, 120, 260, 420], fill=(75, 85, 100))
    non_foliar.save(non_foliar_path, format="JPEG")

    ood_result, peak_cosine, _ = _run_diagnosis_with_instrumentation(
        diagnostic_engine, non_foliar_path
    )
    assert ood_result["is_ood"] is True, (
        f"Expected OOD rejection for non-foliar scene, got is_ood=False (peak_cosine={peak_cosine:.4f})"
    )
    assert ood_result["crop"] == "Unknown", f"Expected Unknown crop for OOD, got {ood_result['crop']}"
    assert "cultural" in ood_result["remediation"], "Recapture advisory missing cultural guidance"

    # Out-of-sample Eggplant fixture fails open to Hierarchical Crop Gating when verifier=None
    gated_result = diagnostic_engine.diagnose(IMAGE_EGGPLANT, crop_context="Eggplant")
    assert gated_result["is_ood"] is False, "Expected Eggplant fixture to resolve in-crop without false local OOD rejection"
    assert gated_result["crop_mismatch"] is False, "Expected crop_mismatch=False when verifier is unavailable"
    assert gated_result["crop"] == "Eggplant", f"Expected Eggplant, got {gated_result['crop']}"
    assert "cultural" in gated_result["remediation"], "Eggplant remediation missing cultural guidance"
