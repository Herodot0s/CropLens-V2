"""
test_borderline_ood_rescue.py - Tests for Borderline OOD Rescue & Verifier is_ood Rejection
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0027 (amends ADR-0008, ADR-0010, ADR-0013, ADR-0019, ADR-0020)
Ticket 04: Verifier-Assisted Borderline Out-of-Distribution Rescue & Verifier is_ood Rejection
"""

from pathlib import Path
from unittest.mock import MagicMock
import pytest
from PIL import Image
import torch

from diagnostic_engine import FoliarDiagnosticEngine
from verifier import (
    CloudVerificationResult,
    GeminiVisionVerifier,
    MockVisionVerifier,
    UnifiedAssessmentSchema,
)
from server import create_app


@pytest.fixture
def test_leaf_img() -> Image.Image:
    return Image.new("RGB", (512, 512), color=(34, 139, 34))


# ============================================================================
# 1. Verifier Schema & Prompt Contracts (Ticket 04)
# ============================================================================

def test_verifier_schema_parsing_accepts_is_ood_and_defaults_false_when_absent():
    """
    Ticket 04: UnifiedAssessmentSchema accepts is_ood and defaults to False when omitted.
    CloudVerificationResult includes is_ood defaulting to False and exposes it via to_dict().
    """
    # Without is_ood field -> defaults to False
    payload_no_ood = (
        '{"verified_crop": "Tomato", "verified_condition": "Bacterial Spot", '
        '"confidence": 0.92, "differential_rationale": "Clear bacterial lesions with chlorotic halos."}'
    )
    schema_no_ood = UnifiedAssessmentSchema.model_validate_json(payload_no_ood)
    assert schema_no_ood.is_ood is False

    # With is_ood: true
    payload_is_ood = (
        '{"verified_crop": "Out of Distribution", "verified_condition": "Unrecognized / Non-Leaf Image", '
        '"confidence": 0.99, "differential_rationale": "Image depicts garden soil and mulch with no foliage.", '
        '"is_ood": true, "specimen_advisory": null}'
    )
    schema_is_ood = UnifiedAssessmentSchema.model_validate_json(payload_is_ood)
    assert schema_is_ood.is_ood is True

    # With is_ood: false explicitly
    payload_false = (
        '{"verified_crop": "Okra", "verified_condition": "Healthy", '
        '"confidence": 0.88, "differential_rationale": "Fresh green foliage.", "is_ood": false}'
    )
    schema_false = UnifiedAssessmentSchema.model_validate_json(payload_false)
    assert schema_false.is_ood is False

    # CloudVerificationResult dataclass
    result_default = CloudVerificationResult(
        verified_crop="Tomato",
        verified_condition="Early Blight",
        confidence=0.91,
    )
    assert result_default.is_ood is False
    assert result_default.to_dict()["is_ood"] is False

    result_ood = CloudVerificationResult(
        verified_crop="Out of Distribution",
        verified_condition="Unrecognized / Non-Leaf Image",
        confidence=0.98,
        is_ood=True,
    )
    assert result_ood.is_ood is True
    assert result_ood.to_dict()["is_ood"] is True


def test_verifier_prompt_instructs_is_ood_for_non_leaf_specimens():
    """
    Ticket 04: Verifier prompt instructs model to set is_ood = true (and specimen_advisory = null)
    whenever image does not depict vegetative leaf tissue of Tomato, Eggplant, or Okra.
    """
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock())
    candidates = [
        {"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.40},
    ]
    prompt = verifier._format_unified_prompt(candidates=candidates, crop_context="Tomato")

    prompt_lower = prompt.lower()
    assert "is_ood" in prompt
    assert "non-leaf" in prompt_lower or "vegetative leaf" in prompt_lower or "soil" in prompt_lower


# ============================================================================
# 2. Two-Tier OOD Guardrail & Resolution Contracts (Ticket 04)
# ============================================================================

def test_hard_ood_rejection_below_quarter_threshold_never_calls_verifier(test_leaf_img):
    """
    Ticket 04: peak_cosine < 0.25 (hard_ood_threshold) returns is_ood = True and
    mocked verifier is NEVER called (verification_status = 'local_resolved', verifier_used = False).
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.95)
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_verifier,
        logit_scale=20.0,
    )

    # Mock model to return peak cosine = 0.18 (< 0.25)
    low_cosines = torch.full((3, 24), 0.10)
    low_cosines[:, 14] = 0.18
    engine.model = MagicMock(return_value=(low_cosines * 16.0, low_cosines))

    res = engine.diagnose(test_leaf_img, crop_context="Tomato")

    assert res["is_ood"] is True
    assert res["verifier_used"] is False
    assert res["verification_status"] == "local_resolved"
    assert mock_verifier.call_count == 0
    assert res["crop"] == engine.ood_advisory["crop"]
    assert res["condition"] == engine.ood_advisory["condition"]
    assert res["advisory_source"] == "none"
    assert res["standard_advisory"] is None
    assert res["specimen_advisory"] is None


def test_borderline_candidate_rescued_by_verifier_when_not_ood(test_leaf_img):
    """
    Ticket 04: Borderline peak_cosine (0.25 <= cos < 0.50) with verifier returning valid
    condition (is_ood = False) returns a rescued cloud_verified diagnosis (is_ood = False,
    verifier_used = True, verification_status = 'cloud_verified').
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Early Blight",
        confidence=0.93,
        differential_rationale="Concentric rings observed on leaf blade; rescued from borderline background shift.",
    )
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_verifier,
        logit_scale=20.0,
    )

    # Mock model to return peak cosine = 0.38 (in [0.25, 0.50))
    borderline_cosines = torch.full((3, 24), 0.10)
    borderline_cosines[:, 14] = 0.38
    borderline_cosines[:, 15] = 0.32
    engine.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res = engine.diagnose(test_leaf_img, crop_context="Tomato")

    assert mock_verifier.call_count == 1
    assert res["is_ood"] is False
    assert res["verifier_used"] is True
    assert res["verification_status"] == "cloud_verified"
    assert res["crop"] == "Tomato"
    assert res["condition"] == "Early Blight"
    assert res["standard_advisory"] is not None
    assert res["diagnostic_rationale"] == "Concentric rings observed on leaf blade; rescued from borderline background shift."


def test_borderline_candidate_rejected_as_ood_when_verifier_returns_is_ood_true(test_leaf_img):
    """
    Ticket 04: Borderline peak_cosine with verifier returning is_ood = True returns
    the OOD recapture response with verifier_used = True, verification_status = 'cloud_verified',
    crop = 'Out of Distribution', condition = 'Unrecognized / Non-Leaf Image',
    and passes verifier's diagnostic_rationale.
    """
    mock_verifier = MockVisionVerifier(
        mode="ood",
        confidence=0.99,
        differential_rationale="The image depicts soil, pots, and plastic ground cover with no vegetative leaf tissue.",
    )
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_verifier,
        logit_scale=20.0,
    )

    # Mock model to return peak cosine = 0.35 (in [0.25, 0.50))
    borderline_cosines = torch.full((3, 24), 0.10)
    borderline_cosines[:, 14] = 0.35
    engine.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res = engine.diagnose(test_leaf_img, crop_context="Tomato")

    assert mock_verifier.call_count == 1
    assert res["is_ood"] is True
    assert res["verifier_used"] is True
    assert res["verification_status"] == "cloud_verified"
    assert res["crop"] == "Out of Distribution"
    assert res["condition"] == "Unrecognized / Non-Leaf Image"
    assert res["diagnostic_rationale"] == "The image depicts soil, pots, and plastic ground cover with no vegetative leaf tissue."
    assert res["standard_advisory"] is None
    assert res["specimen_advisory"] is None
    assert res["advisory_source"] == "none"


def test_borderline_candidate_with_no_verifier_rejects_as_ood(test_leaf_img):
    """
    Ticket 04: Borderline peak_cosine (0.25 <= cos < 0.50) with no verifier configured
    rejects as OOD (is_ood = True, verifier_used = False, verification_status = 'local_resolved').
    """
    engine = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=None,
        logit_scale=20.0,
    )

    # Mock model to return peak cosine = 0.40 (in [0.25, 0.50))
    borderline_cosines = torch.full((3, 24), 0.10)
    borderline_cosines[:, 14] = 0.40
    engine.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res = engine.diagnose(test_leaf_img, crop_context="Tomato")

    assert res["is_ood"] is True
    assert res["verifier_used"] is False
    assert res["verification_status"] == "local_resolved"
    assert res["crop"] == engine.ood_advisory["crop"]
    assert res["condition"] == engine.ood_advisory["condition"]


def test_borderline_candidate_with_verifier_timeout_and_error_rejects_as_ood(test_leaf_img):
    """
    Ticket 04: Borderline peak_cosine with verifier timeout or error returns is_ood = True.
    """
    # 1. Simulated timeout
    mock_timeout = MockVisionVerifier(mode="timeout")
    engine_timeout = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_timeout,
        logit_scale=20.0,
    )
    borderline_cosines = torch.full((3, 24), 0.10)
    borderline_cosines[:, 14] = 0.32
    engine_timeout.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res_timeout = engine_timeout.diagnose(test_leaf_img, crop_context="Tomato")
    assert res_timeout["is_ood"] is True

    # 2. Simulated error
    mock_err = MockVisionVerifier(mode="error")
    engine_err = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_err,
        logit_scale=20.0,
    )
    engine_err.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res_err = engine_err.diagnose(test_leaf_img, crop_context="Tomato")
    assert res_err["is_ood"] is True

    # 3. Verifier exception
    mock_exc = MockVisionVerifier(mode="error", raise_exceptions=True)
    engine_exc = FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.25,
        verifier=mock_exc,
        logit_scale=20.0,
    )
    engine_exc.model = MagicMock(return_value=(borderline_cosines * 16.0, borderline_cosines))

    res_exc = engine_exc.diagnose(test_leaf_img, crop_context="Tomato")
    assert res_exc["is_ood"] is True


def test_server_create_app_accepts_and_forwards_hard_ood_threshold():
    """
    Ticket 04: server.py create_app accepts hard_ood_threshold and forwards it to engine.
    """
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.50,
        hard_ood_threshold=0.28,
        logit_scale=20.0,
    )
    assert app.state.engine.hard_ood_threshold == 0.28
