import json
import os
from PIL import Image

src_dir = "tests/fixtures/internet_images"
dst_dir = "web/public/samples"
os.makedirs(dst_dir, exist_ok=True)

# 1. Package images
image_mapping = {
    "Tomato-bacterial-internet.jpg": "tomato-bacterial-spot.jpg",
    "Tomato-septoria leaf spot-internet.jpg": "tomato-septoria-leaf-spot.jpg",
    "eggplant Phytophthora Blight.jpeg": "eggplant-phytophthora-blight.jpg",
}

for src_name, dst_name in image_mapping.items():
    src_path = os.path.join(src_dir, src_name)
    dst_path = os.path.join(dst_dir, dst_name)
    with Image.open(src_path) as im:
        rgb = im.convert("RGB")
        rgb.save(dst_path, "JPEG", quality=95)
        print(f"Packaged {dst_path}: {rgb.size}")

# 2. Package sample manifests
samples = [
    {
        "id": "tomato-bacterial-spot",
        "title": "Tomato Bacterial Spot",
        "title_fil": "Bakteryal na Batik ng Kamatis",
        "crop": "Tomato",
        "crop_fil": "Kamatis",
        "condition": "Bacterial Spot",
        "scientific_name": "Solanum lycopersicum (Xanthomonas perforans)",
        "vernacular_name": "Bakteryal na Batik / Patse ng Kamatis",
        "confidence": 0.942,
        "is_ood": False,
        "image_url": "/samples/tomato-bacterial-spot.jpg",
        "description_en": "Solanum lycopersicum with halo lesions",
        "description_fil": "Kamatis (Solanum lycopersicum) na may mga sugat na may halo",
        "delta_theta": {
            "radians": 0.328,
            "degrees": 18.79,
            "tier": "High Separation",
            "tier_tagalog": "Mataas na Pagkahiwalay",
            "threshold_label": ">0.25 rad"
        },
        "top_diagnoses": [
            {
                "crop": "Tomato",
                "condition": "Bacterial Spot",
                "vernacular_name": "Bakteryal na Batik / Patse ng Kamatis",
                "scientific_name": "Xanthomonas perforans",
                "confidence": 0.942,
                "remediation": {
                    "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
                    "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
                    "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold."
                }
            },
            {
                "crop": "Tomato",
                "condition": "Septoria Leaf Spot",
                "vernacular_name": "Septoria Batik sa Dahon ng Kamatis",
                "scientific_name": "Septoria lycopersici",
                "confidence": 0.041,
                "remediation": {
                    "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
                    "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
                    "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers."
                }
            },
            {
                "crop": "Tomato",
                "condition": "Early Blight",
                "vernacular_name": "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
                "scientific_name": "Alternaria solani",
                "confidence": 0.012,
                "remediation": {
                    "cultural": "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
                    "organic": "Apply preventive Bacillus subtilis or copper soap sprays.",
                    "chemical": "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance."
                }
            }
        ],
        "remediation": {
            "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
            "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
            "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold."
        },
        "diagnostic_rationale": "DINOv3 foliar feature vectors reveal distinct dark angular lesions with yellow chlorotic halos typical of Xanthomonas perforans on Solanum lycopersicum.",
        "verifier_used": True,
        "verification_status": "local_resolved",
        "symptoms": {
            "spot_diameter": "1-3mm angular lesions",
            "chlorotic_halo": "Prominent yellow halo",
            "concentric_rings": "Absent",
            "sporulation": "Water-soaked lesions on underside",
            "leaf_texture": "Scab-like spots slightly raised"
        }
    },
    {
        "id": "tomato-septoria-leaf-spot",
        "title": "Tomato Septoria Leaf Spot",
        "title_fil": "Septoria Batik ng Kamatis",
        "crop": "Tomato",
        "crop_fil": "Kamatis",
        "condition": "Septoria Leaf Spot",
        "scientific_name": "Solanum lycopersicum (Septoria lycopersici)",
        "vernacular_name": "Septoria Batik sa Dahon ng Kamatis",
        "confidence": 0.918,
        "is_ood": False,
        "image_url": "/samples/tomato-septoria-leaf-spot.jpg",
        "description_en": "Solanum lycopersicum with dark concentric rings",
        "description_fil": "Kamatis (Solanum lycopersicum) na may maiitim na bilog",
        "delta_theta": {
            "radians": 0.285,
            "degrees": 16.33,
            "tier": "High Separation",
            "tier_tagalog": "Mataas na Pagkahiwalay",
            "threshold_label": ">0.25 rad"
        },
        "top_diagnoses": [
            {
                "crop": "Tomato",
                "condition": "Septoria Leaf Spot",
                "vernacular_name": "Septoria Batik sa Dahon ng Kamatis",
                "scientific_name": "Septoria lycopersici",
                "confidence": 0.918,
                "remediation": {
                    "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
                    "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
                    "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers."
                }
            },
            {
                "crop": "Tomato",
                "condition": "Early Blight",
                "vernacular_name": "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
                "scientific_name": "Alternaria solani",
                "confidence": 0.053,
                "remediation": {
                    "cultural": "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
                    "organic": "Apply preventive Bacillus subtilis or copper soap sprays.",
                    "chemical": "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance."
                }
            },
            {
                "crop": "Tomato",
                "condition": "Bacterial Spot",
                "vernacular_name": "Bakteryal na Batik / Patse ng Kamatis",
                "scientific_name": "Xanthomonas perforans",
                "confidence": 0.024,
                "remediation": {
                    "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
                    "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
                    "chemical": "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold."
                }
            }
        ],
        "remediation": {
            "cultural": "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
            "organic": "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
            "chemical": "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers."
        },
        "diagnostic_rationale": "Circular foliar lesions with light gray centers and dark brown margins showing visible black pycnidia fungal fruiting bodies.",
        "verifier_used": True,
        "verification_status": "local_resolved",
        "symptoms": {
            "spot_diameter": "2-5mm circular spots",
            "chlorotic_halo": "Narrow chlorotic margin",
            "concentric_rings": "Concentric rings around gray center",
            "sporulation": "Dark speckling (pycnidia) in center",
            "leaf_texture": "Dry, papery centers"
        }
    },
    {
        "id": "eggplant-phytophthora-blight",
        "title": "Eggplant Phytophthora Blight",
        "title_fil": "Phytophthora Blight ng Talong",
        "crop": "Eggplant",
        "crop_fil": "Talong",
        "condition": "Phytophthora Blight",
        "scientific_name": "Solanum melongena (Phytophthora capsici)",
        "vernacular_name": "Blight ng Talong (Phytophthora)",
        "confidence": 0.935,
        "is_ood": False,
        "image_url": "/samples/eggplant-phytophthora-blight.jpg",
        "description_en": "Solanum melongena with water-soaked margins",
        "description_fil": "Talong (Solanum melongena) na may basang gilid",
        "delta_theta": {
            "radians": 0.312,
            "degrees": 17.88,
            "tier": "High Separation",
            "tier_tagalog": "Mataas na Pagkahiwalay",
            "threshold_label": ">0.25 rad"
        },
        "top_diagnoses": [
            {
                "crop": "Eggplant",
                "condition": "Phytophthora Blight",
                "vernacular_name": "Blight ng Talong (Phytophthora)",
                "scientific_name": "Phytophthora capsici",
                "confidence": 0.935,
                "remediation": {
                    "cultural": "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
                    "organic": "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
                    "chemical": "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance."
                }
            },
            {
                "crop": "Eggplant",
                "condition": "Cercospora Leaf Spot",
                "vernacular_name": "Batik sa Dahon ng Talong (Cercospora)",
                "scientific_name": "Cercospora melongenae",
                "confidence": 0.042,
                "remediation": {
                    "cultural": "Practice crop rotation with non-solanaceous crops; maintain wide plant spacing for airflow; burn crop residues after harvest.",
                    "organic": "Apply copper fungicide or sulfur dusting preventively during cloudy, humid weather.",
                    "chemical": "Spray registered fungicides containing azoxystrobin or mancozeb according to Philippine DA label rates."
                }
            },
            {
                "crop": "Eggplant",
                "condition": "Leaf Wilt",
                "vernacular_name": "Lanta ng Dahon / Bacterial Wilt ng Talong",
                "scientific_name": "Ralstonia solanacearum",
                "confidence": 0.018,
                "remediation": {
                    "cultural": "Rogue out and destroy wilted plants immediately; avoid waterlogging; solarize beds before transplanting.",
                    "organic": "Drench root zones with beneficial Trichoderma harzianum or Bacillus subtilis inoculants.",
                    "chemical": "No curative chemical spray exists for vascular wilt; use DA-certified resistant varieties and sanitize tools with bleach."
                }
            }
        ],
        "remediation": {
            "cultural": "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
            "organic": "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
            "chemical": "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance."
        },
        "diagnostic_rationale": "Rapidly expanding water-soaked necrotic lesions with irregular margins across the Solanum melongena lamina.",
        "verifier_used": True,
        "verification_status": "local_resolved",
        "symptoms": {
            "spot_diameter": "Irregular expanding patches (>10mm)",
            "chlorotic_halo": "Diffuse chlorotic advancing edge",
            "concentric_rings": "Absent",
            "sporulation": "White fungal-like downy growth in humid air",
            "leaf_texture": "Water-soaked, rapidly blighted and collapsed"
        }
    }
]

for sample in samples:
    path = os.path.join(dst_dir, f"{sample['id']}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(sample, f, indent=2, ensure_ascii=False)
    print(f"Wrote {path}")

manifest_path = os.path.join(dst_dir, "manifest.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump({"samples": samples}, f, indent=2, ensure_ascii=False)
print(f"Wrote {manifest_path}")
