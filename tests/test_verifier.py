"""
test_verifier.py - Unit and Integration Tests for Cloud Vision Verifier Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0019 (Confidence-Gated Cascade Cloud Diagnostic Verifier)
"""

import io
import json
import os
import time
from unittest.mock import MagicMock
import pytest
from PIL import Image

from verifier import (
    CloudVisionVerifier,
    CloudVerificationResult,
    GeminiVisionVerifier,
    MockVisionVerifier,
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
# 1. Protocol Conformance & Result Dataclass
# ============================================================================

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
        raw_response={"model": "gemini-2.0-flash-lite"},
    )

    assert res.verified_crop == "Tomato"
    assert res.verified_condition == "Bacterial Spot"
    assert res.confidence == 0.92
    assert res.verification_status == "cloud_verified"
    assert "chlorotic halo" in res.differential_rationale
    assert res.raw_response == {"model": "gemini-2.0-flash-lite"}

    # Dictionary-like access
    assert res["verified_crop"] == "Tomato"
    assert res.get("confidence") == 0.92
    assert res.get("non_existent", "default") == "default"

    # Serialization
    d = res.to_dict()
    assert isinstance(d, dict)
    assert d["verified_crop"] == "Tomato"
    assert d["verification_status"] == "cloud_verified"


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
    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock())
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


def test_gemini_robust_json_parsing_clean():
    """Tests parsing clean JSON."""
    raw = '{"verified_crop": "Tomato", "verified_condition": "Bacterial Spot", "confidence": 0.94, "differential_rationale": "Clear chlorotic halo around circular spots."}'
    parsed = GeminiVisionVerifier._parse_json_response(raw)
    assert parsed["verified_crop"] == "Tomato"
    assert parsed["confidence"] == 0.94


def test_gemini_robust_json_parsing_markdown_fences():
    """Tests parsing JSON enclosed in markdown code fences."""
    raw = """```json
{
  "verified_crop": "Eggplant",
  "verified_condition": "Aphids",
  "confidence": 0.88,
  "differential_rationale": "Aphid nymphs and chlorotic leaf curling observed."
}
```"""
    parsed = GeminiVisionVerifier._parse_json_response(raw)
    assert parsed["verified_crop"] == "Eggplant"
    assert parsed["verified_condition"] == "Aphids"


def test_gemini_robust_json_parsing_conversational_text():
    """Tests parsing JSON surrounded by natural language commentary."""
    raw = """Based on careful leaf inspection, here is the diagnosis:
{
  "verified_crop": "Okra",
  "verified_condition": "Yellow Vein Mosaic",
  "confidence": 0.93,
  "differential_rationale": "Prominent yellow vein network on foliar blade."
}
Hope this helps with the IPM plan."""
    parsed = GeminiVisionVerifier._parse_json_response(raw)
    assert parsed["verified_crop"] == "Okra"
    assert parsed["verified_condition"] == "Yellow Vein Mosaic"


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
