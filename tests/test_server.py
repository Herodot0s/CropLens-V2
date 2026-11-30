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
    Test server runs compact integrity gate while bypassing full differential assessment
    when local confidence >= cascade_threshold (ADR-0019, amended by ADR-0036).
    Under calibrated logit_scale=20.0, uses cascade_threshold=0.45 on field photo (~0.56 conf).
    """
    mock_verifier = MockVisionVerifier()
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.45,
        device="cpu",
    )
    client = TestClient(app)

    field_img_path = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg")
    assert field_img_path.exists(), "Field image missing for test"
    img_bytes = field_img_path.read_bytes()

    response = client.post(
        "/api/predict",
        files={"file": ("field_leaf.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["confidence"] >= 0.45
    assert data["is_ood"] is False
    assert data["advisory_source"] == "standard"
    assert data["standard_advisory"] is not None
    assert "en" in data["standard_advisory"]
    assert "fil" in data["standard_advisory"]
    assert data["verifier_used"] is False
    assert data["verification_status"] == "local_resolved"
    assert data["integrity_checked"] is True
    assert data["rejection_reason"] is None
    assert data["diagnostic_rationale"] is None
    assert mock_verifier.integrity_call_count == 1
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
        cascade_threshold=1.0,  # Force escalation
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
    assert data["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"]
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
        cascade_threshold=1.0,  # Force escalation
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
    assert data["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"]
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


# ============================================================================
# Ticket 04: Seam 1 FastAPI /api/predict Specimen Advisory Tests
# ============================================================================

def test_server_thresholds_env_configuration(monkeypatch):
    """
    Ticket 04: create_app reads CASCADE_CONFIDENCE_THRESHOLD / CASCADE_THRESHOLD
    and CASCADE_MARGIN_THRESHOLD from environment.
    """
    monkeypatch.setenv("CASCADE_CONFIDENCE_THRESHOLD", "0.88")
    monkeypatch.setenv("CASCADE_MARGIN_THRESHOLD", "0.22")
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        device="cpu",
    )
    assert app.state.engine.cascade_threshold == 0.88
    assert app.state.engine.margin_threshold == 0.22


def test_server_confidence_and_margin_gates_independent_escalation():
    """
    Ticket 04: Confidence gate and margin gate independently escalate;
    neither fires when both gates are satisfied.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg").read_bytes()

    # 1. Both satisfied: under calibrated scale 20.0, confidence ~0.56 >= 0.45, margin ~0.50 >= 0.15 -> bypasses verifier
    mock_1 = MockVisionVerifier()
    app_1 = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_1,
        cascade_threshold=0.45,
        margin_threshold=0.15,
        device="cpu",
    )
    c1 = TestClient(app_1)
    r1 = c1.post("/api/predict", files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")})
    assert r1.status_code == 200
    assert mock_1.call_count == 0
    assert r1.json()["verifier_used"] is False

    # 2. Confidence gate fires: confidence < 1.0 (margin ~0.997 >= 0.15) -> escalates
    mock_2 = MockVisionVerifier(mode="agreement", confidence=0.95)
    app_2 = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_2,
        cascade_threshold=1.0,
        margin_threshold=0.15,
        device="cpu",
    )
    c2 = TestClient(app_2)
    r2 = c2.post("/api/predict", files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")})
    assert r2.status_code == 200
    assert mock_2.call_count == 1
    assert r2.json()["verifier_used"] is True

    # 3. Margin gate fires: confidence >= 0.45, but margin < 1.0 -> escalates
    mock_3 = MockVisionVerifier(mode="agreement", confidence=0.95)
    app_3 = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_3,
        cascade_threshold=0.45,
        margin_threshold=1.0,
        device="cpu",
    )
    c3 = TestClient(app_3)
    r3 = c3.post("/api/predict", files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")})
    assert r3.status_code == 200
    assert mock_3.call_count == 1
    assert r3.json()["verifier_used"] is True


def test_server_confident_with_generate_advisory_true():
    """
    Ticket 04: Confident scan + generate_advisory=True:
    verifier is NOT called, diagnosis unchanged, advisory_source is 'pending',
    standard_advisory is present, specimen_advisory is None.
    Tests both query param and multipart form-data.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier()
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.45,
        margin_threshold=0.15,
        device="cpu",
    )
    client = TestClient(app)

    # 1. Via query param: ?generate_advisory=true
    r_query = client.post(
        "/api/predict?generate_advisory=true",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
    )
    assert r_query.status_code == 200
    d_query = r_query.json()
    assert mock_verifier.call_count == 0
    assert d_query["verifier_used"] is False
    assert d_query["advisory_source"] == "pending"
    assert d_query["standard_advisory"] is not None
    assert d_query["specimen_advisory"] is None
    assert d_query["verifier_dissent"] is None
    assert d_query["validator_removed_count"] == 0

    # 2. Via form field: data={"generate_advisory": "true"}
    r_form = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"generate_advisory": "true"},
    )
    assert r_form.status_code == 200
    d_form = r_form.json()
    assert mock_verifier.call_count == 0
    assert d_form["advisory_source"] == "pending"
    assert d_form["standard_advisory"] is not None
    assert d_form["specimen_advisory"] is None


def test_server_confident_with_generate_advisory_false():
    """
    Ticket 04: Confident scan + generate_advisory=False (default/guest):
    verifier not called, advisory_source is 'standard', specimen_advisory is None.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier()
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.45,
        margin_threshold=0.15,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"generate_advisory": "false"},
    )
    assert response.status_code == 200
    data = response.json()
    assert mock_verifier.call_count == 0
    assert data["advisory_source"] == "standard"
    assert data["standard_advisory"] is not None
    assert data["specimen_advisory"] is None


def test_server_borderline_with_generate_advisory_true_correction():
    """
    ADR-0035 / Ticket 03: Borderline + generate_advisory=True:
    Unified override-allowed call runs tool-free (generate_advisory=False);
    verifier correction replaces diagnosis, advisory_source is 'pending',
    specimen_advisory is None, and standard_advisory is present.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.94,
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"generate_advisory": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert mock_verifier.call_count == 1
    assert mock_verifier.last_allow_override is True
    assert mock_verifier.last_generate_advisory is False
    assert data["verifier_used"] is True
    assert data["verification_status"] == "cloud_verified"
    assert data["crop"] == "Tomato"
    assert data["condition"] == "Septoria Leaf Spot"
    assert data["advisory_source"] == "pending"
    assert data["specimen_advisory"] is None
    assert data["validator_removed_count"] == 0
    assert data["standard_advisory"] is not None
    assert data["standard_advisory"]["condition"] == "Septoria Leaf Spot"
    assert len(data["top_diagnoses"]) > 0


def test_advisory_file_search_rag_serializes_remediation_references_and_retrieved_citations():
    """
    ADR-0035 / Ticket 03: /api/advisory serializes specimen_advisory containing
    per-directive remediation_references and retrieved_citations.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(
        mode="file_search_rag",
        confidence=0.93,
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={
            "crop": "Tomato",
            "condition": "Bacterial Spot",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["advisory_source"] == "specimen"
    spec = data["specimen_advisory"]
    assert spec is not None
    assert "remediation_references" in spec
    assert spec["remediation_references"]["cultural"][0] == ["da-bpi-tomato-2024"]
    assert "retrieved_citations" in spec
    assert len(spec["retrieved_citations"]) == 1
    assert spec["retrieved_citations"][0]["ref_id"] == "da-bpi-tomato-2024"
    assert spec["retrieved_citations"][0]["page_number"] == 4


def test_server_borderline_pinned_crop_enforced_against_disagreement():
    """
    Ticket 04: Hierarchical Crop Gating:
    Pinned crop='Tomato' is enforced even if verifier suggests 'Eggplant'.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Eggplant",
        correction_condition="Phomopsis Blight",
        confidence=0.95,
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"crop": "Tomato", "generate_advisory": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["crop"] == "Tomato"
    assert data["crop"] != "Eggplant"


def test_server_borderline_guest_generate_advisory_false():
    """
    Ticket 04: Borderline scan + generate_advisory=False (guest):
    verifier is still used for diagnosis, but specimen_advisory is None,
    advisory_source is 'standard'.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.93)
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        cascade_threshold=0.999,  # Force escalation
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/predict",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"generate_advisory": "false"},
    )
    assert response.status_code == 200
    data = response.json()
    assert mock_verifier.call_count == 1
    assert data["verifier_used"] is True
    assert data["advisory_source"] == "standard"
    assert data["specimen_advisory"] is None
    assert data["standard_advisory"] is not None


def test_server_borderline_verifier_failure_fallback():
    """
    Ticket 04: Timeout, error, or schema-invalid verifier response falls back
    to local diagnosis with advisory_source 'standard' and specimen_advisory None.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()

    for mode in ("timeout", "error", "schema_invalid"):
        mock_verifier = MockVisionVerifier(mode=mode)
        app = create_app(
            artifact_path="croplens_dinov3_vitb16_512.pt",
            advisories_path="advisories.json",
            verifier=mock_verifier,
            cascade_threshold=0.999,  # Force escalation
            device="cpu",
        )
        client = TestClient(app)

        response = client.post(
            "/api/predict",
            files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
            data={"generate_advisory": "true"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["verifier_used"] is False
        assert data["advisory_source"] == "standard"
        assert data["specimen_advisory"] is None
        assert data["standard_advisory"] is not None


def test_server_ood_with_generate_advisory():
    """
    Ticket 04: OOD scan with generate_advisory=True:
    advisory_source is 'none', standard_advisory is None, specimen_advisory is None,
    verifier is never invoked.
    """
    mock_verifier = MockVisionVerifier()
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        ood_threshold=0.999,  # Force OOD
        hard_ood_threshold=0.999,
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    dark_img = Image.new("RGB", (768, 576), color=(0, 0, 0))
    buf = io.BytesIO()
    dark_img.save(buf, format="JPEG", quality=85)

    response = client.post(
        "/api/predict",
        files={"file": ("dark.jpg", buf.getvalue(), "image/jpeg")},
        data={"generate_advisory": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["is_ood"] is True
    assert mock_verifier.call_count == 0
    assert data["advisory_source"] == "none"
    assert data["standard_advisory"] is None
    assert data["specimen_advisory"] is None
    assert data["verifier_dissent"] is None
    assert data["validator_removed_count"] == 0


# ============================================================================
# Ticket 05: Seam 1 FastAPI /api/advisory Specimen Advisory Tests
# ============================================================================

def test_advisory_happy_path_specimen():
    """
    Ticket 05: Happy path specimen advisory generation for confident scan.
    Returns advisory_source='specimen', echoes crop/condition, populates specimen_advisory
    and standard_advisory, asserts verifier invoked with allow_override=False.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.96)
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={
            "crop": "Tomato",
            "condition": "Bacterial Spot",
            "candidates": '[{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.95}]',
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["crop"] == "Tomato"
    assert data["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"]
    assert data["advisory_source"] == "specimen"
    assert data["specimen_advisory"] is not None
    assert "foliar_severity_pct" in data["specimen_advisory"]
    assert "en" in data["specimen_advisory"]
    assert "fil" in data["specimen_advisory"]
    assert data["standard_advisory"] is not None
    assert data["standard_advisory"]["crop"] == "Tomato"
    assert data["verifier_dissent"] is None
    assert data["validator_removed_count"] == 0

    # Assert verifier call contract
    assert mock_verifier.call_count == 1
    assert mock_verifier.last_allow_override is False
    assert mock_verifier.last_generate_advisory is True


def test_advisory_dissent_preserves_confirmed_diagnosis():
    """
    Ticket 05: Verifier dissent does NOT alter confirmed crop/condition.
    crop and condition echo inputs, advisory_source is 'specimen',
    verifier_dissent is returned with suggested crop/condition/rationale.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(
        mode="dissent",
        correction_crop="Tomato",
        correction_condition="Early Blight",
        confidence=0.92,
        differential_rationale="Concentric rings observed; suggests Early Blight.",
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={
            "crop": "Tomato",
            "condition": "Bacterial Spot",
            "candidates": '[{"crop": "Tomato", "condition": "Bacterial Spot", "confidence": 0.90}, {"crop": "Tomato", "condition": "Early Blight", "confidence": 0.08}]',
        },
    )
    assert response.status_code == 200
    data = response.json()
    # Diagnosis NEVER altered: echoes input
    assert data["crop"] == "Tomato"
    assert data["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"]
    assert data["advisory_source"] == "specimen"
    assert data["specimen_advisory"] is not None

    # Verifier dissent is captured
    assert data["verifier_dissent"] is not None
    assert data["verifier_dissent"]["suggested_condition"] == "Early Blight"
    assert data["verifier_dissent"]["confidence"] == 0.92
    assert "Early Blight" in data["verifier_dissent"]["rationale"]

    # Verifier invoked with allow_override=False
    assert mock_verifier.call_count == 1
    assert mock_verifier.last_allow_override is False


def test_advisory_non_allowlisted_chemical_and_dose():
    """
    Ticket 05: Generated advisory with non-allowlisted chemical and dose expressions
    is sanitized by advisory_validator, reporting validator_removed_count > 0.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(
        mode="non_allowlisted_chemical_and_dose",
        confidence=0.95,
    )
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={
            "crop": "Tomato",
            "condition": "Bacterial Spot",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["crop"] == "Tomato"
    assert data["condition"] in ["Bacterial Spot", "Septoria Leaf Spot"]
    assert data["advisory_source"] == "specimen"
    assert data["specimen_advisory"] is not None
    assert data["validator_removed_count"] > 0
    # Chemical tier sanitized
    chem_en = " ".join(data["specimen_advisory"]["en"]["remediation"]["chemical"]).lower()
    assert "paraquat" not in chem_en
    assert "chlorpyrifos" not in chem_en


def test_advisory_failure_modes_fallback_to_standard(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    """
    Ticket 05: Failure modes (no verifier configured, timeout, error, schema_invalid)
    cleanly fall back to advisory_source='standard', specimen_advisory=None,
    standard_advisory populated, with HTTP 200.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()

    # 1. No verifier configured
    app_no_verifier = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=None,
        device="cpu",
    )
    c_none = TestClient(app_no_verifier)
    r_none = c_none.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"crop": "Tomato", "condition": "Bacterial Spot"},
    )
    assert r_none.status_code == 200
    d_none = r_none.json()
    assert d_none["advisory_source"] == "standard"
    assert d_none["specimen_advisory"] is None
    assert d_none["standard_advisory"] is not None
    assert d_none["standard_advisory"]["crop"] == "Tomato"
    assert d_none["verifier_dissent"] is None
    assert d_none["validator_removed_count"] == 0

    # 2. Timeout, error, schema_invalid modes
    for mode in ("timeout", "error", "schema_invalid"):
        mock_v = MockVisionVerifier(mode=mode)
        app_fail = create_app(
            artifact_path="croplens_dinov3_vitb16_512.pt",
            advisories_path="advisories.json",
            verifier=mock_v,
            device="cpu",
        )
        c_fail = TestClient(app_fail)
        r_fail = c_fail.post(
            "/api/advisory",
            files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
            data={"crop": "Tomato", "condition": "Bacterial Spot"},
        )
        assert r_fail.status_code == 200
        d_fail = r_fail.json()
        assert d_fail["crop"] == "Tomato"
        assert d_fail["condition"] == "Bacterial Spot"
        assert d_fail["advisory_source"] == "standard"
        assert d_fail["specimen_advisory"] is None
        assert d_fail["standard_advisory"] is not None
        assert d_fail["verifier_dissent"] is None
        assert d_fail["validator_removed_count"] == 0
        assert mock_v.call_count == 1
        assert mock_v.last_allow_override is False


def test_advisory_unknown_condition_returns_standard_without_500():
    """
    Ticket 05: Unknown crop/condition safely returns HTTP 200 with standard fallback advisory,
    never crashing with HTTP 500.
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()
    mock_verifier = MockVisionVerifier(mode="agreement")
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        verifier=mock_verifier,
        device="cpu",
    )
    client = TestClient(app)

    response = client.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={
            "crop": "Tomato",
            "condition": "FictionalUnknownPathology",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["crop"] == "Tomato"
    assert data["condition"] == "FictionalUnknownPathology"
    assert data["advisory_source"] in ("specimen", "standard")
    assert data["standard_advisory"] is not None
    assert "en" in data["standard_advisory"]
    assert "fil" in data["standard_advisory"]


def test_advisory_input_validation_and_standby():
    """
    Ticket 05: Validates error handling:
    - 503 when model artifact is missing (standby)
    - 415 on unsupported file format (.exe)
    - 400 on empty upload
    - 400 on corrupted image
    - 422 when required crop or condition is missing
    """
    field_img_bytes = Path("tests/fixtures/internet_images/Tomato-bacterial-internet.jpg").read_bytes()

    # 1. Standby mode -> 503
    app_standby = create_app(artifact_path="nonexistent_artifact.pt", advisories_path="advisories.json")
    c_standby = TestClient(app_standby)
    r_503 = c_standby.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"crop": "Tomato", "condition": "Bacterial Spot"},
    )
    assert r_503.status_code == 503

    app_normal = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        device="cpu",
    )
    c_normal = TestClient(app_normal)

    # 2. Unsupported extension -> 415
    r_415 = c_normal.post(
        "/api/advisory",
        files={"file": ("leaf.exe", b"binary", "application/octet-stream")},
        data={"crop": "Tomato", "condition": "Bacterial Spot"},
    )
    assert r_415.status_code == 415

    # 3. Empty upload -> 400
    r_empty = c_normal.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", b"", "image/jpeg")},
        data={"crop": "Tomato", "condition": "Bacterial Spot"},
    )
    assert r_empty.status_code == 400
    assert "Empty upload" in r_empty.json()["detail"]

    # 4. Corrupted image -> 400
    r_corrupt = c_normal.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", b"corrupted bytes", "image/jpeg")},
        data={"crop": "Tomato", "condition": "Bacterial Spot"},
    )
    assert r_corrupt.status_code == 400
    assert "corrupted" in r_corrupt.json()["detail"].lower()

    # 5. Missing required field (e.g. condition missing) -> 422
    r_missing = c_normal.post(
        "/api/advisory",
        files={"file": ("leaf.jpg", field_img_bytes, "image/jpeg")},
        data={"crop": "Tomato"},
    )
    assert r_missing.status_code == 422


def test_server_auto_selects_cuda_when_available(monkeypatch):
    """
    Verify server create_app() defaults to CUDA GPU inference when available
    and respects explicit CROPLENS_DEVICE overrides.
    """
    import torch
    from diagnostic_engine import resolve_inference_device

    monkeypatch.delenv("CROPLENS_DEVICE", raising=False)
    expected = "cuda" if torch.cuda.is_available() else "cpu"
    assert resolve_inference_device(None) == expected
    assert resolve_inference_device("auto") == expected

    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
    )
    health = TestClient(app).get("/api/health").json()
    assert health["device"] == expected
    assert health["model_ready"] is True

    monkeypatch.setenv("CROPLENS_DEVICE", "cpu")
    assert resolve_inference_device(None) == "cpu"


def test_api_key_protection_and_public_health_basename(monkeypatch, tmp_path):
    """
    When FASTAPI_API_KEY is set, /api/predict, /api/advisory, and /api/metrics require
    X-CropLens-Api-Key, while /api/health stays unauthenticated and returns basename artifact_path.
    """
    monkeypatch.setenv("FASTAPI_API_KEY", "super-secret-key")
    nested_artifact = Path("checkpoints") / "nested" / "croplens_dinov3_vitb16_512.pt"
    metrics_file = tmp_path / "metrics.json"
    metrics_file.write_text(
        '{"total_samples": 4533, "top1_accuracy": 0.99, "macro_f1": 0.98}',
        encoding="utf-8",
    )

    app = create_app(
        artifact_path=str(nested_artifact),
        advisories_path="advisories.json",
        device="cpu",
        metrics_path=str(metrics_file),
    )
    c = TestClient(app)

    # /api/health stays public and strips directory prefix from artifact_path
    health_res = c.get("/api/health")
    assert health_res.status_code == 200
    assert health_res.json()["artifact_path"] == "croplens_dinov3_vitb16_512.pt"

    # Missing or wrong API key rejected with 401 on protected endpoints
    img = Image.new("RGB", (64, 64), color=(46, 139, 87))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    img_bytes = buf.getvalue()

    for headers in ({}, {"X-CropLens-Api-Key": "wrong-key"}):
        assert c.get("/api/metrics", headers=headers).status_code == 401
        assert (
            c.post(
                "/api/predict",
                files={"file": ("leaf.jpg", img_bytes, "image/jpeg")},
                headers=headers,
            ).status_code
            == 401
        )
        assert (
            c.post(
                "/api/advisory",
                files={"file": ("leaf.jpg", img_bytes, "image/jpeg")},
                data={"crop": "Tomato", "condition": "Healthy"},
                headers=headers,
            ).status_code
            == 401
        )

    # Valid API key succeeds on /api/metrics (and reaches engine/standby on /api/predict & /api/advisory)
    valid_headers = {"X-CropLens-Api-Key": "super-secret-key"}
    metrics_ok = c.get("/api/metrics", headers=valid_headers)
    assert metrics_ok.status_code == 200
    assert metrics_ok.json()["total_samples"] == 4533

    # Standby engine returns 503 instead of 401 when key matches
    assert (
        c.post(
            "/api/predict",
            files={"file": ("leaf.jpg", img_bytes, "image/jpeg")},
            headers=valid_headers,
        ).status_code
        == 503
    )
    assert (
        c.post(
            "/api/advisory",
            files={"file": ("leaf.jpg", img_bytes, "image/jpeg")},
            data={"crop": "Tomato", "condition": "Healthy"},
            headers=valid_headers,
        ).status_code
        == 503
    )


def test_metrics_endpoint_returns_404_when_missing(monkeypatch, tmp_path):
    monkeypatch.delenv("FASTAPI_API_KEY", raising=False)
    app = create_app(
        artifact_path="nonexistent_artifact.pt",
        advisories_path="advisories.json",
        api_key="",
        metrics_path=str(tmp_path / "missing_metrics.json"),
    )
    res = TestClient(app).get("/api/metrics")
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


def test_resolve_cors_settings_defaults_and_wildcard_safety(monkeypatch):
    from server import _resolve_cors_settings

    monkeypatch.delenv("CORS_ALLOWED_ORIGINS", raising=False)
    origins, allow_creds = _resolve_cors_settings()
    assert origins == ["http://localhost:3000", "http://127.0.0.1:3000"]
    assert allow_creds is False

    monkeypatch.setenv("CORS_ALLOWED_ORIGINS", "*")
    origins_wc, allow_creds_wc = _resolve_cors_settings()
    assert origins_wc == ["*"]
    assert allow_creds_wc is False

    monkeypatch.setenv("CORS_ALLOWED_ORIGINS", "https://croplens.vercel.app/, https://preview.vercel.app")
    origins_prod, allow_creds_prod = _resolve_cors_settings()
    assert origins_prod == ["https://croplens.vercel.app", "https://preview.vercel.app"]
    assert allow_creds_prod is True
