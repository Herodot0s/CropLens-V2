import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from server import create_app


@pytest.fixture(scope="module")
def pwa_client():
    app = create_app(
        artifact_path="croplens_dinov3_vitb16_512.pt",
        advisories_path="advisories.json",
        static_dir="static",
        device="cpu",
    )
    return TestClient(app)


def test_static_index_html_served(pwa_client):
    response = pwa_client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.headers.get("content-type", "")
    assert "CropLens V2" in response.text
    assert "manifest.json" in response.text


def test_pwa_manifest_served_and_valid(pwa_client):
    response = pwa_client.get("/manifest.json")
    assert response.status_code == 200
    manifest = response.json()
    assert manifest["short_name"] == "CropLens"
    assert manifest["display"] == "standalone"
    assert manifest["start_url"] == "/"
    assert len(manifest["icons"]) >= 2


def test_service_worker_served_and_contract(pwa_client):
    response = pwa_client.get("/sw.js")
    assert response.status_code == 200
    content = response.text
    assert "croplens-v2-cache" in content
    assert "/api/" in content  # network-first routing
    assert "/index.html" in content


def test_app_js_offline_queue_contract(pwa_client):
    response = pwa_client.get("/app.js")
    assert response.status_code == 200
    content = response.text
    assert "indexedDB" in content
    assert "pending_queue" in content
    assert "compressImage" in content
    assert "768" in content  # client-side compression cap (ADR-0006)
    assert "syncPendingQueue" in content


def test_styles_css_served(pwa_client):
    response = pwa_client.get("/styles.css")
    assert response.status_code == 200
    assert "network-badge" in response.text
    assert "remedy-card" in response.text


def test_crop_selector_elements_in_index_html(pwa_client):
    """
    Test responsive single-tap interactive crop selector badge chips in index.html (Ticket 11).
    """
    response = pwa_client.get("/")
    assert response.status_code == 200
    html = response.text

    assert "crop-selector-container" in html
    assert "crop-selector-chips" in html
    assert 'data-crop="auto"' in html
    assert 'data-crop="tomato"' in html
    assert 'data-crop="eggplant"' in html
    assert 'data-crop="okra"' in html
    assert "Auto (Awtomatiko)" in html
    assert "Kamatis (Tomato)" in html
    assert "Talong (Eggplant)" in html
    assert "Okra" in html


def test_crop_selector_contract_in_app_js(pwa_client):
    """
    Test app.js tracks active crop and transmits it in FormData and query params (Ticket 11).
    """
    response = pwa_client.get("/app.js")
    assert response.status_code == 200
    content = response.text

    assert "activeCrop" in content
    assert "crop-chip" in content
    assert "formData.append('crop'" in content or 'formData.append("crop"' in content
    assert "/api/predict" in content
    assert "crop=" in content


def test_crop_selector_styles_in_css(pwa_client):
    """
    Test styles.css includes styling for crop selector chips and active states (Ticket 11).
    """
    response = pwa_client.get("/styles.css")
    assert response.status_code == 200
    css = response.text

    assert ".crop-selector-container" in css
    assert ".crop-selector-chips" in css
    assert ".crop-chip" in css
    assert ".crop-chip.active" in css
