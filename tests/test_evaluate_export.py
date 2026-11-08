import json
import shutil
from pathlib import Path
import pytest
from PIL import Image
import torch

from evaluate import (
    build_parser,
    compute_metrics_from_confusion_matrix,
    render_confusion_matrix_png,
)
from export import export_torchscript, CropLensInferenceModel
from models.dinov3 import DinoVisionTransformer
from models.classifier import ArcMarginCosineClassifier

SCRATCH_DIR = Path("tests/_test_scratch")


def setup_function():
    if SCRATCH_DIR.exists():
        shutil.rmtree(SCRATCH_DIR, ignore_errors=True)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)


def teardown_function():
    if SCRATCH_DIR.exists():
        shutil.rmtree(SCRATCH_DIR, ignore_errors=True)


def test_compute_metrics_and_gates():
    # 24x24 diagonal matrix (perfect predictions)
    cm = [[0] * 24 for _ in range(24)]
    for i in range(24):
        cm[i][i] = 100

    metrics = compute_metrics_from_confusion_matrix(cm)
    assert metrics["top1_accuracy"] == 1.0
    assert metrics["macro_f1"] == 1.0
    assert metrics["recall_floor"] == 1.0
    assert metrics["gates"]["all_passed"] is True

    # Imperfect matrix that fails gates
    cm_bad = [[1] * 24 for _ in range(24)]
    bad_metrics = compute_metrics_from_confusion_matrix(cm_bad)
    assert bad_metrics["gates"]["all_passed"] is False


def test_render_confusion_matrix_png():
    cm = [[0] * 24 for _ in range(24)]
    for i in range(24):
        cm[i][i] = 50
    cm[0][1] = 5  # minor confusion

    out_png = SCRATCH_DIR / "nested" / "reports" / "test_cm.png"
    render_confusion_matrix_png(cm, str(out_png), img_size=480)

    assert out_png.exists()
    with Image.open(out_png) as img:
        assert img.size == (480, 480)
        assert img.format == "PNG"


def test_evaluate_cli_defaults_and_options():
    parser = build_parser()
    defaults = parser.parse_args([])
    assert defaults.metrics_out == "reports/metrics.json"
    assert defaults.cm_out == "reports/confusion_matrix.png"

    custom_out = parser.parse_args([
        "--output-metrics", "custom/out_metrics.json",
        "--output-cm", "custom/out_cm.png",
    ])
    assert custom_out.metrics_out == "custom/out_metrics.json"
    assert custom_out.cm_out == "custom/out_cm.png"


def test_torchscript_export_and_bit_exact_parity():
    # Setup small model for fast test
    backbone = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=2)
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)

    model_ckpt = SCRATCH_DIR / "test_model.pth"
    classifier_ckpt = SCRATCH_DIR / "test_classifier.pth"
    out_pt = SCRATCH_DIR / "test_artifact.pt"

    torch.save(backbone.state_dict(), model_ckpt)
    torch.save(classifier.state_dict(), classifier_ckpt)

    result = export_torchscript(
        model_path=str(model_ckpt),
        classifier_path=str(classifier_ckpt),
        output_path=str(out_pt),
        device="cpu",
        img_size=512,
        depth=2,
    )

    assert result["parity_passed"] is True
    assert result["max_diff"] < 1.0e-5
    assert out_pt.exists()

    # Load back the TorchScript model and verify execution
    loaded_script = torch.jit.load(str(out_pt))
    test_x = torch.randn(2, 3, 512, 512)
    with torch.no_grad():
        out_logits, out_cosine = loaded_script(test_x)

    assert out_logits.shape == (2, 24)
    assert out_cosine.shape == (2, 24)
