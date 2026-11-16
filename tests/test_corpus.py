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

    assert payload["allowlist_reviewed"] is True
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
    assert fallback["references"] == []
    assert fallback["reviewed_by"] is None
    assert fallback["reviewed_at"] is None


ALLOWED_REFERENCE_KINDS = {"government", "academic", "extension", "journal", "compendium"}
DENYLISTED_REFERENCE_HOSTS = {
    "wikipedia.org",
    "en.wikipedia.org",
    "blogspot.com",
    "medium.com",
    "wordpress.com",
    "wixsite.com",
    "reddit.com",
    "quora.com",
    "facebook.com",
    "instagram.com",
    "tiktok.com",
    "youtube.com",
    "scribd.com",
    "slideshare.net",
}


def _is_fpa_or_bpi_publisher(publisher: str) -> bool:
    pub_lower = publisher.strip().lower()
    return (
        "fertilizer and pesticide authority" in pub_lower
        or "fpa" in pub_lower.split()
        or "(fpa)" in pub_lower
        or "bureau of plant industry" in pub_lower
        or "da-bpi" in pub_lower
    )


def _extract_numeric_tokens(text: str) -> list[str]:
    import re

    return re.findall(r"\b\d+(?:[-–.]\d+)*%?", text)


def _token_covered_by_claim_refs(token: str, claim_keys: list[str]) -> bool:
    import re

    token_norm = token.rstrip("%")
    for key in claim_keys:
        key_str = str(key)
        if token == key_str or token_norm == key_str:
            return True
        if re.search(rf"(?<!\d){re.escape(token)}(?!\d)", key_str) or re.search(
            rf"(?<!\d){re.escape(token_norm)}(?!\d)", key_str
        ):
            return True
    return False


def test_corpus_all_24_classes_have_references_and_review_keys():
    corpus = AdvisoryCorpus("advisories.json")

    assert len(corpus.classes) == 24
    for cid in range(24):
        entry = corpus.get_class_entry_by_id(cid)
        assert entry is not None, f"Missing class {cid}"
        assert "references" in entry and isinstance(entry["references"], list), (
            f"Class {cid} ({entry.get('crop')} - {entry.get('condition')}) must define references"
        )
        assert len(entry["references"]) >= 1, f"Class {cid} must have >= 1 reference"
        assert "reviewed_by" in entry and entry["reviewed_by"] is None
        assert "reviewed_at" in entry and entry["reviewed_at"] is None


def test_corpus_advisory_references_integrity_for_all_classes():
    from urllib.parse import urlparse

    corpus = AdvisoryCorpus("advisories.json")
    assert len(corpus.classes) == 24

    for cid_str, entry in corpus.classes.items():
        refs = entry.get("references")
        assert isinstance(refs, list) and len(refs) >= 1, (
            f"Class {cid_str} must have non-empty references list"
        )

        ref_by_id = {}
        for ref in refs:
            assert isinstance(ref, dict), f"Class {cid_str} reference must be a dict"
            for field in ("id", "title", "publisher", "year", "url", "tier", "kind"):
                assert field in ref, f"Class {cid_str} reference missing '{field}'"

            ref_id = ref["id"]
            assert isinstance(ref_id, str) and len(ref_id.strip()) > 0
            assert ref_id not in ref_by_id, f"Class {cid_str} duplicate reference id '{ref_id}'"
            ref_by_id[ref_id] = ref

            assert isinstance(ref["title"], str) and len(ref["title"].strip()) > 0
            assert isinstance(ref["publisher"], str) and len(ref["publisher"].strip()) > 0

            year = ref["year"]
            assert isinstance(year, int) and not isinstance(year, bool), (
                f"Class {cid_str} reference '{ref_id}' year must be int"
            )
            assert 1990 <= year <= 2030, (
                f"Class {cid_str} reference '{ref_id}' year out of range: {year}"
            )

            url = ref["url"]
            assert isinstance(url, str) and url.startswith("https://"), (
                f"Class {cid_str} reference '{ref_id}' url must start with https://"
            )
            parsed = urlparse(url)
            host = (parsed.hostname or "").lower()
            assert host and "." in host, f"Class {cid_str} invalid host in url '{url}'"
            assert not any(
                host == denied or host.endswith(f".{denied}")
                for denied in DENYLISTED_REFERENCE_HOSTS
            ), f"Class {cid_str} reference '{ref_id}' uses denylisted host '{host}'"

            assert ref["tier"] in (1, 2), (
                f"Class {cid_str} reference '{ref_id}' tier must be 1 or 2"
            )
            assert ref["kind"] in ALLOWED_REFERENCE_KINDS, (
                f"Class {cid_str} reference '{ref_id}' invalid kind '{ref['kind']}'"
            )

        # Review metadata keys exist (nullable)
        assert "reviewed_by" in entry, f"Class {cid_str} missing reviewed_by"
        assert "reviewed_at" in entry, f"Class {cid_str} missing reviewed_at"
        assert entry["reviewed_by"] is None or (
            isinstance(entry["reviewed_by"], str) and len(entry["reviewed_by"].strip()) > 0
        )
        assert entry["reviewed_at"] is None or (
            isinstance(entry["reviewed_at"], str) and len(entry["reviewed_at"].strip()) > 0
        )

        # Every chemical_allowlist item cites >= 1 FPA or BPI reference
        for chem in entry.get("chemical_allowlist", []):
            ref_ids = chem.get("reference_ids")
            assert isinstance(ref_ids, list) and len(ref_ids) >= 1, (
                f"Class {cid_str} chemical '{chem.get('id')}' must have non-empty reference_ids"
            )
            resolved_publishers = []
            for rid in ref_ids:
                assert rid in ref_by_id, (
                    f"Class {cid_str} chemical '{chem.get('id')}' cites unknown ref '{rid}'"
                )
                resolved_publishers.append(ref_by_id[rid]["publisher"])
            assert any(_is_fpa_or_bpi_publisher(p) for p in resolved_publishers), (
                f"Class {cid_str} chemical '{chem.get('id')}' must cite an FPA or DA-BPI reference"
            )

        # Every numeric threshold in remediation and remediation_fil must map in claim_references
        claim_refs = entry.get("claim_references", {})
        assert isinstance(claim_refs, dict), f"Class {cid_str} claim_references must be a dict"
        for claim_key, mapped_ids in claim_refs.items():
            assert isinstance(mapped_ids, list) and len(mapped_ids) >= 1, (
                f"Class {cid_str} claim_references['{claim_key}'] must be non-empty list"
            )
            for rid in mapped_ids:
                assert rid in ref_by_id, (
                    f"Class {cid_str} claim_references['{claim_key}'] cites unknown ref '{rid}'"
                )

        claim_keys = list(claim_refs.keys())
        for block_key in ("remediation", "remediation_fil"):
            rem_block = entry.get(block_key, {})
            for tier, text in rem_block.items():
                tokens = _extract_numeric_tokens(text)
                for tok in tokens:
                    assert _token_covered_by_claim_refs(tok, claim_keys), (
                        f"Class {cid_str} {block_key}.{tier} contains unsourced numeric threshold '{tok}' in: {text}"
                    )


def test_corpus_build_standard_advisory_passes_references_and_review():
    corpus = AdvisoryCorpus("advisories.json")
    for cid in range(24):
        entry = corpus.get_class_entry_by_id(cid)
        assert entry is not None
        adv = corpus.build_standard_advisory(entry["crop"], entry["condition"])

        assert "references" in adv and isinstance(adv["references"], list)
        assert len(adv["references"]) >= 1, f"Standard advisory for class {cid} must include references"
        assert adv["reviewed_by"] is None
        assert adv["reviewed_at"] is None
        # Reference titles must not be translated across EN/FIL blocks
        assert "references" not in adv["en"]
        assert "references" not in adv["fil"]

    # ood_recapture stays exempt from mandatory references
    assert "references" not in corpus.ood_advisory


