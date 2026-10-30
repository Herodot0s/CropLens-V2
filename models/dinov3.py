"""
models/dinov3.py - DINOv3 ViT-B/16 with 2D Axial RoPE Positional Embeddings
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0003, ADR-0007, ADR-0014
"""

import math
from typing import Tuple, Optional
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch import Tensor


def rope_rotate_half(x: Tensor) -> Tensor:
    x1, x2 = x.chunk(2, dim=-1)
    return torch.cat((-x2, x1), dim=-1)


def rope_apply(x: Tensor, sin: Tensor, cos: Tensor) -> Tensor:
    return (x * cos) + (rope_rotate_half(x) * sin)


class RopePositionEmbedding(nn.Module):
    def __init__(
        self,
        embed_dim: int = 768,
        num_heads: int = 12,
        base: float = 100.0,
        dtype: torch.dtype = torch.bfloat16,
    ):
        super().__init__()
        assert embed_dim % (4 * num_heads) == 0
        D_head = embed_dim // num_heads
        self.D_head = D_head
        self.base = base
        self.dtype = dtype
        self.register_buffer(
            "periods",
            torch.empty(D_head // 4, dtype=dtype),
            persistent=True,
        )
        if base is not None:
            periods = base ** (
                2 * torch.arange(D_head // 4, dtype=dtype) / (D_head // 2)
            )
            self.periods.data.copy_(periods)

    def forward(self, H: int, W: int, device: Optional[torch.device] = None, dtype: Optional[torch.dtype] = None) -> Tuple[Tensor, Tensor]:
        dev = self.periods.device if device is None else device
        dt = self.periods.dtype if dtype is None else dtype
        coords_h = torch.arange(0.5, H, device=dev, dtype=dt) / H
        coords_w = torch.arange(0.5, W, device=dev, dtype=dt) / W
        coords = torch.stack(torch.meshgrid(coords_h, coords_w, indexing="ij"), dim=-1).flatten(0, 1)
        coords = 2.0 * coords - 1.0
        angles = 2.0 * math.pi * coords[:, :, None] / self.periods.to(device=dev, dtype=dt)[None, None, :]
        angles = angles.flatten(1, 2).tile(2)
        cos = torch.cos(angles)
        sin = torch.sin(angles)
        return sin, cos


class LayerScale(nn.Module):
    def __init__(self, dim: int, init_values: float = 1e-5):
        super().__init__()
        self.gamma = nn.Parameter(torch.full((dim,), fill_value=init_values))

    def forward(self, x: Tensor) -> Tensor:
        return x * self.gamma


class PatchEmbed(nn.Module):
    def __init__(self, patch_size: int = 16, in_chans: int = 3, embed_dim: int = 768):
        super().__init__()
        self.patch_size = patch_size
        self.proj = nn.Conv2d(in_chans, embed_dim, kernel_size=patch_size, stride=patch_size)

    def forward(self, x: Tensor) -> Tuple[Tensor, int, int]:
        B, C, H, W = x.shape
        x = self.proj(x)
        pH, pW = x.shape[2], x.shape[3]
        x = x.flatten(2).transpose(1, 2)  # B, HW, C
        return x, pH, pW


class Mlp(nn.Module):
    def __init__(self, in_features: int = 768, hidden_features: int = 3072, drop: float = 0.0):
        super().__init__()
        self.fc1 = nn.Linear(in_features, hidden_features)
        self.act = nn.GELU()
        self.fc2 = nn.Linear(hidden_features, in_features)
        self.drop = nn.Dropout(drop)

    def forward(self, x: Tensor) -> Tensor:
        x = self.fc1(x)
        x = self.act(x)
        x = self.drop(x)
        x = self.fc2(x)
        x = self.drop(x)
        return x


class SelfAttention(nn.Module):
    def __init__(self, dim: int = 768, num_heads: int = 12, qkv_bias: bool = True, drop: float = 0.0):
        super().__init__()
        self.num_heads = num_heads
        self.head_dim = dim // num_heads
        self.scale = self.head_dim ** -0.5
        self.qkv = nn.Linear(dim, dim * 3, bias=qkv_bias)
        self.qkv.register_buffer("bias_mask", torch.ones(dim * 3), persistent=True)
        self.proj = nn.Linear(dim, dim)
        self.drop = nn.Dropout(drop)

    def forward(self, x: Tensor, rope: Optional[Tuple[Tensor, Tensor]] = None) -> Tensor:
        B, N, C = x.shape
        qkv = self.qkv(x)
        qkv = qkv.reshape(B, N, 3, self.num_heads, self.head_dim).permute(2, 0, 3, 1, 4)
        q, k, v = qkv[0], qkv[1], qkv[2]  # [B, heads, N, head_dim]

        if rope is not None:
            sin, cos = rope
            # sin, cos have shape [HW, head_dim]
            # prefix: 1 CLS token + 4 storage tokens = 5
            prefix = int(N - sin.shape[0])
            if prefix > 0:
                q_pref = q[:, :, :prefix, :]
                k_pref = k[:, :, :prefix, :]
                q_patch = rope_apply(q[:, :, prefix:, :], sin[None, None, :, :].to(q.dtype), cos[None, None, :, :].to(q.dtype))
                k_patch = rope_apply(k[:, :, prefix:, :], sin[None, None, :, :].to(k.dtype), cos[None, None, :, :].to(k.dtype))
                q = torch.cat((q_pref, q_patch), dim=2)
                k = torch.cat((k_pref, k_patch), dim=2)
            else:
                q = rope_apply(q, sin[None, None, :, :].to(q.dtype), cos[None, None, :, :].to(q.dtype))
                k = rope_apply(k, sin[None, None, :, :].to(k.dtype), cos[None, None, :, :].to(k.dtype))

        attn = F.scaled_dot_product_attention(q, k, v, dropout_p=self.drop.p if self.training else 0.0)
        attn = attn.transpose(1, 2).reshape(B, N, C)
        out = self.proj(attn)
        out = self.drop(out)
        return out


class SelfAttentionBlock(nn.Module):
    def __init__(self, dim: int = 768, num_heads: int = 12, ffn_ratio: float = 4.0, drop: float = 0.0):
        super().__init__()
        self.norm1 = nn.LayerNorm(dim, eps=1e-6)
        self.attn = SelfAttention(dim=dim, num_heads=num_heads, drop=drop)
        self.ls1 = LayerScale(dim)
        self.norm2 = nn.LayerNorm(dim, eps=1e-6)
        self.mlp = Mlp(in_features=dim, hidden_features=int(dim * ffn_ratio), drop=drop)
        self.ls2 = LayerScale(dim)

    def forward(self, x: Tensor, rope: Optional[Tuple[Tensor, Tensor]] = None) -> Tensor:
        x = x + self.ls1(self.attn(self.norm1(x), rope=rope))
        x = x + self.ls2(self.mlp(self.norm2(x)))
        return x


class DinoVisionTransformer(nn.Module):
    def __init__(
        self,
        img_size: int = 512,
        patch_size: int = 16,
        in_chans: int = 3,
        embed_dim: int = 768,
        depth: int = 12,
        num_heads: int = 12,
        n_storage_tokens: int = 4,
        drop_rate: float = 0.0,
    ):
        super().__init__()
        self.embed_dim = embed_dim
        self.num_heads = num_heads
        self.patch_size = patch_size
        self.n_storage_tokens = n_storage_tokens

        self.patch_embed = PatchEmbed(patch_size=patch_size, in_chans=in_chans, embed_dim=embed_dim)
        self.cls_token = nn.Parameter(torch.zeros(1, 1, embed_dim))
        self.storage_tokens = nn.Parameter(torch.zeros(1, n_storage_tokens, embed_dim))
        self.mask_token = nn.Parameter(torch.zeros(1, embed_dim))

        self.rope_embed = RopePositionEmbedding(
            embed_dim=embed_dim,
            num_heads=num_heads,
            base=100.0,
            dtype=torch.bfloat16,
        )

        self.blocks = nn.ModuleList([
            SelfAttentionBlock(dim=embed_dim, num_heads=num_heads, drop=drop_rate)
            for _ in range(depth)
        ])
        self.norm = nn.LayerNorm(embed_dim, eps=1e-6)

    def forward_features(self, x: Tensor) -> Tensor:
        B = x.shape[0]
        tokens, pH, pW = self.patch_embed(x)
        cls_tokens = self.cls_token.expand(B, -1, -1)
        storage_tokens = self.storage_tokens.expand(B, -1, -1)
        x = torch.cat((cls_tokens, storage_tokens, tokens), dim=1)

        # Compute 2D RoPE positional frequencies for pH x pW grid
        rope = self.rope_embed(H=pH, W=pW, device=x.device, dtype=x.dtype)

        for blk in self.blocks:
            x = blk(x, rope=rope)

        x = self.norm(x)
        # Return CLS token embedding
        return x[:, 0]

    def forward(self, x: Tensor) -> Tensor:
        return self.forward_features(x)


def load_dinov3_vitb16(
    checkpoint_path: str = "dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth",
    device: str = "cpu",
) -> DinoVisionTransformer:
    model = DinoVisionTransformer()
    ckpt = torch.load(checkpoint_path, map_location="cpu")
    # Clean keys if nested
    state_dict = ckpt if isinstance(ckpt, dict) and "cls_token" in ckpt else ckpt.get("model", ckpt)

    # Remap bias_mask if needed or copy weights
    model_keys = set(model.state_dict().keys())
    matched_dict = {}
    for k, v in state_dict.items():
        if k in model_keys:
            matched_dict[k] = v
        elif k.endswith("attn.qkv.bias_mask"):
            # Set buffer
            matched_dict[k] = v

    msg = model.load_state_dict(matched_dict, strict=False)
    print(f"Loaded DINOv3 backbone: {len(matched_dict)} keys loaded. Missing: {msg.missing_keys}")
    model.to(device)
    return model
