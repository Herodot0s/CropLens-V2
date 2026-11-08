"""
scripts/reproduce_and_minimise.py - Phase 2: Reproduce and Minimise
Tests 3 image variants across field photos:
1. Full image with raw bilinear resize to 512x512 (current behavior).
2. Aspect-ratio preserved image (letterbox/pad to 512x512).
3. Tightly cropped leaf lesion (removing background clutter like hands, soil, or sky).
"""

from pathlib import Path
from PIL import Image
import torch
import torch.nn.functional as F
from diagnostic_engine import FoliarDiagnosticEngine


def letterbox_pad(img: Image.Image, size=(512, 512), fill=(0, 0, 0)) -> Image.Image:
    w, h = img.size
    scale = min(size[0] / w, size[1] / h)
    nw, nh = int(w * scale), int(h * scale)
    img_resized = img.resize((nw, nh), Image.Resampling.BILINEAR)
    pad_w = (size[0] - nw) // 2
    pad_h = (size[1] - nh) // 2
    padded = Image.new("RGB", size, fill)
    padded.paste(img_resized, (pad_w, pad_h))
    return padded


def crop_tight_lesion(img: Image.Image) -> Image.Image:
    w, h = img.size
    # Focus on central 50% bounding box to isolate disease lesions from background
    left = int(w * 0.25)
    top = int(h * 0.25)
    right = int(w * 0.75)
    bottom = int(h * 0.75)
    return img.crop((left, top, right, bottom))


def evaluate_variant(engine: FoliarDiagnosticEngine, img: Image.Image):
    views = engine._prepare_views(img)
    batch = torch.stack(views).to(engine.device)
    with torch.no_grad():
        out = engine.model(batch)
        if isinstance(out, (tuple, list)):
            cosines = out[1]
        else:
            cosines = out
    avg_cosine = cosines.mean(dim=0)
    peak_cosine = float(avg_cosine.max().item())
    argmax_cls = int(avg_cosine.argmax().item())
    probs = F.softmax(avg_cosine * 16.0, dim=-1)
    softmax_conf = float(probs[argmax_cls].item())
    diag = engine.diagnose(img)
    return {
        "peak_cosine": peak_cosine,
        "is_ood": diag["is_ood"],
        "argmax_cls": argmax_cls,
        "crop": diag["crop"],
        "condition": diag["condition"],
        "softmax_conf": softmax_conf,
    }


def main():
    engine = FoliarDiagnosticEngine(device="cpu")
    test_images = sorted(list(Path("tests/fixtures/internet_images").glob("*.*")))

    print("\n" + "=" * 80)
    print("PHASE 2 REPRODUCTION AND MINIMISATION MATRIX")
    print("=" * 80)

    for img_path in test_images:
        orig_img = Image.open(img_path).convert("RGB")
        w, h = orig_img.size

        v1_img = orig_img # _prepare_views applies raw resize to 512x512
        v2_img = letterbox_pad(orig_img)
        v3_img = crop_tight_lesion(orig_img)

        r1 = evaluate_variant(engine, v1_img)
        r2 = evaluate_variant(engine, v2_img)
        r3 = evaluate_variant(engine, v3_img)

        print(f"\nTarget Photo: {img_path.name} (Original: {w}x{h})")
        print(f"  [Variant 1: Raw Bilinear Resize 512x512]")
        print(f"    Peak Cosine: {r1['peak_cosine']:.4f} | is_ood: {r1['is_ood']} | Softmax Conf: {r1['softmax_conf']:.4f} | Pred: {r1['crop']} - {r1['condition']}")
        print(f"  [Variant 2: Aspect-Ratio Letterbox/Pad 512x512]")
        print(f"    Peak Cosine: {r2['peak_cosine']:.4f} | is_ood: {r2['is_ood']} | Softmax Conf: {r2['softmax_conf']:.4f} | Pred: {r2['crop']} - {r2['condition']}")
        print(f"  [Variant 3: Tightly Cropped Central Lesion]")
        print(f"    Peak Cosine: {r3['peak_cosine']:.4f} | is_ood: {r3['is_ood']} | Softmax Conf: {r3['softmax_conf']:.4f} | Pred: {r3['crop']} - {r3['condition']}")

    print("\n" + "=" * 80)


if __name__ == "__main__":
    main()
