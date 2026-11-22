"""
test_crop_mismatch_rejection.py - Taxonomic Crop Mismatch Rejection Test Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0027, Ticket 05
"""

import io
from pathlib import Path
from PIL import Image
import pytest
import torch
from fastapi.testclient import TestClient

from diagnostic_engine import FoliarDiagnosticEngine
from verifier import MockVisionVerifier, CloudVerificationResult
from server import create_app, DiagnosticResponse


TOMATO_IMAGE_PATH = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg")
EGGPLANT_IMAGE_PATH = Path("tests/fixtures/internet_images/eggplant Phytophthora Blight.jpeg")


@pytest.fixture
def tomato_image_bytes():
    assert TOMATO_IMAGE_PATH.exists(), f"Fixture image not found: {TOMATO_IMAGE_PATH}"
    return TOMATO_IMAGE_PATH.read_bytes()


@pytest.fixture
def eggplant_image_bytes():
    assert EGGPLANT_IMAGE_PATH.exists(), f"Fixture image not found: {EGGPLANT_IMAGE_PATH}"
    return EGGPLANT_IMAGE_PATH.read_bytes()


@pytest.fixture
def engine():
    return FoliarDiagnosticEngine(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        device="cpu",
    )


# ============================================================================
# Checkbox 1: Verifier returns verified_crop != target_crop -> Crop Mismatch Rejection
# ============================================================================

def test_crop_mismatch_with_verifier_rejection(tomato_image_bytes, engine):
    """
    Checkbox 1: crop_context = 'Eggplant', but image is Tomato.
    Verifier returns verified_crop = 'Tomato' (is_ood = False) ->
    is_ood = True, crop_mismatch = True, crop = 'Eggplant', detected_crop = 'Tomato',
    condition = 'Crop Mismatch', verification_status = 'crop_mismatch',
    verifier_used = True, advisory = None, specimen_advisory = None.
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.94,
        differential_rationale="Morphological inspection identifies Solanum lycopersicum (Tomato) pinnate leaf structure.",
    )

    res = engine.diagnose(
        tomato_image_bytes,
        crop_context="Eggplant",
        verifier=mock_verifier,
    )

    assert res["is_ood"] is True
    assert res["crop_mismatch"] is True
    assert res["crop"] == "Eggplant"
    assert res["detected_crop"] == "Tomato"
    assert res["condition"] == "Crop Mismatch"
    assert res["vernacular_name"] == "Hindi Tugma ang Tanim"
    assert res["verification_status"] == "crop_mismatch"
    assert res["verifier_used"] is True
    assert res["standard_advisory"] is None
    assert res["specimen_advisory"] is None
    assert res["advisory_source"] == "none"
    assert res["top_diagnoses"] == []
    assert "diagnostic_rationale" in res and res["diagnostic_rationale"] is not None
    assert len(res["diagnostic_rationale"]) > 0


# ============================================================================
# Checkbox 2: Verifier confirms verified_crop == target_crop -> Normal diagnosis
# ============================================================================

def test_crop_match_confirmed_by_verifier(tomato_image_bytes, engine):
    """
    Checkbox 2: crop_context = 'Tomato', verifier confirms Tomato (is_ood = False) ->
    normal Tomato diagnosis with crop_mismatch = False, is_ood = False.
    """
    mock_verifier = MockVisionVerifier(
        mode="agreement",
        confidence=0.95,
        differential_rationale="Confirmed Solanum lycopersicum foliage.",
    )

    res = engine.diagnose(
        tomato_image_bytes,
        crop_context="Tomato",
        verifier=mock_verifier,
    )

    assert res["is_ood"] is False
    assert res["crop_mismatch"] is False
    assert res["detected_crop"] is None
    assert res["crop"] == "Tomato"
    assert res["condition"] != "Crop Mismatch"
    assert res["verification_status"] in ("cloud_verified", "local_resolved")


# ============================================================================
# Checkbox 3: No verifier / fail-open resolves via Hierarchical Crop Gating
# ============================================================================

def test_no_verifier_local_conflict_fails_open_to_hierarchical_crop_gating(
    tomato_image_bytes, eggplant_image_bytes, engine
):
    """
    Checkbox 3a: When verifier=None or when a verifier fails open (e.g. 429 rate limit),
    local cross-crop probability conflict must NOT emit a false unilateral Crop Mismatch.
    Instead, the engine respects the user's Step 1 crop selection via Hierarchical Crop Gating
    (is_ood=False, crop_mismatch=False, crop='Eggplant').
    """
    for img_bytes in (eggplant_image_bytes, tomato_image_bytes):
        res_none = engine.diagnose(
            img_bytes,
            crop_context="Eggplant",
            verifier=None,
        )
        assert res_none["is_ood"] is False
        assert res_none["crop_mismatch"] is False
        assert res_none["detected_crop"] is None
        assert res_none["crop"] == "Eggplant"
        assert res_none["condition"] != "Crop Mismatch"
        assert res_none["verification_status"] == "local_resolved"

        rate_limit_verifier = MockVisionVerifier(mode="rate_limit", raise_exceptions=False)
        res_fail_open = engine.diagnose(
            img_bytes,
            crop_context="Eggplant",
            verifier=rate_limit_verifier,
        )
        assert res_fail_open["is_ood"] is False
        assert res_fail_open["crop_mismatch"] is False
        assert res_fail_open["detected_crop"] is None
        assert res_fail_open["crop"] == "Eggplant"
        assert res_fail_open["condition"] != "Crop Mismatch"
        assert res_fail_open["verification_status"] == "local_timeout_fallback"


def test_local_crop_conflict_escalates_with_in_crop_candidate_priors(eggplant_image_bytes, engine):
    """
    Checkbox 3c: When an out-of-sample Eggplant leaf triggers local_crop_conflict
    under crop_context='Eggplant', the engine escalates to the Cloud Diagnostic Verifier
    with strictly in-crop Eggplant candidate priors (never unmasked Tomato priors).
    """
    mock_verifier = MockVisionVerifier(
        mode="agreement",
        confidence=0.92,
        differential_rationale="Simple broad-ovate Eggplant blade with foliar blight lesions.",
    )
    res = engine.diagnose(
        eggplant_image_bytes,
        crop_context="Eggplant",
        verifier=mock_verifier,
    )

    assert mock_verifier.call_count == 1
    assert mock_verifier.last_crop_context == "Eggplant"
    assert mock_verifier.last_candidates
    for cand in mock_verifier.last_candidates:
        assert cand["crop"] == "Eggplant"
    assert res["crop"] == "Eggplant"
    assert res["crop_mismatch"] is False
    assert res["is_ood"] is False
    assert res["verifier_used"] is True
    assert res["verification_status"] == "cloud_verified"


def test_no_verifier_mild_conflict_in_crop_diagnosis():
    """
    Checkbox 3b: No verifier configured and mild conflict
    (local conflict triggered for escalation, but severe conflict threshold
     mass >= 0.65 and lead >= 0.35 is not met) ->
    diagnoses within the target crop taxonomy with crop_mismatch = False, is_ood = False.
    """
    class DeterministicMildConflictEngine(FoliarDiagnosticEngine):
        def _prepare_views(self, img):
            return [torch.zeros((3, 512, 512)) for _ in range(3)]

        def __init__(self):
            super().__init__(
                artifact_path="croplens_dinov3_vitb16_512.pt",
                advisories_path="advisories.json",
                device="cpu",
            )
            class MockModel(torch.nn.Module):
                def forward(self, x):
                    # Peak cosine >= 0.50 so it's in-distribution
                    c = torch.full((x.shape[0], 24), 0.2)
                    # Tomato top class: cosine 0.55 -> mass ~ 0.55
                    c[:, 0] = 0.55
                    # Eggplant top class: cosine 0.52 -> mass ~ 0.35 (lead ~ 0.20, but other crop mass < 0.65)
                    c[:, 10] = 0.52
                    return c

            self.model = MockModel()
            self.model.eval()

    mild_engine = DeterministicMildConflictEngine()
    img = Image.new("RGB", (512, 512), color=(50, 150, 50))
    res = mild_engine.diagnose(img, crop_context="Eggplant", verifier=None)

    assert res["is_ood"] is False
    assert res["crop_mismatch"] is False
    assert res["detected_crop"] is None
    assert res["crop"] == "Eggplant"
    assert res["condition"] != "Crop Mismatch"
    assert res["verification_status"] == "local_resolved"


# ============================================================================
# Checkbox 4: Backward compatibility - omitted or 'auto' crop_context
# ============================================================================

def test_omitted_or_auto_crop_context_unmasked_24_class(tomato_image_bytes, engine):
    """
    Checkbox 4: Omitted or 'auto' crop_context still returns unmasked 24-class inference
    with crop_mismatch = False and detected_crop = None.
    """
    # 1. Omitted (None)
    res_none = engine.diagnose(tomato_image_bytes, crop_context=None, verifier=None)
    assert res_none["crop_mismatch"] is False
    assert res_none["detected_crop"] is None
    assert res_none["crop"] == "Tomato"
    assert res_none["is_ood"] is False

    # 2. 'auto'
    res_auto = engine.diagnose(tomato_image_bytes, crop_context="auto", verifier=None)
    assert res_auto["crop_mismatch"] is False
    assert res_auto["detected_crop"] is None
    assert res_auto["crop"] == "Tomato"
    assert res_auto["is_ood"] is False


def test_tagalog_crop_alias_normalization(tomato_image_bytes, eggplant_image_bytes, engine):
    """
    Tagalog aliases (kamatis -> Tomato, talong -> Eggplant, okra -> Okra) continue to normalize.
    """
    assert engine.normalize_crop_name("kamatis") == "Tomato"
    assert engine.normalize_crop_name("talong") == "Eggplant"
    assert engine.normalize_crop_name("okra") == "Okra"
    assert engine.normalize_crop_name("awtomatiko") is None


# ============================================================================
# Checkbox 5: Server contract - DiagnosticResponse serializes crop_mismatch
# ============================================================================

def test_server_diagnostic_response_schema_and_serialization(tomato_image_bytes):
    """
    Checkbox 5: DiagnosticResponse schema includes crop_mismatch and detected_crop,
    and FastAPI /api/predict endpoint serializes them correctly.
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.92,
        differential_rationale="Identified Solanum lycopersicum morphology instead of selected Eggplant.",
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
        api_key="",
    )
    client = TestClient(app)

    response = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_image_bytes, "image/jpeg")},
        data={"crop": "Eggplant"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "crop_mismatch" in data
    assert "detected_crop" in data
    assert data["crop_mismatch"] is True
    assert data["detected_crop"] == "Tomato"
    assert data["crop"] == "Eggplant"
    assert data["condition"] == "Crop Mismatch"
    assert data["vernacular_name"] == "Hindi Tugma ang Tanim"
    assert data["verification_status"] == "crop_mismatch"
    assert data["is_ood"] is True


def test_server_rejects_corrupted_or_unsupported_crop_context(tomato_image_bytes):
    """
    Corrupted crop values like '[object Object]' or unknown crops must be rejected
    with 422 rather than masking all 24 classes to -1e9 and emitting false crop mismatch.
    """
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=MockVisionVerifier(mode="agreement"),
        device="cpu",
        api_key="",
    )
    client = TestClient(app)

    for bad_crop in ("[object Object]", "potato"):
        response = client.post(
            "/api/predict",
            files={"file": ("leaf.jpg", tomato_image_bytes, "image/jpeg")},
            data={"crop": bad_crop},
        )
        assert response.status_code == 422, f"Expected 422 for bad crop {bad_crop!r}, got {response.status_code}"

    # Taglish & auto aliases normalize cleanly through shared strict normalizer
    res_kamatis = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_image_bytes, "image/jpeg")},
        data={"crop": "kamatis"},
    )
    assert res_kamatis.status_code == 200
    assert res_kamatis.json()["crop"] == "Tomato"

    res_auto = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_image_bytes, "image/jpeg")},
        data={"crop": "awtomatiko"},
    )
    assert res_auto.status_code == 200
    assert res_auto.json()["crop"] in ("Tomato", "Eggplant", "Okra")


def test_matching_crops_diagnose_without_false_mismatch(engine):
    """
    Matching leaf images for all 3 supported crops (Tomato, Eggplant, Okra)
    with lowercase crop context must diagnose cleanly with crop_mismatch=False.
    """
    samples = [
        ("tomato", "Tomato", Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg")),
        ("eggplant", "Eggplant", Path("web/public/classes/class-03.jpg")),
        ("okra", "Okra", Path("web/public/classes/class-11.jpg")),
    ]
    for crop_param, expected_crop, img_path in samples:
        assert img_path.exists(), f"Missing fixture {img_path}"
        res = engine.diagnose(img_path.read_bytes(), crop_context=crop_param, verifier=None)
        assert res["crop"] == expected_crop, f"Expected {expected_crop}, got {res}"
        assert res["crop_mismatch"] is False, f"Unexpected mismatch for {crop_param}: {res}"
        assert res["is_ood"] is False, f"Unexpected OOD for {crop_param}: {res}"
