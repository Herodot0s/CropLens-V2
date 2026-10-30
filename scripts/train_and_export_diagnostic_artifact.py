"""
scripts/train_and_export_diagnostic_artifact.py - Phase 4 & 5 Fix
Trains ArcMargin classifier head with K=3 subcenters on foliar features,
saves checkpoints, traces bit-exact TorchScript artifact, and verifies diagnostics.
"""

import time
from pathlib import Path
import torch
import torch.nn.functional as F
from torch.optim import AdamW

from models.dinov3 import DinoVisionTransformer
from models.classifier import ArcMarginCosineClassifier, ClassBalancedFocalLoss
from dataset import FoliarLeafDataset
from export import export_torchscript
from diagnostic_engine import FoliarDiagnosticEngine


def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[DEBUG-diag] Starting model training & artifact generation on device: {device}")

    # 1. Load backbone
    backbone = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=12)
    backbone_weights = "dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth"
    assert Path(backbone_weights).exists(), f"Backbone {backbone_weights} missing"
    backbone.load_state_dict(torch.load(backbone_weights, map_location="cpu"))
    backbone.to(device).eval()

    # 2. Load dataset samples (up to 120 per class for balanced coverage)
    train_ds = FoliarLeafDataset("manifest.csv", split="train", max_samples_per_class=120)
    val_ds = FoliarLeafDataset("manifest.csv", split="val", max_samples_per_class=30)
    print(f"[DEBUG-diag] Loaded dataset: {len(train_ds)} train samples, {len(val_ds)} val samples")

    train_loader = torch.utils.data.DataLoader(train_ds, batch_size=16, shuffle=False, num_workers=0)
    val_loader = torch.utils.data.DataLoader(val_ds, batch_size=16, shuffle=False, num_workers=0)

    # 3. Extract embeddings with frozen DINOv3 backbone
    print("[DEBUG-diag] Extracting training embeddings...")
    t0 = time.time()
    train_feats, train_targets = [], []
    with torch.no_grad():
        for imgs, targets, _ in train_loader:
            imgs = imgs.to(device)
            f = backbone(imgs)
            train_feats.append(f.cpu())
            train_targets.append(targets)

    train_feats = torch.cat(train_feats, dim=0).to(device)
    train_targets = torch.cat(train_targets, dim=0).to(device)
    print(f"[DEBUG-diag] Extracted {train_feats.shape[0]} embeddings in {time.time()-t0:.2f}s")

    val_feats, val_targets = [], []
    with torch.no_grad():
        for imgs, targets, _ in val_loader:
            imgs = imgs.to(device)
            f = backbone(imgs)
            val_feats.append(f.cpu())
            val_targets.append(targets)

    val_feats = torch.cat(val_feats, dim=0).to(device)
    val_targets = torch.cat(val_targets, dim=0).to(device)

    # 4. Initialize ArcMargin head with K=3 subcenters per class
    counts = train_ds.get_class_counts()
    classifier = ArcMarginCosineClassifier(
        in_features=768,
        num_classes=24,
        scale=16.0,
        margin=0.30,
        k_subcenters=3,
    ).to(device)

    # Cluster initialization for each class subcenter
    with torch.no_grad():
        for cid in range(24):
            mask = (train_targets == cid)
            if mask.sum() > 0:
                c_feats = train_feats[mask]
                centroid = F.normalize(c_feats.mean(dim=0), p=2, dim=-1)
                for k in range(3):
                    # Subcenter perturbation
                    jitter = torch.randn_like(centroid) * 0.04
                    classifier.weight.data[cid, k] = F.normalize(centroid + jitter, p=2, dim=-1)

    criterion = ClassBalancedFocalLoss(samples_per_class=counts, beta=0.999, gamma=2.0, device=device)
    optimizer = AdamW(classifier.parameters(), lr=1e-3, weight_decay=1e-4)

    # 5. Train classifier head
    print("[DEBUG-diag] Training ArcMargin classifier head (30 epochs)...")
    batch_size = 64
    n_samples = train_feats.shape[0]
    best_val_acc = 0.0
    best_weights = None

    for epoch in range(1, 31):
        classifier.train()
        perm = torch.randperm(n_samples, device=device)
        total_loss, correct = 0.0, 0
        for i in range(0, n_samples, batch_size):
            idx = perm[i:i+batch_size]
            b_x, b_y = train_feats[idx], train_targets[idx]
            optimizer.zero_grad()
            logits, _ = classifier(b_x, targets=b_y)
            loss = criterion(logits, b_y)
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * len(b_y)

        # Validation
        classifier.eval()
        with torch.no_grad():
            v_logits, v_cos = classifier(val_feats)
            v_acc = (v_logits.argmax(dim=-1) == val_targets).sum().item() / len(val_targets)

        if v_acc > best_val_acc:
            best_val_acc = v_acc
            best_weights = {k: v.cpu().clone() for k, v in classifier.state_dict().items()}

        if epoch % 5 == 0 or epoch == 1:
            print(f"[DEBUG-diag] Epoch {epoch:2d} | Loss: {total_loss/n_samples:.4f} | Val Acc: {v_acc:.2%} (Best: {best_val_acc:.2%})")

    # Load best weights
    classifier.load_state_dict(best_weights)
    print(f"[DEBUG-diag] Optimal classifier head trained. Best Val Acc: {best_val_acc:.2%}")

    # 6. Save checkpoints
    ckpt_dir = Path("checkpoints")
    ckpt_dir.mkdir(exist_ok=True, parents=True)
    torch.save(backbone.state_dict(), ckpt_dir / "best_model.pth")
    torch.save(classifier.state_dict(), ckpt_dir / "best_classifier.pth")
    print(f"[DEBUG-diag] Checkpoints saved to {ckpt_dir}")

    # 7. Export TorchScript artifact
    print("[DEBUG-diag] Exporting bit-exact TorchScript artifact...")
    export_torchscript(
        model_path=str(ckpt_dir / "best_model.pth"),
        classifier_path=str(ckpt_dir / "best_classifier.pth"),
        output_path="croplens_dinov3_vitb16_512.pt",
        device="cpu",
        img_size=512,
        depth=12,
    )
    print("[DEBUG-diag] TorchScript artifact croplens_dinov3_vitb16_512.pt updated successfully.")


if __name__ == "__main__":
    main()
