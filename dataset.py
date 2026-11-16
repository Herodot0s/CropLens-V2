"""
dataset.py - Foliar-Safe Dataset Loading & Sqrt Class Sampling
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0004, ADR-0008, ADR-0016
"""

import os
import csv
import random
from pathlib import Path
from typing import List, Dict, Tuple, Optional, Callable
from PIL import Image, ImageEnhance, ImageFilter
import torch
from torch.utils.data import Dataset, DataLoader, WeightedRandomSampler
import torchvision.transforms.functional as TF


class FoliarSafeAugmentation:
    """
    Foliar-Safe Color-Preserving Augmentations (ADR-0008, ADR-0027).
    Strict zero hue shift (Delta Hue = 0.0), dihedral D4 rotations/reflections,
    mild brightness/contrast scaling (0.85 - 1.15), random scale-crop framing (65% - 100%),
    mild optical defocus blur (Gaussian radius 0.5 - 1.2, probability 0.25),
    and botanical pathology Cutout/GridMask (16x16 to 32x32 patches, normalized tensor value 0.0, zero chromatic distortion).
    """
    def __init__(
        self,
        is_train: bool = True,
        img_size: int = 512,
        cutout_prob: float = 0.5,
        min_patch_size: int = 16,
        max_patch_size: int = 32,
        num_cutout_patches: Tuple[int, int] = (1, 3),
        min_scale: float = 0.65,
        max_scale: float = 1.0,
        blur_prob: float = 0.25,
        min_blur_radius: float = 0.5,
        max_blur_radius: float = 1.2,
    ):
        self.is_train = is_train
        self.img_size = img_size
        self.cutout_prob = cutout_prob
        self.min_patch_size = min_patch_size
        self.max_patch_size = max_patch_size
        self.num_cutout_patches = num_cutout_patches
        self.min_scale = min_scale
        self.max_scale = max_scale
        self.blur_prob = blur_prob
        self.min_blur_radius = min_blur_radius
        self.max_blur_radius = max_blur_radius
        self.last_scale = 1.0
        self.last_blur_radius: Optional[float] = None
        self.mean = [0.485, 0.456, 0.406]
        self.std = [0.229, 0.224, 0.225]

    def apply_scale_crop(
        self,
        img: Image.Image,
        scale: Optional[float] = None,
    ) -> Image.Image:
        """
        Random scale-crop framing (65%–100% of image dimensions) before resizing to 512x512.
        Learns scale and framing invariance while preserving aspect ratio.
        """
        if not self.is_train:
            return img

        w, h = img.size
        if scale is None:
            scale = random.uniform(self.min_scale, self.max_scale)

        if scale >= 1.0:
            return img

        crop_w = max(1, min(int(round(w * scale)), w))
        crop_h = max(1, min(int(round(h * scale)), h))
        max_x = w - crop_w
        max_y = h - crop_h
        left = random.randint(0, max_x) if max_x > 0 else 0
        top = random.randint(0, max_y) if max_y > 0 else 0

        return img.crop((left, top, left + crop_w, top + crop_h))

    def apply_defocus_blur(
        self,
        img: Image.Image,
        radius: Optional[float] = None,
    ) -> Image.Image:
        """
        Mild optical defocus blur (Gaussian, radius 0.5–1.2, probability 0.25).
        Simulates hand-held mobile phone shake and focal plane variance (ADR-0027).
        """
        if radius is None:
            radius = random.uniform(self.min_blur_radius, self.max_blur_radius)
        return img.filter(ImageFilter.GaussianBlur(radius=radius))

    def apply_botanical_cutout(
        self,
        tensor: torch.Tensor,
        min_patch_size: Optional[int] = None,
        max_patch_size: Optional[int] = None,
        num_patches: Optional[int] = None,
    ) -> torch.Tensor:
        """
        Botanical pathology Cutout / GridMask regularizer (ADR-0008).
        Masks random small patches (16x16 to 32x32) with normalized tensor value 0.0
        (zero chromatic distortion, representing the ImageNet channel mean).
        This preserves natural foliar pigment ratios (RGB relations) across healthy and
        chlorotic leaf tissue while regularizing the model to force distributed lesion attention.
        """
        min_sz = min_patch_size if min_patch_size is not None else self.min_patch_size
        max_sz = max_patch_size if max_patch_size is not None else self.max_patch_size

        if tensor.dim() == 4:
            for b in range(tensor.size(0)):
                self.apply_botanical_cutout(
                    tensor[b],
                    min_patch_size=min_sz,
                    max_patch_size=max_sz,
                    num_patches=num_patches,
                )
            return tensor

        _, H, W = tensor.shape
        if num_patches is None:
            count = random.randint(self.num_cutout_patches[0], self.num_cutout_patches[1])
        else:
            count = num_patches

        for _ in range(count):
            patch_h = random.randint(min_sz, max_sz)
            patch_w = random.randint(min_sz, max_sz)
            top = random.randint(0, max(0, H - patch_h))
            left = random.randint(0, max(0, W - patch_w))
            tensor[:, top:top + patch_h, left:left + patch_w] = 0.0

        return tensor

    apply_cutout = apply_botanical_cutout

    def apply_gridmask(
        self,
        tensor: torch.Tensor,
        patch_size: int = 16,
        grid_size: int = 64,
        offset_h: Optional[int] = None,
        offset_w: Optional[int] = None,
    ) -> torch.Tensor:
        """
        Botanical GridMask regularizer: masks periodic patches of 16x16 to 32x32
        with normalized value 0.0 (zero chromatic distortion).
        """
        if tensor.dim() == 4:
            for b in range(tensor.size(0)):
                self.apply_gridmask(
                    tensor[b],
                    patch_size=patch_size,
                    grid_size=grid_size,
                    offset_h=offset_h,
                    offset_w=offset_w,
                )
            return tensor

        _, H, W = tensor.shape
        off_h = random.randint(0, grid_size) if offset_h is None else offset_h
        off_w = random.randint(0, grid_size) if offset_w is None else offset_w

        for top in range(off_h - grid_size, H, grid_size):
            for left in range(off_w - grid_size, W, grid_size):
                t0 = max(0, top)
                t1 = min(H, top + patch_size)
                l0 = max(0, left)
                l1 = min(W, left + patch_size)
                if t1 > t0 and l1 > l0:
                    tensor[:, t0:t1, l0:l1] = 0.0

        return tensor

    def __call__(self, img: Image.Image) -> torch.Tensor:
        if self.is_train:
            # 1. Random scale-crop framing (65%–100% of image dimensions) before resizing to 512x512
            scale = random.uniform(self.min_scale, self.max_scale)
            img = self.apply_scale_crop(img, scale=scale)
            self.last_scale = scale
        else:
            self.last_scale = 1.0
            self.last_blur_radius = None

        # 2. Resize to target resolution (512x512)
        img = img.resize((self.img_size, self.img_size), Image.Resampling.BILINEAR)

        if self.is_train:
            # 3. Dihedral D4 symmetries (ADR-0008)
            # Random horizontal flip
            if random.random() > 0.5:
                img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            # Random vertical flip
            if random.random() > 0.5:
                img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            # Random 90-degree rotations
            rot_choice = random.choice([0, 90, 180, 270])
            if rot_choice != 0:
                img = img.rotate(rot_choice)

            # 4. Mild brightness and contrast scaling (+- 0.15), zero hue shift!
            if random.random() > 0.5:
                b_factor = random.uniform(0.85, 1.15)
                img = ImageEnhance.Brightness(img).enhance(b_factor)
            if random.random() > 0.5:
                c_factor = random.uniform(0.85, 1.15)
                img = ImageEnhance.Contrast(img).enhance(c_factor)

            # 5. Mild optical defocus blur (Gaussian radius 0.5 - 1.2, probability 0.25)
            if self.blur_prob > 0.0 and random.random() < self.blur_prob:
                radius = random.uniform(self.min_blur_radius, self.max_blur_radius)
                img = self.apply_defocus_blur(img, radius=radius)
                self.last_blur_radius = radius
            else:
                self.last_blur_radius = None

        # 6. Convert to tensor and normalize
        tensor = TF.to_tensor(img)
        tensor = TF.normalize(tensor, mean=self.mean, std=self.std)

        # 7. Botanical pathology Cutout/GridMask for training (16x16 to 32x32 patches)
        if self.is_train and (self.cutout_prob > 0.0 and random.random() < self.cutout_prob):
            tensor = self.apply_botanical_cutout(tensor)

        return tensor


class FoliarLeafDataset(Dataset):
    """
    Dataset reading from canonical manifest.csv (ADR-0016).
    """
    def __init__(
        self,
        manifest_path: str = "manifest.csv",
        split: str = "train",
        transform: Optional[Callable] = None,
        max_samples_per_class: Optional[int] = None,
    ):
        self.manifest_path = Path(manifest_path)
        self.split = split
        self.transform = transform or FoliarSafeAugmentation(is_train=(split == "train"))
        self.records: List[Dict] = []

        if not self.manifest_path.exists():
            raise FileNotFoundError(f"Manifest not found: {self.manifest_path}")

        by_class: Dict[int, List[Dict]] = {}
        with open(self.manifest_path, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                if row["split"] == split:
                    cid = int(row["class_id"])
                    by_class.setdefault(cid, []).append(row)

        for cid in sorted(by_class.keys()):
            rows = by_class[cid]
            if max_samples_per_class is not None and len(rows) > max_samples_per_class:
                rows = rows[:max_samples_per_class]
            self.records.extend(rows)

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx: int) -> Tuple[torch.Tensor, int, str]:
        item = self.records[idx]
        image_path = item["image_path"]
        class_id = int(item["class_id"])

        try:
            with Image.open(image_path) as img:
                img = img.convert("RGB")
                tensor = self.transform(img)
        except Exception as e:
            # Fallback if image fails to open
            tensor = torch.zeros((3, 512, 512), dtype=torch.float32)

        return tensor, class_id, image_path

    def get_class_counts(self) -> List[int]:
        counts = [0] * 24
        for r in self.records:
            counts[int(r["class_id"])] += 1
        return counts


def build_sqrt_sampler(dataset: FoliarLeafDataset, num_samples_per_epoch: Optional[int] = None) -> WeightedRandomSampler:
    """
    Square-root class frequency sampling: p_y proportional to sqrt(N_y) (ADR-0004).
    Sample weight w_i = 1 / sqrt(N_{y_i}).
    """
    counts = dataset.get_class_counts()
    sample_weights = []
    for r in dataset.records:
        cid = int(r["class_id"])
        c_count = max(counts[cid], 1)
        # Sqrt frequency sampling weight
        w = 1.0 / (c_count ** 0.5)
        sample_weights.append(w)

    num_samples = num_samples_per_epoch or len(dataset)
    return WeightedRandomSampler(
        weights=sample_weights,
        num_samples=num_samples,
        replacement=True,
    )


def get_data_loaders(
    manifest_path: str = "manifest.csv",
    batch_size: int = 8,
    num_workers: int = 0,
    max_train_samples: Optional[int] = 1500,
    max_val_samples: Optional[int] = None,
    max_test_samples: Optional[int] = None,
    pin_memory: bool = False,
) -> Tuple[DataLoader, DataLoader, DataLoader, List[int]]:
    train_dataset = FoliarLeafDataset(manifest_path, split="train", max_samples_per_class=max_train_samples)
    val_dataset = FoliarLeafDataset(manifest_path, split="val", max_samples_per_class=max_val_samples)
    test_dataset = FoliarLeafDataset(manifest_path, split="test", max_samples_per_class=max_test_samples)

    train_sampler = build_sqrt_sampler(train_dataset)

    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        sampler=train_sampler,
        num_workers=num_workers,
        pin_memory=pin_memory,
    )
    val_loader = DataLoader(
        val_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=pin_memory,
    )
    test_loader = DataLoader(
        test_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=pin_memory,
    )

    class_counts = train_dataset.get_class_counts()
    return train_loader, val_loader, test_loader, class_counts
