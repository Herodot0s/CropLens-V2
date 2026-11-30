"""
tests/test_specimen_integrity_gate.py - Contract tests for Ticket 01
ADR-0036: Always-On Multimodal Specimen Integrity Gate and Typed Rejection Guardrails
"""

from __future__ import annotations

import io
import json
from pathlib import Path
from unittest.mock import MagicMock

import pytest
import torch
from PIL import Image
from fastapi.testclient import TestClient


@pytest.fixture
def sample_jpeg_bytes() -> bytes:
    img = Image.new("RGB", (256, 256), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


# ============================================================================
# Slice 1: Canonical RejectionReason, Schemas, CloudVerificationResult & Protocol
# ============================================================================

def test_canonical_rejection_reasons_and_normalization():
    """
    Canonical 5-value rejection_reason contract and normalize_rejection_reason()
    handling casing, separators, empty/null inputs, and custom defaults.
    """
    from verifier import (
        CANONICAL_REJECTION_REASONS,
        RejectionReason,
        normalize_rejection_reason,
    )

    expected = (
        "composite_or_collage",
        "multi_species_frame",
        "digitally_edited_or_annotated",
        "indirect_or_synthetic_media",
        "insufficient_leaf_quality",
    )
    assert tuple(CANONICAL_REJECTION_REASONS) == expected
    assert len(CANONICAL_REJECTION_REASONS) == 5

    # Literal type contains the 5 canonical values
    assert set(RejectionReason.__args__) == set(expected)

    # Exact, case-insensitive, and separator-tolerant normalization
    for code in expected:
        assert normalize_rejection_reason(code) == code
        assert normalize_rejection_reason(code.upper()) == code
        assert normalize_rejection_reason(code.replace("_", "-")) == code
        assert normalize_rejection_reason(f"  {code.replace('_', ' ')}  ") == code

    # Null / blank / unknown handling
    assert normalize_rejection_reason(None) is None
    assert normalize_rejection_reason("") is None
    assert normalize_rejection_reason("   ") is None
    assert normalize_rejection_reason("none") is None
    assert normalize_rejection_reason("null") is None
    assert normalize_rejection_reason("unrecognized_code") is None
    assert (
        normalize_rejection_reason("unrecognized_code", default="insufficient_leaf_quality")
        == "insufficient_leaf_quality"
    )
    assert normalize_rejection_reason(None, default="composite_or_collage") == "composite_or_collage"


def test_specimen_integrity_and_unified_schemas_and_result_serialization():
    """
    SpecimenIntegritySchema, UnifiedAssessmentSchema (+rejection_reason),
    CloudVerificationResult (+rejection_reason in to_dict()), and
    CloudVisionVerifier Protocol (+check_integrity).
    """
    from verifier import (
        CANONICAL_REJECTION_REASONS,
        CloudVerificationResult,
        CloudVisionVerifier,
        SpecimenIntegritySchema,
        UnifiedAssessmentSchema,
    )

    # 1. SpecimenIntegritySchema valid pass & rejection
    ok_integrity = SpecimenIntegritySchema.model_validate({
        "integrity_ok": True,
        "rejection_reason": None,
        "is_ood": False,
        "detected_crop": "Tomato",
        "confidence": 0.94,
        "rationale": "Single genuine tomato leaf with natural soil background.",
    })
    assert ok_integrity.integrity_ok is True
    assert ok_integrity.rejection_reason is None
    assert ok_integrity.is_ood is False
    assert ok_integrity.detected_crop == "Tomato"

    for reason in CANONICAL_REJECTION_REASONS:
        bad_integrity = SpecimenIntegritySchema.model_validate({
            "integrity_ok": False,
            "rejection_reason": reason,
            "is_ood": True,
            "detected_crop": "Out of Distribution",
            "confidence": 0.97,
            "rationale": f"Rejected due to {reason}.",
        })
        assert bad_integrity.integrity_ok is False
        assert bad_integrity.rejection_reason == reason

    # Non-canonical rejection_reason rejected by Pydantic
    with pytest.raises(Exception):
        SpecimenIntegritySchema.model_validate({
            "integrity_ok": False,
            "rejection_reason": "fabricated_reason",
            "is_ood": True,
            "detected_crop": "Out of Distribution",
            "confidence": 0.9,
            "rationale": "Invalid code.",
        })

    # 2. UnifiedAssessmentSchema (+rejection_reason nullable default None)
    unified_default = UnifiedAssessmentSchema.model_validate({
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.91,
        "differential_rationale": "Clear bacterial lesions.",
    })
    assert unified_default.rejection_reason is None

    unified_rejected = UnifiedAssessmentSchema.model_validate({
        "verified_crop": "Out of Distribution",
        "verified_condition": "Specimen Integrity Rejected",
        "confidence": 0.98,
        "differential_rationale": "Digital red circle annotation drawn around lesion.",
        "is_ood": True,
        "rejection_reason": "digitally_edited_or_annotated",
        "specimen_advisory": None,
    })
    assert unified_rejected.rejection_reason == "digitally_edited_or_annotated"
    assert unified_rejected.is_ood is True

    # 3. CloudVerificationResult (+rejection_reason in dataclass and to_dict)
    res_default = CloudVerificationResult(
        verified_crop="Tomato",
        verified_condition="Bacterial Spot",
        confidence=0.92,
    )
    assert res_default.rejection_reason is None
    assert "rejection_reason" in res_default.to_dict()
    assert res_default.to_dict()["rejection_reason"] is None

    res_rejected = CloudVerificationResult(
        verified_crop="Out of Distribution",
        verified_condition="Specimen Integrity Rejected",
        confidence=0.96,
        verification_status="integrity_rejected",
        is_ood=True,
        rejection_reason="composite_or_collage",
    )
    assert res_rejected.rejection_reason == "composite_or_collage"
    assert res_rejected.to_dict()["rejection_reason"] == "composite_or_collage"

    # 4. CloudVisionVerifier Protocol requires check_integrity
    class MissingCheckIntegrity:
        def verify(self, image_bytes, candidates, crop_context=None):
            ...

        def assess(self, image_bytes, candidates, crop_context=None, corpus_entries=None, allow_override=True, generate_advisory=True):
            ...

    assert not isinstance(MissingCheckIntegrity(), CloudVisionVerifier)


# ============================================================================
# Slice 2: GeminiVisionVerifier Prompt Rules, check_integrity() & assess()
# ============================================================================

def test_prompt_codifies_five_rejection_rules_and_five_allowlist_boundaries():
    """
    Both _format_integrity_prompt() and _format_unified_prompt() share
    _format_specimen_integrity_rules(), codifying all 5 rejection categories
    (including screenshots with UI chrome/letterboxing) and all 5 Philippine
    urban-farm allow-list boundaries, while replacing the unconditional
    is_ood=false rule in _format_unified_prompt() with integrity-first gating.
    """
    from verifier import CANONICAL_REJECTION_REASONS, GeminiVisionVerifier

    verifier = GeminiVisionVerifier(api_key="test-key", client=MagicMock(), file_search_store_name="")
    rules = verifier._format_specimen_integrity_rules()
    integrity_prompt = verifier._format_integrity_prompt(crop_context="Tomato")
    unified_prompt = verifier._format_unified_prompt(
        candidates=[{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.62}],
        crop_context="Tomato",
        allow_override=True,
        generate_advisory=False,
    )

    for text in (rules, integrity_prompt, unified_prompt):
        lower = text.lower()
        # All 5 canonical rejection codes
        for code in CANONICAL_REJECTION_REASONS:
            assert code in text, f"Missing rejection code {code}"
        # Screenshot / UI chrome / letterboxing rule
        assert "screenshot" in lower
        assert "letterbox" in lower or "ui chrome" in lower or "status bar" in lower
        # All 5 Philippine urban-farm allow-list boundaries
        assert "cropping" in lower or "cropped" in lower
        assert "watermark" in lower
        assert "compound" in lower and "background foliage" in lower
        assert "farm background" in lower or ("soil" in lower and "pots" in lower)
        assert "powdery mildew" in lower
        assert "sooty mold" in lower
        assert "dried mud" in lower or "mud" in lower
        assert "spray residue" in lower

    # Integrity prompt must stay compact (no corpus dump or advisory schema instructions)
    assert "Chemical Active Ingredient Allowlist" not in integrity_prompt
    assert "Permitted IPM Remediation" not in integrity_prompt
    assert "Specimen Advisory Instructions" not in integrity_prompt
    assert "LANGUAGE & TONE FOR 'fil' BLOCK" not in integrity_prompt
    assert "Canonical Tomato Condition Menu" not in integrity_prompt

    # Unconditional is_ood = false rule removed from _format_unified_prompt
    assert "Set is_ood = false whenever genuine vegetative leaf tissue" not in unified_prompt
    assert "rejection_reason" in unified_prompt


def test_gemini_check_integrity_sdk_contract_and_outcomes(sample_jpeg_bytes, monkeypatch):
    """
    GeminiVisionVerifier.check_integrity() enforces SpecimenIntegritySchema,
    temperature=0.1, 10.0s borderline timeout, failover, confidence normalization,
    and handles valid pass, integrity_rejected, non-leaf OOD, and fail-open fallback.
    """
    from verifier import GeminiVisionVerifier, SpecimenIntegritySchema

    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    mock_client = MagicMock()
    verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        borderline_timeout=10.0,
        fail_open=True,
    )

    # 1. Valid pass with fenced JSON and percentage confidence normalization (94.0 -> 0.94)
    pass_resp = MagicMock()
    pass_resp.parsed = None
    pass_resp.text = "```json\n" + json.dumps({
        "integrity_ok": True,
        "rejection_reason": None,
        "is_ood": False,
        "detected_crop": "Tomato",
        "confidence": 94.0,
        "rationale": "Single genuine tomato compound leaf with corner camera watermark.",
    }) + "\n```"
    mock_client.models.generate_content.return_value = pass_resp

    res_pass = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    _, call_kwargs = mock_client.models.generate_content.call_args
    cfg = call_kwargs["config"]
    assert call_kwargs["model"] == "gemini-3.5-flash-lite"
    assert cfg.response_mime_type == "application/json"
    assert cfg.response_schema is SpecimenIntegritySchema
    assert cfg.temperature == 0.1
    assert cfg.http_options.timeout == 10000
    assert not getattr(cfg, "tools", None)

    assert res_pass.verification_status == "cloud_verified"
    assert res_pass.is_ood is False
    assert res_pass.rejection_reason is None
    assert res_pass.verified_crop == "Tomato"
    assert res_pass.confidence == 0.94
    assert res_pass.fallback_to_standard is False

    # 2. Integrity rejection via response.parsed
    rej_resp = MagicMock()
    rej_resp.parsed = SpecimenIntegritySchema(
        integrity_ok=False,
        rejection_reason="composite_or_collage",
        is_ood=True,
        detected_crop="Out of Distribution",
        confidence=0.98,
        rationale="Two-panel split collage combining okra and tomato leaves.",
    )
    mock_client.models.generate_content.return_value = rej_resp

    res_rej = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert res_rej.verification_status == "integrity_rejected"
    assert res_rej.is_ood is True
    assert res_rej.rejection_reason == "composite_or_collage"
    assert res_rej.verified_crop == "Out of Distribution"
    assert res_rej.verified_condition == "Specimen Integrity Rejected"
    assert res_rej.fallback_to_standard is False

    # 3. Integrity failure with null rejection_reason defaults to insufficient_leaf_quality
    null_rej_resp = MagicMock()
    null_rej_resp.parsed = {
        "integrity_ok": False,
        "rejection_reason": None,
        "is_ood": True,
        "detected_crop": None,
        "confidence": 0.88,
        "rationale": "Extreme motion blur.",
    }
    mock_client.models.generate_content.return_value = null_rej_resp
    res_null_rej = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert res_null_rej.verification_status == "integrity_rejected"
    assert res_null_rej.rejection_reason == "insufficient_leaf_quality"

    # 4. Non-leaf OOD (integrity_ok=True, is_ood=True, rejection_reason=None)
    ood_resp = MagicMock()
    ood_resp.parsed = SpecimenIntegritySchema(
        integrity_ok=True,
        rejection_reason=None,
        is_ood=True,
        detected_crop="Out of Distribution",
        confidence=0.96,
        rationale="Garden soil and plastic pot with no leaf.",
    )
    mock_client.models.generate_content.return_value = ood_resp
    res_ood = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert res_ood.verification_status == "cloud_verified"
    assert res_ood.is_ood is True
    assert res_ood.rejection_reason is None
    assert res_ood.verified_crop == "Out of Distribution"
    assert res_ood.verified_condition == "Unrecognized / Non-Leaf Image"

    # 5. Model failover on 429 quota error
    called_models = []

    def failover_side_effect(**kwargs):
        called_models.append(kwargs["model"])
        if kwargs["model"] == "gemini-3.5-flash-lite":
            raise RuntimeError("429 RESOURCE_EXHAUSTED")
        return pass_resp

    mock_client.models.generate_content.side_effect = failover_side_effect
    res_failover = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert called_models == ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
    assert res_failover.verification_status == "cloud_verified"

    # 6. Timeout fail-open fallback vs fail_open=False strict raise
    mock_client.models.generate_content.side_effect = TimeoutError("Deadline exceeded")
    res_timeout = verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert res_timeout.verification_status == "local_timeout_fallback"
    assert res_timeout.fallback_to_standard is True
    assert res_timeout.is_ood is False
    assert res_timeout.rejection_reason is None

    strict_verifier = GeminiVisionVerifier(
        api_key="test-dummy-key",
        client=mock_client,
        fail_open=False,
    )
    with pytest.raises(TimeoutError):
        strict_verifier.check_integrity(sample_jpeg_bytes, crop_context="Tomato")


def test_gemini_assess_handles_rejection_reason_without_requiring_advisory(sample_jpeg_bytes):
    """
    GeminiVisionVerifier.assess() handles rejection_reason cleanly even when
    generate_advisory=True and specimen_advisory is None.
    """
    from verifier import GeminiVisionVerifier

    mock_resp = MagicMock()
    mock_resp.parsed = None
    mock_resp.text = json.dumps({
        "verified_crop": "Tomato",
        "verified_condition": "Bacterial Spot",
        "confidence": 0.96,
        "differential_rationale": "Screenshot with phone status bar and gallery controls.",
        "is_ood": True,
        "rejection_reason": "indirect_or_synthetic_media",
        "specimen_advisory": None,
    })

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_resp

    verifier = GeminiVisionVerifier(
        api_key="test-key",
        client=mock_client,
        file_search_store_name="",
    )
    res = verifier.assess(
        sample_jpeg_bytes,
        candidates=[{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.55}],
        crop_context="Tomato",
        allow_override=True,
        generate_advisory=True,
    )

    assert res.verification_status == "integrity_rejected"
    assert res.is_ood is True
    assert res.verified_crop == "Out of Distribution"
    assert res.verified_condition == "Specimen Integrity Rejected"
    assert res.rejection_reason == "indirect_or_synthetic_media"
    assert res.fallback_to_standard is False
    assert res.specimen_advisory is None


# ============================================================================
# Slice 3: MockVisionVerifier Integrity Gate & Rejection Mode Support
# ============================================================================

def test_mock_verifier_check_integrity_and_rejection_modes(sample_jpeg_bytes):
    """
    MockVisionVerifier tracks integrity_call_count separately from call_count,
    accepts rejection_reason, implements check_integrity(), and supports
    mode='integrity_rejected' or any of the 5 canonical rejection reasons
    on both check_integrity() and assess().
    """
    from verifier import CANONICAL_REJECTION_REASONS, MockVisionVerifier

    # 1. Agreement mode on check_integrity increments integrity_call_count only
    mock_ok = MockVisionVerifier(mode="agreement", confidence=0.95)
    assert mock_ok.integrity_call_count == 0
    res_ok = mock_ok.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert mock_ok.integrity_call_count == 1
    assert mock_ok.call_count == 0
    assert res_ok.verification_status == "cloud_verified"
    assert res_ok.is_ood is False
    assert res_ok.rejection_reason is None
    assert res_ok.verified_crop == "Tomato"

    # 2. Correction mode on check_integrity reports correction_crop for species mismatch
    mock_mismatch = MockVisionVerifier(
        mode="correction",
        correction_crop="Eggplant",
        correction_condition="Aphids",
        confidence=0.93,
    )
    res_mismatch = mock_mismatch.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert mock_mismatch.integrity_call_count == 1
    assert mock_mismatch.call_count == 0
    assert res_mismatch.verification_status == "cloud_verified"
    assert res_mismatch.is_ood is False
    assert res_mismatch.verified_crop == "Eggplant"

    # 3. mode='integrity_rejected' with explicit rejection_reason
    mock_explicit = MockVisionVerifier(
        mode="integrity_rejected",
        rejection_reason="digitally_edited_or_annotated",
        confidence=0.97,
    )
    ci_explicit = mock_explicit.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert ci_explicit.verification_status == "integrity_rejected"
    assert ci_explicit.is_ood is True
    assert ci_explicit.rejection_reason == "digitally_edited_or_annotated"
    assert ci_explicit.verified_crop == "Out of Distribution"
    assert ci_explicit.verified_condition == "Specimen Integrity Rejected"

    as_explicit = mock_explicit.assess(
        sample_jpeg_bytes,
        candidates=[{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.50}],
        crop_context="Tomato",
        generate_advisory=True,
    )
    assert as_explicit.verification_status == "integrity_rejected"
    assert as_explicit.is_ood is True
    assert as_explicit.rejection_reason == "digitally_edited_or_annotated"
    assert as_explicit.specimen_advisory is None

    # 4. Each canonical rejection code usable directly as mode
    for code in CANONICAL_REJECTION_REASONS:
        mock_code = MockVisionVerifier(mode=code, confidence=0.96)
        ci_res = mock_code.check_integrity(sample_jpeg_bytes, crop_context="Okra")
        assert ci_res.verification_status == "integrity_rejected"
        assert ci_res.is_ood is True
        assert ci_res.rejection_reason == code

        as_res = mock_code.assess(
            sample_jpeg_bytes,
            candidates=[{"crop": "Okra", "condition": "Healthy", "confidence": 0.55}],
            crop_context="Okra",
            generate_advisory=False,
        )
        assert as_res.verification_status == "integrity_rejected"
        assert as_res.is_ood is True
        assert as_res.rejection_reason == code

    # 5. Timeout / error on check_integrity fail open or raise per raise_exceptions
    mock_to = MockVisionVerifier(mode="timeout", raise_exceptions=False)
    res_to = mock_to.check_integrity(sample_jpeg_bytes, crop_context="Tomato")
    assert res_to.verification_status == "local_timeout_fallback"
    assert res_to.fallback_to_standard is True

    mock_to_raise = MockVisionVerifier(mode="timeout", raise_exceptions=True)
    with pytest.raises(TimeoutError):
        mock_to_raise.check_integrity(sample_jpeg_bytes, crop_context="Tomato")


# ============================================================================
# Slice 4: FoliarDiagnosticEngine Two-Track Specimen Integrity Cascade
# ============================================================================

def _make_engine(verifier=None, ood_threshold=0.50, hard_ood_threshold=0.25):
    from diagnostic_engine import FoliarDiagnosticEngine

    return FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=ood_threshold,
        hard_ood_threshold=hard_ood_threshold,
        verifier=verifier,
        logit_scale=20.0,
        device="cpu",
    )


def _mock_cosines_for(engine, *, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40, base_val=0.10):
    cosines = torch.full((3, 24), base_val)
    if second_cid is not None:
        cosines[:, second_cid] = second_val
    cosines[:, peak_cid] = peak_val
    engine.model = MagicMock(return_value=(cosines * 16.0, cosines))


def test_engine_hard_ood_floor_skips_integrity_and_verifier():
    """< 0.25 peak_cosine rejects locally with verifier_used=False and integrity_checked=False."""
    from verifier import MockVisionVerifier

    mock_v = MockVisionVerifier(mode="composite_or_collage")
    engine = _make_engine(verifier=mock_v)
    _mock_cosines_for(engine, peak_cid=14, peak_val=0.18, second_cid=15, second_val=0.12)

    img = Image.new("RGB", (512, 512), color=(0, 0, 0))
    res = engine.diagnose(img, crop_context="Tomato")

    assert res["is_ood"] is True
    assert res["verifier_used"] is False
    assert res["integrity_checked"] is False
    assert res["rejection_reason"] is None
    assert res["verification_status"] == "local_resolved"
    assert mock_v.integrity_call_count == 0
    assert mock_v.call_count == 0


def test_engine_confident_track_outcomes_and_local_only_bypass():
    """
    Confident local scans (>=0.50 cosine, >=0.75 conf, >=0.15 margin, no local conflict):
    - Pass: local_resolved, verifier_used=False, integrity_checked=True, rejection_reason=None
    - Species mismatch: crop_mismatch=True, detected_crop, verifier_used=True, integrity_checked=True
    - Non-leaf OOD: is_ood=True, cloud_verified, verifier_used=True, integrity_checked=True
    - All 5 rejection reasons: integrity_rejected, is_ood=True, verifier_used=True, integrity_checked=True, advisory_source='none'
    - Outage/timeout: fail open to local_timeout_fallback, integrity_checked=False
    - local_only=True: skips integrity gate completely (integrity_checked=False)
    """
    from verifier import CANONICAL_REJECTION_REASONS, MockVisionVerifier

    img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # 1. Valid pass -> local_resolved + verifier_used=False + integrity_checked=True
    v_ok = MockVisionVerifier(mode="agreement", confidence=0.95)
    eng_ok = _make_engine(verifier=v_ok)
    _mock_cosines_for(eng_ok, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40)

    res_ok = eng_ok.diagnose(img, crop_context="Tomato", generate_advisory=True)
    assert v_ok.integrity_call_count == 1
    assert v_ok.call_count == 0
    assert res_ok["is_ood"] is False
    assert res_ok["crop"] == "Tomato"
    assert res_ok["condition"] == "Bacterial Spot"
    assert res_ok["verifier_used"] is False
    assert res_ok["verification_status"] == "local_resolved"
    assert res_ok["integrity_checked"] is True
    assert res_ok["rejection_reason"] is None
    assert res_ok["advisory_source"] == "pending"

    # 2. local_only=True bypasses integrity gate even when verifier is configured
    v_ok.integrity_call_count = 0
    res_local_only = eng_ok.diagnose(img, crop_context="Tomato", local_only=True)
    assert v_ok.integrity_call_count == 0
    assert v_ok.call_count == 0
    assert res_local_only["verification_status"] == "local_resolved"
    assert res_local_only["integrity_checked"] is False
    assert res_local_only["rejection_reason"] is None

    # 3. Confident scan Crop Mismatch Rejection
    v_mismatch = MockVisionVerifier(mode="correction", correction_crop="Eggplant", confidence=0.94)
    eng_mismatch = _make_engine(verifier=v_mismatch)
    _mock_cosines_for(eng_mismatch, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40)

    res_mismatch = eng_mismatch.diagnose(img, crop_context="Tomato")
    assert v_mismatch.integrity_call_count == 1
    assert res_mismatch["is_ood"] is True
    assert res_mismatch["crop_mismatch"] is True
    assert res_mismatch["crop"] == "Tomato"
    assert res_mismatch["detected_crop"] == "Eggplant"
    assert res_mismatch["condition"] == "Crop Mismatch"
    assert res_mismatch["verification_status"] == "crop_mismatch"
    assert res_mismatch["verifier_used"] is True
    assert res_mismatch["integrity_checked"] is True
    assert res_mismatch["rejection_reason"] is None
    assert res_mismatch["advisory_source"] == "none"

    # 4. Confident scan Non-Leaf OOD
    v_ood = MockVisionVerifier(mode="ood", confidence=0.97)
    eng_ood = _make_engine(verifier=v_ood)
    _mock_cosines_for(eng_ood, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40)

    res_ood = eng_ood.diagnose(img, crop_context="Tomato")
    assert res_ood["is_ood"] is True
    assert res_ood["crop_mismatch"] is False
    assert res_ood["crop"] == "Out of Distribution"
    assert res_ood["condition"] == "Unrecognized / Non-Leaf Image"
    assert res_ood["verification_status"] == "cloud_verified"
    assert res_ood["verifier_used"] is True
    assert res_ood["integrity_checked"] is True
    assert res_ood["rejection_reason"] is None

    # 5. All 5 canonical rejection reasons on confident track
    for code in CANONICAL_REJECTION_REASONS:
        v_rej = MockVisionVerifier(mode=code, confidence=0.98)
        eng_rej = _make_engine(verifier=v_rej)
        _mock_cosines_for(eng_rej, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40)

        res_rej = eng_rej.diagnose(img, crop_context="Tomato", generate_advisory=True)
        assert v_rej.integrity_call_count == 1
        assert v_rej.call_count == 0
        assert res_rej["is_ood"] is True
        assert res_rej["crop"] == "Out of Distribution"
        assert res_rej["condition"] == "Specimen Integrity Rejected"
        assert res_rej["verifier_used"] is True
        assert res_rej["verification_status"] == "integrity_rejected"
        assert res_rej["rejection_reason"] == code
        assert res_rej["integrity_checked"] is True
        assert res_rej["advisory_source"] == "none"
        assert res_rej["standard_advisory"] is None
        assert res_rej["specimen_advisory"] is None

    # 6. Confident scan timeout / error -> fail open to local_timeout_fallback, integrity_checked=False
    for err_mode, should_raise in (("timeout", False), ("error", True)):
        v_fail = MockVisionVerifier(mode=err_mode, raise_exceptions=should_raise)
        eng_fail = _make_engine(verifier=v_fail)
        _mock_cosines_for(eng_fail, peak_cid=14, peak_val=0.85, second_cid=15, second_val=0.40)

        res_fail = eng_fail.diagnose(img, crop_context="Tomato", generate_advisory=True)
        assert res_fail["is_ood"] is False
        assert res_fail["verifier_used"] is False
        assert res_fail["verification_status"] == "local_timeout_fallback"
        assert res_fail["integrity_checked"] is False
        assert res_fail["rejection_reason"] is None
        assert res_fail["advisory_source"] == "standard"
        assert res_fail["standard_advisory"] is not None


def test_engine_borderline_track_integrity_rejected_and_split_outage_policy():
    """
    Borderline scans:
    - All 5 rejection reasons reject via single assess() call (integrity_call_count=0, call_count=1)
    - Timeout/error fails closed when peak_cosine < 0.50 and fails open when peak_cosine >= 0.50
    """
    from verifier import CANONICAL_REJECTION_REASONS, MockVisionVerifier

    img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    for code in CANONICAL_REJECTION_REASONS:
        v_rej = MockVisionVerifier(mode=code, confidence=0.96)
        eng = _make_engine(verifier=v_rej)
        _mock_cosines_for(eng, peak_cid=14, peak_val=0.52, second_cid=15, second_val=0.48)

        res = eng.diagnose(img, crop_context="Tomato", generate_advisory=True)
        assert v_rej.call_count == 1
        assert v_rej.integrity_call_count == 0
        assert res["is_ood"] is True
        assert res["crop"] == "Out of Distribution"
        assert res["condition"] == "Specimen Integrity Rejected"
        assert res["verifier_used"] is True
        assert res["verification_status"] == "integrity_rejected"
        assert res["rejection_reason"] == code
        assert res["integrity_checked"] is True
        assert res["advisory_source"] == "none"
        assert res["standard_advisory"] is None

    # Split outage policy: peak_cosine < 0.50 fails closed; >= 0.50 fails open
    v_to = MockVisionVerifier(mode="timeout", raise_exceptions=False)
    eng_split = _make_engine(verifier=v_to)

    _mock_cosines_for(eng_split, peak_cid=14, peak_val=0.35, second_cid=15, second_val=0.30)
    res_closed = eng_split.diagnose(img, crop_context="Tomato")
    assert res_closed["is_ood"] is True
    assert res_closed["integrity_checked"] is False
    assert res_closed["advisory_source"] == "none"

    _mock_cosines_for(eng_split, peak_cid=14, peak_val=0.52, second_cid=15, second_val=0.48)
    res_open = eng_split.diagnose(img, crop_context="Tomato")
    assert res_open["is_ood"] is False
    assert res_open["verification_status"] == "local_timeout_fallback"
    assert res_open["integrity_checked"] is False
    assert res_open["advisory_source"] == "standard"


# ============================================================================
# Slice 5: FastAPI /api/predict DiagnosticResponse Contract
# ============================================================================

def test_server_predict_serializes_rejection_reason_and_integrity_checked():
    """
    FastAPI DiagnosticResponse exposes rejection_reason (Optional[str] = None)
    and integrity_checked (bool = False) across:
    1. Confident valid leaf pass (local_resolved, verifier_used=False, integrity_checked=True, rejection_reason=None)
    2. All 5 specimen integrity rejection reasons (integrity_rejected, is_ood=True, verifier_used=True, integrity_checked=True, advisory_source='none')
    3. Confident timeout fail-open (local_timeout_fallback, integrity_checked=False, rejection_reason=None)
    4. Hard OOD < 0.25 bypass (local_resolved, is_ood=True, integrity_checked=False, rejection_reason=None)
    """
    from server import DiagnosticResponse, create_app
    from verifier import CANONICAL_REJECTION_REASONS, MockVisionVerifier

    field_img = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg").read_bytes()

    # Schema defaults
    fields = DiagnosticResponse.model_fields
    assert "rejection_reason" in fields
    assert fields["rejection_reason"].default is None
    assert "integrity_checked" in fields
    assert fields["integrity_checked"].default is False

    # 1. Confident valid pass
    mock_ok = MockVisionVerifier(mode="agreement", confidence=0.95)
    app_ok = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_ok,
        cascade_threshold=0.45,
        device="cpu",
        api_key="",
    )
    res_ok = TestClient(app_ok).post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img, "image/jpeg")},
        data={"crop": "Tomato", "generate_advisory": "true"},
    )
    assert res_ok.status_code == 200
    d_ok = res_ok.json()
    assert d_ok["verification_status"] == "local_resolved"
    assert d_ok["verifier_used"] is False
    assert d_ok["integrity_checked"] is True
    assert d_ok["rejection_reason"] is None
    assert d_ok["advisory_source"] == "pending"
    assert mock_ok.integrity_call_count == 1
    assert mock_ok.call_count == 0

    # 2. All 5 rejection reasons over /api/predict
    for code in CANONICAL_REJECTION_REASONS:
        mock_rej = MockVisionVerifier(mode=code, confidence=0.97)
        app_rej = create_app(
            artifact_path="croplens_dinov3_vitb16_512.pt",
            advisories_path="advisories.json",
            verifier=mock_rej,
            cascade_threshold=0.45,
            device="cpu",
            api_key="",
        )
        res_rej = TestClient(app_rej).post(
            "/api/predict",
            files={"file": ("leaf.jpg", field_img, "image/jpeg")},
            data={"crop": "Tomato", "generate_advisory": "true"},
        )
        assert res_rej.status_code == 200
        d_rej = res_rej.json()
        assert d_rej["is_ood"] is True
        assert d_rej["crop"] == "Out of Distribution"
        assert d_rej["condition"] == "Specimen Integrity Rejected"
        assert d_rej["verifier_used"] is True
        assert d_rej["verification_status"] == "integrity_rejected"
        assert d_rej["rejection_reason"] == code
        assert d_rej["integrity_checked"] is True
        assert d_rej["advisory_source"] == "none"
        assert d_rej["standard_advisory"] is None
        assert d_rej["specimen_advisory"] is None

    # 3. Confident timeout fail-open
    mock_to = MockVisionVerifier(mode="timeout")
    app_to = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_to,
        cascade_threshold=0.45,
        device="cpu",
        api_key="",
    )
    res_to = TestClient(app_to).post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img, "image/jpeg")},
        data={"crop": "Tomato"},
    )
    assert res_to.status_code == 200
    d_to = res_to.json()
    assert d_to["is_ood"] is False
    assert d_to["verifier_used"] is False
    assert d_to["verification_status"] == "local_timeout_fallback"
    assert d_to["integrity_checked"] is False
    assert d_to["rejection_reason"] is None

    # 4. Hard OOD < 0.25 bypass
    dark_img = Image.new("RGB", (512, 512), color=(0, 0, 0))
    buf = io.BytesIO()
    dark_img.save(buf, format="JPEG", quality=85)
    mock_dark = MockVisionVerifier(mode="composite_or_collage")
    app_dark = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.999,
        hard_ood_threshold=0.999,
        verifier=mock_dark,
        device="cpu",
        api_key="",
    )
    res_dark = TestClient(app_dark).post(
        "/api/predict",
        files={"file": ("dark.jpg", buf.getvalue(), "image/jpeg")},
    )
    assert res_dark.status_code == 200
    d_dark = res_dark.json()
    assert d_dark["is_ood"] is True
    assert d_dark["verifier_used"] is False
    assert d_dark["integrity_checked"] is False
    assert d_dark["rejection_reason"] is None
    assert mock_dark.integrity_call_count == 0
