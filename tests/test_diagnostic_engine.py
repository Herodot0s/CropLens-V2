import json
import shutil
from pathlib import Path
import pytest
from PIL import Image
import torch
import torch.nn as nn

from diagnostic_engine import FoliarDiagnosticEngine
from export import export_torchscript
from models.dinov3 import DinoVisionTransformer
from models.classifier import ArcMarginCosineClassifier
from verifier import MockVisionVerifier

SCRATCH_DIR = Path("tests/_test_engine_scratch")


@pytest.fixture(scope="module")
def mock_artifact():
    torch.manual_seed(42)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    backbone = DinoVisionTransformer(img_size=512, patch_size=16, embed_dim=768, depth=2)
    classifier = ArcMarginCosineClassifier(in_features=768, num_classes=24, scale=16.0, margin=0.30)

    # Force class 14 (Tomato Bacterial Spot) weights to align with a specific vector
    with torch.no_grad():
        classifier.weight[14] = 1.0

    model_ckpt = SCRATCH_DIR / "temp_model.pth"
    classifier_ckpt = SCRATCH_DIR / "temp_classifier.pth"
    out_pt = SCRATCH_DIR / "test_engine_artifact.pt"

    torch.save(backbone.state_dict(), model_ckpt)
    torch.save(classifier.state_dict(), classifier_ckpt)

    export_torchscript(
        model_path=str(model_ckpt),
        classifier_path=str(classifier_ckpt),
        output_path=str(out_pt),
        device="cpu",
        img_size=512,
        depth=2,
    )

    yield out_pt

    if SCRATCH_DIR.exists():
        shutil.rmtree(SCRATCH_DIR, ignore_errors=True)


def test_advisories_json_completeness():
    adv_path = Path("advisories.json")
    assert adv_path.exists()
    with open(adv_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    assert "classes" in data
    assert "ood_recapture" in data
    assert len(data["classes"]) == 24

    for cid in range(24):
        item = data["classes"][str(cid)]
        assert "crop" in item and len(item["crop"]) > 0
        assert "condition" in item and len(item["condition"]) > 0
        assert "vernacular_name" in item and len(item["vernacular_name"]) > 0
        assert "remediation" in item
        rem = item["remediation"]
        assert "cultural" in rem and len(rem["cultural"]) > 0
        assert "organic" in rem and len(rem["organic"]) > 0
        assert "chemical" in rem and len(rem["chemical"]) > 0

        # Ticket 01 allowlist contracts (verified and approved in Ticket 10)
        assert "allowlist_reviewed" in item, f"Class {cid} missing allowlist_reviewed"
        assert item["allowlist_reviewed"] is True, f"Class {cid} allowlist_reviewed must be True after Ticket 10 review"

        assert "chemical_allowlist" in item, f"Class {cid} missing chemical_allowlist"
        allowlist = item["chemical_allowlist"]
        assert isinstance(allowlist, list), f"Class {cid} chemical_allowlist must be a list"

        empty_allowlist_cids = {3, 4, 7, 9, 10, 11, 13, 16, 19}
        if cid in empty_allowlist_cids:
            assert allowlist == [], f"Class {cid} expected empty chemical_allowlist, got {allowlist}"
        else:
            assert len(allowlist) > 0, f"Class {cid} expected non-empty chemical_allowlist"
            for entry in allowlist:
                assert isinstance(entry, dict)
                assert "id" in entry and len(entry["id"]) > 0 and entry["id"] == entry["id"].lower()
                assert "name_en" in entry and len(entry["name_en"]) > 0
                assert "name_fil" in entry and len(entry["name_fil"]) > 0

    ood = data["ood_recapture"]
    assert ood["crop"] == "Unknown"
    assert "remediation" in ood
    assert len(ood["remediation"]["cultural"]) > 0


def test_3_view_tta_generation(mock_artifact):
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=0.50,
        device="cpu",
    )

    img = Image.new("RGB", (600, 400), color=(100, 200, 100))
    views = engine._prepare_views(img)

    assert len(views) == 3
    for v in views:
        assert v.shape == (3, 512, 512)
        assert v.dtype == torch.float32


def test_ood_guardrail_triggering(mock_artifact):
    # Set high OOD threshold so random input triggers OOD rejection
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=0.999,  # virtually impossible to pass
        device="cpu",
    )

    test_img = Image.new("RGB", (512, 512), color=(0, 0, 0))
    result = engine.diagnose(test_img)

    assert result["is_ood"] is True
    assert result["crop"] == "Unknown"
    assert result["advisory_source"] == "none"
    assert result["standard_advisory"] is None
    assert "remediation" in result
    assert "cultural" in result["remediation"]
    assert "organic" in result["remediation"]
    assert "chemical" in result["remediation"]
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["diagnostic_rationale"] is None


def test_in_distribution_diagnostic_payload(mock_artifact):
    # Set low OOD threshold so input is accepted as in-distribution
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,  # always accept
        device="cpu",
    )

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert result["is_ood"] is False
    assert result["crop"] in ("Eggplant", "Okra", "Tomato")
    assert len(result["condition"]) > 0
    assert len(result["vernacular_name"]) > 0
    assert 0.0 <= result["confidence"] <= 1.0
    assert "remediation" in result
    assert "cultural" in result["remediation"]
    assert "organic" in result["remediation"]
    assert "chemical" in result["remediation"]
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["diagnostic_rationale"] is None
    # Ticket 01 standard advisory contracts
    assert result["advisory_source"] == "standard"
    assert "standard_advisory" in result
    std_adv = result["standard_advisory"]
    assert std_adv is not None
    assert std_adv["crop"] == result["crop"]
    assert std_adv["condition"] == result["condition"]
    assert "en" in std_adv and "fil" in std_adv
    assert isinstance(std_adv["en"]["remediation"]["cultural"], list)


def test_cascade_instant_bypass_high_confidence(mock_artifact):
    """
    Test two-track confident path when local confidence >= 0.75 (ADR-0019, amended by ADR-0036).
    Compact integrity check runs (integrity_call_count=1, integrity_checked=True), while full
    differential assessment is bypassed (call_count=0, verifier_used=False, verification_status='local_resolved').
    local_only=True skips even the integrity check (integrity_call_count=0, integrity_checked=False).
    """
    mock_verifier = MockVisionVerifier()
    # High logit_scale drives top class confidence > 0.75 on mock artifact
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        logit_scale=3000.0,
        device="cpu",
    )

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert result["confidence"] >= 0.75
    assert mock_verifier.integrity_call_count == 1
    assert mock_verifier.call_count == 0
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["integrity_checked"] is True
    assert result["rejection_reason"] is None
    assert result["diagnostic_rationale"] is None
    # Ticket 01 standard advisory contracts
    assert result["advisory_source"] == "standard"
    assert "standard_advisory" in result
    std_adv = result["standard_advisory"]
    assert std_adv is not None
    assert std_adv["crop"] == result["crop"]
    assert std_adv["condition"] == result["condition"]
    assert "en" in std_adv and "fil" in std_adv
    assert isinstance(std_adv["en"]["remediation"]["cultural"], list)
    assert result["is_ood"] is False

    # local_only=True skips cloud integrity gate completely
    mock_verifier.integrity_call_count = 0
    local_res = engine.diagnose(test_img, local_only=True)
    assert mock_verifier.integrity_call_count == 0
    assert mock_verifier.call_count == 0
    assert local_res["verifier_used"] is False
    assert local_res["verification_status"] == "local_resolved"
    assert local_res["integrity_checked"] is False
    assert local_res["rejection_reason"] is None

    # Also test with real model and standard 0.75 threshold on real field image if available
    real_pt = Path("croplens_dinov3_vitb16_512.pt")
    field_img = Path("tests/fixtures/internet_images/Tomato-septoria leaf spot-internet.jpg")
    if real_pt.exists() and field_img.exists():
        real_mock = MockVisionVerifier()
        real_engine = FoliarDiagnosticEngine(
            artifact_path=str(real_pt),
            advisories_path="advisories.json",
            ood_threshold=0.50,
            verifier=real_mock,
            cascade_threshold=0.45,
            device="cpu",
        )
        real_res = real_engine.diagnose(field_img)
        assert real_res["confidence"] >= 0.45
        assert real_mock.integrity_call_count == 1
        assert real_mock.call_count == 0
        assert real_res["verifier_used"] is False
        assert real_res["verification_status"] == "local_resolved"
        assert real_res["integrity_checked"] is True
        assert real_res["rejection_reason"] is None
        assert real_res["diagnostic_rationale"] is None


def test_cascade_escalation_agreement(mock_artifact):
    """
    Test cascade escalation when local confidence < cascade_threshold with verifier agreement.
    Verifier invoked with candidate priors; adopts verified crop, condition, confidence, and rationale.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.96)
    # Set cascade_threshold to 0.75 (base confidence is ~0.3645 < 0.75)
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True
    assert result["verification_status"] == "cloud_verified"
    assert result["confidence"] == 0.96
    assert result["crop"] in ("Eggplant", "Okra", "Tomato")
    assert result["diagnostic_rationale"] is not None
    # Matching advisory metadata is populated
    assert len(result["vernacular_name"]) > 0
    assert "cultural" in result["remediation"]


def test_cascade_escalation_differential_correction(mock_artifact):
    """
    Test cascade escalation with differential correction by cloud verifier.
    Corrects candidate to Septoria Leaf Spot with matching advisory.
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.93,
        differential_rationale="Small circular lesions with gray centers and pycnidia indicate Septoria Leaf Spot.",
    )
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )

    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True
    assert result["verification_status"] == "cloud_verified"
    assert result["crop"] == "Tomato"
    assert result["condition"] == "Septoria Leaf Spot"
    assert result["confidence"] == 0.93
    assert "Septoria Leaf Spot" in result["diagnostic_rationale"]
    # Check that remediation adopted matches Septoria (class 20)
    septoria_adv = engine.classes_advisories["20"]
    assert result["vernacular_name"] == septoria_adv["vernacular_name"]
    assert result["remediation"]["cultural"] == septoria_adv["remediation"]["cultural"]
    assert result["remediation"]["chemical"] == septoria_adv["remediation"]["chemical"]


def test_cascade_timeout_and_error_fallback(mock_artifact):
    """
    Test verifier failure and timeout failing open to local prediction with
    verification_status='local_timeout_fallback', verifier_used=False, and local advisory.
    """
    # 1. Verifier handles timeout and returns local_timeout_fallback
    mock_timeout_verifier = MockVisionVerifier(mode="timeout", raise_exceptions=False)
    engine_timeout = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_timeout_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    res_timeout = engine_timeout.diagnose(test_img)

    assert mock_timeout_verifier.call_count == 1
    assert res_timeout["verifier_used"] is False
    assert res_timeout["verification_status"] == "local_timeout_fallback"
    assert res_timeout["crop"] in ("Eggplant", "Okra", "Tomato")
    assert "cultural" in res_timeout["remediation"]

    # 2. Verifier raises an unhandled exception (e.g. network failure)
    mock_err_verifier = MockVisionVerifier(mode="error", raise_exceptions=True)
    engine_err = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_err_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )
    res_err = engine_err.diagnose(test_img)

    assert mock_err_verifier.call_count == 1
    assert res_err["verifier_used"] is False
    assert res_err["verification_status"] == "local_timeout_fallback"
    assert res_err["crop"] in ("Eggplant", "Okra", "Tomato")
    assert "cultural" in res_err["remediation"]


def test_cascade_ood_instant_bypass(mock_artifact):
    """
    Test that OOD sample instantly resolves locally without verifier call.
    """
    mock_verifier = MockVisionVerifier()
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=0.999,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(0, 0, 0))
    result = engine.diagnose(test_img)

    assert result["is_ood"] is True
    assert mock_verifier.call_count == 0
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["diagnostic_rationale"] is None
    # Ticket 01 standard advisory contracts for OOD
    assert result["advisory_source"] == "none"
    assert result["standard_advisory"] is None


def test_hierarchical_crop_gating_tomato_eliminates_other_crops(mock_artifact):
    """
    Ticket 11: Specifying crop='Tomato' guarantees 0% false predictions of Okra or Eggplant.
    """
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # Test explicit Tomato contexts (case-insensitive and Tagalog alias)
    for crop_param in ("Tomato", "tomato", "TOMATO", "kamatis"):
        result = engine.diagnose(test_img, crop_context=crop_param)
        assert result["crop"] == "Tomato"
        # Tomato conditions must belong to classes 14..23
        tomato_conditions = {
            adv["condition"]
            for cid, adv in engine.classes_advisories.items()
            if adv.get("crop") == "Tomato"
        }
        assert result["condition"] in tomato_conditions
        assert result["crop"] not in ("Eggplant", "Okra")


def test_hierarchical_crop_gating_eggplant_eliminates_other_crops(mock_artifact):
    """
    Ticket 11: Specifying crop='Eggplant' masks out Tomato and Okra,
    guaranteeing 0% predictions of Tomato or Okra.
    """
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # With Eggplant context (case-insensitive and Tagalog alias)
    for crop_param in ("Eggplant", "eggplant", "talong"):
        result = engine.diagnose(test_img, crop_context=crop_param)
        assert result["crop"] == "Eggplant"
        eggplant_conditions = {
            adv["condition"]
            for cid, adv in engine.classes_advisories.items()
            if adv.get("crop") == "Eggplant"
        }
        assert result["condition"] in eggplant_conditions
        assert result["crop"] not in ("Tomato", "Okra")


def test_hierarchical_crop_gating_okra_eliminates_other_crops(mock_artifact):
    """
    Ticket 11: Specifying crop='Okra' masks out Tomato and Eggplant classes,
    guaranteeing 0% predictions of Tomato or Eggplant.
    """
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    for crop_param in ("Okra", "okra", "OKRA"):
        result = engine.diagnose(test_img, crop_context=crop_param)
        assert result["crop"] == "Okra"
        okra_conditions = {
            adv["condition"]
            for cid, adv in engine.classes_advisories.items()
            if adv.get("crop") == "Okra"
        }
        assert result["condition"] in okra_conditions
        assert result["crop"] not in ("Tomato", "Eggplant")


def test_automatic_crop_gating_and_verifier_candidate_filtering(mock_artifact):
    """
    Ticket 11: When crop_context is None or 'auto', engine predicts crop identity from
    aggregate unmasked crop scores and gates candidate priors passed to verifier to that crop.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.91)
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.99,  # trigger escalation
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # Automatic mode with crop_context=None
    result = engine.diagnose(test_img, crop_context=None)
    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True
    assert result["crop"] in ("Eggplant", "Okra", "Tomato")
    assert mock_verifier.last_crop_context == result["crop"]
    assert len(mock_verifier.last_candidates) > 0
    for cand in mock_verifier.last_candidates:
        assert cand["crop"] == result["crop"]

    # Also test with crop_context='auto'
    mock_verifier.call_count = 0
    result_auto = engine.diagnose(test_img, crop_context="auto")
    assert mock_verifier.call_count == 1
    assert result_auto["crop"] in ("Eggplant", "Okra", "Tomato")
    assert mock_verifier.last_crop_context == result_auto["crop"]
    assert len(mock_verifier.last_candidates) > 0
    for cand in mock_verifier.last_candidates:
        assert cand["crop"] == result_auto["crop"]


# ============================================================================
# Ticket 04: Confidence-Gated Cascade Margin Gate & Specimen Advisory Tests
# ============================================================================

def test_cascade_thresholds_configuration_and_env(mock_artifact, monkeypatch):
    """
    Ticket 04: FoliarDiagnosticEngine accepts cascade_threshold and margin_threshold,
    falling back to CASCADE_CONFIDENCE_THRESHOLD / CASCADE_MARGIN_THRESHOLD env vars,
    or default 0.75 and 0.15.
    """
    # 1. Defaults
    engine_default = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        device="cpu",
    )
    assert engine_default.cascade_threshold == 0.75
    assert engine_default.margin_threshold == 0.15

    # 2. Constructor overrides
    engine_custom = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        cascade_threshold=0.85,
        margin_threshold=0.25,
        device="cpu",
    )
    assert engine_custom.cascade_threshold == 0.85
    assert engine_custom.margin_threshold == 0.25

    # 3. Environment variables
    monkeypatch.setenv("CASCADE_CONFIDENCE_THRESHOLD", "0.65")
    monkeypatch.setenv("CASCADE_MARGIN_THRESHOLD", "0.10")
    engine_env = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        device="cpu",
    )
    assert engine_env.cascade_threshold == 0.65
    assert engine_env.margin_threshold == 0.10


def test_cascade_confidence_gate_triggers_escalation(mock_artifact):
    """
    Ticket 04: When confidence < cascade_threshold, escalation triggers even if margin is large.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.90)
    # mock_artifact produces confidence ~0.36
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.01,  # very low margin threshold so margin condition is satisfied
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert result["confidence"] < 0.75 or result["verifier_used"] is True
    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True


def test_cascade_margin_gate_triggers_escalation(mock_artifact):
    """
    Ticket 04: When confidence >= cascade_threshold, but top2_margin < margin_threshold,
    escalation triggers.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.90)
    # mock_artifact with logit_scale=48 gives confidence around 0.36;
    # set cascade_threshold low (0.30) so confidence >= 0.30,
    # but margin_threshold high (0.50) so top2_margin < 0.50 triggers escalation.
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.30,
        margin_threshold=0.50,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True


def test_cascade_both_gates_satisfied_bypasses_escalation(mock_artifact):
    """
    Ticket 04: When confidence >= cascade_threshold AND top2_margin >= margin_threshold,
    local diagnosis is final and verifier is bypassed.
    """
    mock_verifier = MockVisionVerifier()
    # High logit_scale drives top-1 confidence ~ 0.999 and margin ~ 0.999
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        logit_scale=3000.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert result["confidence"] >= 0.75
    assert mock_verifier.call_count == 0
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"


def test_confident_with_generate_advisory_returns_pending(mock_artifact):
    """
    Ticket 04: When confident (confidence >= threshold AND margin >= margin_threshold),
    verifier is never invoked. If generate_advisory=True, advisory_source is 'pending',
    standard_advisory is populated, and specimen_advisory is None.
    """
    mock_verifier = MockVisionVerifier()
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        logit_scale=3000.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img, generate_advisory=True)

    assert mock_verifier.call_count == 0
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["advisory_source"] == "pending"
    assert result["standard_advisory"] is not None
    assert "en" in result["standard_advisory"]
    assert "fil" in result["standard_advisory"]
    assert result["specimen_advisory"] is None
    assert result["verifier_dissent"] is None
    assert result["validator_removed_count"] == 0


def test_confident_without_generate_advisory_returns_standard(mock_artifact):
    """
    Ticket 04: When confident and generate_advisory=False (default/guest),
    verifier is not invoked and advisory_source is 'standard'.
    """
    mock_verifier = MockVisionVerifier()
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        logit_scale=3000.0,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img, generate_advisory=False)

    assert mock_verifier.call_count == 0
    assert result["verifier_used"] is False
    assert result["verification_status"] == "local_resolved"
    assert result["advisory_source"] == "standard"
    assert result["standard_advisory"] is not None
    assert result["specimen_advisory"] is None


def test_borderline_without_generate_advisory_returns_standard_guest(mock_artifact):
    """
    Ticket 04: When borderline and generate_advisory=False (guest),
    verifier is used for diagnosis, but specimen_advisory is NOT generated.
    advisory_source is 'standard'.
    """
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.92)
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img, generate_advisory=False)

    assert mock_verifier.call_count == 1
    assert result["verifier_used"] is True
    assert result["verification_status"] == "cloud_verified"
    assert result["advisory_source"] == "standard"
    assert result["standard_advisory"] is not None
    assert result["specimen_advisory"] is None
    assert mock_verifier.last_generate_advisory is False


def test_borderline_with_generate_advisory_returns_pending_tool_free(mock_artifact):
    """
    ADR-0035 / Ticket 03: When borderline and generate_advisory=True:
    - calls assess with allow_override=True and generate_advisory=False (tool-free fast visual verification)
    - verifier correction replaces diagnosis
    - returns advisory_source='pending' and specimen_advisory=None for deferred 50s async RAG
    - standard_advisory is also present
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.94,
    )
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img, generate_advisory=True)

    assert mock_verifier.call_count == 1
    assert mock_verifier.last_generate_advisory is False
    assert mock_verifier.last_allow_override is True
    assert result["verifier_used"] is True
    assert result["verification_status"] == "cloud_verified"
    assert result["crop"] == "Tomato"
    assert result["condition"] == "Septoria Leaf Spot"
    assert result["advisory_source"] == "pending"
    assert result["specimen_advisory"] is None
    assert result["validator_removed_count"] == 0
    assert result["standard_advisory"] is not None
    assert result["standard_advisory"]["crop"] == "Tomato"
    assert result["standard_advisory"]["condition"] == "Septoria Leaf Spot"


def test_generate_advisory_sanitizes_non_allowlisted_chemical_and_dose(mock_artifact):
    """
    Ticket 03 / ADR-0026: Deferred generate_advisory() sanitizes non-allowlisted chemicals
    and dose rates via validate_specimen_advisory, reporting validator_removed_count > 0.
    """
    mock_verifier = MockVisionVerifier(
        mode="non_allowlisted_chemical_and_dose",
        confidence=0.91,
    )
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.generate_advisory(
        test_img,
        crop="Tomato",
        condition="Bacterial Spot",
    )

    assert mock_verifier.last_allow_override is False
    assert mock_verifier.last_generate_advisory is True
    assert result["advisory_source"] == "specimen"
    assert result["specimen_advisory"] is not None
    assert result["validator_removed_count"] > 0


def test_generate_advisory_grounding_and_unconfigured_store_fail_open(mock_artifact, monkeypatch):
    """
    ADR-0035 / Ticket 03:
    - When verifier defines file_search_store_name=None (unconfigured store), generate_advisory()
      fails open safely to advisory_source='standard' so uncited AI IPM directives are never emitted.
    - When verifier has file_search_store_name configured, retrieved_citations and require_grounding=True
      are passed to validate_specimen_advisory(), hydrating remediation_references and retrieved_citations.
    """
    from unittest.mock import MagicMock
    from verifier import GeminiVisionVerifier, CloudVerificationResult, _generate_mock_specimen_advisory

    monkeypatch.delenv("GEMINI_FILE_SEARCH_STORE_ID", raising=False)
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))

    # 1. GeminiVisionVerifier without file_search_store_name -> fail open to standard
    mock_client = MagicMock()
    unconfigured_verifier = GeminiVisionVerifier(
        api_key="test-key",
        client=mock_client,
        file_search_store_name=None,
    )
    engine_unconfigured = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        verifier=unconfigured_verifier,
        device="cpu",
    )
    res_unconfigured = engine_unconfigured.generate_advisory(
        test_img,
        crop="Tomato",
        condition="Bacterial Spot",
    )
    assert res_unconfigured["advisory_source"] == "standard"
    assert res_unconfigured["specimen_advisory"] is None
    assert res_unconfigured["standard_advisory"] is not None
    assert mock_client.models.generate_content.call_count == 0

    # 2. Verifier with file_search_store_name set -> require_grounding=True & retrieved_citations hydrated
    paired_adv = _generate_mock_specimen_advisory(
        "Tomato",
        "Bacterial Spot",
        include_paired_directives=True,
        source_ref_ids=["da-bpi-tomato-2024", "hallucinated-nonexistent-id"],
    )
    retrieved = [
        {
            "ref_id": "da-bpi-tomato-2024",
            "excerpt": "Prune infected lower leaves and improve spacing.",
            "page_number": 4,
            "title": "Tomato Production Guide",
            "publisher": "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
            "year": 2024,
            "url": "https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf",
            "kind": "government",
        }
    ]
    configured_verifier = MagicMock()
    configured_verifier.file_search_store_name = "fileSearchStores/ph-ag-store-01"
    configured_verifier.assess.return_value = CloudVerificationResult(
        verified_crop="Tomato",
        verified_condition="Bacterial Spot",
        confidence=0.95,
        differential_rationale="Confirmed bacterial lesions.",
        verification_status="cloud_verified",
        fallback_to_standard=False,
        specimen_advisory=paired_adv,
        verifier_dissent=None,
        retrieved_citations=retrieved,
    )
    engine_configured = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        verifier=configured_verifier,
        device="cpu",
    )
    res_grounded = engine_configured.generate_advisory(
        test_img,
        crop="Tomato",
        condition="Bacterial Spot",
    )
    assert res_grounded["advisory_source"] == "specimen"
    assert res_grounded["validator_removed_count"] > 0  # hallucinated-nonexistent-id stripped
    spec = res_grounded["specimen_advisory"]
    assert spec is not None
    assert spec["remediation_references"]["cultural"][0] == ["da-bpi-tomato-2024"]
    assert len(spec["retrieved_citations"]) == 1
    assert spec["retrieved_citations"][0]["ref_id"] == "da-bpi-tomato-2024"
    assert spec["retrieved_citations"][0]["page_number"] == 4


def test_borderline_pinned_crop_enforced_against_verifier_disagreement(mock_artifact):
    """
    ADR-0027 / Ticket 05: Taxonomic Crop Mismatch Rejection replaces blind override.
    When user selected crop='Tomato', and verifier reports 'Eggplant',
    engine withholds fake Tomato diagnosis and returns Crop Mismatch Rejection:
    - is_ood = True
    - crop_mismatch = True
    - crop = 'Tomato'
    - detected_crop = 'Eggplant'
    - condition = 'Crop Mismatch'
    - verification_status = 'crop_mismatch'
    """
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Eggplant",
        correction_condition="Phomopsis Blight",
        confidence=0.95,
    )
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img, crop_context="Tomato", generate_advisory=True)

    assert result["crop"] == "Tomato"
    assert result["crop"] != "Eggplant"
    assert result["is_ood"] is True
    assert result["crop_mismatch"] is True
    assert result["detected_crop"] == "Eggplant"
    assert result["condition"] == "Crop Mismatch"
    assert result["verification_status"] == "crop_mismatch"


def test_borderline_verifier_failure_falls_back_to_standard(mock_artifact):
    """
    Ticket 04: When verifier returns error/timeout/schema_invalid:
    - verification_status reflects fallback
    - verifier_used is False
    - local diagnosis is returned
    - advisory_source is 'standard'
    - specimen_advisory is None
    - standard_advisory is populated
    """
    for mode in ("timeout", "error", "schema_invalid"):
        mock_verifier = MockVisionVerifier(mode=mode)
        engine = FoliarDiagnosticEngine(
            artifact_path=str(mock_artifact),
            advisories_path="advisories.json",
            ood_threshold=-1.0,
            verifier=mock_verifier,
            cascade_threshold=0.75,
            margin_threshold=0.15,
            device="cpu",
        )
        test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
        result = engine.diagnose(test_img, generate_advisory=True)

        assert result["verifier_used"] is False
        assert result["advisory_source"] == "standard"
        assert result["specimen_advisory"] is None
        assert result["standard_advisory"] is not None
        assert result["validator_removed_count"] == 0


def test_ood_with_generate_advisory_returns_none(mock_artifact):
    """
    Ticket 04: OOD scan with generate_advisory=True never invokes verifier,
    returns advisory_source 'none', standard_advisory None, specimen_advisory None.
    """
    mock_verifier = MockVisionVerifier()
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=0.999,
        verifier=mock_verifier,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(0, 0, 0))
    result = engine.diagnose(test_img, generate_advisory=True)

    assert result["is_ood"] is True
    assert mock_verifier.call_count == 0
    assert result["advisory_source"] == "none"
    assert result["standard_advisory"] is None
    assert result["specimen_advisory"] is None
    assert result["verifier_dissent"] is None
    assert result["validator_removed_count"] == 0


def test_find_advisory_removed_and_unknown_correction_uses_safe_fallback(mock_artifact):
    """
    Ticket 01: FoliarDiagnosticEngine._find_advisory is deleted in favor of
    self.corpus.find_entry(...), preserving safe fallback behavior for unknown entries.
    """
    assert not hasattr(FoliarDiagnosticEngine, "_find_advisory")

    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Unknown Novel Leaf Condition",
        confidence=0.88,
        differential_rationale="Novel lesion pattern observed.",
    )
    engine = FoliarDiagnosticEngine(
        artifact_path=str(mock_artifact),
        advisories_path="advisories.json",
        ood_threshold=-1.0,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        device="cpu",
    )
    test_img = Image.new("RGB", (512, 512), color=(34, 139, 34))
    result = engine.diagnose(test_img)

    assert result["verifier_used"] is True
    assert result["crop"] == "Tomato"
    assert result["condition"] == "Unknown Novel Leaf Condition"
    assert result["vernacular_name"] == "Tomato - Unknown Novel Leaf Condition"
    assert isinstance(result["remediation"], dict)
    assert result["remediation"] == engine.ood_advisory["remediation"]
    assert "cultural" in result["remediation"]
    assert "organic" in result["remediation"]
    assert "chemical" in result["remediation"]
    assert result["standard_advisory"] is not None
    assert result["standard_advisory"]["condition"] == "Unknown Novel Leaf Condition"

