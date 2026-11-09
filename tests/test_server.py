import io
from pathlib import Path
import pytest
from PIL import Image
from fastapi.testclient import TestClient

from server import create_app
from diagnostic_engine import FoliarDiagnosticEngine
from verifier import MockVisionVerifier, GeminiVisionVerifier


@pytest.fixture(scope="module")
def client():
    # Use real artifacts if available, otherwise initialized app
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        device="cpu",
    )
    return TestClient(app)


def test_health_check_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("ok", "standby")
    assert "model_ready" in data
    assert "classes_loaded" in data


def test_predict_valid_leaf_image(client):
    # Create test 768px leaf image matching client compression contract (ADR-0006)
    img = Image.new("RGB", (768, 576), color=(46, 139, 87))  # Sea green
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format="JPEG", quality=85)
    img_bytes = img_byte_arr.getvalue()

    response = client.post(
        "/api/predict",
        files={"file": ("leaf_test.jpg", img_bytes, "image/jpeg")},
    )

    assert response.status_code == 200
    data = response.json()
    assert "crop" in data
    assert "condition" in data
    assert "vernacular_name" in data
    assert "confidence" in data
    assert "is_ood" in data
    assert "remediation" in data
    assert "cultural" in data["remediation"]
    assert "organic" in data["remediation"]
    assert "chemical" in data["remediation"]
    # Ticket 10 extended fields
    assert "verifier_used" in data
    assert "verification_status" in data
    assert "diagnostic_rationale" in data
    # Ticket 01 standard advisory contracts
    if data["is_ood"]:
        assert data["advisory_source"] == "none"
        assert data["standard_advisory"] is None
    else:
        assert data["advisory_source"] == "standard"
        assert data["standard_advisory"] is not None
        assert "en" in data["standard_advisory"]
        assert "fil" in data["standard_advisory"]


def test_predict_ood_response_advisory_source():
    """OOD scans must return advisory_source 'none' and standard_advisory None (Ticket 01)."""
    # Create an app with an engine that has high OOD threshold to force OOD
    from server import create_app
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.999,
        device="cpu",
    )
    client = TestClient(app)

    img = Image.new("RGB", (768, 576), color=(0, 0, 0))
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format="JPEG", quality=85)

    response = client.post(
        "/api/predict",
        files={"file": ("dark_non_leaf.jpg", img_byte_arr.getvalue(), "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["is_ood"] is True
    assert data["advisory_source"] == "none"
    assert data["standard_advisory"] is None


def test_predict_empty_upload(client):
    response = client.post(
        "/api/predict",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert response.status_code == 400
    assert "Empty upload" in response.json()["detail"]


def test_predict_corrupted_image(client):
    corrupted_bytes = b"not a real jpeg binary data stream at all"
    response = client.post(
        "/api/predict",
        files={"file": ("corrupt.jpg", corrupted_bytes, "image/jpeg")},
    )
    assert response.status_code == 400
    assert "corrupted" in response.json()["detail"].lower()


def test_predict_unsupported_file_extension(client):
    response = client.post(
        "/api/predict",
        files={"file": ("malicious.exe", b"fake binary", "application/octet-stream")},
    )
    assert response.status_code == 415


def test_standby_mode_when_artifact_missing():
    app = create_app(artifact_path="nonexistent_artifact.pt", advisories_path="advisories.json")
    test_client = TestClient(app)

    # Health check reflects standby
    h_res = test_client.get("/api/health")
    assert h_res.status_code == 200
    assert h_res.json()["status"] == "standby"
    assert h_res.json()["model_ready"] is False

    # Predict returns 503
    img = Image.new("RGB", (100, 100), color=(0, 255, 0))
    b = io.BytesIO()
    img.save(b, format="JPEG")
    p_res = test_client.post("/api/predict", files={"file": ("leaf.jpg", b.getvalue(), "image/jpeg")})
    assert p_res.status_code == 503


def test_server_instant_bypass_high_confidence():
    """
    Test server bypasses cloud verifier when local confidence >= 0.75.
    Uses real model on field photo with ~0.84 confidence.
    """
    mock_verifier = MockVisionVerifier()
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )
    client = TestClient(app)

    field_img_path = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg")
    assert field_img_path.exists(), "Field image missing for test"
    img_bytes = field_img_path.read_bytes()

    response = client.post(
        "/api/predict",
        files={"file": ("field_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["confidence"] >= 0.75
    assert data["is_ood"] is False
    assert data["advisory_source"] == "standard"
    assert data["standard_advisory"] is not None
    assert "en" in data["standard_advisory"]
    assert "fil" in data["standard_advisory"]
    assert data["verifier_used"] is False
    assert data["verification_status"] == "local_resolved"
    assert data["diagnostic_rationale"] is None
    assert mock_verifier.call_count == 0


def test_server_escalation_agreement():
    """
    Test server escalates to verifier when local confidence < cascade_threshold,
    and returns cloud_verified payload on agreement.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.97)
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    field_img_path = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg")
    img_bytes = field_img_path.read_bytes()

    response = client.post(
        "/api/predict?crop=Tomato",
        files={"file": ("field_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verifier_used"] is True
    assert data["verification_status"] == "cloud_verified"
    assert data["confidence"] == 0.97
    assert data["crop"] == "Tomato"
    assert data["condition"] == "Bacterial Spot"
    assert data["diagnostic_rationale"] is not None
    assert mock_verifier.call_count == 1


def test_server_escalation_differential_correction():
    """
    Test server escalates to verifier and adopts differential correction and matching advisory.
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.94,
        differential_rationale="Pycnidia visible in lesion centers; revised to Septoria Leaf Spot.",
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    field_img_path = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg")
    img_bytes = field_img_path.read_bytes()

    response = client.post(
        "/api/predict",
        files={"file": ("field_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verifier_used"] is True
    assert data["verification_status"] == "cloud_verified"
    assert data["crop"] == "Tomato"
    assert data["condition"] == "Septoria Leaf Spot"
    assert data["confidence"] == 0.94
    assert "Septoria Leaf Spot" in data["diagnostic_rationale"]
    assert "pycnidia" in data["diagnostic_rationale"].lower()
    assert mock_verifier.call_count == 1


def test_server_timeout_error_fallback():
    """
    Test server falls back to local prediction with verification_status='local_timeout_fallback'
    when verifier times out.
    """
    mock_verifier = MockVisionVerifier(mode="timeout")
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    field_img_path = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg")
    img_bytes = field_img_path.read_bytes()

    response = client.post(
        "/api/predict",
        files={"file": ("field_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verifier_used"] is False
    assert data["verification_status"] == "local_timeout_fallback"
    assert data["crop"] == "Tomato"
    assert data["condition"] == "Bacterial Spot"
    assert mock_verifier.call_count == 1


def test_server_auto_instantiate_gemini_verifier(monkeypatch):
    """
    Test that create_app auto-instantiates GeminiVisionVerifier when GEMINI_API_KEY is present in env.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-dummy-api-key")
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        device="cpu",
    )
    assert app.state.verifier is not None
    assert isinstance(app.state.verifier, GeminiVisionVerifier)


def test_server_hierarchical_crop_gating_query_param(client):
    """
    Ticket 11: /api/predict?crop=... query parameter gates prediction strictly to specified crop.
    """
    tomato_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()

    # Query param: Tomato
    r_tomato = client.post(
        "/api/predict?crop=Tomato",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
    )
    assert r_tomato.status_code == 200
    d_tomato = r_tomato.json()
    assert d_tomato["crop"] == "Tomato"
    assert d_tomato["crop"] not in ("Eggplant", "Okra")

    # Query param: Eggplant
    r_eggplant = client.post(
        "/api/predict?crop=Eggplant",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
    )
    assert r_eggplant.status_code == 200
    d_eggplant = r_eggplant.json()
    assert d_eggplant["crop"] == "Eggplant"
    assert d_eggplant["crop"] not in ("Tomato", "Okra")

    # Query param: Okra
    r_okra = client.post(
        "/api/predict?crop=Okra",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
    )
    assert r_okra.status_code == 200
    d_okra = r_okra.json()
    assert d_okra["crop"] == "Okra"
    assert d_okra["crop"] not in ("Tomato", "Eggplant")


def test_server_hierarchical_crop_gating_multipart_form(client):
    """
    Ticket 11: /api/predict accepts crop parameter from multipart form-data (e.g. 'tomato', 'eggplant', 'okra', 'auto').
    """
    tomato_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()

    # Form field: lowercase tomato
    r_tomato = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
        data={"crop": "tomato"},
    )
    assert r_tomato.status_code == 200
    assert r_tomato.json()["crop"] == "Tomato"

    # Form field: lowercase eggplant
    r_eggplant = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
        data={"crop": "eggplant"},
    )
    assert r_eggplant.status_code == 200
    assert r_eggplant.json()["crop"] == "Eggplant"

    # Form field: lowercase okra
    r_okra = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
        data={"crop": "okra"},
    )
    assert r_okra.status_code == 200
    assert r_okra.json()["crop"] == "Okra"

    # Form field: auto
    r_auto = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", tomato_img_bytes, "image/jpeg")},
        data={"crop": "auto"},
    )
    assert r_auto.status_code == 200
    assert r_auto.json()["crop"] in ("Eggplant", "Okra", "Tomato")
