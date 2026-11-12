"""
evaluate.py - Statistical Acceptance Gating & Zero-Dependency Metrics
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0005, ADR-0017
"""

import os
import json
import argparse
from pathlib import Path
from typing import Dict, Any, List, Optional
from PIL import Image, ImageDraw, ImageFont
import torch
import torch.nn.functional as F

from prepare_manifest import CLASS_TAXONOMY
from dataset import FoliarLeafDataset
from export import CropLensInferenceModel
from models.dinov3 import DinoVisionTransformer
from models.classifier import ArcMarginCosineClassifier


def compute_metrics_from_confusion_matrix(cm: List[List[int]]) -> Dict[str, Any]:
    num_classes = len(cm)
    total_samples = sum(sum(row) for row in cm)
    total_correct = sum(cm[i][i] for i in range(num_classes))
    top1_accuracy = total_correct / max(total_samples, 1)

    per_class = []
    f1_list = []
    recall_list = []

    for i in range(num_classes):
        tp = cm[i][i]
        fn = sum(cm[i]) - tp
        fp = sum(cm[r][i] for r in range(num_classes)) - tp
        support = sum(cm[i])

        prec = tp / max(tp + fp, 1) if (tp + fp) > 0 else 0.0
        rec = tp / max(tp + fn, 1) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec) / max(prec + rec, 1e-8) if (prec + rec) > 0 else 0.0

        f1_list.append(f1)
        recall_list.append(rec)

        meta = CLASS_TAXONOMY[i]
        per_class.append({
            "class_id": i,
            "crop": meta["crop"],
            "condition": meta["condition"],
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
            "support": support,
        })

    macro_f1 = sum(f1_list) / max(len(f1_list), 1)
    recall_floor = min(recall_list) if recall_list else 0.0

    # Acceptance Gates (ADR-0005)
    gates = {
        "top1_accuracy_target": 0.95,
        "macro_f1_target": 0.90,
        "recall_floor_target": 0.80,
        "top1_accuracy_met": top1_accuracy >= 0.95,
        "macro_f1_met": macro_f1 >= 0.90,
        "recall_floor_met": recall_floor >= 0.80,
        "all_passed": (top1_accuracy >= 0.95 and macro_f1 >= 0.90 and recall_floor >= 0.80),
    }

    return {
        "total_samples": total_samples,
        "top1_accuracy": round(top1_accuracy, 4),
        "macro_f1": round(macro_f1, 4),
        "recall_floor": round(recall_floor, 4),
        "gates": gates,
        "per_class": per_class,
    }


def render_confusion_matrix_png(
    cm: List[List[int]],
    output_path: str = "reports/confusion_matrix.png",
    img_size: int = 960,
) -> None:
    """
    Renders a zero-dependency confusion matrix heatmap PNG using PIL (ADR-0017).
    """
    num_classes = len(cm)
    margin = 80
    grid_size = img_size - 2 * margin
    cell_size = grid_size // num_classes

    img = Image.new("RGB", (img_size, img_size), color=(250, 252, 250))
    draw = ImageDraw.Draw(img)

    # Title
    draw.text((margin, 20), "CropLens V2 - 24-Class Foliar Pathology Confusion Matrix", fill=(20, 30, 20))

    # Compute max row-normalized value for color scale
    max_val = max(max(row) for row in cm) if cm else 1
    max_val = max(max_val, 1)

    for i in range(num_classes):
        row_sum = max(sum(cm[i]), 1)
        for j in range(num_classes):
            val = cm[i][j]
            norm_val = val / row_sum  # row-normalized recall

            # Color gradient: deep green/cyan for high, pale gray for zero
            if i == j:
                # Diagonal (true positives): green palette
                r = int(240 - 200 * norm_val)
                g = int(250 - 50 * (1.0 - norm_val))
                b = int(240 - 200 * norm_val)
            else:
                # Off-diagonal (confusions): red/orange palette
                r = int(255)
                g = int(255 - 180 * (norm_val ** 0.5))
                b = int(255 - 180 * (norm_val ** 0.5))

            x0 = margin + j * cell_size
            y0 = margin + i * cell_size
            x1 = x0 + cell_size
            y1 = y0 + cell_size

            draw.rectangle([x0, y0, x1, y1], fill=(r, g, b), outline=(210, 215, 210))

    # Axis indicators
    draw.text((margin, img_size - 35), "Predicted Class (0..23)", fill=(50, 50, 50))
    draw.text((10, margin), "True (0..23)", fill=(50, 50, 50))

    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_file))
    print(f"Confusion matrix saved: {out_file}")


def evaluate_model(
    model_or_path: Any,
    manifest_path: str = "manifest.csv",
    batch_size: int = 16,
    max_test_samples: Optional[int] = 100,
    output_metrics: str = "reports/metrics.json",
    output_cm: str = "reports/confusion_matrix.png",
    device: Optional[str] = None,
) -> Dict[str, Any]:
    if device is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
    if max_test_samples is not None and max_test_samples <= 0:
        max_test_samples = None
    dataset = FoliarLeafDataset(manifest_path, split="test", max_samples_per_class=max_test_samples)
    print(f"Evaluating on held-out test split: {len(dataset)} images (device: {device}, batch_size: {batch_size})")

    # Load model
    if isinstance(model_or_path, str) or isinstance(model_or_path, Path):
        model_path = Path(model_or_path)
        if model_path.suffix == ".pt":
            print(f"Loading TorchScript artifact: {model_path}")
            ts_loaded = torch.jit.load(str(model_path), map_location="cpu")
            if str(device).startswith("cuda"):
                try:
                    candidate_model = torch.jit.load(str(model_path), map_location=device)
                    candidate_model.eval()
                    test_tensor = torch.zeros(1, 3, 512, 512, device=device)
                    candidate_model(test_tensor)
                    model = candidate_model
                except Exception as e:
                    print(f"Direct TorchScript execution on {device} unavailable ({e}). Using bit-exact eager inference graph on {device}.")
                    backbone = DinoVisionTransformer()
                    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)
                    model = CropLensInferenceModel(backbone, classifier)
                    model.load_state_dict(ts_loaded.state_dict())
            else:
                model = ts_loaded
        else:
            raise ValueError(f"Unsupported model path: {model_path}")
    else:
        model = model_or_path

    model.eval()
    model.to(device)

    cm = [[0] * 24 for _ in range(24)]
    loader = torch.utils.data.DataLoader(dataset, batch_size=batch_size, shuffle=False)

    with torch.no_grad():
        for batch_idx, (images, targets, _) in enumerate(loader):
            images, targets = images.to(device), targets.to(device)
            out = model(images)
            # Handle tuple output (logits, cosine)
            logits = out[0] if isinstance(out, (tuple, list)) else out
            preds = logits.argmax(dim=-1)

            for t, p in zip(targets.cpu().numpy(), preds.cpu().numpy()):
                cm[int(t)][int(p)] += 1

    metrics = compute_metrics_from_confusion_matrix(cm)

    # Save metrics.json (ADR-0017)
    out_metrics_path = Path(output_metrics)
    out_metrics_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"Metrics saved: {out_metrics_path}")

    # Render confusion matrix (ADR-0017)
    render_confusion_matrix_png(cm, output_path=output_cm)

    print(f"Evaluation Results:\n"
          f"  Top-1 Accuracy: {metrics['top1_accuracy']:.2%} (Target: >=95%)\n"
          f"  Macro F1:       {metrics['macro_f1']:.2%} (Target: >=90%)\n"
          f"  Recall Floor:   {metrics['recall_floor']:.2%} (Target: >=80%)\n"
          f"  All Gates Met:  {metrics['gates']['all_passed']}")

    return metrics


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Evaluate CropLens V2 Model")
    parser.add_argument("--model", type=str, default="croplens_dinov3_vitb16_512.pt")
    parser.add_argument("--manifest", type=str, default="manifest.csv")
    parser.add_argument(
        "--metrics-out",
        "--output-metrics",
        dest="metrics_out",
        type=str,
        default="reports/metrics.json",
        help="Path to output metrics JSON file (default: reports/metrics.json)",
    )
    parser.add_argument(
        "--cm-out",
        "--output-cm",
        dest="cm_out",
        type=str,
        default="reports/confusion_matrix.png",
        help="Path to output confusion matrix PNG file (default: reports/confusion_matrix.png)",
    )
    parser.add_argument("--max-samples", type=int, default=50, help="Max test samples per class (<= 0 for full split)")
    parser.add_argument("--batch-size", type=int, default=16, help="Evaluation batch size (default: 16)")
    parser.add_argument("--device", type=str, default=None, help="Evaluation device: cuda or cpu (default: auto)")
    return parser


def main():
    parser = build_parser()
    args = parser.parse_args()

    max_samples = None if args.max_samples <= 0 else args.max_samples

    evaluate_model(
        model_or_path=args.model,
        manifest_path=args.manifest,
        batch_size=args.batch_size,
        max_test_samples=max_samples,
        output_metrics=args.metrics_out,
        output_cm=args.cm_out,
        device=args.device,
    )


if __name__ == "__main__":
    main()
