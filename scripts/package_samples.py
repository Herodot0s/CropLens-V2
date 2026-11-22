import argparse
import json
import os
from pathlib import Path
from PIL import Image


REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "tests" / "fixtures" / "internet_images"
DST_DIR = REPO_ROOT / "web" / "public" / "samples"

IMAGE_MAPPING = {
    "Tomato-bacterial-internet.jpg": "tomato-bacterial-spot.jpg",
    "Tomato-septoria leaf spot-internet.jpg": "tomato-septoria-leaf-spot.jpg",
    "eggplant Phytophthora Blight.jpeg": "eggplant-phytophthora-blight.jpg",
}


def load_existing_saliency_matrix(sample_id: str) -> list[list[float]] | None:
    """Loads existing 16x16 saliency_matrix from disk so packaged sample telemetry is preserved."""
    json_path = DST_DIR / f"{sample_id}.json"
    if not json_path.exists():
        return None
    data = json.loads(json_path.read_text(encoding="utf-8"))
    matrix = data.get("saliency_matrix")
    if isinstance(matrix, list) and len(matrix) >= 16:
        return matrix
    return None


def build_samples() -> list[dict]:
    """Builds the 4 packaged demo leaf sample records using everyday QC Taglish copy."""
    return [
        {
            "id": "tomato-bacterial-spot",
            "title": "Tomato Bacterial Spot",
            "title_fil": "Bacterial Spot sa Kamatis",
            "crop": "Tomato",
            "crop_fil": "Kamatis",
            "condition": "Bacterial Spot",
            "scientific_name": "Solanum lycopersicum (Xanthomonas perforans)",
            "vernacular_name": "Bacterial Spot sa Kamatis",
            "confidence": 0.942,
            "is_ood": False,
            "image_url": "/samples/tomato-bacterial-spot.jpg",
            "description_en": "Angular lesions with yellow chlorotic halos",
            "description_fil": "Maliliit na kanto-kantong spots na may dilaw na gilid sa dahon",
            "delta_theta": {
                "radians": 0.328,
                "degrees": 18.79,
                "tier": "High Separation",
                "tier_tagalog": "Malinaw ang Agwat",
                "threshold_label": ">0.25 rad",
            },
            "top_diagnoses": [
                {
                    "crop": "Tomato",
                    "condition": "Bacterial Spot",
                    "vernacular_name": "Bacterial Spot sa Kamatis",
                    "scientific_name": "Xanthomonas perforans",
                    "confidence": 0.942,
                    "remediation": {
                        "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
                        "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
                        "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
                    },
                },
                {
                    "crop": "Tomato",
                    "condition": "Septoria Leaf Spot",
                    "vernacular_name": "Septoria Leaf Spot sa Kamatis",
                    "scientific_name": "Septoria lycopersici",
                    "confidence": 0.041,
                    "remediation": {
                        "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
                        "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
                        "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
                    },
                },
                {
                    "crop": "Tomato",
                    "condition": "Early Blight",
                    "vernacular_name": "Early Blight sa Kamatis",
                    "scientific_name": "Alternaria solani",
                    "confidence": 0.012,
                    "remediation": {
                        "cultural": "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
                        "organic": "Apply preventive Bacillus subtilis or copper soap sprays.",
                        "chemical": "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance.",
                    },
                },
            ],
            "remediation": {
                "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
                "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
                "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
            },
            "diagnostic_rationale": "DINOv3 foliar feature vectors reveal distinct dark angular lesions with yellow chlorotic halos typical of Xanthomonas perforans on Solanum lycopersicum.",
            "diagnostic_rationale_fil": "Nakita sa dahon ang maliliit at maitim na kanto-kantong spots na may dilaw na gilid, na karaniwang sintomas ng Xanthomonas perforans sa kamatis.",
            "verifier_used": True,
            "verification_status": "local_resolved",
            "symptoms": {
                "spot_diameter": "1-3mm angular lesions",
                "chlorotic_halo": "Prominent yellow halo",
                "concentric_rings": "Absent",
                "sporulation": "Water-soaked lesions on underside",
                "leaf_texture": "Scab-like spots slightly raised",
            },
        },
        {
            "id": "tomato-septoria-leaf-spot",
            "title": "Tomato Septoria Leaf Spot",
            "title_fil": "Septoria Leaf Spot sa Kamatis",
            "crop": "Tomato",
            "crop_fil": "Kamatis",
            "condition": "Septoria Leaf Spot",
            "scientific_name": "Solanum lycopersicum (Septoria lycopersici)",
            "vernacular_name": "Septoria Leaf Spot sa Kamatis",
            "confidence": 0.918,
            "is_ood": False,
            "image_url": "/samples/tomato-septoria-leaf-spot.jpg",
            "description_en": "Circular spots with dark borders and sunken centers",
            "description_fil": "Bilog na gray spots na may dark brown na gilid at maliliit na itim na tuldok sa gitna",
            "delta_theta": {
                "radians": 0.285,
                "degrees": 16.33,
                "tier": "High Separation",
                "tier_tagalog": "Malinaw ang Agwat",
                "threshold_label": ">0.25 rad",
            },
            "top_diagnoses": [
                {
                    "crop": "Tomato",
                    "condition": "Septoria Leaf Spot",
                    "vernacular_name": "Septoria Leaf Spot sa Kamatis",
                    "scientific_name": "Septoria lycopersici",
                    "confidence": 0.918,
                    "remediation": {
                        "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
                        "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
                        "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
                    },
                },
                {
                    "crop": "Tomato",
                    "condition": "Early Blight",
                    "vernacular_name": "Early Blight sa Kamatis",
                    "scientific_name": "Alternaria solani",
                    "confidence": 0.053,
                    "remediation": {
                        "cultural": "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
                        "organic": "Apply preventive Bacillus subtilis or copper soap sprays.",
                        "chemical": "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance.",
                    },
                },
                {
                    "crop": "Tomato",
                    "condition": "Bacterial Spot",
                    "vernacular_name": "Bacterial Spot sa Kamatis",
                    "scientific_name": "Xanthomonas perforans",
                    "confidence": 0.024,
                    "remediation": {
                        "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
                        "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
                        "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
                    },
                },
            ],
            "remediation": {
                "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
                "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
                "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
            },
            "diagnostic_rationale": "Circular foliar lesions with light gray centers and dark brown margins showing visible black pycnidia fungal fruiting bodies.",
            "diagnostic_rationale_fil": "Mga bilog na spots sa dahon na gray ang gitna at dark brown ang gilid, at may maliliit na itim na tuldok na parang paminta sa loob.",
            "verifier_used": True,
            "verification_status": "local_resolved",
            "symptoms": {
                "spot_diameter": "2-5mm circular spots",
                "chlorotic_halo": "Narrow chlorotic margin",
                "concentric_rings": "Concentric rings around gray center",
                "sporulation": "Dark speckling (pycnidia) in center",
                "leaf_texture": "Dry, papery centers",
            },
        },
        {
            "id": "eggplant-phytophthora-blight",
            "title": "Eggplant Phytophthora Blight",
            "title_fil": "Phytophthora Blight sa Talong",
            "crop": "Eggplant",
            "crop_fil": "Talong",
            "condition": "Phytophthora Blight",
            "scientific_name": "Solanum melongena (Phytophthora capsici)",
            "vernacular_name": "Phytophthora Blight sa Talong",
            "confidence": 0.935,
            "is_ood": False,
            "image_url": "/samples/eggplant-phytophthora-blight.jpg",
            "description_en": "Irregular necrotic patches with water-soaked margins",
            "description_fil": "Mabilis kumalat na maitim at parang basang patches sa gilid at dulo ng dahon",
            "delta_theta": {
                "radians": 0.312,
                "degrees": 17.88,
                "tier": "High Separation",
                "tier_tagalog": "Malinaw ang Agwat",
                "threshold_label": ">0.25 rad",
            },
            "top_diagnoses": [
                {
                    "crop": "Eggplant",
                    "condition": "Phytophthora Blight",
                    "vernacular_name": "Phytophthora Blight sa Talong",
                    "scientific_name": "Phytophthora capsici",
                    "confidence": 0.935,
                    "remediation": {
                        "cultural": "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
                        "organic": "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
                        "chemical": "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance.",
                    },
                },
                {
                    "crop": "Eggplant",
                    "condition": "Cercospora Leaf Spot",
                    "vernacular_name": "Cercospora Leaf Spot sa Talong",
                    "scientific_name": "Cercospora melongenae",
                    "confidence": 0.042,
                    "remediation": {
                        "cultural": "Practice crop rotation with non-solanaceous crops; maintain wide plant spacing for airflow; burn crop residues after harvest.",
                        "organic": "Apply copper fungicide or sulfur dusting preventively during cloudy, humid weather.",
                        "chemical": "Spray registered fungicides containing azoxystrobin or mancozeb according to Philippine DA label rates.",
                    },
                },
                {
                    "crop": "Eggplant",
                    "condition": "Leaf Wilt",
                    "vernacular_name": "Bacterial Wilt sa Talong",
                    "scientific_name": "Ralstonia solanacearum",
                    "confidence": 0.018,
                    "remediation": {
                        "cultural": "Rogue out and destroy wilted plants immediately; avoid waterlogging; solarize beds before transplanting.",
                        "organic": "Drench root zones with beneficial Trichoderma harzianum or Bacillus subtilis inoculants.",
                        "chemical": "No curative chemical spray exists for vascular wilt; use DA-certified resistant varieties and sanitize tools with bleach.",
                    },
                },
            ],
            "remediation": {
                "cultural": "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
                "organic": "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
                "chemical": "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance.",
            },
            "diagnostic_rationale": "Rapidly expanding water-soaked necrotic lesions with irregular margins across the Solanum melongena lamina.",
            "diagnostic_rationale_fil": "Mabilis lumaking maitim at parang basang patches na irregular ang gilid sa dahon ng talong.",
            "verifier_used": True,
            "verification_status": "local_resolved",
            "symptoms": {
                "spot_diameter": "Irregular expanding patches (>10mm)",
                "chlorotic_halo": "Diffuse chlorotic advancing edge",
                "concentric_rings": "Absent",
                "sporulation": "White fungal-like downy growth in humid air",
                "leaf_texture": "Water-soaked, rapidly blighted and collapsed",
            },
        },
        {
            "id": "okra-alternaria-leaf-spot",
            "title": "Okra Alternaria Leaf Spot",
            "title_fil": "Alternaria Leaf Spot sa Okra",
            "crop": "Okra",
            "crop_fil": "Okra",
            "condition": "Alternaria Leaf Spot",
            "scientific_name": "Abelmoschus esculentus (Alternaria alternata)",
            "vernacular_name": "Alternaria Leaf Spot sa Okra",
            "confidence": 0.928,
            "is_ood": False,
            "image_url": "/samples/okra-alternaria-leaf-spot.jpg",
            "description_en": "Concentric brown target-board lesions with yellow chlorotic borders",
            "description_fil": "Bilog na brown spots na may target rings at dilaw na gilid",
            "delta_theta": {
                "radians": 0.296,
                "degrees": 16.96,
                "tier": "High Separation",
                "tier_tagalog": "Malinaw ang Agwat",
                "threshold_label": ">0.25 rad",
            },
            "top_diagnoses": [
                {
                    "crop": "Okra",
                    "condition": "Alternaria Leaf Spot",
                    "vernacular_name": "Alternaria Leaf Spot sa Okra",
                    "scientific_name": "Alternaria alternata",
                    "confidence": 0.928,
                    "remediation": {
                        "cultural": "Remove lower diseased foliage; avoid overhead watering; rotate with legumes or sweet corn.",
                        "organic": "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens; drench with aerated compost tea.",
                        "chemical": "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals.",
                    },
                },
                {
                    "crop": "Okra",
                    "condition": "Cercospora Leaf Spot",
                    "vernacular_name": "Cercospora Leaf Spot sa Okra",
                    "scientific_name": "Cercospora abelmoschi",
                    "confidence": 0.049,
                    "remediation": {
                        "cultural": "Collect and compost or burn fallen infected leaves; optimize plant density for morning dew drying.",
                        "organic": "Apply neem seed extract or preventive copper hydroxide at initial signs of abaxial sooty mold.",
                        "chemical": "Apply mancozeb or propiconazole at canopy closure if spore lesions spread upward.",
                    },
                },
                {
                    "crop": "Okra",
                    "condition": "Downy Mildew",
                    "vernacular_name": "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
                    "scientific_name": "Pseudoperonospora cubensis",
                    "confidence": 0.017,
                    "remediation": {
                        "cultural": "Ensure well-drained soil; orient crop rows with prevailing wind; eliminate volunteer okra and malvaceous weeds.",
                        "organic": "Spray bio-fungicides or aerated compost tea; prune lower branches touching wet soil.",
                        "chemical": "Apply systemic oomycete-targeted fungicides such as metalaxyl or fosetyl-aluminum.",
                    },
                },
            ],
            "remediation": {
                "cultural": "Remove lower diseased foliage; avoid overhead watering; rotate with legumes or sweet corn.",
                "organic": "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens; drench with aerated compost tea.",
                "chemical": "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals.",
            },
            "diagnostic_rationale": "Circular to irregular dark brown necrotic lesions exhibiting distinct target-board concentric zonation and chlorotic margins on Abelmoschus esculentus lamina.",
            "diagnostic_rationale_fil": "Bilog hanggang irregular na dark brown spots na may malinaw na target rings at dilaw na gilid sa dahon ng okra.",
            "verifier_used": True,
            "verification_status": "local_resolved",
            "symptoms": {
                "spot_diameter": "4-12mm circular target-shaped lesions",
                "chlorotic_halo": "Definite yellow chlorotic border around dark rim",
                "concentric_rings": "Prominent concentric zonation rings",
                "sporulation": "Dark olivaceous-black conidial dusting in center",
                "leaf_texture": "Brittle, cracked, papery centers dropping out",
            },
        },
    ]


def main() -> None:
    parser = argparse.ArgumentParser(description="Package CropLens public demo leaf sample assets.")
    parser.add_argument(
        "--refresh-images",
        action="store_true",
        help="Re-encode JPEGs from tests/fixtures/internet_images (preserves okra-alternaria-leaf-spot.jpg).",
    )
    args = parser.parse_args()

    os.makedirs(DST_DIR, exist_ok=True)

    for src_name, dst_name in IMAGE_MAPPING.items():
        src_path = SRC_DIR / src_name
        dst_path = DST_DIR / dst_name
        if (args.refresh_images or not dst_path.exists()) and src_path.exists():
            with Image.open(src_path) as im:
                rgb = im.convert("RGB")
                rgb.save(dst_path, "JPEG", quality=95)
                print(f"Packaged {dst_path}: {rgb.size}")

    okra_jpg = DST_DIR / "okra-alternaria-leaf-spot.jpg"
    if not okra_jpg.exists():
        raise FileNotFoundError(f"Expected packaged Okra specimen image at {okra_jpg}")

    samples = build_samples()
    for sample in samples:
        existing_matrix = load_existing_saliency_matrix(sample["id"])
        if existing_matrix is not None:
            sample["saliency_matrix"] = existing_matrix
        out_path = DST_DIR / f"{sample['id']}.json"
        out_path.write_text(json.dumps(sample, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote {out_path}")

    manifest_path = DST_DIR / "manifest.json"
    manifest_path.write_text(
        json.dumps({"samples": samples}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {manifest_path}")


if __name__ == "__main__":
    main()
