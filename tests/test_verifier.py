"""
test_verifier.py - Unit and Integration Tests for Cloud Vision Verifier Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0019 (Confidence-Gated Cascade Cloud Diagnostic Verifier)
"""

import io
import json
import os
import re
import time
from unittest.mock import MagicMock
import pytest
from PIL import Image

from verifier import (
    CloudVisionVerifier,
    CloudVerificationResult,
    CloudAssessmentResult,
    GeminiVisionVerifier,
    MockVisionVerifier,
    UnifiedAssessmentSchema,
    SpecimenAdvisorySchema,
    LocalizedAdvisoryBlockSchema,
    SymptomProfileSchema,
    RemediationProtocolSchema,
    _generate_mock_specimen_advisory,
)


@pytest.fixture
def sample_jpeg_bytes() -> bytes:
    """Generates synthetic JPEG foliar image bytes for test calls."""
    img = Image.new("RGB", (256, 256), color=(34, 139, 34))  # Forest green
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


@pytest.fixture
def sample_candidates():
    """Standard candidate prior hypotheses from edge classifier."""
    return [
        {"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.62},
        {"crop": "Tomato", "condition": "Septoria Leaf Spot", "confidence": 0.28},
        {"crop": "Tomato", "condition": "Early Blight", "confidence": 0.05},
    ]


# ============================================================================
# 1. Protocol Conformance, Config & Result Dataclass
# ============================================================================

def test_default_model_and_env_override(monkeypatch):
    """Verifies default model is gemini-3.5-flash-lite and env/arg overrides work."""
    assert GeminiVisionVerifier.DEFAULT_MODEL == "gemini-3.5-flash-lite"

    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    verifier_default = GeminiVisionVerifier(client=MagicMock())
    assert verifier_default.model_name == "gemini-3.5-flash-lite"

    monkeypatch.setenv("GEMINI_MODEL", "gemini-test-custom")
    verifier_env = GeminiVisionVerifier(client=MagicMock())
    assert verifier_env.model_name == "gemini-test-custom"

    verifier_arg = GeminiVisionVerifier(model_name="gemini-arg-model", client=MagicMock())
    assert verifier_arg.model_name == "gemini-arg-model"


def test_timeout_budgets_and_env_overrides(monkeypatch):
    """Verifies borderline (10.0s) and advisory (45.0s) timeout defaults and overrides."""
    monkeypatch.delenv("GEMINI_BORDERLINE_TIMEOUT_S", raising=False)
    monkeypatch.delenv("VERIFIER_TIMEOUT_BORDERLINE", raising=False)
    monkeypatch.delenv("GEMINI_ADVISORY_TIMEOUT_S", raising=False)
    monkeypatch.delenv("VERIFIER_TIMEOUT_ADVISORY", raising=False)

    # Defaults
    assert GeminiVisionVerifier.DEFAULT_BORDERLINE_TIMEOUT == 10.0
    assert GeminiVisionVerifier.DEFAULT_ADVISORY_TIMEOUT == 45.0
    verifier = GeminiVisionVerifier(client=MagicMock())
    assert verifier.borderline_timeout == 10.0
    assert verifier.advisory_timeout == 45.0
    assert verifier.timeout == 10.0

    # Constructor args
    v_custom = GeminiVisionVerifier(
        borderline_timeout=6.0,
        advisory_timeout=18.0,
        client=MagicMock(),
    )
    assert v_custom.borderline_timeout == 6.0
    assert v_custom.advisory_timeout == 18.0

    # Legacy timeout arg
    v_legacy = GeminiVisionVerifier(timeout=4.5, client=MagicMock())
    assert v_legacy.borderline_timeout == 4.5
    assert v_legacy.timeout == 4.5

    # Env overrides (GEMINI_* and VERIFIER_TIMEOUT_*)
    monkeypatch.setenv("GEMINI_BORDERLINE_TIMEOUT_S", "5.5")
    monkeypatch.setenv("GEMINI_ADVISORY_TIMEOUT_S", "16.5")
    v_env1 = GeminiVisionVerifier(client=MagicMock())
    assert v_env1.borderline_timeout == 5.5
    assert v_env1.advisory_timeout == 16.5

    monkeypatch.delenv("GEMINI_BORDERLINE_TIMEOUT_S")
    monkeypatch.delenv("GEMINI_ADVISORY_TIMEOUT_S")
    monkeypatch.setenv("VERIFIER_TIMEOUT_BORDERLINE", "7.2")
    monkeypatch.setenv("VERIFIER_TIMEOUT_ADVISORY", "19.2")
    v_env2 = GeminiVisionVerifier(client=MagicMock())
    assert v_env2.borderline_timeout == 7.2
    assert v_env2.advisory_timeout == 19.2


def test_protocol_conformance(sample_jpeg_bytes, sample_candidates):
    """Verifies that MockVisionVerifier and GeminiVisionVerifier implement CloudVisionVerifier."""
    mock_verifier = MockVisionVerifier()
    assert isinstance(mock_verifier, CloudVisionVerifier)

    gemini_verifier = GeminiVisionVerifier(client=MagicMock())
    assert isinstance(gemini_verifier, CloudVisionVerifier)

    class IncompleteVerifier:
        def other_method(self):
            pass

    assert not isinstance(IncompleteVerifier(), CloudVisionVerifier)


def test_cloud_verification_result_structure():
    """Verifies CloudVerificationResult field access, dict indexing, and serialization."""
    res = CloudVerificationResult(
        verified_crop="Tomato",
        verified_condition="Bacterial Spot",
        confidence=0.92,
        differential_rationale="Small circular water-soaked lesions with chlorotic halo.",
        verification_status="cloud_verified",
        raw_response={"model": "gemini-3.5-flash-lite"},
        fallback_to_standard=False,
        specimen_advisory={"foliar_severity_pct": 25.0},
        verifier_dissent={"suggested_condition": "Septoria"},
    )

    assert res.verified_crop == "Tomato"
    assert res.verified_condition == "Bacterial Spot"
    assert res.confidence == 0.92
    assert res.verification_status == "cloud_verified"
    assert "chlorotic halo" in res.differential_rationale
    assert res.raw_response == {"model": "gemini-3.5-flash-lite"}
    assert res.fallback_to_standard is False
    assert res.specimen_advisory == {"foliar_severity_pct": 25.0}
    assert res.verifier_dissent == {"suggested_condition": "Septoria"}

    # Alias check
    assert CloudAssessmentResult is CloudVerificationResult

    # Dictionary-like access
    assert res["verified_crop"] == "Tomato"
    assert res["fallback_to_standard"] is False
    assert res["specimen_advisory"] == {"foliar_severity_pct": 25.0}
    assert res["verifier_dissent"] == {"suggested_condition": "Septoria"}
    assert res.get("confidence") == 0.92
    assert res.get("non_existent", "default") == "default"

    # Serialization
    d = res.to_dict()
    assert isinstance(d, dict)
    assert d["verified_crop"] == "Tomato"
    assert d["verification_status"] == "cloud_verified"
    assert d["fallback_to_standard"] is False
    assert d["specimen_advisory"] == {"foliar_severity_pct": 25.0}
    assert d["verifier_dissent"] == {"suggested_condition": "Septoria"}


def test_pydantic_schema_validation():
    """Tests Pydantic models for structured output enforcement and schema rejection."""
    valid_advisory = {
        "foliar_severity_pct": 25.5,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Water-soaked lesions on tomato leaf.",
            "symptom_profile": {
                "spot_diameter": "2-3mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Slightly brittle",
            },
            "lesion_distribution": "Scattered across blade",
            "remediation": {
                "cultural": ["Prune lower leaves."],
                "organic": ["Apply neem oil."],
                "chemical": ["Follow product label for registered copper bactericide."],
            },
        },
        "fil": {
            "clinical_description": "Basang-tingin na patse sa dahon ng kamatis.",
            "symptom_profile": {
                "spot_diameter": "2-3mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Bahagyang malutong",
            },
            "lesion_distribution": "Kinalat sa talim ng dahon",
            "remediation": {
                "cultural": ["Alisin ang mga apektadong dahon."],
                "organic": ["Maglagay ng neem oil."],
                "chemical": ["Sundin ang label ng produkto para sa tamang pamatay-sakit."],
            },
        },
    }

    # Full assessment with advisory
    full_payload = {
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.95,
        "differential_rationale": "Clear lesion morphology.",
        "specimen_advisory": valid_advisory,
    }
    model = UnifiedAssessmentSchema.model_validate(full_payload)
    assert model.verified_crop == "Tomato"
    assert model.specimen_advisory.disease_stage == "early"
    assert model.specimen_advisory.foliar_severity_pct == 25.5

    # Assessment without advisory (e.g. override verification only)
    minimal_payload = {
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.90,
        "differential_rationale": "Quick check.",
        "specimen_advisory": None,
    }
    min_model = UnifiedAssessmentSchema.model_validate(minimal_payload)
    assert min_model.specimen_advisory is None

    # Rejection of invalid disease stage
    bad_payload = dict(full_payload)
    bad_advisory = dict(valid_advisory)
    bad_advisory["disease_stage"] = "terminal_stage"
    bad_payload["specimen_advisory"] = bad_advisory
    with pytest.raises(Exception):
        UnifiedAssessmentSchema.model_validate(bad_payload)

    # Rejection of out-of-bounds foliar_severity_pct (ge=0.0, le=100.0)
    for bad_pct in [150.0, -5.0]:
        bad_pct_payload = dict(full_payload)
        bad_pct_adv = dict(valid_advisory)
        bad_pct_adv["foliar_severity_pct"] = bad_pct
        bad_pct_payload["specimen_advisory"] = bad_pct_adv
        with pytest.raises(Exception):
            UnifiedAssessmentSchema.model_validate(bad_pct_payload)

    # Rejection of missing required crop
    with pytest.raises(Exception):
        UnifiedAssessmentSchema.model_validate({
            "verified_condition": "Bacterial Spot",
            "confidence": 0.90,
            "differential_rationale": "Missing crop",
        })


# ============================================================================
# 2. MockVisionVerifier Test Suite
# ============================================================================

def test_mock_verifier_agreement_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier agreeing with the top candidate hypothesis."""
    verifier = MockVisionVerifier(mode="agreement", confidence=0.96)
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert verifier.call_count == 1
    assert verifier.last_crop_context == "Tomato"
    assert verifier.last_candidates == sample_candidates
    assert verifier.last_image_bytes == sample_jpeg_bytes

    assert result.verification_status == "cloud_verified"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert result.confidence == 0.96
    assert "Bacterial Spot" in result.differential_rationale


def test_mock_verifier_correction_mode_auto(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier performing differential correction to candidate 2."""
    verifier = MockVisionVerifier(mode="correction", confidence=0.89)
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status == "cloud_verified"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Septoria Leaf Spot"
    assert result.confidence == 0.89
    assert "Septoria Leaf Spot" in result.differential_rationale


def test_mock_verifier_correction_mode_custom(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier with explicitly configured correction targets."""
    verifier = MockVisionVerifier(
        mode="disagreement",
        correction_crop="Eggplant",
        correction_condition="Flea Beetles",
        confidence=0.91,
        differential_rationale="Distinct shot-hole foliar feeding injury detected.",
    )
    result = verifier.verify(sample_jpeg_bytes, sample_candidates)

    assert result.verification_status == "cloud_verified"
    assert result.verified_crop == "Eggplant"
    assert result.verified_condition == "Flea Beetles"
    assert result.confidence == 0.91
    assert "shot-hole" in result.differential_rationale


def test_mock_verifier_simulated_delay(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier simulated network latency."""
    verifier = MockVisionVerifier(mode="agreement", simulated_delay=0.05)
    t0 = time.perf_counter()
    verifier.verify(sample_jpeg_bytes, sample_candidates)
    elapsed = time.perf_counter() - t0

    assert elapsed >= 0.045
    assert verifier.call_count == 1


def test_mock_verifier_timeout_fallback(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier timeout mode returning fail-open fallback status."""
    verifier = MockVisionVerifier(mode="timeout", raise_exceptions=False)
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status == "local_timeout_fallback"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert "timeout" in result.differential_rationale.lower()


def test_mock_verifier_timeout_raising(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier timeout mode raising TimeoutError when raise_exceptions=True."""
    verifier = MockVisionVerifier(mode="timeout", raise_exceptions=True)
    with pytest.raises(TimeoutError, match="timed out"):
        verifier.verify(sample_jpeg_bytes, sample_candidates)


def test_mock_verifier_error_modes(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier handling error and rate-limiting modes."""
    # Fail-open mode
    verifier_err = MockVisionVerifier(mode="error", raise_exceptions=False)
    res_err = verifier_err.verify(sample_jpeg_bytes, sample_candidates)
    assert res_err.verification_status == "local_timeout_fallback"

    verifier_rl = MockVisionVerifier(mode="rate_limit", raise_exceptions=False)
    res_rl = verifier_rl.verify(sample_jpeg_bytes, sample_candidates)
    assert res_rl.verification_status == "local_timeout_fallback"

    # Exception-raising mode
    verifier_err_raise = MockVisionVerifier(mode="error", raise_exceptions=True)
    with pytest.raises(RuntimeError, match="500"):
        verifier_err_raise.verify(sample_jpeg_bytes, sample_candidates)

    verifier_rl_raise = MockVisionVerifier(mode="rate_limit", raise_exceptions=True)
    with pytest.raises(RuntimeError, match="429"):
        verifier_rl_raise.verify(sample_jpeg_bytes, sample_candidates)


def test_mock_verifier_specimen_advisory_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier producing valid specimen advisory in assess()."""
    verifier = MockVisionVerifier(mode="specimen")
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        generate_advisory=True,
    )

    assert res.verification_status == "cloud_verified"
    assert res.fallback_to_standard is False
    assert res.specimen_advisory is not None
    assert "foliar_severity_pct" in res.specimen_advisory
    assert res.specimen_advisory["disease_stage"] in ("early", "mid", "late")
    assert res.specimen_advisory["prioritised_tier"] in ("cultural", "organic", "chemical")
    assert "en" in res.specimen_advisory and "fil" in res.specimen_advisory
    # Validate against Pydantic schema
    validated = SpecimenAdvisorySchema.model_validate(res.specimen_advisory)
    assert validated.en.symptom_profile.spot_diameter


def test_mock_verifier_non_allowlisted_chemical_and_dose_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier producing unlisted chemicals and dose expressions for validator testing."""
    verifier = MockVisionVerifier(mode="non_allowlisted_chemical_and_dose")
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        generate_advisory=True,
    )

    assert res.specimen_advisory is not None
    adv = res.specimen_advisory
    en_chem = " ".join(adv["en"]["remediation"]["chemical"]).lower()
    fil_chem = " ".join(adv["fil"]["remediation"]["chemical"]).lower()
    # Must contain unlisted chemicals and dose expressions
    assert "paraquat" in en_chem or "chlorpyrifos" in en_chem
    assert "paraquat" in fil_chem or "chlorpyrifos" in fil_chem
    assert "5ml/l" in en_chem or "10 g/l" in en_chem or "5ml/l" in fil_chem or "10 g/l" in fil_chem


def test_mock_verifier_dissent_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier dissent mode under allow_override True vs False."""
    verifier = MockVisionVerifier(
        mode="dissent",
        correction_crop="Tomato",
        correction_condition="Early Blight",
        confidence=0.91,
    )

    # 1. Advisory generation path (allow_override=False) -> retains Rank-1, populates verifier_dissent
    res_no_override = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        allow_override=False,
        generate_advisory=True,
    )
    assert res_no_override.verified_crop == "Tomato"
    assert res_no_override.verified_condition == "Bacterial Spot"  # Rank-1 preserved!
    assert res_no_override.verifier_dissent is not None
    assert res_no_override.verifier_dissent["suggested_condition"] == "Early Blight"
    assert res_no_override.specimen_advisory is not None
    assert res_no_override.fallback_to_standard is False

    # 2. Borderline verification path (allow_override=True) -> overrides diagnosis, dissent is None
    res_override = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        allow_override=True,
        generate_advisory=True,
    )
    assert res_override.verified_crop == "Tomato"
    assert res_override.verified_condition == "Early Blight"  # Overridden!
    assert res_override.verifier_dissent is None
    assert res_override.specimen_advisory is not None


def test_mock_verifier_schema_invalid_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier schema_invalid mode failing open to standard fallback."""
    verifier = MockVisionVerifier(mode="schema_invalid", raise_exceptions=False)
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        generate_advisory=True,
    )
    assert res.verification_status == "local_timeout_fallback"
    assert res.fallback_to_standard is True
    assert res.specimen_advisory is None

    # With raise_exceptions=True
    verifier_raise = MockVisionVerifier(mode="schema_invalid", raise_exceptions=True)
    with pytest.raises(ValueError, match="schema"):
        verifier_raise.assess(sample_jpeg_bytes, sample_candidates)


def test_mock_verifier_invalid_mode(sample_jpeg_bytes, sample_candidates):
    """Tests MockVisionVerifier rejecting unrecognized modes."""
    verifier = MockVisionVerifier(mode="invalid_mode")
    with pytest.raises(ValueError, match="Unknown MockVisionVerifier mode"):
        verifier.verify(sample_jpeg_bytes, sample_candidates)


# ============================================================================
# 3. GeminiVisionVerifier Unit Tests (Mocked API)
# ============================================================================

def test_gemini_prompt_formatting(sample_candidates):
    """Verifies that GeminiVisionVerifier generates structured prompts seeded with candidate priors."""
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    prompt = verifier._format_candidates_prompt(sample_candidates, crop_context="Tomato")

    assert "Tomato" in prompt
    assert "Rank 1: Crop=Tomato, Condition=Bacterial Spot, Local Confidence=0.6200" in prompt
    assert "Rank 2: Crop=Tomato, Condition=Septoria Leaf Spot, Local Confidence=0.2800" in prompt
    assert "Client Crop Context constraint: Tomato" in prompt
    assert "verified_crop" in prompt
    assert "verified_condition" in prompt
    assert "differential_rationale" in prompt


def test_gemini_mime_type_detection():
    """Verifies image format detection from magic bytes."""
    assert GeminiVisionVerifier._detect_mime_type(b"\xff\xd8\xff\xe0\x00\x10JFIF") == "image/jpeg"
    assert GeminiVisionVerifier._detect_mime_type(b"\x89PNG\r\n\x1a\n\x00\x00") == "image/png"
    assert GeminiVisionVerifier._detect_mime_type(b"RIFF\x00\x00\x00\x00WEBPVP8 ") == "image/webp"
    assert GeminiVisionVerifier._detect_mime_type(b"unknown-format-bytes") == "image/jpeg"


def test_gemini_schema_json_parsing_clean():
    """Tests parsing clean schema-conforming JSON via UnifiedAssessmentSchema."""
    raw = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.94,
        "differential_rationale": "Clear chlorotic halo around circular spots.",
    })
    parsed = GeminiVisionVerifier._parse_json_response(raw)
    assert parsed.verified_crop == "Tomato"
    assert parsed.confidence == 0.94


def test_gemini_schema_json_parsing_rejects_markdown_and_commentary():
    """Verifies that markdown fences and unstructured commentary are rejected without regex heuristics."""
    markdown_fenced = """```json
{
  "verified_crop": "Eggplant",
  "verified_condition": "Aphids",
  "confidence": 0.88,
  "differential_rationale": "Aphid nymphs observed."
}
```"""
    with pytest.raises(Exception):
        GeminiVisionVerifier._parse_json_response(markdown_fenced)

    conversational = "Here is the result:\n{\"verified_crop\": \"Okra\"}"
    with pytest.raises(Exception):
        GeminiVisionVerifier._parse_json_response(conversational)


def test_gemini_assess_borderline_path_sdk_call(sample_jpeg_bytes, sample_candidates):
    """Tests GeminiVisionVerifier.assess() on borderline path (allow_override=True, generate_advisory=False -> 10.0s, no tools) and generate_advisory=True -> 45.0s."""
    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Septoria Leaf Spot",
        "confidence": 0.95,
        "differential_rationale": "Clear pycnidia and dark borders confirm Septoria.",
        "specimen_advisory": None,
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        file_search_store_name="fileSearchStores/ph-test-store",
    )
    result = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        allow_override=True,
        generate_advisory=False,
    )

    # 1. Verify SDK call arguments for borderline path (10.0s, no tools)
    assert mock_client.models.generate_content.called
    _, call_kwargs = mock_client.models.generate_content.call_args
    assert call_kwargs["model"] == "gemini-3.5-flash-lite"
    config = call_kwargs["config"]
    assert config.response_mime_type == "application/json"
    assert config.response_schema is UnifiedAssessmentSchema
    assert config.http_options.timeout == 10000  # 10.0s borderline timeout
    assert not getattr(config, "tools", None)

    # 2. Verify returned outcome
    assert result.verification_status == "cloud_verified"
    assert result.fallback_to_standard is False
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Septoria Leaf Spot"  # Overridden!
    assert result.confidence == 0.95
    assert result.verifier_dissent is None
    assert result.specimen_advisory is None

    # 3. Verify allow_override=True with generate_advisory=True uses 45.0s advisory timeout
    valid_advisory = {
        "foliar_severity_pct": 30.0,
        "disease_stage": "mid",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Prominent septoria lesions.",
            "symptom_profile": {
                "spot_diameter": "2-3mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "Pycnidia present",
                "leaf_texture": "Crisp margins",
            },
            "lesion_distribution": "Concentrated on lower leaves",
            "remediation": {
                "cultural": ["Prune lower leaves."],
                "organic": ["Apply bio-fungicide."],
                "chemical": ["Follow product label for registered copper bactericide."],
            },
        },
        "fil": {
            "clinical_description": "Patse ng septoria sa kamatis.",
            "symptom_profile": {
                "spot_diameter": "2-3mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Wala",
                "sporulation": "Mayroong pycnidia",
                "leaf_texture": "Malutong na gilid",
            },
            "lesion_distribution": "Nasa ibabang bahagi ng mga dahon",
            "remediation": {
                "cultural": ["Alisin ang mga apektadong dahon."],
                "organic": ["Maglagay ng bio-fungicide."],
                "chemical": ["Sundin ang label ng produkto para sa tamang sukat."],
            },
        },
    }
    mock_response_adv = MagicMock()
    mock_response_adv.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Septoria Leaf Spot",
        "confidence": 0.95,
        "differential_rationale": "Clear pycnidia and dark borders confirm Septoria.",
        "specimen_advisory": valid_advisory,
    })
    mock_client.models.generate_content.return_value = mock_response_adv

    result_adv = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        allow_override=True,
        generate_advisory=True,
    )
    _, adv_kwargs = mock_client.models.generate_content.call_args
    assert 1 <= adv_kwargs["config"].http_options.timeout <= 45000  # 45.0s advisory budget
    assert result_adv.specimen_advisory is not None
    assert result_adv.specimen_advisory["disease_stage"] == "mid"


def test_gemini_assess_advisory_path_timeout_and_dissent(sample_jpeg_bytes, sample_candidates):
    """Tests GeminiVisionVerifier.assess() on advisory path (allow_override=False, 45s budget, dissent)."""
    valid_advisory = {
        "foliar_severity_pct": 20.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Lesions observed.",
            "symptom_profile": {
                "spot_diameter": "2mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Normal",
            },
            "lesion_distribution": "Margins",
            "remediation": {
                "cultural": ["Prune."],
                "organic": ["Neem."],
                "chemical": ["Label."],
            },
        },
        "fil": {
            "clinical_description": "Mga patse.",
            "symptom_profile": {
                "spot_diameter": "2mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Normal",
            },
            "lesion_distribution": "Gilid",
            "remediation": {
                "cultural": ["Alisin."],
                "organic": ["Neem."],
                "chemical": ["Label."],
            },
        },
    }

    # Gemini suggests Early Blight instead of Rank-1 Bacterial Spot
    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Early Blight",
        "confidence": 0.88,
        "differential_rationale": "Concentric rings visible on lesions.",
        "specimen_advisory": valid_advisory,
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        file_search_store_name="",
    )
    result = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        allow_override=False,
        generate_advisory=True,
    )

    # 1. Verify SDK call timeout is 45.0s (45000ms)
    _, call_kwargs = mock_client.models.generate_content.call_args
    assert call_kwargs["config"].http_options.timeout == 45000

    # 2. Rank-1 candidate diagnosis is STRICTLY PRESERVED
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert result.fallback_to_standard is False

    # 3. Dissent is recorded
    assert result.verifier_dissent is not None
    assert result.verifier_dissent["suggested_condition"] == "Early Blight"
    assert result.verifier_dissent["confidence"] == 0.88
    assert "Concentric rings" in result.verifier_dissent["rationale"]
    assert result.specimen_advisory is not None


def test_gemini_assess_advisory_path_agreement_no_dissent(sample_jpeg_bytes, sample_candidates):
    """Tests that when Gemini agrees with Rank-1, verifier_dissent is None."""
    valid_advisory = {
        "foliar_severity_pct": 15.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Water-soaked spots.",
            "symptom_profile": {
                "spot_diameter": "2mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Normal",
            },
            "lesion_distribution": "Blade",
            "remediation": {"cultural": ["Prune."], "organic": ["Neem."], "chemical": ["Label."]},
        },
        "fil": {
            "clinical_description": "Batik.",
            "symptom_profile": {
                "spot_diameter": "2mm",
                "chlorotic_halo": "Mayroon",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Normal",
            },
            "lesion_distribution": "Talim",
            "remediation": {"cultural": ["Alisin."], "organic": ["Neem."], "chemical": ["Label."]},
        },
    }

    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.96,
        "differential_rationale": "Clear confirmation of Bacterial Spot.",
        "specimen_advisory": valid_advisory,
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(api_key="test-key", client=mock_client)
    res = verifier.assess(sample_jpeg_bytes, sample_candidates, allow_override=False, generate_advisory=True)

    assert res.verified_condition == "Bacterial Spot"
    assert res.verifier_dissent is None
    assert res.fallback_to_standard is False


def test_gemini_assess_fail_open_on_schema_invalid(sample_jpeg_bytes, sample_candidates):
    """Tests schema-invalid JSON failing open to standard fallback."""
    mock_response = MagicMock()
    mock_response.text = '{"verified_crop": "Tomato", "corrupted": true}'  # Missing required fields

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(api_key="test-key", client=mock_client, fail_open=True)
    res = verifier.assess(sample_jpeg_bytes, sample_candidates, generate_advisory=True)

    assert res.verification_status == "local_timeout_fallback"
    assert res.fallback_to_standard is True
    assert res.specimen_advisory is None
    assert res.verified_crop == "Tomato"
    assert res.verified_condition == "Bacterial Spot"


@pytest.mark.parametrize("invalid_pct", [150.0, -5.0])
def test_gemini_assess_fail_open_on_out_of_bounds_severity(sample_jpeg_bytes, sample_candidates, invalid_pct):
    """Verifies foliar_severity_pct out of 0.0-100.0 bounds fails open to fallback_to_standard=True."""
    mock_payload = {
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.95,
        "differential_rationale": "Clear lesion morphology.",
        "specimen_advisory": _generate_mock_specimen_advisory("Tomato", "Bacterial Spot"),
    }
    mock_payload["specimen_advisory"]["foliar_severity_pct"] = invalid_pct

    mock_response = MagicMock()
    mock_response.text = json.dumps(mock_payload)

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(api_key="test-key", client=mock_client, fail_open=True)
    res = verifier.assess(sample_jpeg_bytes, sample_candidates, generate_advisory=True)

    assert res.verification_status == "local_timeout_fallback"
    assert res.fallback_to_standard is True
    assert res.specimen_advisory is None
    assert res.verified_crop == "Tomato"
    assert res.verified_condition == "Bacterial Spot"


def test_gemini_assess_fail_open_on_missing_advisory(sample_jpeg_bytes, sample_candidates):
    """Tests missing specimen advisory when requested failing open."""
    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.90,
        "differential_rationale": "Rationale",
        "specimen_advisory": None,  # null when requested
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(api_key="test-key", client=mock_client, fail_open=True)
    res = verifier.assess(sample_jpeg_bytes, sample_candidates, generate_advisory=True)

    assert res.fallback_to_standard is True
    assert res.specimen_advisory is None


def test_gemini_verify_delegates_to_assess(sample_jpeg_bytes, sample_candidates):
    """Tests backward-compatible verify() delegating to assess()."""
    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Septoria Leaf Spot",
        "confidence": 0.95,
        "differential_rationale": "Septoria confirmed.",
        "specimen_advisory": None,
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(api_key="test-key", client=mock_client)
    res = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert res.verification_status == "cloud_verified"
    assert res.verified_condition == "Septoria Leaf Spot"
    assert res.fallback_to_standard is False
    assert res.specimen_advisory is None


def test_gemini_mocked_successful_verification(sample_jpeg_bytes, sample_candidates):
    """Tests end-to-end Gemini verification with an injected mock client."""
    mock_response = MagicMock()
    mock_response.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Septoria Leaf Spot",
        "confidence": 0.95,
        "differential_rationale": "Diagnostic circular lesions with distinct gray centers and dark borders distinguish Septoria from Bacterial Spot.",
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        timeout=3.0,
    )
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert mock_client.models.generate_content.called
    assert result.verification_status == "cloud_verified"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Septoria Leaf Spot"
    assert result.confidence == 0.95
    assert "Septoria from Bacterial Spot" in result.differential_rationale


def test_gemini_fail_open_on_timeout(sample_jpeg_bytes, sample_candidates):
    """Tests GeminiVisionVerifier failing open to local candidate on TimeoutError."""
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = TimeoutError("Deadline exceeded after 3.0s")

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        timeout=3.0,
        fail_open=True,
    )
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status == "local_timeout_fallback"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert result.confidence == 0.62
    assert "timed out" in result.differential_rationale.lower()


def test_gemini_fail_open_on_api_error(sample_jpeg_bytes, sample_candidates):
    """Tests GeminiVisionVerifier failing open on HTTP/API errors (e.g. rate limit)."""
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = RuntimeError("429 ResourceExhausted: Quota exceeded")

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        fail_open=True,
    )
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status == "local_timeout_fallback"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert "error" in result.differential_rationale.lower()


def test_gemini_fail_open_on_malformed_json(sample_jpeg_bytes, sample_candidates):
    """Tests GeminiVisionVerifier failing open when the model emits unparseable garbage."""
    mock_response = MagicMock()
    mock_response.text = "I cannot determine the disease from this leaf image."

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        fail_open=True,
    )
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status == "local_timeout_fallback"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"


def test_gemini_fail_open_when_api_key_unset(sample_jpeg_bytes, sample_candidates, monkeypatch):
    """Tests safe fallback when GEMINI_API_KEY is not set in environment."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    verifier = GeminiVisionVerifier(api_key=None, client=None, fail_open=True)
    result = verifier.verify(sample_jpeg_bytes, sample_candidates)

    assert result.verification_status == "local_timeout_fallback"
    assert result.verified_crop == "Tomato"
    assert result.verified_condition == "Bacterial Spot"
    assert "not configured" in result.differential_rationale.lower()


def test_gemini_strict_mode_raises(sample_jpeg_bytes, sample_candidates):
    """Tests that fail_open=False re-raises exceptions for caller handling."""
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = TimeoutError("Network timeout")

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        fail_open=False,
    )
    with pytest.raises(TimeoutError, match="Network timeout"):
        verifier.verify(sample_jpeg_bytes, sample_candidates)


def test_api_key_security(monkeypatch):
    """Verifies that API keys are never exposed in repr or leak into error structures."""
    secret_key = "AIzaSySecretTestKey99999"
    verifier = GeminiVisionVerifier(api_key=secret_key, client=MagicMock())

    repr_str = repr(verifier)
    assert secret_key not in repr_str
    assert "api_key=configured" in repr_str

    # Simulate an exception containing the secret key and verify redaction
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = RuntimeError(f"Error accessing endpoint with {secret_key}")
    verifier_redact = GeminiVisionVerifier(api_key=secret_key, client=mock_client, fail_open=True)
    res = verifier_redact.verify(b"dummy", [{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.5}])

    assert secret_key not in res.differential_rationale
    assert secret_key not in str(res.raw_response)
    assert "[REDACTED]" in str(res.raw_response)


def test_gemini_multi_model_failover_on_quota_exhausted(sample_jpeg_bytes, sample_candidates, monkeypatch):
    """Verifies automatic failover from exhausted primary model (429) to gemini-3.1-flash-lite."""
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    ok_response = MagicMock()
    ok_response.text = json.dumps({
        "verified_crop": "Eggplant",
        "verified_condition": "Cercospora Leaf Spot",
        "confidence": 0.91,
        "differential_rationale": "Simple broad-ovate Eggplant blade with Cercospora spots.",
    })

    called_models = []

    def generate_side_effect(**kwargs):
        called_models.append(kwargs["model"])
        if kwargs["model"] == "gemini-3.5-flash-lite":
            raise RuntimeError("429 RESOURCE_EXHAUSTED: Free tier quota exceeded")
        return ok_response

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = generate_side_effect

    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        model_name="gemini-3.5-flash-lite",
        client=mock_client,
        fail_open=True,
    )
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Eggplant",
        allow_override=True,
        generate_advisory=False,
    )

    assert called_models == ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
    assert res.verification_status == "cloud_verified"
    assert res.fallback_to_standard is False
    assert res.verified_crop == "Eggplant"
    assert res.verified_condition == "Cercospora Leaf Spot"


def test_gemini_prompt_includes_species_leaf_blade_morphology_key(sample_candidates):
    """Verifies _format_unified_prompt includes the 3-crop Leaf-Blade Morphology Key when crop_context is set."""
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    prompt = verifier._format_unified_prompt(
        candidates=[{"crop": "Eggplant", "condition": "Cercospora Leaf Spot", "confidence": 0.60}],
        crop_context="Eggplant",
        allow_override=True,
        generate_advisory=False,
    )

    assert "Step 0" in prompt
    assert "Independent Botanical Species Verification" in prompt
    assert "Solanum lycopersicum" in prompt
    assert "Solanum melongena" in prompt
    assert "Abelmoschus esculentus" in prompt


def test_gemini_prompt_grounds_ipm_remediation_from_corpus_when_generating_advisory():
    """Verifies _format_unified_prompt injects audited EN/FIL IPM actions and strict grounding rules without URLs."""
    from corpus import AdvisoryCorpus

    corpus = AdvisoryCorpus("advisories.json")
    entry = corpus.get_grounding_payload("Eggplant", "Aphids")
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    prompt = verifier._format_unified_prompt(
        candidates=[{"crop": "Eggplant", "condition": "Aphids", "confidence": 0.92}],
        crop_context="Eggplant",
        corpus_entries=[entry],
        allow_override=False,
        generate_advisory=True,
    )

    assert "Permitted IPM Remediation EN:" in prompt
    assert "Permitted IPM Remediation FIL:" in prompt
    assert "Wash foliage with strong water jets" in prompt
    assert "neem oil" in prompt
    assert "imidacloprid" in prompt
    assert "Hugasan ang dahon" in prompt
    assert "STRICT CORPUS IPM GROUNDING" in prompt
    assert "NO GENERATED CITATIONS (ADR-0030)" in prompt
    assert "https://fpa.da.gov.ph" not in prompt
    assert "https://ipm.ucanr.edu" not in prompt


def test_gemini_prompt_omits_ipm_remediation_when_generate_advisory_false():
    """Verifies borderline verification-only prompts omit IPM remediation blocks to stay compact."""
    from corpus import AdvisoryCorpus

    corpus = AdvisoryCorpus("advisories.json")
    entry = corpus.get_grounding_payload("Eggplant", "Aphids")
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    prompt = verifier._format_unified_prompt(
        candidates=[{"crop": "Eggplant", "condition": "Aphids", "confidence": 0.60}],
        crop_context="Eggplant",
        corpus_entries=[entry],
        allow_override=True,
        generate_advisory=False,
    )

    assert "Permitted IPM Remediation EN:" not in prompt
    assert "Permitted IPM Remediation FIL:" not in prompt
    assert "STRICT CORPUS IPM GROUNDING" not in prompt


def test_gemini_prompt_supports_list_and_remediation_alias_in_corpus_entries():
    """Verifies _format_unified_prompt handles list[str] tiers and the raw 'remediation' alias."""
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    synthetic_entry = {
        "crop": "Tomato",
        "condition": "Early Blight",
        "scientific_name": "Alternaria solani",
        "clinical_description_en": "Concentric brown spots on older tomato leaves.",
        "chemical_allowlist": [{"id": "mancozeb", "name_en": "Mancozeb"}],
        "remediation": {
            "cultural": ["Remove infected lower leaves", "Improve plant spacing"],
            "organic": ["Apply copper soap spray"],
            "chemical": [],
        },
        "remediation_fil": {
            "cultural": ["Tanggalin ang mga may sakit na dahon sa ibaba", "Ayusin ang pagitan ng mga tanim"],
        },
    }

    prompt = verifier._format_unified_prompt(
        candidates=[{"crop": "Tomato", "condition": "Early Blight", "confidence": 0.88}],
        crop_context=None,
        corpus_entries=[synthetic_entry],
        allow_override=False,
        generate_advisory=True,
    )

    assert "Permitted IPM Remediation EN:" in prompt
    assert "    - Cultural: Remove infected lower leaves; Improve plant spacing" in prompt
    assert "    - Organic: Apply copper soap spray" in prompt
    assert "    - Chemical:" not in prompt
    assert "Permitted IPM Remediation FIL:" in prompt
    assert "    - Cultural: Tanggalin ang mga may sakit na dahon sa ibaba; Ayusin ang pagitan ng mga tanim" in prompt


_BANNED_ARCHAIC_FIL_TERMS = (
    "maalinsangan",
    "mahalumigmig",
    "mapusyaw",
    "tsokolateng batik",
    "sisidlan ng binhi",
    "kapaki-pakinabang na mikrobyo",
    "pananim",
    "pungusin",
    "salot",
    "magsagawa",
    "Salain",
    "Kumpiyansa",
    "Nag-iinit",
    "Pakisuri",
    "Lagda",
    "Maagang Salot",
    "Bakteryal na Batik",
    "Pagkahiwalay",
)

_BANNED_PATHOLOGY_JARGON = (
    "pycnidia",
    "chlorotic halo",
    "water-soaked lesions",
)


def test_gemini_prompt_fil_block_enforces_qc_taglish_and_bans_archaic_terms(sample_candidates):
    """Verifies _format_unified_prompt enforces everyday QC Taglish, bans archaic/jargon/lunas terms, and gives examples."""
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    prompt = verifier._format_unified_prompt(
        candidates=sample_candidates,
        crop_context="Tomato",
        corpus_entries=[],
        allow_override=True,
        generate_advisory=True,
    )

    assert "LANGUAGE & TONE FOR 'fil' BLOCK" in prompt
    fil_section = prompt.split("LANGUAGE & TONE FOR 'fil' BLOCK", 1)[1].split("- CHEMICAL SAFETY:", 1)[0]
    fil_lower = fil_section.lower()

    # Everyday Metro Manila / Quezon City Taglish register rules
    assert "metro manila" in fil_lower or "quezon city" in fil_lower
    assert "taglish" in fil_lower
    assert "'mo'/'ka'" in fil_lower or "'ka'/'mo'" in fil_lower or ("mo" in fil_lower and "ka" in fil_lower)
    assert "no 'po'" in fil_lower or "no po" in fil_lower
    assert "conyo" in fil_lower
    assert "i-" in fil_lower and "mag-" in fil_lower
    for noun in ("spots", "brown", "gray", "yellow", "humid", "airflow", "drainage", "damage", "tanim"):
        assert noun in fil_lower

    # Explicitly banned archaic / textbook / legacy terms in negative instruction lines
    negative_lines = "\n".join(
        line for line in fil_section.splitlines()
        if "never use" in line.lower() or "banned" in line.lower()
    )
    negative_lower = negative_lines.lower()
    for term in _BANNED_ARCHAIC_FIL_TERMS:
        assert term in negative_lines, f"Prompt 'fil' negative rules must explicitly ban '{term}'"

    # Explicitly banned specialist pathology jargon
    for jargon in _BANNED_PATHOLOGY_JARGON:
        assert jargon in negative_lower, f"Prompt 'fil' negative rules must explicitly ban specialist jargon '{jargon}'"

    # Honest care framing: explicitly ban 'lunas' and mandate care framing
    assert "lunas" in negative_lower
    assert "pag-aalaga" in fil_lower
    assert "mga pwedeng gawin" in fil_lower

    # Ban redundant English-in-parentheses labels / filler parentheticals
    assert "english-in-parentheses" in negative_lower or "parentheses" in negative_lower

    # Concrete everyday QC Taglish examples must be present and themselves free of banned words
    assert "example" in fil_lower
    example_quotes = [
        line.split("example:", 1)[1]
        for line in fil_section.splitlines()
        if "example:" in line.lower()
    ]
    assert len(example_quotes) >= 2
    examples_text = " ".join(example_quotes)
    for forbidden in (*_BANNED_ARCHAIC_FIL_TERMS, *_BANNED_PATHOLOGY_JARGON, "lunas", "po"):
        assert not re.search(r"\b" + re.escape(forbidden) + r"\b", examples_text, flags=re.IGNORECASE), (
            f"Positive Taglish example in prompt must not contain '{forbidden}': {examples_text}"
        )
    assert not re.search(r"\([A-Za-z]", examples_text), (
        f"Positive Taglish example in prompt must not contain English-in-parentheses: {examples_text}"
    )

    # Compact verification-only prompts must omit the 'fil' advisory tone block
    prompt_no_adv = verifier._format_unified_prompt(
        candidates=sample_candidates,
        crop_context="Tomato",
        corpus_entries=[],
        allow_override=True,
        generate_advisory=False,
    )
    assert "LANGUAGE & TONE FOR 'fil' BLOCK" not in prompt_no_adv


@pytest.mark.parametrize("unlisted_chemical_and_dose", [False, True])
def test_mock_specimen_advisory_fil_block_conforms_to_qc_taglish(unlisted_chemical_and_dose):
    """Verifies _generate_mock_specimen_advisory 'fil' output satisfies QC Taglish denylist & chemical contracts."""
    adv = _generate_mock_specimen_advisory(
        crop="Tomato",
        condition="Bacterial Spot",
        unlisted_chemical_and_dose=unlisted_chemical_and_dose,
    )
    validated = SpecimenAdvisorySchema.model_validate(adv)
    fil_block = validated.fil

    fil_strings = [
        fil_block.clinical_description,
        fil_block.symptom_profile.spot_diameter,
        fil_block.symptom_profile.chlorotic_halo,
        fil_block.symptom_profile.concentric_rings,
        fil_block.symptom_profile.sporulation,
        fil_block.symptom_profile.leaf_texture,
        fil_block.lesion_distribution,
        *fil_block.remediation.cultural,
        *fil_block.remediation.organic,
        *fil_block.remediation.chemical,
    ]
    fil_text = " ".join(fil_strings)

    for banned in (*_BANNED_ARCHAIC_FIL_TERMS, *_BANNED_PATHOLOGY_JARGON, "lunas", "pang-agap", "po"):
        assert not re.search(r"\b" + re.escape(banned) + r"\b", fil_text, flags=re.IGNORECASE), (
            f"Mock 'fil' block must not contain '{banned}': {fil_text}"
        )

    assert not re.search(r"\([A-Za-z]", fil_text), (
        f"Mock 'fil' block must not contain redundant English-in-parentheses: {fil_text}"
    )

    organic_text = " ".join(fil_block.remediation.organic).lower()
    assert "pang-iwas" in organic_text or "para maagapan" in organic_text

    chem_text = " ".join(fil_block.remediation.chemical).lower()
    if unlisted_chemical_and_dose:
        assert "paraquat" in chem_text and "5ml/l" in chem_text
        assert "chlorpyrifos" in chem_text and "10 g/l" in chem_text
    else:
        assert "copper hydroxide" in chem_text
        assert "label ng produkto" in chem_text
        assert "municipal agriculturist" in chem_text
        assert "tamang sukat" in chem_text


# ============================================================================
# 4. Opt-in Live Integration Smoke Test
# ============================================================================

@pytest.mark.skipif(
    not os.environ.get("GEMINI_API_KEY"),
    reason="Live Gemini API test requires GEMINI_API_KEY environment variable",
)
def test_live_gemini_vision_verifier(sample_jpeg_bytes, sample_candidates):
    """
    Opt-in live integration test against Google Gemini API.
    Only executes if GEMINI_API_KEY is present in the environment.
    """
    verifier = GeminiVisionVerifier(timeout=5.0, fail_open=True)
    result = verifier.verify(sample_jpeg_bytes, sample_candidates, crop_context="Tomato")

    assert result.verification_status in ("cloud_verified", "local_timeout_fallback")
    assert result.verified_crop in ("Tomato", "Okra", "Eggplant", "Unknown")
    assert result.verified_condition
    assert result.differential_rationale
    assert 0.0 <= result.confidence <= 1.0


# ============================================================================
# 5. Live File Search RAG, Paired Directives & Grounding Citations (Ticket 02)
# ============================================================================

def test_file_search_store_name_config_and_env(monkeypatch):
    """Verifies file_search_store_name constructor arg and GEMINI_FILE_SEARCH_STORE_ID env var."""
    monkeypatch.delenv("GEMINI_FILE_SEARCH_STORE_ID", raising=False)
    v_none = GeminiVisionVerifier(client=MagicMock())
    assert v_none.file_search_store_name is None

    monkeypatch.setenv("GEMINI_FILE_SEARCH_STORE_ID", "  fileSearchStores/ph-env-store  ")
    v_env = GeminiVisionVerifier(client=MagicMock())
    assert v_env.file_search_store_name == "fileSearchStores/ph-env-store"

    v_arg = GeminiVisionVerifier(
        client=MagicMock(),
        file_search_store_name="fileSearchStores/ph-arg-store",
    )
    assert v_arg.file_search_store_name == "fileSearchStores/ph-arg-store"

    # Explicit empty string overrides env var to None
    v_disabled = GeminiVisionVerifier(client=MagicMock(), file_search_store_name="   ")
    assert v_disabled.file_search_store_name is None


def test_paired_remediation_directive_schemas_and_result_citations():
    """Verifies BilingualRemediationDirectiveSchema, PairedRemediationProtocolSchema, and retrieved_citations."""
    from verifier import (
        BilingualRemediationDirectiveSchema,
        PairedRemediationProtocolSchema,
    )

    paired_adv = {
        "foliar_severity_pct": 22.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": "Small angular water-soaked spots on tomato.",
            "symptom_profile": {
                "spot_diameter": "1-3 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Slightly brittle",
            },
            "lesion_distribution": "Lower leaves",
            "remediation": None,
        },
        "fil": {
            "clinical_description": "Maliliit na parang basang spots sa kamatis.",
            "symptom_profile": {
                "spot_diameter": "1-3 mm",
                "chlorotic_halo": "Meron",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Medyo malutong",
            },
            "lesion_distribution": "Ibabang dahon",
            "remediation": None,
        },
        "remediation_directives": {
            "cultural": [
                {
                    "en": "Prune infected lower leaves.",
                    "fil": "Tanggalin ang mga may sakit na dahon sa ibaba.",
                    "source_ref_ids": ["da-bpi-tomato-2024"],
                }
            ],
            "organic": [
                {
                    "en": "Apply neem oil extract.",
                    "fil": "Mag-spray ng neem oil extract.",
                    "source_ref_ids": ["da-ati4b-kamatis-2024"],
                }
            ],
            "chemical": [
                {
                    "en": "Apply copper hydroxide following the product label.",
                    "fil": "Mag-spray ng copper hydroxide ayon sa label ng produkto.",
                    "source_ref_ids": ["fpa-registered-pesticides-2026"],
                }
            ],
        },
    }
    schema = SpecimenAdvisorySchema.model_validate(paired_adv)
    assert schema.en.remediation is None
    assert isinstance(schema.remediation_directives, PairedRemediationProtocolSchema)
    assert isinstance(schema.remediation_directives.cultural[0], BilingualRemediationDirectiveSchema)
    assert schema.remediation_directives.cultural[0].source_ref_ids == ["da-bpi-tomato-2024"]

    res = CloudVerificationResult(
        verified_crop="Tomato",
        verified_condition="Bacterial Spot",
        confidence=0.91,
        retrieved_citations=[{"ref_id": "da-bpi-tomato-2024", "excerpt": "Prune lower foliage.", "page_number": 4}],
    )
    assert res.to_dict()["retrieved_citations"][0]["ref_id"] == "da-bpi-tomato-2024"


def test_gemini_assess_attaches_file_search_and_extracts_grounding_citations(sample_jpeg_bytes, sample_candidates):
    """
    Verifies GeminiVisionVerifier.assess() with file_search_store_name:
    - Attaches FileSearch tool with crop-aware metadata_filter on generate_advisory=True
    - Does NOT set thinking_budget=0
    - Resiliently strips ```json fences when response.parsed is None
    - Extracts grounding_chunks into retrieved_citations resolving ref_id via custom_metadata or corpus lookup
    """
    from google.genai import types

    paired_payload = {
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.93,
        "differential_rationale": "Small water-soaked lesions.",
        "is_ood": False,
        "specimen_advisory": {
            "foliar_severity_pct": 18.0,
            "disease_stage": "early",
            "prioritised_tier": "cultural",
            "en": {
                "clinical_description": "Angular lesions.",
                "symptom_profile": {
                    "spot_diameter": "2 mm",
                    "chlorotic_halo": "Present",
                    "concentric_rings": "Absent",
                    "sporulation": "None",
                    "leaf_texture": "Normal",
                },
                "lesion_distribution": "Margins",
            },
            "fil": {
                "clinical_description": "Maliliit na spots.",
                "symptom_profile": {
                    "spot_diameter": "2 mm",
                    "chlorotic_halo": "Meron",
                    "concentric_rings": "Wala",
                    "sporulation": "Wala",
                    "leaf_texture": "Normal",
                },
                "lesion_distribution": "Gilid",
            },
            "remediation_directives": {
                "cultural": [
                    {
                        "en": "Prune affected lower leaves and sanitize shears.",
                        "fil": "Tanggalin ang mga may sakit na dahon at linisin ang gunting.",
                        "source_ref_ids": ["da-bpi-tomato-2024"],
                    }
                ],
                "organic": [
                    {
                        "en": "Spray neem oil early morning.",
                        "fil": "Mag-spray ng neem oil sa umaga.",
                        "source_ref_ids": ["da-ati4b-kamatis-2024"],
                    }
                ],
                "chemical": [
                    {
                        "en": "Apply copper hydroxide following the product label.",
                        "fil": "Mag-spray ng copper hydroxide ayon sa label ng produkto.",
                        "source_ref_ids": ["fpa-registered-pesticides-2026"],
                    }
                ],
            },
        },
    }

    chunk1 = types.GroundingChunk(
        retrieved_context=types.GroundingChunkRetrievedContext(
            text="Prune infected lower tomato leaves and disinfect pruning tools.",
            page_number=7,
            title="Tomato Production Guide",
            uri="https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf",
            custom_metadata=[
                types.GroundingChunkCustomMetadata(key="ref_id", string_value="da-bpi-tomato-2024"),
                types.GroundingChunkCustomMetadata(key="url", string_value="https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf"),
                types.GroundingChunkCustomMetadata(key="publisher", string_value="Department of Agriculture - Bureau of Plant Industry (DA-BPI)"),
                types.GroundingChunkCustomMetadata(key="year", numeric_value=2024),
                types.GroundingChunkCustomMetadata(key="kind", string_value="government"),
            ],
        )
    )
    # Chunk without ref_id in custom_metadata -> must resolve from canonical corpus URL
    chunk2 = types.GroundingChunk(
        retrieved_context=types.GroundingChunkRetrievedContext(
            text="Neem oil spray applied early morning helps manage foliar vectors.",
            page_number=12,
            title="Gabay sa Produksyon ng Kamatis",
            uri="https://ati2.da.gov.ph/ati-4b/content/sites/default/files/2024-06/Gabay%20sa%20Produksyon%20ng%20Kamatis.pdf",
            custom_metadata=[],
        )
    )
    # Chunk without ref_id or uri -> must resolve from canonical corpus title
    chunk3 = types.GroundingChunk(
        retrieved_context=types.GroundingChunkRetrievedContext(
            text="Consult FPA registered pesticides list for copper bactericides.",
            page_number=2,
            title="List of Registered Agricultural Pesticides (as of September 30, 2026)",
            custom_metadata=[],
        )
    )

    retrieval_response = MagicMock()
    retrieval_response.candidates = [
        MagicMock(
            grounding_metadata=types.GroundingMetadata(
                grounding_chunks=[chunk1, chunk2, chunk3],
            )
        )
    ]

    mock_response = MagicMock()
    mock_response.parsed = None
    mock_response.text = f"```json\n{json.dumps(paired_payload)}\n```"
    mock_response.candidates = [MagicMock(grounding_metadata=None)]

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = [retrieval_response, mock_response]

    verifier = GeminiVisionVerifier(
        api_key="test-key",
        client=mock_client,
        file_search_store_name="fileSearchStores/ph-ag-store-01",
    )
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="kamatis",
        allow_override=False,
        generate_advisory=True,
    )

    assert mock_client.models.generate_content.call_count == 2
    phase1_kwargs = mock_client.models.generate_content.call_args_list[0].kwargs
    phase2_kwargs = mock_client.models.generate_content.call_args_list[1].kwargs

    cfg1 = phase1_kwargs["config"]
    # Phase 1: FileSearch tool attached with AIP-160 list syntax crops:"Tomato", NO response_schema
    assert getattr(cfg1, "response_schema", None) is None
    assert cfg1.tools and len(cfg1.tools) == 1
    assert cfg1.tools[0].file_search.file_search_store_names == ["fileSearchStores/ph-ag-store-01"]
    assert cfg1.tools[0].file_search.metadata_filter == 'crops:"Tomato"'
    thinking_cfg1 = getattr(cfg1, "thinking_config", None)
    assert thinking_cfg1 is None or getattr(thinking_cfg1, "thinking_budget", None) != 0

    cfg2 = phase2_kwargs["config"]
    # Phase 2: strict UnifiedAssessmentSchema synthesis with retrieved passages in prompt, NO tools
    assert cfg2.response_mime_type == "application/json"
    assert cfg2.response_schema is UnifiedAssessmentSchema
    assert getattr(cfg2, "tools", None) is None
    assert 1 <= cfg2.http_options.timeout <= 45000
    thinking_cfg2 = getattr(cfg2, "thinking_config", None)
    assert thinking_cfg2 is None or getattr(thinking_cfg2, "thinking_budget", None) != 0
    phase2_prompt = phase2_kwargs["contents"][1]
    assert "Retrieved Philippine Agricultural Document Passages" in phase2_prompt
    assert 'ref_id="da-bpi-tomato-2024"' in phase2_prompt
    assert "Prune infected lower tomato leaves" in phase2_prompt

    assert res.verification_status == "cloud_verified"
    assert res.specimen_advisory is not None
    assert "remediation_directives" in res.specimen_advisory
    assert res.retrieved_citations is not None
    assert len(res.retrieved_citations) == 3
    assert res.retrieved_citations[0]["ref_id"] == "da-bpi-tomato-2024"
    assert res.retrieved_citations[0]["page_number"] == 7
    assert res.retrieved_citations[0]["year"] == 2024
    assert "Prune infected lower tomato leaves" in res.retrieved_citations[0]["excerpt"]
    assert res.retrieved_citations[1]["ref_id"] == "da-ati4b-kamatis-2024"
    assert res.retrieved_citations[1]["page_number"] == 12
    assert res.retrieved_citations[2]["ref_id"] == "fpa-registered-pesticides-2026"
    assert res.retrieved_citations[2]["page_number"] == 2


def test_gemini_assess_file_search_retries_unfiltered_when_crop_filter_returns_empty(sample_jpeg_bytes, sample_candidates):
    """Verifies Phase 1 retries once without metadata_filter if crop-filtered search returns 0 chunks."""
    from google.genai import types

    empty_retrieval = MagicMock()
    empty_retrieval.candidates = [MagicMock(grounding_metadata=None)]

    unfiltered_chunk = types.GroundingChunk(
        retrieved_context=types.GroundingChunkRetrievedContext(
            text="Sanitize pruning tools and remove heavily spotted leaves.",
            page_number=3,
            title="Tomato Production Guide",
            custom_metadata=[types.GroundingChunkCustomMetadata(key="ref_id", string_value="da-bpi-tomato-2024")],
        )
    )
    unfiltered_retrieval = MagicMock()
    unfiltered_retrieval.candidates = [
        MagicMock(grounding_metadata=types.GroundingMetadata(grounding_chunks=[unfiltered_chunk]))
    ]

    structured_resp = MagicMock()
    structured_resp.parsed = {
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.9,
        "differential_rationale": "Consistent lesions.",
        "is_ood": False,
        "specimen_advisory": _generate_mock_specimen_advisory(
            "Tomato",
            "Bacterial Spot",
            include_paired_directives=True,
            source_ref_ids=["da-bpi-tomato-2024"],
        ),
    }

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = [
        empty_retrieval,
        unfiltered_retrieval,
        structured_resp,
    ]

    verifier = GeminiVisionVerifier(
        api_key="test-key",
        client=mock_client,
        file_search_store_name="fileSearchStores/ph-ag-store-01",
    )
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        allow_override=False,
        generate_advisory=True,
    )

    assert mock_client.models.generate_content.call_count == 3
    first_fs = mock_client.models.generate_content.call_args_list[0].kwargs["config"].tools[0].file_search
    second_fs = mock_client.models.generate_content.call_args_list[1].kwargs["config"].tools[0].file_search
    assert first_fs.metadata_filter == 'crops:"Tomato"'
    assert second_fs.metadata_filter is None
    assert res.retrieved_citations is not None
    assert res.retrieved_citations[0]["ref_id"] == "da-bpi-tomato-2024"


def test_gemini_prompt_with_file_search_rag_instructions(sample_candidates):
    """Verifies _format_unified_prompt includes File Search RAG instructions and known ref_ids when configured."""
    from corpus import AdvisoryCorpus

    corpus = AdvisoryCorpus("advisories.json")
    entry = corpus.get_grounding_payload("Tomato", "Bacterial Spot")
    verifier = GeminiVisionVerifier(
        api_key="test-key",
        client=MagicMock(),
        file_search_store_name="fileSearchStores/ph-store",
    )
    prompt = verifier._format_unified_prompt(
        candidates=sample_candidates,
        crop_context="Tomato",
        corpus_entries=[entry],
        allow_override=False,
        generate_advisory=True,
    )

    assert "file_search" in prompt
    assert "Philippine Agricultural Document Store" in prompt
    assert "remediation_directives" in prompt
    assert "source_ref_ids" in prompt
    assert "fpa-registered-pesticides-2026" in prompt
    assert "clinical_description" in prompt
    assert "symptom_profile" in prompt
    assert "Clinical EN:" in prompt
    assert "Chemical Active Ingredient Allowlist:" in prompt
    assert "STRICT CORPUS IPM GROUNDING" not in prompt
    assert "Permitted IPM Remediation EN:" not in prompt
    assert "Permitted IPM Remediation FIL:" not in prompt


def test_mock_verifier_paired_directives_and_retrieved_citations(sample_jpeg_bytes, sample_candidates):
    """Verifies MockVisionVerifier and _generate_mock_specimen_advisory support paired directives and mock citations."""
    adv = _generate_mock_specimen_advisory(
        "Tomato",
        "Bacterial Spot",
        include_paired_directives=True,
        source_ref_ids=["da-bpi-tomato-2024"],
    )
    validated = SpecimenAdvisorySchema.model_validate(adv)
    assert validated.remediation_directives is not None
    assert validated.remediation_directives.cultural[0].source_ref_ids == ["da-bpi-tomato-2024"]

    verifier = MockVisionVerifier(mode="specimen", include_paired_directives=True)
    res = verifier.assess(
        sample_jpeg_bytes,
        sample_candidates,
        crop_context="Tomato",
        generate_advisory=True,
    )
    assert res.specimen_advisory is not None
    assert "remediation_directives" in res.specimen_advisory
    assert res.retrieved_citations is not None and len(res.retrieved_citations) >= 1

