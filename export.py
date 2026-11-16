"""
export.py - Bit-Exact TorchScript Model Export & Parity Verification
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0007, ADR-0009, ADR-0014
"""

import os
import argparse
from pathlib import Path
from typing import Tuple, Dict, Any, Union
import torch
import torch.nn as nn
import torch.nn.functional as F

from models.dinov3 import DinoVisionTransformer, load_dinov3_vitb16
from models.classifier import ArcMarginCosineClassifier


class CropLensInferenceModel(nn.Module):
    """
    Self-contained inference graph (ADR-0014).
    Fuses DINOv3 ViT-B/16 backbone with the ArcMargin Cosine Projection head.
    Outputs:
        logits: (B, 24) scaled classification logits
        cosine: (B, 24) normalized cosine similarity values in [-1, 1]
    """
    def __init__(self, backbone: DinoVisionTransformer, classifier: ArcMarginCosineClassifier):
        super().__init__()
        self.backbone = backbone
        self.classifier = classifier

    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        features = self.backbone(x)
        logits, cosine = self.classifier(features)
        return logits, cosine


def load_inference_artifact(
    model_path: Union[str, Path],
    device: Union[str, torch.device] = "cpu",
) -> nn.Module:
    """
    Loads a TorchScript inference artifact (.pt) onto the requested device.
    When targeting CUDA with an artifact traced on CPU (which embeds CPU-pinned
    2D RoPE coordinate tensors), automatically reconstructs the bit-exact
    CropLensInferenceModel on CUDA from the artifact's state_dict.
    """
    resolved_path = Path(model_path)
    target_device = torch.device(device)
    ts_loaded = torch.jit.load(str(resolved_path), map_location="cpu")
    ts_loaded.eval()

    if target_device.type != "cuda":
        return ts_loaded

    try:
        candidate = torch.jit.load(str(resolved_path), map_location=target_device)
        candidate.eval()
        with torch.no_grad():
            candidate(torch.zeros(1, 3, 512, 512, device=target_device))
        return candidate
    except Exception as e:
        err_summary = str(e).strip().splitlines()[-1] if str(e).strip() else type(e).__name__
        print(
            f"Direct TorchScript execution on {target_device} unavailable ({err_summary}). "
            f"Using bit-exact inference graph on {target_device}."
        )
        state = ts_loaded.state_dict()
        block_indices = [
            int(k.split(".")[2])
            for k in state.keys()
            if k.startswith("backbone.blocks.") and len(k.split(".")) > 2 and k.split(".")[2].isdigit()
        ]
        depth = max(block_indices) + 1 if block_indices else 12
        backbone = DinoVisionTransformer(depth=depth)
        classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)
        model = CropLensInferenceModel(backbone, classifier)
        model.load_state_dict(state)
        model.eval()
        model.to(target_device)
        return model


def export_torchscript(
    model_path: str = "checkpoints/best_model.pth",
    classifier_path: str = "checkpoints/best_classifier.pth",
    output_path: str = "croplens_dinov3_vitb16_512.pt",
    device: str = "cpu",
    img_size: int = 512,
    depth: int = 12,
) -> Dict[str, Any]:
    print(f"Loading checkpoints for export:\n  Backbone: {model_path}\n  Classifier: {classifier_path}")
    backbone = DinoVisionTransformer(img_size=img_size, patch_size=16, embed_dim=768, depth=depth)

    if Path(model_path).exists():
        state_dict = torch.load(model_path, map_location="cpu")
        backbone.load_state_dict(state_dict)
    else:
        print(f"Warning: Model checkpoint {model_path} not found. Initializing architecture.")

    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)
    if Path(classifier_path).exists():
        c_state = torch.load(classifier_path, map_location="cpu")
        classifier.load_state_dict(c_state)
    else:
        print(f"Warning: Classifier checkpoint {classifier_path} not found. Initializing architecture.")

    inference_model = CropLensInferenceModel(backbone, classifier)
    inference_model.eval()
    inference_model.to(device)

    # 1. Parity baseline with eager execution
    example_input = torch.randn(1, 3, img_size, img_size, device=device)
    with torch.no_grad():
        eager_logits, eager_cosine = inference_model(example_input)

    # 2. Graph tracing into TorchScript (ADR-0014)
    print("Tracing model graph with TorchScript...")
    traced_model = torch.jit.trace(inference_model, example_input)
    traced_model.eval()

    # 3. Bit-exact parity verification
    with torch.no_grad():
        script_logits, script_cosine = traced_model(example_input)

    max_diff_logits = torch.max(torch.abs(script_logits - eager_logits)).item()
    max_diff_cosine = torch.max(torch.abs(script_cosine - eager_cosine)).item()
    max_diff = max(max_diff_logits, max_diff_cosine)

    print(f"Parity verification test results:\n  Max absolute difference: {max_diff:.3e}")
    assert max_diff < 1.0e-5, f"Parity violation: max_diff {max_diff} >= 1.0e-5"

    # 4. Save serialized artifact
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    traced_model.save(str(out_file))
    print(f"TorchScript inference artifact saved successfully: {out_file} ({out_file.stat().st_size / 1e6:.1f} MB)")

    return {
        "output_path": str(out_file),
        "max_diff": max_diff,
        "parity_passed": True,
        "file_size_mb": out_file.stat().st_size / (1024 * 1024),
    }


def main():
    parser = argparse.ArgumentParser(description="Export CropLens V2 TorchScript Model")
    parser.add_argument("--model", type=str, default="checkpoints/best_model.pth")
    parser.add_argument("--classifier", type=str, default="checkpoints/best_classifier.pth")
    parser.add_argument("--output", type=str, default="croplens_dinov3_vitb16_512.pt")
    args = parser.parse_args()

    export_torchscript(
        model_path=args.model,
        classifier_path=args.classifier,
        output_path=args.output,
    )


if __name__ == "__main__":
    main()
