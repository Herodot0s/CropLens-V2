"""
tests/test_corpus.py - Unit tests for Curated Advisory Corpus module (corpus.py)
CropLens V2 - Grounded Specimen Advisory Generation (Ticket 01, ADR-0026, ADR-0025)
"""

from pathlib import Path
import pytest
from corpus import AdvisoryCorpus


def test_corpus_initialization():
    corpus = AdvisoryCorpus("advisories.json")
    assert len(corpus.classes) == 24
    assert corpus.ood_advisory is not None

    with pytest.raises(FileNotFoundError):
        AdvisoryCorpus("non_existent_file.json")


def test_corpus_find_entry():
    corpus = AdvisoryCorpus("advisories.json")

    # 1. Exact match
    entry = corpus.find_entry("Tomato", "Bacterial Spot")
    assert entry is not None
    assert entry["crop"] == "Tomato"
    assert entry["condition"] == "Bacterial Spot"

    # 2. Case insensitive
    entry_ci = corpus.find_entry("tomato", "bacterial spot")
    assert entry_ci is not None
    assert entry_ci["condition"] == "Bacterial Spot"

    # 3. Relaxed match within crop
    entry_rel = corpus.find_entry("Tomato", "bacterial")
    assert entry_rel is not None
    assert entry_rel["condition"] == "Bacterial Spot"

    # 4. Healthy / fresh matching
    entry_healthy = corpus.find_entry("Eggplant", "fresh foliage")
    assert entry_healthy is not None
    assert "Healthy" in entry_healthy.get("scientific_name", "") or "Fresh" in entry_healthy.get("condition", "")

    # 5. Cross crop fallback by condition
    entry_cross = corpus.find_entry("UnknownCrop", "Aphids")
    assert entry_cross is not None
    assert entry_cross["condition"] == "Aphids"

    # 6. Completely unknown returns None
    assert corpus.find_entry("AlienCrop", "AlienDiseaseXYZ") is None


def test_corpus_get_class_entry_by_id():
    corpus = AdvisoryCorpus("advisories.json")

    entry0 = corpus.get_class_entry_by_id(0)
    assert entry0 is not None
    assert entry0["condition"] == "Aphids"

    entry0_str = corpus.get_class_entry_by_id("0")
    assert entry0_str is not None
    assert entry0_str["condition"] == "Aphids"

    assert corpus.get_class_entry_by_id(999) is None
    assert corpus.get_class_entry_by_id("invalid") is None


def test_corpus_get_grounding_payload():
    corpus = AdvisoryCorpus("advisories.json")
    payload = corpus.get_grounding_payload("Tomato", "Bacterial Spot")

    required_keys = [
        "crop", "crop_fil", "condition", "condition_en", "condition_fil",
        "vernacular_name", "scientific_name",
        "clinical_description_en", "clinical_description_fil",
        "symptoms_en", "symptoms_fil",
        "remediation_en", "remediation_fil",
        "chemical_allowlist", "allowlist_reviewed"
    ]
    for key in required_keys:
        assert key in payload, f"Missing key {key} in grounding payload"

    symptoms_en = payload["symptoms_en"]
    symptoms_fil = payload["symptoms_fil"]
    traits = ["spot_diameter", "chlorotic_halo", "concentric_rings", "sporulation", "leaf_texture"]
    for trait in traits:
        assert trait in symptoms_en and len(symptoms_en[trait]) > 0
        assert trait in symptoms_fil and len(symptoms_fil[trait]) > 0

    assert payload["allowlist_reviewed"] is False
    assert isinstance(payload["chemical_allowlist"], list)
    assert len(payload["chemical_allowlist"]) > 0


def test_corpus_get_candidates_grounding():
    corpus = AdvisoryCorpus("advisories.json")
    candidates = [
        {"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.85},
        {"crop": "Tomato", "condition": "Early Blight", "confidence": 0.10},
    ]
    payloads = corpus.get_candidates_grounding(candidates)
    assert len(payloads) == 2
    assert payloads[0]["condition"] == "Bacterial Spot"
    assert payloads[1]["condition"] == "Early Blight"


def test_corpus_build_standard_advisory_all_24_classes():
    corpus = AdvisoryCorpus("advisories.json")

    for cid in range(24):
        raw_entry = corpus.get_class_entry_by_id(cid)
        assert raw_entry is not None
        crop = raw_entry["crop"]
        condition = raw_entry["condition"]

        std_adv = corpus.build_standard_advisory(crop, condition)

        # Top-level contracts
        assert std_adv["crop"] == crop
        assert std_adv["condition"] == condition
        assert len(std_adv["crop_fil"]) > 0
        assert len(std_adv["condition_en"]) > 0
        assert len(std_adv["condition_fil"]) > 0
        assert len(std_adv["vernacular_name"]) > 0
        assert len(std_adv["scientific_name"]) > 0

        # EN block
        assert "en" in std_adv
        en = std_adv["en"]
        assert len(en["title"]) > 0
        assert en["scientific_name"] == raw_entry["scientific_name"]
        assert len(en["clinical_description"]) > 0

        # FIL block
        assert "fil" in std_adv
        fil = std_adv["fil"]
        assert len(fil["title"]) > 0
        # Latin binomial strictly preserved in Filipino (ADR-0025)
        assert fil["scientific_name"] == raw_entry["scientific_name"]
        assert len(fil["clinical_description"]) > 0

        # 5-trait symptom profiles
        traits = ["spot_diameter", "chlorotic_halo", "concentric_rings", "sporulation", "leaf_texture"]
        for trait in traits:
            assert trait in en["symptom_profile"] and len(en["symptom_profile"][trait]) > 0
            assert trait in fil["symptom_profile"] and len(fil["symptom_profile"][trait]) > 0

        # 3-tier remediation lists
        for tier in ["cultural", "organic", "chemical"]:
            assert tier in en["remediation"]
            assert tier in fil["remediation"]
            assert isinstance(en["remediation"][tier], list)
            assert isinstance(fil["remediation"][tier], list)
            assert len(en["remediation"][tier]) > 0
            assert len(fil["remediation"][tier]) > 0

            # Directives must be non-empty strings
            for d in en["remediation"][tier]:
                assert isinstance(d, str) and len(d.strip()) > 0
                assert "(5ml/L)" not in d and "(5g/L)" not in d
            for d in fil["remediation"][tier]:
                assert isinstance(d, str) and len(d.strip()) > 0
                assert "(5ml/L)" not in d and "(5g/L)" not in d

        # Chemical tier dosage guidance check for classes with active ingredients
        if len(raw_entry.get("chemical_allowlist", [])) > 0:
            en_chem_text = " ".join(en["remediation"]["chemical"]).lower()
            fil_chem_text = " ".join(fil["remediation"]["chemical"]).lower()
            assert any(term in en_chem_text for term in ["label", "agriculturist"]), (
                f"Class {cid} EN chemical directives must remind farmers about label or municipal agriculturist"
            )
            assert any(term in fil_chem_text for term in ["label", "agriculturist", "sukat"]), (
                f"Class {cid} FIL chemical directives must remind farmers about label or municipal agriculturist"
            )


def test_corpus_build_standard_advisory_unknown_fallback():
    corpus = AdvisoryCorpus("advisories.json")
    fallback = corpus.build_standard_advisory("UnknownCrop", "UnknownCondition")

    assert fallback["crop"] == "UnknownCrop"
    assert fallback["condition"] == "UnknownCondition"
    assert "en" in fallback
    assert "fil" in fallback
    assert len(fallback["en"]["remediation"]["cultural"]) > 0
    assert len(fallback["fil"]["remediation"]["cultural"]) > 0
