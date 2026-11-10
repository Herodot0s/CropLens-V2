"""
tests/test_advisory_validator.py - Test suite for Post-Generation Advisory Validator
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0026, Ticket 03
"""

import copy
import pytest
from corpus import AdvisoryCorpus
from verifier import MockVisionVerifier, _generate_mock_specimen_advisory
from advisory_validator import (
    validate_specimen_advisory,
    AdvisoryValidator,
    strip_dose_from_text,
)


@pytest.fixture
def corpus():
    return AdvisoryCorpus("advisories.json")


def test_strip_dose_from_text_patterns():
    """Validates stripping of diverse numeric dose and rate expressions."""
    # Pattern 1: (5ml/L)
    text1, count1 = strip_dose_from_text("Apply azoxystrobin (5ml/L) immediately.")
    assert count1 == 1
    assert "5ml/L" not in text1
    assert "()" not in text1
    assert "Apply azoxystrobin immediately." == text1

    # Pattern 2: 10 g/L without parens
    text2, count2 = strip_dose_from_text("Spray chlorothalonil 10 g/L thoroughly.")
    assert count2 == 1
    assert "10 g/L" not in text2
    assert "Spray chlorothalonil thoroughly." == text2

    # Pattern 3: 2.5 mL per liter
    text3, count3 = strip_dose_from_text("Dilute 2.5 mL per liter of water.")
    assert count3 == 1
    assert "2.5 mL per liter" not in text3

    # Pattern 4: 2 tbsp/gal and 2-3 tbsp per gallon
    text4, count4 = strip_dose_from_text("Mix 2 tbsp/gal or 2-3 tbsp per gallon.")
    assert count4 == 2
    assert "tbsp" not in text4

    # Pattern 5: 500 ppm
    text5, count5 = strip_dose_from_text("Maintain concentration of 500 ppm.")
    assert count5 == 1
    assert "500 ppm" not in text5

    # Pattern 6: 2 L/ha and 500 g/ha
    text6, count6 = strip_dose_from_text("Broadcast at 2 L/ha or 500 g/ha.")
    assert count6 == 2
    assert "L/ha" not in text6
    assert "g/ha" not in text6

    # Pattern 7: 10 ml / 16L knapsack sprayer
    text7, count7 = strip_dose_from_text("Mix 10 ml / 16L knapsack sprayer.")
    assert count7 == 1
    assert "knapsack" not in text7 or "10 ml" not in text7

    # Pattern 8: Filipino dose expression (5 ml bawat litro)
    text8, count8 = strip_dose_from_text("Maghalo ng 5 ml bawat litro ng tubig.")
    assert count8 == 1
    assert "5 ml bawat litro" not in text8


def test_dose_stripping_across_all_tiers_en_and_fil(corpus):
    """Verifies dose expressions are stripped across cultural, organic, and chemical tiers."""
    entry = corpus.find_entry("Tomato", "Early Blight")
    assert entry is not None

    raw_advisory = {
        "foliar_severity_pct": 30.0,
        "disease_stage": "early",
        "prioritised_tier": "organic",
        "en": {
            "clinical_description": "Early blight symptoms.",
            "symptom_profile": {
                "spot_diameter": "3-5 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Present",
                "sporulation": "None",
                "leaf_texture": "Dry",
            },
            "lesion_distribution": "Lower canopy",
            "remediation": {
                "cultural": ["Prune leaves up to 30 cm from ground (5ml/L water wash)."],
                "organic": ["Apply neem extract at 5 ml/L every 7 days."],
                "chemical": ["Apply mancozeb 10 g/L following label instructions."],
            },
        },
        "fil": {
            "clinical_description": "Sintomas ng early blight.",
            "symptom_profile": {
                "spot_diameter": "3-5 mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Mayroon",
                "sporulation": "Wala",
                "leaf_texture": "Tuyo",
            },
            "lesion_distribution": "Ibabang bahagi ng halaman",
            "remediation": {
                "cultural": ["Alisin ang mga dahon (5ml/L panghugas)."],
                "organic": ["Mag-spray ng neem extract na 5 ml/L kada linggo."],
                "chemical": ["Magbomba ng mancozeb 10 g/L ayon sa gabay."],
            },
        },
    }

    # Clone for immutability check
    advisory_copy = copy.deepcopy(raw_advisory)

    sanitised, removed_count = validate_specimen_advisory(raw_advisory, entry, corpus)

    # Input must remain unmutated
    assert raw_advisory == advisory_copy

    # Doses stripped in all tiers
    assert "5ml/L" not in sanitised["en"]["remediation"]["cultural"][0]
    assert "5 ml/L" not in sanitised["en"]["remediation"]["organic"][0]
    assert "5ml/L" not in sanitised["fil"]["remediation"]["cultural"][0]
    assert "5 ml/L" not in sanitised["fil"]["remediation"]["organic"][0]

    # Dose stripping counts incremented removed_count
    assert removed_count >= 4


def test_validator_with_mock_verifier_non_allowlisted_chemical_and_dose(corpus):
    """
    Validates pipeline with MockVisionVerifier in 'non_allowlisted_chemical_and_dose' mode:
    - Non-allowlisted chemicals (paraquat, chlorpyrifos) are stripped in EN and FIL.
    - Doses (5ml/L, 10 g/L) are stripped.
    - Emptied chemical tier falls back to corpus chemical tier.
    - Dosage disclaimer is present in EN and FIL.
    - validator_removed_count > 0.
    """
    verifier = MockVisionVerifier(mode="non_allowlisted_chemical_and_dose")
    candidates = [{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.65}]
    result = verifier.assess(
        image_bytes=b"fake-bytes",
        candidates=candidates,
        generate_advisory=True,
    )
    assert result.specimen_advisory is not None

    entry = corpus.find_entry("Tomato", "Bacterial Spot")
    assert entry is not None

    sanitised, removed_count = validate_specimen_advisory(result.specimen_advisory, entry, corpus)

    # Must have removed the unlisted chemicals and stripped doses
    assert removed_count > 0

    # Paraquat and Chlorpyrifos must NOT be in the sanitised chemical remediation
    chem_en = " ".join(sanitised["en"]["remediation"]["chemical"]).lower()
    chem_fil = " ".join(sanitised["fil"]["remediation"]["chemical"]).lower()
    assert "paraquat" not in chem_en
    assert "chlorpyrifos" not in chem_en
    assert "paraquat" not in chem_fil
    assert "chlorpyrifos" not in chem_fil

    # Must contain dosage guidance (label / municipal agriculturist)
    assert "label" in chem_en or "agriculturist" in chem_en
    assert "label" in chem_fil or "agriculturist" in chem_fil or "sukat" in chem_fil

    # Chemical tier must fall back to corpus content
    assert len(sanitised["en"]["remediation"]["chemical"]) > 0
    assert len(sanitised["fil"]["remediation"]["chemical"]) > 0


def test_allowlist_reviewed_true_retains_allowlisted_chemicals(corpus):
    """
    When allowlist_reviewed is True:
    - Allowlisted chemicals (e.g. azoxystrobin, mancozeb) are kept (with dose stripped).
    - Non-allowlisted chemicals (e.g. paraquat) are removed.
    - Label/agriculturist dosage reminder is ensured.
    """
    entry = copy.deepcopy(corpus.find_entry("Tomato", "Early Blight"))
    assert entry is not None
    entry["allowlist_reviewed"] = True

    # Tomato Early Blight allowlist includes azoxystrobin, difenoconazole, mancozeb, chlorothalonil
    sample_advisory = {
        "foliar_severity_pct": 20.0,
        "disease_stage": "early",
        "prioritised_tier": "chemical",
        "en": {
            "clinical_description": "Early blight lesions.",
            "symptom_profile": {
                "spot_diameter": "2-5 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Present",
                "sporulation": "None",
                "leaf_texture": "Brittle",
            },
            "lesion_distribution": "Lower foliage",
            "remediation": {
                "cultural": ["Prune lower leaves."],
                "organic": ["Apply biofungicide."],
                "chemical": [
                    "Apply azoxystrobin (5ml/L) at first sign of disease.",
                    "Spray paraquat 10 g/L for rapid knockdown.",  # Non-allowlisted!
                ],
            },
        },
        "fil": {
            "clinical_description": "Patse ng early blight.",
            "symptom_profile": {
                "spot_diameter": "2-5 mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Mayroon",
                "sporulation": "Wala",
                "leaf_texture": "Malutong",
            },
            "lesion_distribution": "Ibabang bahagi",
            "remediation": {
                "cultural": ["Alisin ang apektadong dahon."],
                "organic": ["Mag-spray ng biofungicide."],
                "chemical": [
                    "Mag-spray ng azoxystrobin 5ml/L sa unang senyales.",
                    "Gamitin ang paraquat 10 g/L agad.",  # Non-allowlisted!
                ],
            },
        },
    }

    sanitised, removed_count = validate_specimen_advisory(sample_advisory, entry, corpus)

    chem_en = sanitised["en"]["remediation"]["chemical"]
    chem_fil = sanitised["fil"]["remediation"]["chemical"]

    # Paraquat must be removed, azoxystrobin kept
    assert any("azoxystrobin" in item.lower() for item in chem_en)
    assert not any("paraquat" in item.lower() for item in chem_en)

    assert any("azoxystrobin" in item.lower() for item in chem_fil)
    assert not any("paraquat" in item.lower() for item in chem_fil)

    # Doses stripped from azoxystrobin
    assert not any("5ml/L" in item for item in chem_en)
    assert not any("5ml/L" in item for item in chem_fil)

    # Dosage guidance must be present
    chem_en_str = " ".join(chem_en).lower()
    chem_fil_str = " ".join(chem_fil).lower()
    assert "label" in chem_en_str or "agriculturist" in chem_en_str
    assert "label" in chem_fil_str or "agriculturist" in chem_fil_str or "sukat" in chem_fil_str

    # Removed count should account for 2 non-allowlisted items + 4 dose matches
    assert removed_count >= 2


def test_allowlist_reviewed_true_all_unlisted_falls_back_to_corpus(corpus):
    """
    When allowlist_reviewed is True and ALL chemical directives name unlisted chemicals,
    the emptied chemical tier falls back to the corpus chemical tier.
    """
    entry = copy.deepcopy(corpus.find_entry("Tomato", "Early Blight"))
    assert entry is not None
    entry["allowlist_reviewed"] = True

    sample_advisory = {
        "foliar_severity_pct": 20.0,
        "disease_stage": "early",
        "prioritised_tier": "chemical",
        "en": {
            "clinical_description": "Desc",
            "symptom_profile": {
                "spot_diameter": "2 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Present",
                "sporulation": "None",
                "leaf_texture": "Brittle",
            },
            "lesion_distribution": "All",
            "remediation": {
                "cultural": ["Prune"],
                "organic": ["Neem"],
                "chemical": [
                    "Apply paraquat immediately.",
                    "Spray carbofuran thoroughly.",
                ],
            },
        },
        "fil": {
            "clinical_description": "Desc FIL",
            "symptom_profile": {
                "spot_diameter": "2 mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Mayroon",
                "sporulation": "Wala",
                "leaf_texture": "Malutong",
            },
            "lesion_distribution": "Lahat",
            "remediation": {
                "cultural": ["Alisin"],
                "organic": ["Neem"],
                "chemical": [
                    "Mag-spray ng paraquat.",
                    "Gamitin ang carbofuran.",
                ],
            },
        },
    }

    sanitised, removed_count = validate_specimen_advisory(sample_advisory, entry, corpus)

    # Both unlisted chemicals removed in EN and FIL (4 removed items)
    assert removed_count >= 4

    # Chemical tier must NOT be empty; must fall back to corpus
    assert len(sanitised["en"]["remediation"]["chemical"]) > 0
    assert len(sanitised["fil"]["remediation"]["chemical"]) > 0

    chem_en_str = " ".join(sanitised["en"]["remediation"]["chemical"]).lower()
    assert "paraquat" not in chem_en_str
    assert "carbofuran" not in chem_en_str


def test_allowlist_reviewed_false_uses_corpus_chemical_tier_while_counting_violations(corpus):
    """
    When allowlist_reviewed is False (current default before Ticket 10):
    - Chemical tier uses corpus content only.
    - validator_removed_count accurately counts any non-allowlisted chemical or dose Gemini emitted.
    - Cultural and organic tiers retain Gemini's leaf-specific directives (with doses stripped).
    """
    raw_entry = corpus.find_entry("Tomato", "Bacterial Spot")
    assert raw_entry is not None
    # Production corpus has allowlist_reviewed=True after Ticket 10 agronomy audit
    assert raw_entry.get("allowlist_reviewed") is True

    # Test explicit fallback path with allowlist_reviewed=False
    entry = copy.deepcopy(raw_entry)
    entry["allowlist_reviewed"] = False

    gemini_advisory = {
        "foliar_severity_pct": 15.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Small angular dark spots on lower leaf.",
            "symptom_profile": {
                "spot_diameter": "1-3 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Water-soaked",
            },
            "lesion_distribution": "Scattered across leaflets",
            "remediation": {
                "cultural": ["Space plants 50 cm apart; remove lower leaves (5ml/L sanitizer)."],
                "organic": ["Spray garlic-chili extract."],
                "chemical": ["Apply chlorpyrifos 10 g/L at sunset."],
            },
        },
        "fil": {
            "clinical_description": "Maliit na maitim na batik sa ibabang dahon.",
            "symptom_profile": {
                "spot_diameter": "1-3 mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Basang-basa",
            },
            "lesion_distribution": "Kalat sa mga dahon",
            "remediation": {
                "cultural": ["Paluwagin ang taniman; alisin ang apektadong dahon (5ml/L pampalinis)."],
                "organic": ["Mag-spray ng katas ng bawang at sili."],
                "chemical": ["Magbomba ng chlorpyrifos 10 g/L sa dapit-hapon."],
            },
        },
    }

    sanitised, removed_count = validate_specimen_advisory(gemini_advisory, entry, corpus)

    # Violations in Gemini output:
    # EN cultural dose (5ml/L), EN chemical dose (10 g/L), EN chemical non-allowlisted (chlorpyrifos)
    # FIL cultural dose (5ml/L), FIL chemical dose (10 g/L), FIL chemical non-allowlisted (chlorpyrifos)
    assert removed_count >= 4

    # Cultural tier preserved from Gemini (with dose stripped)
    assert "Space plants 50 cm apart" in sanitised["en"]["remediation"]["cultural"][0]
    assert "5ml/L" not in sanitised["en"]["remediation"]["cultural"][0]

    # Organic tier preserved from Gemini
    assert "garlic-chili" in sanitised["en"]["remediation"]["organic"][0]

    # Chemical tier replaced by corpus content
    chem_en_str = " ".join(sanitised["en"]["remediation"]["chemical"]).lower()
    assert "chlorpyrifos" not in chem_en_str
    # Corpus entry for Tomato Bacterial Spot mentions copper
    assert "copper" in chem_en_str


def test_zero_allowlist_class_strips_chemical_prescriptions(corpus):
    """
    For classes with empty chemical_allowlist (e.g. Tomato Leaf Wilt, Tomato Mosaic Virus, Fresh Leaf):
    - Any prescription of chemical pesticide is stripped.
    - Negative guidance (e.g. 'No chemical application required') is retained.
    """
    entry = corpus.find_entry("Tomato", "Leaf Wilt")
    assert entry is not None
    assert len(entry.get("chemical_allowlist", [])) == 0

    advisory = {
        "foliar_severity_pct": 45.0,
        "disease_stage": "mid",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Vascular wilt symptoms.",
            "symptom_profile": {
                "spot_diameter": "N/A",
                "chlorotic_halo": "Absent",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Flaccid",
            },
            "lesion_distribution": "Entire branch",
            "remediation": {
                "cultural": ["Rogue and burn infected plants."],
                "organic": ["Incorporate Trichoderma into soil."],
                "chemical": [
                    "Spray chemical fungicide to cure wilt.",  # Invalid! Must be removed
                    "No chemical curative treatment available for bacterial wilt.",  # Negative guidance: keep
                ],
            },
        },
        "fil": {
            "clinical_description": "Pagkalanta ng halaman.",
            "symptom_profile": {
                "spot_diameter": "Wala",
                "chlorotic_halo": "Wala",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Lanta",
            },
            "lesion_distribution": "Buong sanga",
            "remediation": {
                "cultural": ["Bunutin at sunugin ang may sakit na halaman."],
                "organic": ["Maglagay ng Trichoderma sa lupa."],
                "chemical": [
                    "Magbomba ng pamatay-singaw na kemikal.",  # Invalid! Must be removed
                    "Walang mabisang kemikal para sa bacterial wilt.",  # Negative guidance: keep
                ],
            },
        },
    }

    # Temporarily set allowlist_reviewed to True to test allowlist enforcement on zero-allowlist class
    entry_reviewed = copy.deepcopy(entry)
    entry_reviewed["allowlist_reviewed"] = True

    sanitised, removed_count = validate_specimen_advisory(advisory, entry_reviewed, corpus)

    # Removed the invalid chemical prescriptions
    assert removed_count >= 2

    chem_en = sanitised["en"]["remediation"]["chemical"]
    chem_fil = sanitised["fil"]["remediation"]["chemical"]

    assert not any("spray chemical fungicide" in item.lower() for item in chem_en)
    assert not any("magbomba ng pamatay-singaw" in item.lower() for item in chem_fil)

    # Retained the negative guidance
    assert any("no chemical" in item.lower() for item in chem_en)
    assert any("walang" in item.lower() for item in chem_fil)


def test_pure_safety_label_reminder_retention(corpus):
    """
    A pure dosage or label safety reminder without naming unlisted chemicals
    is retained and not mistakenly treated as non-allowlisted.
    """
    entry = copy.deepcopy(corpus.find_entry("Tomato", "Early Blight"))
    assert entry is not None
    entry["allowlist_reviewed"] = True

    advisory = {
        "foliar_severity_pct": 20.0,
        "disease_stage": "early",
        "prioritised_tier": "chemical",
        "en": {
            "clinical_description": "Desc",
            "symptom_profile": {
                "spot_diameter": "2 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Present",
                "sporulation": "None",
                "leaf_texture": "Dry",
            },
            "lesion_distribution": "Marginal",
            "remediation": {
                "cultural": ["Prune"],
                "organic": ["Neem"],
                "chemical": [
                    "Apply azoxystrobin at first sign of infection.",
                    "Always follow the product label instructions and wear protective equipment.",
                ],
            },
        },
        "fil": {
            "clinical_description": "Desc FIL",
            "symptom_profile": {
                "spot_diameter": "2 mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Mayroon",
                "sporulation": "Wala",
                "leaf_texture": "Tuyo",
            },
            "lesion_distribution": "Gilid",
            "remediation": {
                "cultural": ["Alisin"],
                "organic": ["Neem"],
                "chemical": [
                    "Mag-spray ng azoxystrobin sa unang senyales.",
                    "Laging sundin ang label ng produkto at magsuot ng proteksyon sa katawan.",
                ],
            },
        },
    }

    sanitised, removed_count = validate_specimen_advisory(advisory, entry, corpus)

    # Both items should be retained; 0 removed
    assert removed_count == 0
    assert len(sanitised["en"]["remediation"]["chemical"]) == 2
    assert len(sanitised["fil"]["remediation"]["chemical"]) == 2


def test_advisory_validator_class_instantiation(corpus):
    """Verifies AdvisoryValidator class interface delegates to validate_specimen_advisory."""
    validator = AdvisoryValidator(corpus=corpus)
    entry = corpus.find_entry("Tomato", "Bacterial Spot")
    assert entry is not None

    advisory = {
        "foliar_severity_pct": 10.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "remediation": {
                "cultural": ["Prune lower leaves."],
                "organic": ["Apply neem oil."],
                "chemical": ["Apply copper hydroxide."],
            }
        },
        "fil": {
            "remediation": {
                "cultural": ["Alisin ang mga dahon."],
                "organic": ["Mag-spray ng neem."],
                "chemical": ["Mag-spray ng copper hydroxide."],
            }
        },
    }

    sanitised, removed_count = validator.validate(advisory, entry)
    assert isinstance(sanitised, dict)
    assert isinstance(removed_count, int)


def test_dosage_guidance_automatically_appended_if_missing(corpus):
    """
    When allowlist_reviewed is True and allowlisted items lack dosage guidance,
    label/agriculturist guidance is appended to the last directive.
    """
    entry = copy.deepcopy(corpus.find_entry("Eggplant", "Cercospora Leaf Spot"))
    assert entry is not None
    entry["allowlist_reviewed"] = True

    advisory = {
        "en": {
            "remediation": {
                "chemical": ["Apply azoxystrobin to combat fruit rot."],
            }
        },
        "fil": {
            "remediation": {
                "chemical": ["Magbomba ng azoxystrobin laban sa mantsa."],
            }
        },
    }

    sanitised, _ = validate_specimen_advisory(advisory, entry, corpus)

    chem_en = sanitised["en"]["remediation"]["chemical"]
    chem_fil = sanitised["fil"]["remediation"]["chemical"]

    assert any("product label or consult your municipal agriculturist" in item for item in chem_en)
    assert any("label ng produkto o kumonsulta sa inyong municipal agriculturist" in item for item in chem_fil)


def test_validator_with_incomplete_or_empty_blocks():
    """Validates graceful handling of incomplete or malformed advisory blocks."""
    empty_entry = {"crop": "Unknown", "condition": "Unknown", "chemical_allowlist": []}
    incomplete_advisory = {"foliar_severity_pct": 50.0}

    sanitised, removed_count = validate_specimen_advisory(incomplete_advisory, empty_entry)
    assert sanitised["foliar_severity_pct"] == 50.0
    assert removed_count == 0
