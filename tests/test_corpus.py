"""
tests/test_corpus.py - Unit tests for Curated Advisory Corpus module (corpus.py)
CropLens V2 - Grounded Specimen Advisory Generation (Ticket 01, ADR-0026, ADR-0025)
"""

from pathlib import Path
import pytest
from corpus import AdvisoryCorpus, split_remediation_directives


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
            assert len(en["remediation"][tier]) == len(fil["remediation"][tier]), (
                f"Class {cid} tier '{tier}' EN/FIL directive count mismatch: "
                f"{len(en['remediation'][tier])} vs {len(fil['remediation'][tier])}"
            )

            # Directives must be non-empty strings starting uppercase when alphabetical
            for d in en["remediation"][tier]:
                assert isinstance(d, str) and len(d.strip()) > 0
                assert "(5ml/L)" not in d and "(5g/L)" not in d
                if d[0].isalpha():
                    assert d[0].isupper(), f"Class {cid} EN {tier} directive not capitalized: {d}"
            for d in fil["remediation"][tier]:
                assert isinstance(d, str) and len(d.strip()) > 0
                assert "(5ml/L)" not in d and "(5g/L)" not in d
                if d[0].isalpha():
                    assert d[0].isupper(), f"Class {cid} FIL {tier} directive not capitalized: {d}"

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
    assert fallback["remediation_references"] == {"cultural": [], "organic": [], "chemical": []}
    assert fallback["symptom_references"] == {}
    assert fallback["clinical_references"] == []
    assert fallback["claim_references"] == {}
    assert fallback["reviewed_by"] is None
    assert fallback["reviewed_at"] is None
    assert fallback == corpus.build_ood_fallback_advisory(
        crop="UnknownCrop",
        condition="UnknownCondition",
    )
    for key in ("remediation_references", "symptom_references", "clinical_references", "claim_references"):
        assert key not in fallback["en"]
        assert key not in fallback["fil"]


def test_split_remediation_directives_capitalizes_each_directive():
    en_parts = split_remediation_directives(
        "inspect undersides weekly; wash foliage (5ml/L); 50-mesh net; prune leaves."
    )
    assert en_parts == [
        "Inspect undersides weekly",
        "Wash foliage",
        "50-mesh net",
        "Prune leaves.",
    ]

    fil_parts = split_remediation_directives(
        "i-check ang dahon; mag-spray ng neem; i-prune ang may sakit.",
        is_fil=True,
    )
    assert fil_parts == [
        "I-check ang dahon",
        "Mag-spray ng neem",
        "I-prune ang may sakit.",
    ]

    chem_parts = split_remediation_directives(
        "apply mancozeb; rotate modes of action",
        is_chemical=True,
        is_fil=False,
        has_active_chemicals=True,
    )
    assert chem_parts[0] == "Apply mancozeb"
    assert chem_parts[1].startswith("Rotate modes of action.")
    assert "product label" in chem_parts[1].lower()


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
            for field in ("id", "title", "publisher", "year", "url", "kind"):
                assert field in ref, f"Class {cid_str} reference missing '{field}'"
            assert "tier" not in ref, (
                f"Class {cid_str} reference '{ref.get('id')}' must not carry deprecated 'tier' field"
            )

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
            assert host.endswith(".gov.ph") or host.endswith(".edu.ph"), (
                f"Class {cid_str} reference '{ref_id}' must use a Philippine institutional domain (.gov.ph or .edu.ph), got '{host}'"
            )
            assert not any(
                host == denied or host.endswith(f".{denied}")
                for denied in DENYLISTED_REFERENCE_HOSTS
            ), f"Class {cid_str} reference '{ref_id}' uses denylisted host '{host}'"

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
        has_active_chemicals = len(entry.get("chemical_allowlist", [])) > 0
        for block_key in ("remediation", "remediation_fil"):
            rem_block = entry.get(block_key, {})
            for tier, text in rem_block.items():
                parts = [p.strip() for p in text.split(";") if p.strip()]
                for part in parts:
                    if part[0].isalpha():
                        assert part[0].isupper(), (
                            f"Class {cid_str} {block_key}.{tier} semicolon part must start uppercase: '{part}'"
                        )
                tokens = _extract_numeric_tokens(text)
                for tok in tokens:
                    assert _token_covered_by_claim_refs(tok, claim_keys), (
                        f"Class {cid_str} {block_key}.{tier} contains unsourced numeric threshold '{tok}' in: {text}"
                    )

        # Curated per-directive remediation_references
        rem_refs = entry.get("remediation_references")
        assert isinstance(rem_refs, dict), f"Class {cid_str} missing remediation_references dict"
        for tier in ("cultural", "organic", "chemical"):
            assert tier in rem_refs and isinstance(rem_refs[tier], list), (
                f"Class {cid_str} remediation_references missing tier '{tier}'"
            )
            en_dirs = split_remediation_directives(
                entry["remediation"][tier],
                is_chemical=(tier == "chemical"),
                is_fil=False,
                has_active_chemicals=has_active_chemicals,
            )
            fil_dirs = split_remediation_directives(
                entry["remediation_fil"][tier],
                is_chemical=(tier == "chemical"),
                is_fil=True,
                has_active_chemicals=has_active_chemicals,
            )
            assert len(en_dirs) == len(fil_dirs), (
                f"Class {cid_str} tier '{tier}' EN/FIL directive count mismatch: {len(en_dirs)} vs {len(fil_dirs)}"
            )
            assert len(rem_refs[tier]) == len(en_dirs), (
                f"Class {cid_str} remediation_references['{tier}'] length {len(rem_refs[tier])} != {len(en_dirs)}"
            )
            for idx, dir_refs in enumerate(rem_refs[tier]):
                assert isinstance(dir_refs, list) and len(dir_refs) >= 1, (
                    f"Class {cid_str} remediation_references['{tier}'][{idx}] must be non-empty list"
                )
                assert len(set(dir_refs)) == len(dir_refs), (
                    f"Class {cid_str} remediation_references['{tier}'][{idx}] contains duplicate IDs"
                )
                for rid in dir_refs:
                    assert rid in ref_by_id, (
                        f"Class {cid_str} remediation_references['{tier}'][{idx}] cites unknown ref '{rid}'"
                    )
                # Ensure numeric thresholds in this directive include their claim_references IDs
                dir_tokens = _extract_numeric_tokens(en_dirs[idx]) + _extract_numeric_tokens(fil_dirs[idx])
                for claim_key, expected_ids in claim_refs.items():
                    if any(_token_covered_by_claim_refs(tok, [claim_key]) for tok in dir_tokens):
                        for exp_id in expected_ids:
                            assert exp_id in dir_refs, (
                                f"Class {cid_str} {tier}[{idx}] mentions '{claim_key}' without citing '{exp_id}'"
                            )

        if has_active_chemicals:
            chem_ref_ids = [rid for dir_refs in rem_refs["chemical"] for rid in dir_refs]
            assert any(_is_fpa_or_bpi_publisher(ref_by_id[rid]["publisher"]) for rid in chem_ref_ids), (
                f"Class {cid_str} remediation_references['chemical'] must cite an FPA or DA-BPI reference"
            )

        # Curated per-symptom symptom_references across all 5 canonical traits
        canonical_traits = (
            "spot_diameter",
            "chlorotic_halo",
            "concentric_rings",
            "sporulation",
            "leaf_texture",
        )
        sym_refs = entry.get("symptom_references")
        assert isinstance(sym_refs, dict), f"Class {cid_str} missing symptom_references dict"
        assert set(sym_refs.keys()) == set(canonical_traits), (
            f"Class {cid_str} symptom_references keys mismatch: {set(sym_refs.keys())}"
        )
        for trait in canonical_traits:
            trait_ids = sym_refs[trait]
            assert isinstance(trait_ids, list) and len(trait_ids) >= 1, (
                f"Class {cid_str} symptom_references['{trait}'] must be non-empty list"
            )
            assert len(set(trait_ids)) == len(trait_ids), (
                f"Class {cid_str} symptom_references['{trait}'] contains duplicate IDs"
            )
            for rid in trait_ids:
                assert rid in ref_by_id, (
                    f"Class {cid_str} symptom_references['{trait}'] cites unknown ref '{rid}'"
                )

        # Curated clinical_references
        clin_refs = entry.get("clinical_references")
        assert isinstance(clin_refs, list) and len(clin_refs) >= 1, (
            f"Class {cid_str} clinical_references must be non-empty list"
        )
        assert len(set(clin_refs)) == len(clin_refs), (
            f"Class {cid_str} clinical_references contains duplicate IDs"
        )
        for rid in clin_refs:
            assert rid in ref_by_id, (
                f"Class {cid_str} clinical_references cites unknown ref '{rid}'"
            )


def test_corpus_build_standard_advisory_passes_references_and_review():
    corpus = AdvisoryCorpus("advisories.json")
    for cid in range(24):
        entry = corpus.get_class_entry_by_id(cid)
        assert entry is not None
        adv = corpus.build_standard_advisory(entry["crop"], entry["condition"])

        assert "references" in adv and isinstance(adv["references"], list)
        assert len(adv["references"]) >= 1, f"Standard advisory for class {cid} must include references"
        assert adv["remediation_references"] == entry["remediation_references"]
        assert adv["symptom_references"] == entry["symptom_references"]
        assert adv["clinical_references"] == entry["clinical_references"]
        assert adv["claim_references"] == entry["claim_references"]
        assert adv["reviewed_by"] is None
        assert adv["reviewed_at"] is None
        # Reference metadata must stay top-level and not leak into EN/FIL blocks
        for key in (
            "references",
            "remediation_references",
            "symptom_references",
            "clinical_references",
            "claim_references",
        ):
            assert key not in adv["en"]
            assert key not in adv["fil"]

    # ood_recapture stays exempt from mandatory references
    assert "references" not in corpus.ood_advisory


def test_corpus_owns_four_pattern_dose_sanitizer_and_validator_reexports():
    import corpus
    import advisory_validator

    assert hasattr(corpus, "DOSE_PATTERNS")
    assert len(corpus.DOSE_PATTERNS) == 4
    assert hasattr(corpus, "strip_dose_from_text")
    assert not hasattr(corpus, "DOSE_PATTERN")
    assert not hasattr(corpus, "strip_dose_expressions")

    # Backward-compatible re-exports from advisory_validator
    assert advisory_validator.DOSE_PATTERNS is corpus.DOSE_PATTERNS
    assert advisory_validator.strip_dose_from_text is corpus.strip_dose_from_text

    # Orphaned preposition + empty-paren + punctuation cleanup
    cleaned, count = corpus.strip_dose_from_text("Apply neem oil at (5ml/L).")
    assert count == 1
    assert cleaned == "Apply neem oil."

    # split_remediation_directives uses the full four-pattern bilingual dose stripper
    parts = split_remediation_directives(
        "dilute 2.5 mL per liter of water; spray at 5 ml bawat litro ng tubig; "
        "mix 10 ml / 16L knapsack sprayer; keep below 500 ppm; apply neem at 5 ml/L."
    )
    assert parts == [
        "Dilute of water",
        "Spray at ng tubig",
        "Mix",
        "Keep below",
        "Apply neem.",
    ]


def test_canonical_crop_aliases_and_normalize_crop_name():
    from corpus import AUTO_CROP_ALIASES, CROP_ALIASES, normalize_crop_name

    assert CROP_ALIASES == {
        "tomato": "Tomato",
        "kamatis": "Tomato",
        "eggplant": "Eggplant",
        "talong": "Eggplant",
        "okra": "Okra",
    }
    assert set(AUTO_CROP_ALIASES) == {"", "auto", "none", "awtomatiko"}

    # Auto / empty aliases return None in both strict and permissive modes
    for raw in (None, "", "   ", "auto", "AUTO", "none", "awtomatiko", " Awtomatiko "):
        assert normalize_crop_name(raw) is None
        assert normalize_crop_name(raw, strict=True) is None

    # Canonical + bilingual aliases
    assert normalize_crop_name("tomato") == "Tomato"
    assert normalize_crop_name(" KAMATIS ") == "Tomato"
    assert normalize_crop_name("eggplant") == "Eggplant"
    assert normalize_crop_name("talong") == "Eggplant"
    assert normalize_crop_name("Okra") == "Okra"
    assert normalize_crop_name("kamatis", strict=True) == "Tomato"

    # Permissive vs strict on unsupported crop strings
    assert normalize_crop_name("potato") == "Potato"
    with pytest.raises(ValueError):
        normalize_crop_name("potato", strict=True)
    with pytest.raises(ValueError):
        normalize_crop_name("[object Object]", strict=True)


def test_etiology_healthy_helpers_and_corpus_metadata_accessors():
    from corpus import (
        LEGACY_HEALTHY_ALIASES,
        is_healthy_condition,
        resolve_etiology_category,
    )

    assert LEGACY_HEALTHY_ALIASES == ("Fresh Healthy Leaf", "Fresh Tomato Leaf")

    # Healthy classes + legacy aliases
    for cond in ("Healthy", "Fresh Eggplant Leaf", "Fresh Healthy Leaf", "Fresh Tomato Leaf", " healthy "):
        assert resolve_etiology_category(cond) == "Healthy"
        assert is_healthy_condition(cond) is True

    # Non-healthy classes across all 3 pathogenic categories
    assert resolve_etiology_category("Bacterial Spot") == "Bacterial"
    assert resolve_etiology_category("Leaf Wilt") == "Bacterial"
    assert resolve_etiology_category("Aphids") == "Viral & Pests"
    assert resolve_etiology_category("Yellow Leaf Curl Virus") == "Viral & Pests"
    assert resolve_etiology_category("Cercospora Leaf Spot") == "Fungal"
    assert resolve_etiology_category("Late Blight") == "Fungal"

    for non_healthy in (None, "", "Bacterial Spot", "Early Blight", "Out of Distribution / Non-Target Foliage"):
        assert is_healthy_condition(non_healthy) is False

    # Corpus accessors for Ticket 02 web artifact sync
    corpus = AdvisoryCorpus("advisories.json")
    taxonomies = corpus.get_all_class_taxonomies()
    assert len(taxonomies) == 24
    assert [t["classId"] for t in taxonomies] == list(range(24))

    # Cercospora Leaf Spot disambiguation between Eggplant (1) and Okra (9)
    eggplant_cls = corpus.get_class_taxonomy(1)
    okra_cls = corpus.get_class_taxonomy(9)
    assert eggplant_cls is not None and okra_cls is not None
    assert eggplant_cls["slug"] == "eggplant-cercospora-leaf-spot"
    assert okra_cls["slug"] == "okra-cercospora-leaf-spot"
    assert eggplant_cls["scientific_name"] == "Cercospora melongenae Welles"
    assert okra_cls["scientific_name"] == "Cercospora abelmoschi / Cercospora malayensis"
    assert "remediation" not in eggplant_cls
    assert "references" not in eggplant_cls

    # Healthy classes carry isHealthy=True and crop-specific scientific_name
    assert taxonomies[3]["isHealthy"] is True
    assert taxonomies[11]["isHealthy"] is True
    assert taxonomies[16]["isHealthy"] is True
    assert taxonomies[16]["scientific_name"] == "Solanum lycopersicum L. (Healthy)"

    # Full catalog entries
    catalog = corpus.get_all_catalog_entries()
    assert len(catalog) == 24
    assert catalog[0]["imagePath"] == "/classes/class-00.jpg"
    assert catalog[23]["imagePath"] == "/classes/class-23.jpg"
    assert "standardAdvisory" in catalog[0]
    assert "chemical_allowlist" in catalog[0]

    # OOD metadata accessors
    ood_tax = corpus.get_ood_taxonomy()
    assert ood_tax["crop"] == "Unknown"
    assert "remediation" not in ood_tax
    assert "references" not in ood_tax

    ood_fallback = corpus.build_ood_fallback_advisory()
    assert isinstance(ood_fallback["en"]["remediation"]["cultural"], list)
    assert len(ood_fallback["en"]["remediation"]["cultural"]) > 0
    assert isinstance(ood_fallback["fil"]["remediation"]["chemical"], list)
    assert len(ood_fallback["fil"]["remediation"]["chemical"]) > 0


def test_advisories_fil_qc_taglish_denylist_and_negative_guidance():
    import re
    from advisory_validator import NEGATIVE_GUIDANCE_TERMS

    corpus = AdvisoryCorpus("advisories.json")
    awkward_conyo = (
        "nagiging cause",
        "every week",
        "friendly insects",
        "after harvest",
        "i-maintain",
        "at least 2 taon",
    )

    banned_fil_patterns = (
        r"\bsalain\b",
        r"\bkumpiyansa\b",
        r"\bnag-iinit\b",
        r"\bpinagbatayang\s+sanggunian\b",
        r"\bsanggunian\b",
        r"\baking\s+profile\b",
        r"\bmaalinsangan\b",
        r"\balinsangan\b",
        r"\bmahalumigmig\b",
        r"\bmapusyaw\b",
        r"\btsokolate(?:ng)?(?:\s+batik)?\b",
        r"\bsisidlan\s+ng\s+binhi\b",
        r"\bkapaki-pakinabang\s+na\s+mikrobyo\b",
        r"\bpananim\b",
        r"\bpungusin\b",
        r"\bsalot\b",
        r"\bmagsagawa\b",
        r"\bgamutan\b",
        r"\bmaagang\s+salot\b",
        r"\bbakteryal\s+na\s+batik\b",
        r"\bpagkahiwalay\b",
        r"\bpakisuri\b",
        r"\blagda\b",
        r"\bkumonsulta\b",
        r"\bpamatay-",
        r"\blunas\b",
        r"\btagalog\b",
        r"\btaglish\b",
        r"\bpelus\b",
        r"\bnaaangkop\b",
        # Specialist pathology jargon
        r"\bpycnidia\b",
        r"\bchlorotic\s+halo\b",
        r"\bwater-soaked(?:\s+lesions?)?\b",
        r"\bbacterial\s+ooze\b",
        r"\bsooty\s+mold\b",
        r"\bshot-holes?\b",
        # Redundant / filler parentheticals
        r"\(\s*(?:Batik sa Dahon|Pagkalanta ng Dahon|Walang Sakit|Itim na Patse|Amag sa Dahon|TYLCV / Kulot)\s*\)",
        r"\(\s*(?:crop rotation|solarize|drainage|raised beds|rice straw mulch|honeydew|velvet|pre-harvest interval|overhead sprinkler|mosaic|mosaic pattern|whitefly|whiteflies|kuto ng halaman|binhi ng amag|dilaw na panghuli ng insekto|kagat ng insekto ang sira|parang target o bullseye|parang uling na amag|Hindi applicable)\s*\)",
    )

    entries_to_check: list[tuple[str, dict]] = [
        (str(cid), corpus.get_class_entry_by_id(cid)) for cid in range(24)
    ] + [("ood_recapture", corpus.ood_advisory)]

    for label, entry in entries_to_check:
        assert entry is not None
        fil_texts = [
            entry.get("condition_fil", ""),
            entry.get("vernacular_name", ""),
            entry.get("clinical_description_fil", ""),
            *entry.get("symptoms_fil", {}).values(),
            *entry.get("remediation_fil", {}).values(),
        ]
        fil_blob = " ".join(str(t) for t in fil_texts)
        fil_blob_lower = fil_blob.lower()

        for phrase in awkward_conyo:
            assert phrase not in fil_blob_lower, (
                f"{label} contains awkward conyo phrase '{phrase}' in FIL copy"
            )

        for pattern in banned_fil_patterns:
            assert not re.search(pattern, fil_blob, re.IGNORECASE), (
                f"{label} matches banned pattern '{pattern}' in FIL copy: {fil_blob}"
            )

    # Chemical-free classes must expose NEGATIVE_GUIDANCE_TERMS in remediation_fil.chemical
    for cid in range(24):
        entry = corpus.get_class_entry_by_id(cid)
        assert entry is not None
        if len(entry.get("chemical_allowlist", [])) == 0:
            chem_dirs = split_remediation_directives(
                entry["remediation_fil"]["chemical"],
                is_chemical=True,
                is_fil=True,
                has_active_chemicals=False,
            )
            chem_lower = " ".join(chem_dirs).lower()
            assert any(term in chem_lower for term in NEGATIVE_GUIDANCE_TERMS), (
                f"Chemical-free class {cid} missing NEGATIVE_GUIDANCE_TERMS in FIL chemical tier: {chem_dirs}"
            )

    # Canonical titles aligned with web/src/lib/i18n.ts and verifier grounding preservation
    assert corpus.get_class_entry_by_id(1)["condition_fil"] == "Cercospora Leaf Spot sa Talong"
    assert corpus.get_class_entry_by_id(4)["condition_fil"] == "Bacterial Wilt sa Talong"
    assert corpus.get_class_entry_by_id(9)["condition_fil"] == "Cercospora Leaf Spot sa Okra"
    assert corpus.get_class_entry_by_id(18)["condition_fil"] == "Leaf Mold sa Kamatis"
    assert corpus.get_class_entry_by_id(23)["condition_fil"] == "Yellow Leaf Curl Virus sa Kamatis (TYLCV)"
    assert corpus.ood_advisory["condition_fil"] == "Hindi Ma-recognize ang Dahon"
    assert corpus.ood_advisory["vernacular_name"] == "Hindi Ma-recognize ang Dahon"
    assert corpus.ood_advisory["symptoms_fil"]["concentric_rings"] == "Hindi applicable"
    assert corpus.ood_advisory["symptoms_fil"]["sporulation"] == "Hindi applicable"
    assert "Hugasan ang dahon" in corpus.get_class_entry_by_id(0)["remediation_fil"]["cultural"]


def test_corpus_qc_taglish_fallbacks():
    corpus = AdvisoryCorpus("advisories.json")
    ood_tax = corpus.get_ood_taxonomy()
    assert ood_tax["condition_fil"] == "Hindi Ma-recognize ang Dahon"
    assert ood_tax["vernacular_name"] == "Hindi Ma-recognize ang Dahon"

    # Simulate empty ood_advisory to verify hardcoded fallback strings in corpus.py
    corpus.ood_advisory = {}
    default_ood_tax = corpus.get_ood_taxonomy()
    assert default_ood_tax["condition_fil"] == "Hindi Ma-recognize ang Dahon"
    assert default_ood_tax["vernacular_name"] == "Hindi Ma-recognize ang Dahon"

    default_ood_adv = corpus.build_ood_fallback_advisory()
    assert "regularly" not in default_ood_adv["fil"]["clinical_description"].lower()
    assert "nang regular" in default_ood_adv["fil"]["clinical_description"]
    assert "Karaniwang" in default_ood_adv["fil"]["clinical_description"]

    unknown_grounding = corpus.get_grounding_payload("AlienCrop", "AlienCondition")
    assert unknown_grounding["clinical_description_fil"].startswith("Karaniwang")
    assert "general na" not in unknown_grounding["clinical_description_fil"].lower()


def test_is_philippine_institutional_url_strict_domain_lock():
    from corpus import is_philippine_institutional_url

    # Valid https *.gov.ph and *.edu.ph URLs
    assert is_philippine_institutional_url("https://fpa.da.gov.ph/resources/reports/registered-products/") is True
    assert is_philippine_institutional_url("https://ati2.da.gov.ph/ati-7/guide.pdf") is True
    assert is_philippine_institutional_url("https://ovcre.uplb.edu.ph/research") is True
    assert is_philippine_institutional_url("  https://www.pcaarrd.dost.gov.ph/article  ") is True

    # Invalid schemes, missing hosts, foreign domains, and spoofed substring hosts
    invalid_urls = [
        "",
        "   ",
        None,
        "http://fpa.da.gov.ph/resources/",
        "ftp://fpa.da.gov.ph/file.pdf",
        "https://ipm.ucanr.edu/tomato",
        "https://extension.umn.edu/vegetables",
        "https://evilgov.ph/fake.pdf",
        "https://eviledu.ph/fake.pdf",
        "https://da.gov.ph.evil.com/fake.pdf",
        "https://uplb.edu.ph.attacker.org/doc",
        "https://evil.com/da.gov.ph/guide.pdf",
        "https://evil.com/?next=https://da.gov.ph",
        "https://da.gov.ph@evil.com/guide.pdf",
        "https://evil.com@da.gov.ph/guide.pdf",
        "https://.gov.ph/guide.pdf",
        "https://gov.ph/guide.pdf",
        "https://da.gov.ph\nevil.com",
    ]
    for bad in invalid_urls:
        assert is_philippine_institutional_url(bad) is False, f"Expected False for {bad!r}"


def test_corpus_get_all_references_by_id():
    from corpus import is_philippine_institutional_url

    corpus = AdvisoryCorpus("advisories.json")
    refs_by_id = corpus.get_all_references_by_id()

    assert isinstance(refs_by_id, dict)
    assert len(refs_by_id) == 30
    assert "fpa-registered-pesticides-2026" in refs_by_id
    assert "da-bpi-tomato-2024" in refs_by_id
    for ref_id, ref in refs_by_id.items():
        assert ref["id"] == ref_id
        assert is_philippine_institutional_url(ref["url"]) is True





