"""
tests/test_calibrated_cascade_and_crop_menu.py - Contract tests for Ticket 03
ADR-0027: Calibrated Confidence-Gated Cascade & Complete Canonical Crop Condition Menu
"""

import io
from unittest.mock import MagicMock
from pathlib import Path
import pytest
from PIL import Image
import torch

from diagnostic_engine import FoliarDiagnosticEngine
from server import create_app
from verifier import MockVisionVerifier, GeminiVisionVerifier
from corpus import AdvisoryCorpus


# ============================================================================
# 1. Calibrated Cosine Logit Multiplier Defaults & Escalation Contracts
# ============================================================================

def test_default_logit_scale_is_twenty():
    """Ticket 03: FoliarDiagnosticEngine default logit_scale is calibrated to 20.0."""
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
    )
    assert engine.logit_scale == 20.0


def test_server_constructs_engine_with_calibrated_default_and_forwarding():
    """Ticket 03: server create_app constructs engine with default logit_scale=20.0 and forwards custom scale."""
    app_default = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
    )
    assert app_default.state.engine.logit_scale == 20.0

    app_custom = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        logit_scale=24.5,
    )
    assert app_custom.state.engine.logit_scale == 24.5


def test_moderately_uncertain_cosines_trigger_verifier_while_separated_stays_local():
    """
    Ticket 03: Mocked backbone/head test showing moderately uncertain cosines (0.52 vs 0.48)
    yield confidence < 0.75 with calibrated logit_scale=20.0 and invoke the verifier,
    whereas a clearly separated distribution (0.85 vs 0.40) stays local_resolved.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.92)
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        logit_scale=20.0,
    )

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # Case A: Moderately uncertain distribution (Tomato: class 14 is 0.52, class 15 is 0.48, others 0.10)
    uncertain_cosines = torch.full((3, 24), 0.10)
    uncertain_cosines[:, 14] = 0.52
    uncertain_cosines[:, 15] = 0.48
    engine.model = MagicMock(return_value=(uncertain_cosines * 16.0, uncertain_cosines))

    res_uncertain = engine.diagnose(test_img, crop_context="Tomato")
    # Softmax confidence on 0.52 vs 0.48 with scale 20.0 was < 0.75, so verifier was invoked
    assert mock_verifier.call_count == 1
    assert mock_verifier.last_candidates is not None
    assert mock_verifier.last_candidates[0]["confidence"] < 0.75
    assert res_uncertain["verifier_used"] is True
    assert res_uncertain["verification_status"] == "cloud_verified"

    # Reset mock verifier
    mock_verifier.call_count = 0

    # Case B: Clearly separated distribution (Tomato: class 14 is 0.85, class 15 is 0.40, others 0.10)
    separated_cosines = torch.full((3, 24), 0.10)
    separated_cosines[:, 14] = 0.85
    separated_cosines[:, 15] = 0.40
    engine.model = MagicMock(return_value=(separated_cosines * 16.0, separated_cosines))

    mock_verifier.integrity_call_count = 0
    res_separated = engine.diagnose(test_img, crop_context="Tomato")
    # Softmax confidence is > 0.99 (>= 0.75) and margin > 0.99 (>= 0.15):
    # Compact integrity gate runs (integrity_call_count == 1) while full assess() is bypassed (call_count == 0)
    assert res_separated["confidence"] >= 0.75
    assert res_separated["verifier_used"] is False
    assert res_separated["verification_status"] == "local_resolved"
    assert res_separated["integrity_checked"] is True
    assert res_separated["rejection_reason"] is None
    assert mock_verifier.integrity_call_count == 1
    assert mock_verifier.call_count == 0

    # local_only=True skips even the integrity gate
    mock_verifier.integrity_call_count = 0
    res_local_only = engine.diagnose(test_img, crop_context="Tomato", local_only=True)
    assert res_local_only["verifier_used"] is False
    assert res_local_only["verification_status"] == "local_resolved"
    assert res_local_only["integrity_checked"] is False
    assert mock_verifier.integrity_call_count == 0


# ============================================================================
# 2. Complete Canonical Crop Menu & Verifier Prompt Grounding Contracts
# ============================================================================

CANONICAL_CONDITIONS = {
    "Okra": [
        "Alternaria Leaf Spot",
        "Cercospora Leaf Spot",
        "Downy Mildew",
        "Healthy",
        "Leaf Curly Virus",
        "Phyllosticta Leaf Spot",
    ],
    "Eggplant": [
        "Aphids",
        "Cercospora Leaf Spot",
        "Flea Beetles",
        "Fresh Eggplant Leaf",
        "Leaf Wilt",
        "Phytophthora Blight",
        "Powdery Mildew",
        "Tobacco Mosaic Virus",
    ],
    "Tomato": [
        "Bacterial Spot",
        "Early Blight",
        "Healthy",
        "Late Blight",
        "Leaf Mold",
        "Mosaic Virus",
        "Septoria Leaf Spot",
        "Spider Mites",
        "Target Spot",
        "Yellow Leaf Curl Virus",
    ],
}


@pytest.mark.parametrize("crop,expected_count", [
    ("Okra", 6),
    ("Eggplant", 8),
    ("Tomato", 10),
])
def test_verifier_prompt_contains_all_canonical_conditions_and_top3_priors(crop, expected_count):
    """
    Ticket 03: The formatted verifier prompt for each crop contains every canonical
    condition name for that crop (6 Okra, 8 Eggplant, 10 Tomato) plus Top-3 priors.
    """
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock())
    conditions = CANONICAL_CONDITIONS[crop]
    assert len(conditions) == expected_count

    # Sample top-3 candidate priors
    top3_priors = [
        {"crop": crop, "condition": conditions[0], "confidence": 0.45},
        {"crop": crop, "condition": conditions[1], "confidence": 0.30},
        {"crop": crop, "condition": conditions[2], "confidence": 0.15},
    ]

    prompt = verifier._format_candidates_prompt(top3_priors, crop_context=crop)

    # 1. Top-3 priors are highlighted
    assert f"Rank 1: Crop={crop}, Condition={conditions[0]}, Local Confidence=0.4500" in prompt
    assert f"Rank 2: Crop={crop}, Condition={conditions[1]}, Local Confidence=0.3000" in prompt
    assert f"Rank 3: Crop={crop}, Condition={conditions[2]}, Local Confidence=0.1500" in prompt

    # 2. Every single canonical condition name for that crop is present in the prompt
    for cond in conditions:
        assert cond in prompt, f"Canonical condition '{cond}' missing from {crop} verifier prompt"


def test_verifier_selecting_condition_ranked_fourth_or_lower_is_accepted_and_mapped():
    """
    Ticket 03: When verifier selects a condition ranked 4th or lower locally,
    the engine accepts it, updates top diagnoses, and maps it to its canonical advisory.
    """
    # Verifier corrects to 'Yellow Leaf Curl Virus' (Rank 5 locally in Tomato)
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Yellow Leaf Curl Virus",
        confidence=0.91,
        differential_rationale="Upward leaf curling, chlorotic margins, and interveinal yellowing confirm TYLCV.",
    )

    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        logit_scale=20.0,
    )

    # Mock cosine distribution where top 3 are Bacterial Spot (14), Early Blight (15), Late Blight (17),
    # while Yellow Leaf Curl Virus (23) is ranked 5th with low cosine (0.15)
    mock_cosines = torch.full((3, 24), 0.10)
    mock_cosines[:, 14] = 0.50  # Rank 1: Bacterial Spot
    mock_cosines[:, 15] = 0.45  # Rank 2: Early Blight
    mock_cosines[:, 17] = 0.35  # Rank 3: Late Blight
    mock_cosines[:, 20] = 0.20  # Rank 4: Septoria Leaf Spot
    mock_cosines[:, 23] = 0.15  # Rank 5: Yellow Leaf Curl Virus
    engine.model = MagicMock(return_value=(mock_cosines * 16.0, mock_cosines))

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    res = engine.diagnose(test_img, crop_context="Tomato")

    # Assert verifier was invoked
    assert mock_verifier.call_count == 1
    assert res["verifier_used"] is True
    assert res["verification_status"] == "cloud_verified"

    # Assert verified diagnosis is accepted despite being 5th locally
    assert res["crop"] == "Tomato"
    assert res["condition"] == "Yellow Leaf Curl Virus"
    assert res["confidence"] == 0.91
    assert "TYLCV" in res["diagnostic_rationale"]

    # Assert mapping to canonical advisory and corpus remediation
    assert res["standard_advisory"] is not None
    assert res["standard_advisory"]["crop"] == "Tomato"
    assert res["standard_advisory"]["condition"] == "Yellow Leaf Curl Virus"
    assert "cultural" in res["remediation"]
    assert "organic" in res["remediation"]
    assert "chemical" in res["remediation"]

    # Assert top_diagnoses was updated with verifier selection as Rank 1
    assert len(res["top_diagnoses"]) >= 1
    assert res["top_diagnoses"][0]["condition"] == "Yellow Leaf Curl Virus"
    assert res["top_diagnoses"][0]["confidence"] == 0.91

