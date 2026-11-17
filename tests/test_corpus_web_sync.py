"""
tests/test_corpus_web_sync.py - Drift gate & schema tests for web corpus sync (Ticket 02)
"""

import json
from pathlib import Path
import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
ADVISORIES_PATH = REPO_ROOT / "advisories.json"
TAXONOMY_ARTIFACT_PATH = REPO_ROOT / "web" / "src" / "generated" / "corpus-taxonomy.json"
ADVISORIES_ARTIFACT_PATH = REPO_ROOT / "web" / "src" / "generated" / "corpus-advisories.json"


def test_build_web_corpus_artifacts_client_taxonomy_schema_and_disambiguation():
    from scripts.sync_web_corpus import build_web_corpus_artifacts

    taxonomy, _ = build_web_corpus_artifacts(ADVISORIES_PATH)

    assert taxonomy["canonicalCrops"] == ["Tomato", "Eggplant", "Okra"]
    assert taxonomy["cropAliases"] == {
        "tomato": "Tomato",
        "kamatis": "Tomato",
        "eggplant": "Eggplant",
        "talong": "Eggplant",
        "okra": "Okra",
    }
    assert taxonomy["autoCropAliases"] == ["", "auto", "none", "awtomatiko"]
    assert taxonomy["legacyHealthyAliases"] == [
        "Fresh Healthy Leaf",
        "Fresh Tomato Leaf",
    ]

    classes = taxonomy["classes"]
    assert isinstance(classes, dict)
    assert len(classes) == 24

    entries = list(classes.values())
    assert [entry["classId"] for entry in entries] == list(range(24))

    expected_taxon_keys = {
        "classId",
        "slug",
        "crop",
        "crop_fil",
        "condition",
        "condition_en",
        "condition_fil",
        "vernacular_name",
        "scientific_name",
        "category",
        "isHealthy",
    }
    forbidden_client_keys = {
        "remediation",
        "remediation_fil",
        "symptoms_en",
        "symptoms_fil",
        "symptom_profile",
        "clinical_description_en",
        "clinical_description_fil",
        "clinical_description",
        "references",
        "remediation_references",
        "symptom_references",
        "clinical_references",
        "claim_references",
        "chemical_allowlist",
        "allowlist_reviewed",
        "standardAdvisory",
    }

    for composite_key, entry in classes.items():
        assert composite_key == f"{entry['crop']}::{entry['condition']}"
        assert set(entry.keys()) == expected_taxon_keys
        assert not (set(entry.keys()) & forbidden_client_keys)

    # (crop, condition) disambiguation: Cercospora Leaf Spot (Eggplant vs Okra)
    eggplant_cls = classes["Eggplant::Cercospora Leaf Spot"]
    okra_cls = classes["Okra::Cercospora Leaf Spot"]
    assert eggplant_cls["classId"] == 1
    assert okra_cls["classId"] == 9
    assert eggplant_cls["scientific_name"] == "Cercospora melongenae Welles"
    assert okra_cls["scientific_name"] == "Cercospora abelmoschi / Cercospora malayensis"
    assert eggplant_cls["slug"] != okra_cls["slug"]

    # (crop, condition) disambiguation: Healthy (Okra vs Tomato) and Fresh Eggplant Leaf
    tomato_healthy = classes["Tomato::Healthy"]
    okra_healthy = classes["Okra::Healthy"]
    eggplant_healthy = classes["Eggplant::Fresh Eggplant Leaf"]
    assert tomato_healthy["classId"] == 16
    assert okra_healthy["classId"] == 11
    assert eggplant_healthy["classId"] == 3
    assert tomato_healthy["isHealthy"] is True
    assert okra_healthy["isHealthy"] is True
    assert eggplant_healthy["isHealthy"] is True
    assert tomato_healthy["scientific_name"] == "Solanum lycopersicum L. (Healthy)"
    assert okra_healthy["scientific_name"] == "Abelmoschus esculentus (Healthy)"

    # Lightweight client-safe OOD metadata
    ood = taxonomy["oodRecapture"]
    expected_ood_keys = {
        "crop",
        "crop_fil",
        "condition",
        "condition_en",
        "condition_fil",
        "vernacular_name",
        "scientific_name",
        "category",
        "isHealthy",
    }
    assert set(ood.keys()) == expected_ood_keys
    assert not (set(ood.keys()) & forbidden_client_keys)
    assert ood["crop"] == "Unknown"
    assert ood["condition"] == "Out of Distribution / Non-Target Foliage"
    assert ood["isHealthy"] is False


def test_build_web_corpus_artifacts_server_advisories_and_ood_fallback():
    from scripts.sync_web_corpus import build_web_corpus_artifacts

    _, advisories = build_web_corpus_artifacts(ADVISORIES_PATH)

    classes = advisories["classes"]
    assert isinstance(classes, list)
    assert len(classes) == 24
    assert [entry["classId"] for entry in classes] == list(range(24))

    for cid, entry in enumerate(classes):
        assert entry["imagePath"] == f"/classes/class-{cid:02d}.jpg"
        assert isinstance(entry["allowlist_reviewed"], bool)
        assert isinstance(entry["chemical_allowlist"], list)

        std = entry["standardAdvisory"]
        assert std["crop"] == entry["crop"]
        assert std["condition"] == entry["condition"]
        assert std["scientific_name"] == entry["scientific_name"]

        for lang in ("en", "fil"):
            block = std[lang]
            assert isinstance(block["title"], str) and len(block["title"]) > 0
            assert block["scientific_name"] == entry["scientific_name"]
            assert isinstance(block["clinical_description"], str)
            assert isinstance(block["symptom_profile"], dict)
            for tier in ("cultural", "organic", "chemical"):
                assert isinstance(block["remediation"][tier], list)

        assert isinstance(std["references"], list)
        assert len(std["references"]) >= 1
        assert set(std["remediation_references"].keys()) == {"cultural", "organic", "chemical"}
        assert isinstance(std["symptom_references"], dict)
        assert isinstance(std["clinical_references"], list)
        assert isinstance(std["claim_references"], dict)
        assert "reviewed_by" in std
        assert "reviewed_at" in std

    # Disambiguation check in server catalog
    assert classes[1]["crop"] == "Eggplant"
    assert classes[1]["condition"] == "Cercospora Leaf Spot"
    assert classes[9]["crop"] == "Okra"
    assert classes[9]["condition"] == "Cercospora Leaf Spot"
    assert classes[1]["scientific_name"] != classes[9]["scientific_name"]

    # OOD fallback StandardAdvisory
    ood = advisories["oodRecapture"]
    assert ood["crop"] == "Unknown"
    assert ood["condition"] == "Out of Distribution / Non-Target Foliage"
    assert isinstance(ood["en"]["remediation"]["cultural"], list)
    assert len(ood["en"]["remediation"]["cultural"]) > 0
    assert isinstance(ood["fil"]["remediation"]["chemical"], list)
    assert len(ood["fil"]["remediation"]["chemical"]) > 0
    assert ood["references"] == []


def test_build_web_corpus_artifacts_strips_all_four_bilingual_dose_patterns(tmp_path: Path):
    from scripts.sync_web_corpus import build_web_corpus_artifacts

    synthetic_corpus = {
        "classes": {
            "0": {
                "crop": "Tomato",
                "crop_fil": "Kamatis",
                "condition": "Early Blight",
                "condition_en": "Early Blight",
                "condition_fil": "Early Blight sa Kamatis",
                "vernacular_name": "Early Blight sa Kamatis",
                "scientific_name": "Alternaria solani Sorauer",
                "clinical_description_en": "Concentric brown lesions.",
                "clinical_description_fil": "May target rings na batik.",
                "symptoms_en": {
                    "spot_diameter": "5-10mm",
                    "chlorotic_halo": "Present",
                    "concentric_rings": "Present",
                    "sporulation": "Dark spores",
                    "leaf_texture": "Brittle",
                },
                "symptoms_fil": {
                    "spot_diameter": "5-10mm",
                    "chlorotic_halo": "Meron",
                    "concentric_rings": "Meron",
                    "sporulation": "Maitim na spores",
                    "leaf_texture": "Malutong",
                },
                "remediation": {
                    "cultural": "Prune infected leaves; sanitize tools.",
                    "organic": "Spray neem oil (5ml/L); apply compost tea at 2.5 mL per liter.",
                    "chemical": "Apply chlorothalonil 10 ml / 16L knapsack sprayer; keep below 500 ppm.",
                },
                "remediation_fil": {
                    "cultural": "Tanggalin ang infected na dahon; linisin ang tools.",
                    "organic": "Mag-spray ng neem oil sa 5 ml bawat litro; i-apply (10 g/L) extract.",
                    "chemical": "Mag-spray ng chlorothalonil 10 ml / 16L knapsack sprayer.",
                },
                "allowlist_reviewed": True,
                "chemical_allowlist": [
                    {
                        "id": "chlorothalonil",
                        "name_en": "Chlorothalonil",
                        "name_fil": "Chlorothalonil",
                        "reference_ids": ["fpa-ref"],
                    }
                ],
                "references": [
                    {
                        "id": "fpa-ref",
                        "title": "FPA List",
                        "publisher": "Fertilizer and Pesticide Authority (FPA)",
                        "year": 2026,
                        "url": "https://fpa.da.gov.ph/example",
                        "tier": 1,
                        "kind": "government",
                    }
                ],
                "remediation_references": {"cultural": [], "organic": [], "chemical": []},
                "symptom_references": {},
                "clinical_references": [],
                "claim_references": {},
                "reviewed_by": None,
                "reviewed_at": None,
            }
        },
        "ood_recapture": {
            "crop": "Unknown",
            "crop_fil": "Hindi Ma-identify",
            "condition": "Out of Distribution / Non-Target Foliage",
            "condition_en": "Unrecognized Foliage / Out of Distribution",
            "condition_fil": "Hindi Ma-recognize na Dahon o Bagay",
            "vernacular_name": "Hindi Ma-recognize na Dahon o Bagay",
            "scientific_name": "Non-target specimen / Unrecognized foliage",
            "remediation": {
                "cultural": "Focus on single leaf (5ml/L).",
                "organic": "Fill 60% of frame.",
                "chemical": "Avoid soil.",
            },
            "remediation_fil": {
                "cultural": "I-focus sa dahon 5 ml bawat litro.",
                "organic": "Sakop ang 60% ng frame.",
                "chemical": "Iwasan ang lupa.",
            },
        },
    }

    corpus_file = tmp_path / "advisories.json"
    corpus_file.write_text(json.dumps(synthetic_corpus), encoding="utf-8")

    _, advisories = build_web_corpus_artifacts(corpus_file)
    std = advisories["classes"][0]["standardAdvisory"]

    en_joined = " ".join(
        std["en"]["remediation"]["organic"] + std["en"]["remediation"]["chemical"]
    )
    fil_joined = " ".join(
        std["fil"]["remediation"]["organic"] + std["fil"]["remediation"]["chemical"]
    )
    for forbidden_dose in ("5ml/L", "2.5 mL per liter", "5 ml bawat litro", "10 g/L", "16L knapsack", "500 ppm"):
        assert forbidden_dose not in en_joined
        assert forbidden_dose not in fil_joined

    assert "Follow the product label or consult your municipal agriculturist for dosage." in en_joined
    assert "Sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat." in fil_joined
    assert "5ml/L" not in " ".join(advisories["oodRecapture"]["en"]["remediation"]["cultural"])
    assert "5 ml bawat litro" not in " ".join(advisories["oodRecapture"]["fil"]["remediation"]["cultural"])


def test_sync_web_corpus_deterministic_check_and_cli(tmp_path: Path):
    from scripts.sync_web_corpus import main, sync_web_corpus

    tax_out = tmp_path / "generated" / "corpus-taxonomy.json"
    adv_out = tmp_path / "generated" / "corpus-advisories.json"

    assert sync_web_corpus(ADVISORIES_PATH, tax_out, adv_out, check=True) is False

    assert sync_web_corpus(ADVISORIES_PATH, tax_out, adv_out, check=False) is True
    assert tax_out.exists() and adv_out.exists()

    for path in (tax_out, adv_out):
        raw_bytes = path.read_bytes()
        assert b"\r\n" not in raw_bytes
        assert raw_bytes.endswith(b"\n")

    assert sync_web_corpus(ADVISORIES_PATH, tax_out, adv_out, check=True) is True
    assert (
        main(
            [
                "--advisories",
                str(ADVISORIES_PATH),
                "--taxonomy-out",
                str(tax_out),
                "--advisories-out",
                str(adv_out),
                "--check",
            ]
        )
        == 0
    )

    # Simulate drift on disk
    tax_out.write_text('{"drifted": true}\n', encoding="utf-8", newline="\n")
    assert sync_web_corpus(ADVISORIES_PATH, tax_out, adv_out, check=True) is False
    assert (
        main(
            [
                "--advisories",
                str(ADVISORIES_PATH),
                "--taxonomy-out",
                str(tax_out),
                "--advisories-out",
                str(adv_out),
                "--check",
            ]
        )
        == 1
    )


def test_checked_in_web_corpus_artifacts_match_generator_byte_for_byte():
    from scripts.sync_web_corpus import (
        build_web_corpus_artifacts,
        format_json_artifact,
        sync_web_corpus,
    )

    assert TAXONOMY_ARTIFACT_PATH.exists(), "Missing checked-in web/src/generated/corpus-taxonomy.json"
    assert ADVISORIES_ARTIFACT_PATH.exists(), "Missing checked-in web/src/generated/corpus-advisories.json"

    taxonomy_payload, advisories_payload = build_web_corpus_artifacts(ADVISORIES_PATH)
    expected_taxonomy_bytes = format_json_artifact(taxonomy_payload).encode("utf-8")
    expected_advisories_bytes = format_json_artifact(advisories_payload).encode("utf-8")

    actual_taxonomy_bytes = TAXONOMY_ARTIFACT_PATH.read_bytes().replace(b"\r\n", b"\n")
    actual_advisories_bytes = ADVISORIES_ARTIFACT_PATH.read_bytes().replace(b"\r\n", b"\n")

    assert actual_taxonomy_bytes == expected_taxonomy_bytes
    assert actual_advisories_bytes == expected_advisories_bytes
    assert sync_web_corpus(
        ADVISORIES_PATH,
        TAXONOMY_ARTIFACT_PATH,
        ADVISORIES_ARTIFACT_PATH,
        check=True,
    ) is True
