"""
models/classifier.py - ArcMargin Cosine Classifier & Class-Balanced Focal Loss
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0004, ADR-0009, ADR-0010
"""

import math
from typing import Optional, List, Dict, Tuple
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch import Tensor


class ArcMarginCosineClassifier(nn.Module):
    """
    ArcMargin Cosine Classifier Head (ADR-0009).
    Normalizes feature embeddings and class weights onto a unit hypersphere
    and enforces an angular separation margin penalty (s=16.0, m=0.30).
    Supports K sub-centers per class (default k_subcenters=3) to capture intra-class
    phenotypic foliar lesion variations while preventing norm drift.
    """
    def __init__(
        self,
        in_features: int = 768,
        num_classes: int = 24,
        scale: float = 16.0,
        margin: float = 0.30,
        easy_margin: bool = False,
        k_subcenters: int = 3,
    ):
        super().__init__()
        self.in_features = in_features
        self.num_classes = num_classes
        self.scale = scale
        self.margin = margin
        self.easy_margin = easy_margin
        self.k_subcenters = k_subcenters

        if k_subcenters > 1:
            self.weight = nn.Parameter(torch.empty(num_classes, k_subcenters, in_features))
            nn.init.xavier_uniform_(self.weight.view(num_classes * k_subcenters, in_features))
        else:
            self.weight = nn.Parameter(torch.empty(num_classes, in_features))
            nn.init.xavier_uniform_(self.weight)

        self.cos_m = math.cos(margin)
        self.sin_m = math.sin(margin)
        self.th = math.cos(math.pi - margin)
        self.mm = math.sin(math.pi - margin) * margin

    def _load_from_state_dict(
        self, state_dict, prefix, local_metadata, strict, missing_keys, unexpected_keys, error_msgs
    ):
        key = prefix + "weight"
        if key in state_dict:
            loaded_weight = state_dict[key]
            if self.weight.dim() == 3 and loaded_weight.dim() == 2:
                state_dict[key] = loaded_weight.unsqueeze(1).repeat(1, self.k_subcenters, 1)
            elif self.weight.dim() == 2 and loaded_weight.dim() == 3:
                state_dict[key] = loaded_weight[:, 0, :]
        super()._load_from_state_dict(
            state_dict, prefix, local_metadata, strict, missing_keys, unexpected_keys, error_msgs
        )

    def forward(self, x: Tensor, targets: Optional[Tensor] = None) -> Tuple[Tensor, Tensor]:
        """
        Forward pass.
        Returns:
            logits: scaled logits (B, num_classes) for loss or softmax probabilities
            cosine: unscaled normalized cosine similarity (B, num_classes) in range [-1, 1]
        """
        x_norm = F.normalize(x, p=2, dim=-1)

        if self.weight.dim() == 3:
            w_norm = F.normalize(self.weight, p=2, dim=-1)
            w_flat = w_norm.view(self.num_classes * self.k_subcenters, self.in_features)
            cos_all = F.linear(x_norm, w_flat).view(-1, self.num_classes, self.k_subcenters)
            cosine, _ = torch.max(cos_all, dim=-1)
        else:
            w_norm = F.normalize(self.weight, p=2, dim=-1)
            cosine = F.linear(x_norm, w_norm)

        cosine = torch.clamp(cosine, -1.0 + 1e-7, 1.0 - 1e-7)

        if self.training and targets is not None:
            sine = torch.sqrt(1.0 - torch.square(cosine))
            phi = cosine * self.cos_m - sine * self.sin_m

            if self.easy_margin:
                phi = torch.where(cosine > 0, phi, cosine)
            else:
                phi = torch.where(cosine > self.th, phi, cosine - self.mm)

            one_hot = torch.zeros_like(cosine)
            one_hot.scatter_(1, targets.view(-1, 1).long(), 1.0)
            output = (one_hot * phi) + ((1.0 - one_hot) * cosine)
            output = output * self.scale
            return output, cosine
        else:
            output = cosine * self.scale
            return output, cosine


class ClassBalancedFocalLoss(nn.Module):
    """
    Class-Balanced Focal Loss (ADR-0004).
    Weights losses based on effective number of samples: En = (1 - beta) / (1 - beta^Ny).
    Applies focal modulation (1 - pt)^gamma to focus on hard ambiguous foliar lesions.
    """
    def __init__(
        self,
        samples_per_class: List[int],
        beta: float = 0.999,
        gamma: float = 2.0,
        device: Optional[torch.device] = None,
    ):
        super().__init__()
        self.beta = beta
        self.gamma = gamma

        effective_num = [1.0 - (beta ** n) for n in samples_per_class]
        weights = [(1.0 - beta) / max(en, 1e-8) for en in effective_num]
        total_w = sum(weights)
        num_classes = len(samples_per_class)
        norm_weights = [w / total_w * num_classes for w in weights]

        self.register_buffer(
            "class_weights",
            torch.tensor(norm_weights, dtype=torch.float32, device=device),
            persistent=True,
        )

    def forward(self, logits: Tensor, targets: Tensor) -> Tensor:
        ce_loss = F.cross_entropy(logits, targets, reduction="none")
        pt = torch.exp(-ce_loss)
        focal_loss = ((1.0 - pt) ** self.gamma) * ce_loss

        weights = self.class_weights[targets]
        balanced_focal = weights * focal_loss
        return balanced_focal.mean()
