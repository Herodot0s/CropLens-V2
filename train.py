"""
train.py - DINOv3 Foliar Representation & ArcMargin Fine-Tuning Pipeline
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0003, ADR-0004, ADR-0007, ADR-0008, ADR-0009, ADR-0012
"""

import os
import json
import math
import time
import argparse
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple
import torch
import torch.nn as nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR

from models.dinov3 import load_dinov3_vitb16, DinoVisionTransformer
from models.classifier import ArcMarginCosineClassifier, ClassBalancedFocalLoss
from dataset import get_data_loaders


def compute_validation_gate_metrics(cm: List[List[int]]) -> Dict[str, Any]:
    """
    Computes Top-1 Accuracy, active-class Macro F1, active-class Recall Floor,
    and Model Acceptance Gate composite score (ADR-0005, ADR-0029).
    Only classes with support > 0 in `cm` contribute to Macro F1 and Recall Floor
    so sparse/smoke validation splits do not get penalized by absent classes.
    """
    num_classes = len(cm)
    total_samples = sum(sum(row) for row in cm)
    total_correct = sum(cm[i][i] for i in range(num_classes))
    val_acc = total_correct / total_samples if total_samples > 0 else 0.0

    f1_list: List[float] = []
    recall_pairs: List[Tuple[int, float]] = []

    for i in range(num_classes):
        support = sum(cm[i])
        if support <= 0:
            continue
        tp = cm[i][i]
        fn = support - tp
        fp = sum(cm[r][i] for r in range(num_classes)) - tp

        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2.0 * prec * rec) / (prec + rec) if (prec + rec) > 0 else 0.0

        f1_list.append(f1)
        recall_pairs.append((i, rec))

    val_macro_f1 = sum(f1_list) / len(f1_list) if f1_list else 0.0
    if recall_pairs:
        worst_class_id, val_recall_floor = min(recall_pairs, key=lambda pair: pair[1])
    else:
        worst_class_id, val_recall_floor = None, 0.0

    gates_passed = bool(
        total_samples > 0
        and val_acc >= 0.95
        and val_macro_f1 >= 0.90
        and val_recall_floor >= 0.80
    )
    gate_score = (0.5 * val_macro_f1) + (0.5 * val_recall_floor) + (1.0 if gates_passed else 0.0)

    return {
        "val_acc": val_acc,
        "val_macro_f1": val_macro_f1,
        "val_recall_floor": val_recall_floor,
        "worst_class_id": worst_class_id,
        "gates_passed": gates_passed,
        "gate_score": gate_score,
    }


def configure_parameter_unfreezing(
    model: DinoVisionTransformer,
    unfreeze_from_block: int = 4,
) -> None:
    """
    Parameter-efficient fine-tuning (ADR-0003).
    Freezes patch embeddings, tokens, and lower transformer blocks (0..unfreeze_from_block-1).
    Unfreezes upper transformer blocks (default blocks 4..11, 8 blocks) and LayerNorm.
    """
    # Freeze patch embeddings and prefix tokens
    for param in model.patch_embed.parameters():
        param.requires_grad = False
    model.cls_token.requires_grad = False
    model.storage_tokens.requires_grad = False
    model.mask_token.requires_grad = False

    # Freeze lower blocks
    for i, blk in enumerate(model.blocks):
        if i < unfreeze_from_block:
            for p in blk.parameters():
                p.requires_grad = False
        else:
            for p in blk.parameters():
                p.requires_grad = True

    # Final LayerNorm
    for p in model.norm.parameters():
        p.requires_grad = True


def build_optimizer_and_llrd(
    model: DinoVisionTransformer,
    classifier: ArcMarginCosineClassifier,
    base_lr: float = 1e-4,
    head_lr: float = 1e-3,
    decay_rate: float = 0.75,
    weight_decay: float = 1e-4,
    unfreeze_from_block: Optional[int] = 4,
) -> AdamW:
    """
    Builds optimizer with Layer-wise Learning Rate Decay (ADR-0012).
    Supports 8-stage LLRD for blocks 4..11 (default unfreeze_from_block=4) or automatic inspection:
    Block 4: base_lr * (0.75^7)
    ...
    Block 11: base_lr * (0.75^0)
    Norm: base_lr
    Classifier: head_lr
    """
    if unfreeze_from_block is None:
        unfrozen = [i for i, blk in enumerate(model.blocks) if any(p.requires_grad for p in blk.parameters())]
        start_block = unfrozen[0] if unfrozen else 4
    else:
        start_block = unfreeze_from_block

    param_groups = []
    total_blocks = len(model.blocks)
    for i in range(start_block, total_blocks):
        stage = total_blocks - 1 - i  # 11->0, 10->1, ..., 4->7
        stage_lr = base_lr * (decay_rate ** stage)
        block_params = [p for p in model.blocks[i].parameters() if p.requires_grad]
        if block_params:
            param_groups.append({"params": block_params, "lr": stage_lr, "weight_decay": weight_decay})

    # Norm
    norm_params = [p for p in model.norm.parameters() if p.requires_grad]
    if norm_params:
        param_groups.append({"params": norm_params, "lr": base_lr, "weight_decay": weight_decay})

    # ArcMargin Classifier Head
    param_groups.append({"params": list(classifier.parameters()), "lr": head_lr, "weight_decay": weight_decay})

    return AdamW(param_groups)


def run_training(
    manifest_path: str = "manifest.csv",
    backbone_checkpoint: str = "dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth",
    classifier_checkpoint: Optional[str] = None,
    warmup_epochs: int = 2,
    finetune_epochs: int = 8,
    batch_size: int = 8,
    max_train_samples: int = 1500,
    max_train_batches: Optional[int] = None,
    output_dir: str = "checkpoints",
    device_str: Optional[str] = None,
    unfreeze_from_block: int = 4,
    base_lr: float = 1e-4,
    head_lr: float = 1e-3,
    auto_scale_lr: bool = False,
    num_workers: int = 0,
    pin_memory: bool = False,
    selection_metric: str = "gate",
    telemetry_out: Optional[str] = None,
) -> Dict[str, Any]:
    if selection_metric not in ("gate", "val_acc"):
        raise ValueError(f"Unsupported selection_metric: {selection_metric}. Expected 'gate' or 'val_acc'.")

    out_path = Path(output_dir)
    out_path.mkdir(exist_ok=True, parents=True)

    if device_str is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(device_str)

    if device.type == "cuda":
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True
        torch.cuda.reset_peak_memory_stats(device)
        device_name = torch.cuda.get_device_name(device)
        vram_total_mb = round(torch.cuda.get_device_properties(device).total_memory / (1024 * 1024), 2)
    else:
        device_name = "CPU"
        vram_total_mb = 0.0

    lr_scale = math.sqrt(batch_size / 8.0) if (auto_scale_lr and batch_size > 8) else 1.0
    effective_base_lr = base_lr * lr_scale
    effective_head_lr = head_lr * lr_scale
    effective_max_train_samples = None if (max_train_samples is not None and max_train_samples <= 0) else max_train_samples

    print(
        f"Executing training pipeline on device: {device} ({device_name}) | "
        f"batch_size={batch_size} | base_lr={effective_base_lr:.2e} | head_lr={effective_head_lr:.2e} | "
        f"selection={selection_metric}"
    )

    train_start_time = time.perf_counter()

    # 1. Data Loaders
    train_loader, val_loader, test_loader, class_counts = get_data_loaders(
        manifest_path=manifest_path,
        batch_size=batch_size,
        num_workers=num_workers,
        max_train_samples=effective_max_train_samples,
        pin_memory=pin_memory,
    )
    print(f"Train batches: {len(train_loader)} | Val batches: {len(val_loader)}")

    # 2. Model & Classifier
    model = load_dinov3_vitb16(backbone_checkpoint, device=str(device))
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30).to(device)
    if classifier_checkpoint and Path(classifier_checkpoint).exists():
        print(f"Loading classifier checkpoint: {classifier_checkpoint}")
        c_state = torch.load(classifier_checkpoint, map_location=device)
        classifier.load_state_dict(c_state)

    # 3. Loss function (ADR-0004)
    criterion = ClassBalancedFocalLoss(samples_per_class=class_counts, beta=0.999, gamma=2.0, device=device)

    use_amp = (device.type == "cuda")
    device_type = "cuda" if use_amp else "cpu"
    scaler = torch.amp.GradScaler(device_type, enabled=use_amp)

    best_score = -1.0
    best_epoch = 0
    best_val_acc = 0.0
    best_val_macro_f1 = 0.0
    best_val_recall_floor = 0.0
    best_gates_passed = False
    epoch_history: List[Dict[str, Any]] = []

    # -------------------------------------------------------------
    # Phase 1: Linear Warmup of ArcMargin Head (ADR-0012)
    # Backbone completely frozen for warmup_epochs
    # -------------------------------------------------------------
    print(f"=== Phase 1: Warmup of ArcMargin Head ({warmup_epochs} epochs) ===")
    for p in model.parameters():
        p.requires_grad = False

    warmup_optimizer = AdamW(classifier.parameters(), lr=effective_head_lr, weight_decay=1e-4)

    for epoch in range(1, warmup_epochs + 1):
        model.eval()
        classifier.train()
        total_loss = 0.0
        correct = 0
        total = 0

        for batch_idx, (images, targets, _) in enumerate(train_loader):
            if max_train_batches is not None and batch_idx >= max_train_batches:
                break
            images, targets = images.to(device), targets.to(device)
            warmup_optimizer.zero_grad()

            with torch.amp.autocast(device_type=device_type, enabled=use_amp, dtype=torch.bfloat16):
                with torch.no_grad():
                    features = model(images)
                logits, _ = classifier(features, targets=targets)
                loss = criterion(logits, targets)

            scaler.scale(loss).backward()
            scaler.step(warmup_optimizer)
            scaler.update()

            total_loss += loss.item() * targets.size(0)
            preds = logits.argmax(dim=-1)
            correct += (preds == targets).sum().item()
            total += targets.size(0)
            print(f"Warmup [Epoch {epoch} | Batch {batch_idx+1}/{len(train_loader)}] Loss: {loss.item():.4f}", end="\r")

        epoch_loss = total_loss / max(total, 1)
        epoch_acc = correct / max(total, 1)
        print(f"\nWarmup Epoch [{epoch}/{warmup_epochs}] - Loss: {epoch_loss:.4f} - Acc: {epoch_acc:.2%}")

    # -------------------------------------------------------------
    # Phase 2: Fine-Tuning Upper Blocks (4..11) with 8-Stage LLRD (ADR-0012)
    # -------------------------------------------------------------
    print(f"=== Phase 2: Fine-Tuning Upper Blocks {unfreeze_from_block}..11 ({finetune_epochs} epochs) ===")
    configure_parameter_unfreezing(model, unfreeze_from_block=unfreeze_from_block)
    optimizer = build_optimizer_and_llrd(
        model,
        classifier,
        base_lr=effective_base_lr,
        head_lr=effective_head_lr,
        decay_rate=0.75,
        unfreeze_from_block=unfreeze_from_block,
    )
    scheduler = CosineAnnealingLR(optimizer, T_max=max(finetune_epochs, 1), eta_min=1e-6)

    for epoch in range(1, finetune_epochs + 1):
        epoch_start = time.perf_counter()
        model.train()
        classifier.train()
        total_loss = 0.0
        correct = 0
        total = 0

        for batch_idx, (images, targets, _) in enumerate(train_loader):
            if max_train_batches is not None and batch_idx >= max_train_batches:
                break
            images, targets = images.to(device), targets.to(device)
            optimizer.zero_grad()

            with torch.amp.autocast(device_type=device_type, enabled=use_amp, dtype=torch.bfloat16):
                features = model(images)
                logits, _ = classifier(features, targets=targets)
                loss = criterion(logits, targets)

            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()

            total_loss += loss.item() * targets.size(0)
            preds = logits.argmax(dim=-1)
            correct += (preds == targets).sum().item()
            total += targets.size(0)
            print(f"FineTune [Epoch {epoch} | Batch {batch_idx+1}/{len(train_loader)}] Loss: {loss.item():.4f}", end="\r")

        scheduler.step()
        train_loss = total_loss / max(total, 1)
        train_acc = correct / max(total, 1)

        # Validation with full 24-class confusion matrix for gate-aware selection
        model.eval()
        classifier.eval()
        val_cm = [[0] * 24 for _ in range(24)]
        with torch.no_grad():
            for v_idx, (images, targets, _) in enumerate(val_loader):
                if max_train_batches is not None and v_idx >= max_train_batches:
                    break
                images, targets = images.to(device), targets.to(device)
                with torch.amp.autocast(device_type=device_type, enabled=use_amp, dtype=torch.bfloat16):
                    features = model(images)
                    logits, _ = classifier(features)
                preds = logits.argmax(dim=-1)
                for t, p in zip(targets.cpu().tolist(), preds.cpu().tolist()):
                    val_cm[t][p] += 1

        val_metrics = compute_validation_gate_metrics(val_cm)
        val_acc = val_metrics["val_acc"]
        val_macro_f1 = val_metrics["val_macro_f1"]
        val_recall_floor = val_metrics["val_recall_floor"]
        worst_class_id = val_metrics["worst_class_id"]
        gates_passed = val_metrics["gates_passed"]
        gate_score = val_metrics["gate_score"]

        epoch_time_s = round(time.perf_counter() - epoch_start, 2)
        epoch_peak_vram_mb = (
            round(torch.cuda.max_memory_allocated(device) / (1024 * 1024), 2)
            if device.type == "cuda"
            else 0.0
        )

        epoch_history.append({
            "epoch": epoch,
            "train_loss": round(train_loss, 4),
            "train_acc": round(train_acc, 4),
            "val_acc": round(val_acc, 4),
            "val_macro_f1": round(val_macro_f1, 4),
            "val_recall_floor": round(val_recall_floor, 4),
            "worst_class_id": worst_class_id,
            "gates_passed": gates_passed,
            "gate_score": round(gate_score, 4),
            "epoch_time_s": epoch_time_s,
            "peak_vram_mb": epoch_peak_vram_mb,
        })

        print(
            f"\nEpoch [{epoch}/{finetune_epochs}] Train Loss: {train_loss:.4f} Train Acc: {train_acc:.2%} | "
            f"Val Acc: {val_acc:.2%} | Val Macro F1: {val_macro_f1:.2%} | "
            f"Val Recall Floor: {val_recall_floor:.2%} (Class {worst_class_id}) | "
            f"Gates: {'PASS' if gates_passed else 'FAIL'} | Time: {epoch_time_s:.1f}s | Peak VRAM: {epoch_peak_vram_mb:.0f} MB"
        )

        # Save best checkpoints using gate-aware or val_acc selection
        current_score = gate_score if selection_metric == "gate" else val_acc
        if epoch == 1 or current_score >= best_score:
            best_score = current_score
            best_epoch = epoch
            best_val_acc = val_acc
            best_val_macro_f1 = val_macro_f1
            best_val_recall_floor = val_recall_floor
            best_gates_passed = gates_passed
            torch.save(model.state_dict(), out_path / "best_model.pth")
            torch.save(classifier.state_dict(), out_path / "best_classifier.pth")
            print(
                f"--> Saved best checkpoints at epoch {epoch} "
                f"(selection={selection_metric}, score={current_score:.4f}, Val Acc={val_acc:.2%}, "
                f"Macro F1={val_macro_f1:.2%}, Recall Floor={val_recall_floor:.2%})"
            )

    total_training_time_s = round(time.perf_counter() - train_start_time, 2)
    peak_vram_mb = (
        round(torch.cuda.max_memory_allocated(device) / (1024 * 1024), 2)
        if device.type == "cuda"
        else 0.0
    )

    telemetry_payload = {
        "hardware": {
            "device": str(device),
            "device_name": device_name,
            "vram_total_mb": vram_total_mb,
            "peak_vram_mb": peak_vram_mb,
        },
        "hyperparameters": {
            "batch_size": batch_size,
            "warmup_epochs": warmup_epochs,
            "finetune_epochs": finetune_epochs,
            "max_train_samples": effective_max_train_samples,
            "base_lr": base_lr,
            "head_lr": head_lr,
            "auto_scale_lr": auto_scale_lr,
            "effective_base_lr": effective_base_lr,
            "effective_head_lr": effective_head_lr,
            "unfreeze_from_block": unfreeze_from_block,
            "num_workers": num_workers,
            "pin_memory": pin_memory,
            "selection_metric": selection_metric,
        },
        "summary": {
            "total_training_time_s": total_training_time_s,
            "best_epoch": best_epoch,
            "best_val_acc": round(best_val_acc, 4),
            "best_val_macro_f1": round(best_val_macro_f1, 4),
            "best_val_recall_floor": round(best_val_recall_floor, 4),
            "best_gates_passed": best_gates_passed,
        },
        "epochs": epoch_history,
    }

    default_telemetry_path = out_path / "training_telemetry.json"
    with open(default_telemetry_path, "w", encoding="utf-8") as f:
        json.dump(telemetry_payload, f, indent=2)

    if telemetry_out:
        custom_telemetry_path = Path(telemetry_out)
        custom_telemetry_path.parent.mkdir(parents=True, exist_ok=True)
        if custom_telemetry_path.resolve() != default_telemetry_path.resolve():
            with open(custom_telemetry_path, "w", encoding="utf-8") as f:
                json.dump(telemetry_payload, f, indent=2)

    return {
        "best_val_acc": best_val_acc,
        "best_val_macro_f1": best_val_macro_f1,
        "best_val_recall_floor": best_val_recall_floor,
        "best_gates_passed": best_gates_passed,
        "best_epoch": best_epoch,
        "peak_vram_mb": peak_vram_mb,
        "total_training_time_s": total_training_time_s,
        "effective_base_lr": effective_base_lr,
        "effective_head_lr": effective_head_lr,
        "telemetry_path": str(telemetry_out or default_telemetry_path),
        "best_model_path": str(out_path / "best_model.pth"),
        "best_classifier_path": str(out_path / "best_classifier.pth"),
    }


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="CropLens V2 Model Fine-Tuning Pipeline")
    parser.add_argument("--manifest", type=str, default="manifest.csv")
    parser.add_argument("--backbone", type=str, default="dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth")
    parser.add_argument("--classifier-checkpoint", type=str, default=None)
    parser.add_argument("--warmup-epochs", type=int, default=2)
    parser.add_argument("--finetune-epochs", type=int, default=8)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--max-train-samples", type=int, default=1500)
    parser.add_argument("--max-train-batches", type=int, default=None)
    parser.add_argument("--output-dir", type=str, default="checkpoints")
    parser.add_argument("--unfreeze-from-block", type=int, default=4)
    parser.add_argument("--base-lr", type=float, default=1e-4)
    parser.add_argument("--head-lr", type=float, default=1e-3)
    parser.add_argument("--auto-scale-lr", action="store_true", default=False)
    parser.add_argument("--num-workers", type=int, default=0)
    parser.add_argument("--pin-memory", action="store_true", default=False)
    parser.add_argument("--selection-metric", type=str, default="gate", choices=["gate", "val_acc"])
    parser.add_argument("--telemetry-out", type=str, default=None)
    return parser


def main():
    parser = build_arg_parser()
    args = parser.parse_args()

    run_training(
        manifest_path=args.manifest,
        backbone_checkpoint=args.backbone,
        classifier_checkpoint=args.classifier_checkpoint,
        warmup_epochs=args.warmup_epochs,
        finetune_epochs=args.finetune_epochs,
        batch_size=args.batch_size,
        max_train_samples=args.max_train_samples,
        max_train_batches=args.max_train_batches,
        output_dir=args.output_dir,
        unfreeze_from_block=args.unfreeze_from_block,
        base_lr=args.base_lr,
        head_lr=args.head_lr,
        auto_scale_lr=args.auto_scale_lr,
        num_workers=args.num_workers,
        pin_memory=args.pin_memory,
        selection_metric=args.selection_metric,
        telemetry_out=args.telemetry_out,
    )


if __name__ == "__main__":
    main()
