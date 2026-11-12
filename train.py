"""
train.py - DINOv3 Foliar Representation & ArcMargin Fine-Tuning Pipeline
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0003, ADR-0004, ADR-0007, ADR-0008, ADR-0009, ADR-0012
"""

import os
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
) -> Dict[str, Any]:
    out_path = Path(output_dir)
    out_path.mkdir(exist_ok=True, parents=True)

    if device_str is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(device_str)

    print(f"Executing training pipeline on device: {device}")

    # 1. Data Loaders
    train_loader, val_loader, test_loader, class_counts = get_data_loaders(
        manifest_path=manifest_path,
        batch_size=batch_size,
        max_train_samples=max_train_samples,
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

    best_val_acc = 0.0

    # -------------------------------------------------------------
    # Phase 1: Linear Warmup of ArcMargin Head (ADR-0012)
    # Backbone completely frozen for warmup_epochs
    # -------------------------------------------------------------
    print(f"=== Phase 1: Warmup of ArcMargin Head ({warmup_epochs} epochs) ===")
    for p in model.parameters():
        p.requires_grad = False

    warmup_optimizer = AdamW(classifier.parameters(), lr=1e-3, weight_decay=1e-4)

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
        model, classifier, base_lr=1e-4, head_lr=1e-3, decay_rate=0.75, unfreeze_from_block=unfreeze_from_block
    )
    scheduler = CosineAnnealingLR(optimizer, T_max=finetune_epochs, eta_min=1e-6)

    for epoch in range(1, finetune_epochs + 1):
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

        # Validation
        model.eval()
        classifier.eval()
        val_correct = 0
        val_total = 0
        with torch.no_grad():
            for v_idx, (images, targets, _) in enumerate(val_loader):
                if max_train_batches is not None and v_idx >= max_train_batches:
                    break
                images, targets = images.to(device), targets.to(device)
                with torch.amp.autocast(device_type=device_type, enabled=use_amp, dtype=torch.bfloat16):
                    features = model(images)
                    logits, _ = classifier(features)
                preds = logits.argmax(dim=-1)
                val_correct += (preds == targets).sum().item()
                val_total += targets.size(0)

        val_acc = val_correct / max(val_total, 1)
        print(f"\nEpoch [{epoch}/{finetune_epochs}] Train Loss: {train_loss:.4f} Train Acc: {train_acc:.2%} | Val Acc: {val_acc:.2%}")

        # Save best checkpoints
        if val_acc >= best_val_acc or epoch == finetune_epochs:
            best_val_acc = val_acc
            torch.save(model.state_dict(), out_path / "best_model.pth")
            torch.save(classifier.state_dict(), out_path / "best_classifier.pth")
            print(f"--> Saved best checkpoints at epoch {epoch} with Val Acc: {val_acc:.2%}")

    return {
        "best_val_acc": best_val_acc,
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
    )


if __name__ == "__main__":
    main()
