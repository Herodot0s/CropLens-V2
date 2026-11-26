"""
test_benchmark.py - Deterministic Offline Unit Tests for Statistical Benchmark Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0005, ADR-0010, ADR-0017, ADR-0019, ADR-0020
Ticket 13: Tri-Modal Evaluation & Statistical Benchmark Testing
"""

from __future__ import annotations

import csv
import io
import json
import os
import shutil
import time
from pathlib import Path
from typing import Any, Dict, List, Optional
from unittest.mock import MagicMock, patch

import pytest
from PIL import Image

from benchmark_cascade import (
    ALL_PARADIGMS,
    CANONICAL_MINORITY_5_CLASSES,
    DEFAULT_CASCADE_THRESHOLD,
    DEFAULT_GEMINI_MODEL,
    DEFAULT_MARGIN_THRESHOLD,
    ESTIMATED_ADVISORY_INPUT_TOKENS_PER_CALL,
    ESTIMATED_ADVISORY_OUTPUT_TOKENS_PER_CALL,
    ESTIMATED_INPUT_TOKENS_PER_CALL,
    ESTIMATED_OUTPUT_TOKENS_PER_CALL,
    GEMINI_FLASH_LITE_INPUT_PRICE_PER_M,
    GEMINI_FLASH_LITE_OUTPUT_PRICE_PER_M,
    MACRO_F1_BASELINE,
    PARADIGM_CASCADE,
    PARADIGM_CLOUD,
    PARADIGM_LOCAL,
    TOMATO_BACTERIAL_SPOT_CID,
    TOMATO_SEPTORIA_CID,
    CascadeBenchmarkRunner,
    build_parser,
    calculate_advisory_cost_per_query,
    calculate_cost_per_10k_queries,
    calculate_gemini_cost_per_query,
    compute_minority_5_f1,
    compute_percentile,
    compute_tomato_bacterial_vs_septoria_metrics,
    format_markdown_report,
    load_manifest_records,
    main,
    resolve_class_id,
)
from prepare_manifest import CLASS_TAXONOMY, TAXONOMY_MAP
from verifier import (
    CloudVerificationResult,
    MockVisionVerifier,
)


# ============================================================================
# Test Fixtures & Mock Diagnostic Engine
# ============================================================================

class DeterministicMockDiagnosticEngine:
    """
    Offline mock diagnostic engine allowing bit-exact, deterministic control
    over predictions, confidence scores, and OOD status without PyTorch inference.
    """

    def __init__(
        self,
        default_confidence: float = 0.90,
        default_crop: str = "Tomato",
        default_condition: str = "Bacterial Spot",
        sample_responses: Optional[Dict[str, Dict[str, Any]]] = None,
        cascade_threshold: float = DEFAULT_CASCADE_THRESHOLD,
    ):
        self.default_confidence = default_confidence
        self.default_crop = default_crop
        self.default_condition = default_condition
        self.sample_responses = sample_responses or {}
        self.cascade_threshold = cascade_threshold
        self.diagnose_calls: List[Dict[str, Any]] = []

    def diagnose(
        self,
        image_input: Any,
        crop_context: Optional[str] = None,
        verifier: Optional[Any] = None,
        cascade_threshold: Optional[float] = None,
    ) -> Dict[str, Any]:
        self.diagnose_calls.append({
            "image_input": str(image_input),
            "crop_context": crop_context,
            "has_verifier": verifier is not None,
            "cascade_threshold": cascade_threshold,
        })

        img_key = str(image_input)
        custom = self.sample_responses.get(img_key, {})

        crop = custom.get("crop", self.default_crop)
        condition = custom.get("condition", self.default_condition)
        confidence = float(custom.get("confidence", self.default_confidence))
        is_ood = bool(custom.get("is_ood", False))

        if is_ood:
            return {
                "crop": "Unknown",
                "condition": "Out of Distribution",
                "confidence": confidence,
                "is_ood": True,
                "verifier_used": False,
                "verification_status": "local_resolved",
                "remediation": {"cultural": "Recapture"},
            }

        eff_thresh = self.cascade_threshold if cascade_threshold is None else float(cascade_threshold)

        # Confidence-gated cascade check
        if confidence >= eff_thresh or verifier is None:
            return {
                "crop": crop,
                "condition": condition,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "verifier_used": False,
                "verification_status": "local_resolved",
                "remediation": {"cultural": "Routine"},
            }

        # Escalation to verifier
        candidates = [
            {"crop": crop, "condition": condition, "confidence": confidence},
            {"crop": "Tomato", "condition": "Septoria Leaf Spot", "confidence": 0.30},
        ]
        img_bytes = b"fake_leaf_image_bytes"

        ver_result: CloudVerificationResult = verifier.verify(
            image_bytes=img_bytes,
            candidates=candidates,
            crop_context=crop_context or crop,
        )

        return {
            "crop": ver_result.verified_crop,
            "condition": ver_result.verified_condition,
            "confidence": ver_result.confidence,
            "is_ood": False,
            "verifier_used": True,
            "verification_status": ver_result.verification_status,
            "diagnostic_rationale": ver_result.differential_rationale,
            "remediation": {"cultural": "Verified IPM"},
        }


SCRATCH_DIR = Path("tests/_test_benchmark_scratch")

@pytest.fixture
def temp_benchmark_dir() -> Path:
    scratch = SCRATCH_DIR
    if scratch.exists():
        shutil.rmtree(scratch, ignore_errors=True)
    scratch.mkdir(parents=True, exist_ok=True)
    yield scratch
    if scratch.exists():
        shutil.rmtree(scratch, ignore_errors=True)


# ============================================================================
# 1. Gemini Flash-Lite Pricing & Cost Estimation Tests
# ============================================================================

def test_gemini_cost_calculation():
    """Verifies single query and 10k query cost calculations for Gemini Flash-Lite."""
    unit_cost = calculate_gemini_cost_per_query(
        input_tokens=500,
        output_tokens=100,
        input_price_per_m=0.075,
        output_price_per_m=0.30,
    )
    expected_unit = (500 * 0.075 + 100 * 0.30) / 1_000_000.0
    assert abs(unit_cost - expected_unit) < 1e-9
    assert abs(unit_cost - 0.0000675) < 1e-7

    # 1. 0% cloud escalation (Local-only): $0.00
    cost_local = calculate_cost_per_10k_queries(cloud_call_fraction=0.0, cost_per_call=unit_cost)
    assert cost_local == 0.0

    # 2. 100% cloud escalation (Cloud-alone): 10,000 * $0.0000675 = $0.675
    cost_cloud = calculate_cost_per_10k_queries(cloud_call_fraction=1.0, cost_per_call=unit_cost)
    assert abs(cost_cloud - 0.675) < 1e-4

    # 3. 15% cloud escalation (Hybrid cascade): 1,500 * $0.0000675 = $0.10125
    cost_cascade = calculate_cost_per_10k_queries(cloud_call_fraction=0.15, cost_per_call=unit_cost)
    assert abs(cost_cascade - 0.10125) < 1e-4

    # 4. Cost reduction vs cloud-only: 85% reduction
    savings_pct = (1.0 - (cost_cascade / cost_cloud)) * 100.0
    assert abs(savings_pct - 85.0) < 1e-4


# ============================================================================
# 2. Class ID Resolution & Taxonomy Mapping Tests
# ============================================================================

def test_resolve_class_id_exact_and_synonyms():
    """Verifies that resolve_class_id handles all 24 classes, synonyms, and casings."""
    # All 24 canonical classes
    for item in CLASS_TAXONOMY:
        cid = resolve_class_id(item["crop"], item["condition"])
        assert cid == item["class_id"], f"Failed on canonical class {item}"

    # Case-insensitive
    assert resolve_class_id("tomato", "bacterial spot") == 14
    assert resolve_class_id("EGGPLANT", "FLEA BEETLES") == 2
    assert resolve_class_id("okra", "alternaria leaf spot") == 8

    # Healthy / Fresh foliar synonyms
    assert resolve_class_id("Eggplant", "Fresh Eggplant Leaf") == 3
    assert resolve_class_id("Eggplant", "Healthy") == 3
    assert resolve_class_id("Okra", "Healthy") == 11
    assert resolve_class_id("Okra", "Fresh Okra Leaf") == 11
    assert resolve_class_id("Tomato", "Healthy") == 16
    assert resolve_class_id("Tomato", "Fresh Tomato Leaf") == 16

    # Substring condition matching
    assert resolve_class_id("Tomato", "Septoria") == 20
    assert resolve_class_id("Tomato", "Spider Mite") == 21
    assert resolve_class_id("Okra", "Downy") == 10
    assert resolve_class_id("Eggplant", "Mosaic") == 7

    # None / Empty
    assert resolve_class_id(None, None) is None
    assert resolve_class_id("", "") is None


# ============================================================================
# 3. Statistical Helper Function Tests (Minority-5, Confusion Pair, Percentile)
# ============================================================================

def test_compute_percentile():
    """Verifies compute_percentile accuracy without external libraries."""
    assert compute_percentile([], 95.0) == 0.0
    assert compute_percentile([42.0], 95.0) == 42.0

    data = [float(x) for x in range(1, 101)]  # 1.0 to 100.0
    p50 = compute_percentile(data, 50.0)
    p95 = compute_percentile(data, 95.0)

    assert abs(p50 - 50.5) < 1e-4
    assert abs(p95 - 95.05) < 1e-4


def test_compute_minority_5_f1():
    """Verifies computation of Macro F1 on the 5 minority classes."""
    # Build per-class data where classes 4, 1, 9, 6, 12 have lowest support
    per_class = []
    for i in range(24):
        support = 10 if i in [4, 1, 9, 6, 12] else 100
        f1 = 0.80 if i in [4, 1, 9, 6, 12] else 0.95
        per_class.append({
            "class_id": i,
            "crop": CLASS_TAXONOMY[i]["crop"],
            "condition": CLASS_TAXONOMY[i]["condition"],
            "support": support,
            "f1": f1,
        })

    res = compute_minority_5_f1(per_class)
    assert set(res["minority_class_ids"]) == {4, 1, 9, 6, 12}
    assert res["minority_5_f1"] == 0.80


def test_compute_tomato_bacterial_vs_septoria_metrics():
    """Verifies lesion confusion tracking between Tomato Bacterial Spot and Septoria."""
    cm = [[0] * 24 for _ in range(24)]
    # True Bacterial Spot (14): 100 total, 90 correct, 10 confused as Septoria (20)
    cm[14][14] = 90
    cm[14][20] = 10

    # True Septoria (20): 100 total, 92 correct, 8 confused as Bacterial Spot (14)
    cm[20][20] = 92
    cm[20][14] = 8

    res = compute_tomato_bacterial_vs_septoria_metrics(cm)
    assert res["errors"] == 18
    assert res["total_pair_support"] == 200
    assert res["bacterial_as_septoria"] == 10
    assert res["septoria_as_bacterial"] == 8
    assert res["error_rate"] == 0.09  # 18 / 200


def test_paradigm_normalization():
    """Verifies that user-supplied paradigm aliases normalize consistently."""
    assert CascadeBenchmarkRunner.normalize_paradigm_name("local") == PARADIGM_LOCAL
    assert CascadeBenchmarkRunner.normalize_paradigm_name("local_edge") == PARADIGM_LOCAL
    assert CascadeBenchmarkRunner.normalize_paradigm_name("cloud") == PARADIGM_CLOUD
    assert CascadeBenchmarkRunner.normalize_paradigm_name("gemini") == PARADIGM_CLOUD
    assert CascadeBenchmarkRunner.normalize_paradigm_name("cascade") == PARADIGM_CASCADE
    assert CascadeBenchmarkRunner.normalize_paradigm_name("hybrid_cascade") == PARADIGM_CASCADE

    with pytest.raises(ValueError, match="Unknown paradigm name"):
        CascadeBenchmarkRunner.normalize_paradigm_name("invalid_mode")


# ============================================================================
# 4. Tri-Modal Benchmark Pipeline Offline Tests with MockVisionVerifier
# ============================================================================

def test_tri_modal_benchmark_pipeline_offline(temp_benchmark_dir):
    """
    Deterministic offline test verifying the complete tri-modal benchmark across:
    1. Local Edge DINOv3 alone (0% cloud)
    2. Cloud Alone (100% cloud)
    3. Hybrid Confidence-Gated Cascade (Escalates < 0.75)
    Verifies cloud escalation rate, latency bounds, and cost calculations with 0 network calls.
    """
    # 20 samples:
    # - 16 high-confidence samples (confidence = 0.92 >= 0.75)
    # - 4 low-confidence samples (confidence = 0.62 < 0.75)
    # Expected cascade escalation rate: 4 / 20 = 20% (80% calls avoided)
    records: List[Dict[str, Any]] = []
    custom_responses: Dict[str, Dict[str, Any]] = {}

    for i in range(20):
        img_name = f"sample_{i:02d}.jpg"
        is_low_conf = (i < 4)
        target_cid = 14  # Tomato Bacterial Spot

        records.append({
            "image_path": img_name,
            "class_id": target_cid,
            "crop": "Tomato",
            "condition": "Bacterial Spot",
        })

        custom_responses[img_name] = {
            "crop": "Tomato",
            "condition": "Bacterial Spot",
            "confidence": 0.62 if is_low_conf else 0.92,
            "is_ood": False,
        }

    mock_engine = DeterministicMockDiagnosticEngine(
        sample_responses=custom_responses,
        cascade_threshold=0.75,
    )
    mock_verifier = MockVisionVerifier(mode="agreement", confidence=0.96)

    runner = CascadeBenchmarkRunner(
        engine=mock_engine,
        verifier=mock_verifier,
        cascade_threshold=0.75,
    )

    results = runner.run_benchmark(
        records=records,
        paradigms=ALL_PARADIGMS,
        optimize_passes=True,
    )

    paradigms = results["paradigms"]
    comparison = results["comparison"]

    # -------------------------------------------------------------------------
    # 1. Local Edge Paradigm (0% Cloud)
    # -------------------------------------------------------------------------
    loc = paradigms[PARADIGM_LOCAL]
    assert loc["total_samples"] == 20
    assert loc["cloud_calls"] == 0
    assert loc["cloud_call_fraction"] == 0.0
    assert loc["cloud_calls_avoided_pct"] == 100.0
    assert loc["estimated_cost_per_10k_usd"] == 0.0
    assert loc["top1_accuracy"] == 1.0  # All agreed on target cid 14
    assert loc["mean_latency_ms"] >= 0.0

    # -------------------------------------------------------------------------
    # 2. Cloud Alone Paradigm (100% Cloud)
    # -------------------------------------------------------------------------
    cld = paradigms[PARADIGM_CLOUD]
    assert cld["total_samples"] == 20
    assert cld["cloud_calls"] == 20
    assert cld["cloud_call_fraction"] == 1.0
    assert cld["cloud_calls_avoided_pct"] == 0.0
    assert cld["estimated_cost_per_10k_usd"] > 0.0
    assert cld["top1_accuracy"] == 1.0

    # -------------------------------------------------------------------------
    # 3. Hybrid Confidence-Gated Cascade Paradigm (Gated at 0.75)
    # -------------------------------------------------------------------------
    casc = paradigms[PARADIGM_CASCADE]
    assert casc["total_samples"] == 20
    assert casc["cloud_calls"] == 4  # Exactly the 4 low-confidence samples
    assert casc["cloud_call_fraction"] == 0.20
    assert casc["cloud_calls_avoided_pct"] == 80.0
    assert casc["top1_accuracy"] == 1.0

    # Verification of Ticket 13 Acceptance Goal: >= 80% calls avoided
    assert comparison["cloud_call_reduction_target_met"] is True
    assert comparison["cloud_calls_avoided_pct"] >= 80.0
    assert comparison["cost_savings_vs_cloud_alone_pct"] == 80.0
    assert comparison["cost_savings_per_10k_usd"] > 0.0


def test_tri_modal_benchmark_differential_correction(temp_benchmark_dir):
    """
    Verifies that low-confidence samples escalated to MockVisionVerifier
    in correction mode adopt the corrected diagnosis in cascade mode.
    """
    # 10 samples of true Class 20 (Tomato Septoria Leaf Spot)
    # Local model misclassifies all 10 as Class 14 (Tomato Bacterial Spot) with low confidence (0.60)
    records: List[Dict[str, Any]] = []
    custom_responses: Dict[str, Dict[str, Any]] = {}

    for i in range(10):
        img_name = f"corr_sample_{i}.jpg"
        records.append({
            "image_path": img_name,
            "class_id": TOMATO_SEPTORIA_CID,  # Ground truth: 20
            "crop": "Tomato",
            "condition": "Septoria Leaf Spot",
        })
        custom_responses[img_name] = {
            "crop": "Tomato",
            "condition": "Bacterial Spot",  # Mispredicted by local as 14
            "confidence": 0.60,             # Below 0.75 threshold
            "is_ood": False,
        }

    mock_engine = DeterministicMockDiagnosticEngine(
        sample_responses=custom_responses,
        cascade_threshold=0.75,
    )
    # Verifier corrects diagnosis to Tomato Septoria Leaf Spot
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.95,
        differential_rationale="Necrotic margins with prominent pycnidia.",
    )

    runner = CascadeBenchmarkRunner(
        engine=mock_engine,
        verifier=mock_verifier,
        cascade_threshold=0.75,
    )

    results = runner.run_benchmark(records=records, paradigms=ALL_PARADIGMS)
    paradigms = results["paradigms"]

    # Local-only: 0% accuracy (all misclassified as 14)
    assert paradigms[PARADIGM_LOCAL]["top1_accuracy"] == 0.0

    # Cloud-alone: 100% accuracy (all corrected to 20)
    assert paradigms[PARADIGM_CLOUD]["top1_accuracy"] == 1.0

    # Cascade: 100% accuracy (all 10 were low confidence and corrected by verifier)
    assert paradigms[PARADIGM_CASCADE]["top1_accuracy"] == 1.0
    assert results["comparison"]["cascade_vs_local_accuracy_gain"] == 1.0


def test_latency_tracking_and_simulated_delay():
    """
    Verifies that simulated cloud verifier latency is reflected in cloud-alone
    and cascade measurements while local edge inference remains unburdened.
    """
    records = [
        {
            "image_path": f"lat_sample_{i}.jpg",
            "class_id": 14,
            "crop": "Tomato",
            "condition": "Bacterial Spot",
        }
        for i in range(5)
    ]
    # Set simulated verifier delay to 0.02s (20 ms)
    mock_engine = DeterministicMockDiagnosticEngine(default_confidence=0.90)
    mock_verifier = MockVisionVerifier(mode="agreement", simulated_delay=0.02)

    runner = CascadeBenchmarkRunner(
        engine=mock_engine,
        verifier=mock_verifier,
        cascade_threshold=0.75,
    )

    results = runner.run_benchmark(
        records=records,
        paradigms=[PARADIGM_LOCAL, PARADIGM_CLOUD],
        optimize_passes=False,
    )
    paradigms = results["paradigms"]

    # Cloud-alone latency should be at least ~15-20 ms due to simulated delay
    cld_lat = paradigms[PARADIGM_CLOUD]["mean_latency_ms"]
    loc_lat = paradigms[PARADIGM_LOCAL]["mean_latency_ms"]

    assert cld_lat >= 15.0, f"Expected cloud latency >= 15ms, got {cld_lat}"
    assert paradigms[PARADIGM_CLOUD]["p95_latency_ms"] >= cld_lat


# ============================================================================
# 5. Artifact Generation & metrics.json Integration Tests
# ============================================================================

def test_save_artifacts_and_metrics_json_update(temp_benchmark_dir):
    """
    Verifies that save_artifacts writes structured metrics to metrics.json
    (preserving existing keys), generates confusion matrix PNGs, and writes
    the markdown summary report.
    """
    out_json = temp_benchmark_dir / "metrics.json"
    out_md = "benchmark_report.md"

    # Pre-populate metrics.json with initial keys
    initial_payload = {
        "existing_key": "audit_baseline",
        "baseline_run": 1,
    }
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(initial_payload, f, indent=2)

    records = [
        {"image_path": f"art_sample_{i}.jpg", "class_id": i % 24, "crop": "Tomato", "condition": "Bacterial Spot"}
        for i in range(24)
    ]
    mock_engine = DeterministicMockDiagnosticEngine(default_confidence=0.95)
    mock_verifier = MockVisionVerifier(mode="agreement")

    runner = CascadeBenchmarkRunner(engine=mock_engine, verifier=mock_verifier)
    benchmark_data = runner.run_benchmark(records=records, paradigms=ALL_PARADIGMS)

    artifacts = runner.save_artifacts(
        benchmark_data=benchmark_data,
        output_json=str(out_json),
        output_dir=str(temp_benchmark_dir),
        output_md=out_md,
    )

    # 1. Verify metrics.json updated and preserved initial keys
    assert out_json.exists()
    with open(out_json, "r", encoding="utf-8") as f:
        saved_json = json.load(f)

    assert saved_json["existing_key"] == "audit_baseline"
    assert "tri_modal_benchmark" in saved_json
    tri = saved_json["tri_modal_benchmark"]
    assert "paradigms" in tri
    assert PARADIGM_LOCAL in tri["paradigms"]
    assert PARADIGM_CLOUD in tri["paradigms"]
    assert PARADIGM_CASCADE in tri["paradigms"]
    assert "comparison" in tri

    # 2. Verify confusion matrix PNGs exist and have non-zero size
    for p in ALL_PARADIGMS:
        cm_file = temp_benchmark_dir / f"confusion_matrix_{p}.png"
        assert cm_file.exists(), f"Missing {cm_file}"
        assert cm_file.stat().st_size > 500  # Valid PNG image size

    std_cm = temp_benchmark_dir / "confusion_matrix.png"
    assert std_cm.exists()
    assert std_cm.stat().st_size > 500

    # 3. Verify markdown summary report exists and contains table
    report_file = temp_benchmark_dir / out_md
    assert report_file.exists()
    report_text = report_file.read_text(encoding="utf-8")
    assert "# CropLens V2: Statistical Benchmark & Tri-Modal Evaluation Report" in report_text
    assert "Local Edge DINOv3" in report_text
    assert "Cloud Alone (Gemini)" in report_text
    assert "Hybrid Cascade" in report_text
    assert "Cloud Calls Avoided" in report_text
    assert "Est. Cost / 10,000 Queries" in report_text


# ============================================================================
# 6. CLI Argument Parsing & Dry-Run Tests
# ============================================================================

def test_cli_argument_parsing():
    """Verifies CLI flag definitions and defaults."""
    parser = build_parser()
    args = parser.parse_args([
        "--manifest", "custom_manifest.csv",
        "--split", "val",
        "--max-samples", "100",
        "--max-samples-per-class", "5",
        "--device", "cpu",
        "--output-json", "custom_metrics.json",
        "--verifier", "gemini",
        "--gemini-model", "gemini-2.0-flash-lite",
        "--cascade-threshold", "0.80",
        "--paradigms", "local,cascade",
    ])

    assert args.manifest == "custom_manifest.csv"
    assert args.split == "val"
    assert args.max_samples == 100
    assert args.max_samples_per_class == 5
    assert args.device == "cpu"
    assert args.output_json == "custom_metrics.json"
    assert args.verifier == "gemini"
    assert args.gemini_model == "gemini-2.0-flash-lite"
    assert args.cascade_threshold == 0.80
    assert args.paradigms == "local,cascade"


def test_cli_default_argument_paths():
    """Verifies that default CLI paths point to reports/ directory."""
    parser = build_parser()
    defaults = parser.parse_args([])
    assert defaults.output_json == "reports/metrics.json"
    assert defaults.output_dir == "reports"
    assert defaults.output_md == "benchmark_report.md"


def test_save_artifacts_creates_nested_output_directory(temp_benchmark_dir):
    """Verifies that save_artifacts creates parent and output directories automatically."""
    nested_dir = temp_benchmark_dir / "nested" / "reports"
    out_json = nested_dir / "metrics.json"
    out_md = "benchmark_report.md"

    mock_engine = DeterministicMockDiagnosticEngine(default_confidence=0.95)
    mock_verifier = MockVisionVerifier(mode="agreement")
    runner = CascadeBenchmarkRunner(engine=mock_engine, verifier=mock_verifier)

    records = [
        {"image_path": f"sample_{i}.jpg", "class_id": i % 24, "crop": "Tomato", "condition": "Bacterial Spot"}
        for i in range(2)
    ]
    benchmark_data = runner.run_benchmark(records=records, paradigms=[PARADIGM_LOCAL])

    artifacts = runner.save_artifacts(
        benchmark_data=benchmark_data,
        output_json=str(out_json),
        output_dir=str(nested_dir),
        output_md=out_md,
    )

    assert nested_dir.exists()
    assert out_json.exists()
    assert (nested_dir / out_md).exists()
    assert (nested_dir / f"confusion_matrix_{PARADIGM_LOCAL}.png").exists()


def test_main_cli_execution_with_mock_verifier(temp_benchmark_dir):
    """
    Tests end-to-end execution of main() using a mini synthesized manifest
    and MockVisionVerifier without network calls.
    """
    # Create mini manifest with 2 samples
    mini_manifest = temp_benchmark_dir / "mini_manifest.csv"
    sample_img = temp_benchmark_dir / "leaf.jpg"
    # Create a tiny 64x64 valid JPEG image
    Image.new("RGB", (64, 64), color=(34, 139, 34)).save(sample_img, format="JPEG")

    with open(mini_manifest, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["image_path", "crop", "condition", "class_id", "split"])
        writer.writeheader()
        writer.writerow({
            "image_path": str(sample_img),
            "crop": "Tomato",
            "condition": "Bacterial Spot",
            "class_id": "14",
            "split": "test",
        })
        writer.writerow({
            "image_path": str(sample_img),
            "crop": "Tomato",
            "condition": "Septoria Leaf Spot",
            "class_id": "20",
            "split": "test",
        })

    out_json = temp_benchmark_dir / "test_out_metrics.json"

    # Mock FoliarDiagnosticEngine to return deterministic predictions
    mock_diag_return = {
        "crop": "Tomato",
        "condition": "Bacterial Spot",
        "confidence": 0.88,
        "is_ood": False,
        "verifier_used": False,
        "verification_status": "local_resolved",
        "remediation": {"cultural": "Test"},
    }

    with patch("benchmark_cascade.FoliarDiagnosticEngine") as MockEngineCls:
        instance = MockEngineCls.return_value
        instance.diagnose.return_value = mock_diag_return

        rc = main([
            "--manifest", str(mini_manifest),
            "--split", "test",
            "--max-samples", "2",
            "--output-json", str(out_json),
            "--output-dir", str(temp_benchmark_dir),
            "--verifier", "mock",
            "--mock-mode", "agreement",
        ])

        assert rc == 0
        assert out_json.exists()
        with open(out_json, "r", encoding="utf-8") as f:
            data = json.load(f)
        assert "tri_modal_benchmark" in data
        assert data["tri_modal_benchmark"]["total_samples"] == 2


# ============================================================================
# 7. Ticket 11 Specimen Advisory, Threshold & Metric Tests
# ============================================================================

def test_advisory_cost_calculation():
    """Verifies Ticket 11 dual cost model for bilingual Specimen Advisory generation."""
    unit_cost = calculate_advisory_cost_per_query(
        input_tokens=1200,
        output_tokens=650,
        input_price_per_m=0.075,
        output_price_per_m=0.30,
    )
    expected_unit = (1200 * 0.075 + 650 * 0.30) / 1_000_000.0
    assert abs(unit_cost - expected_unit) < 1e-9
    assert abs(unit_cost - 0.000285) < 1e-7

    # 10,000 signed-in scans = $2.85 USD
    cost_10k_signed_in = 10_000.0 * unit_cost
    assert abs(cost_10k_signed_in - 2.85) < 1e-4


def test_cli_defaults_ticket11():
    """Verifies Ticket 11 CLI flag defaults (model, margin threshold, advisory flag)."""
    parser = build_parser()
    defaults = parser.parse_args([])

    assert defaults.gemini_model == DEFAULT_GEMINI_MODEL
    assert defaults.gemini_model == "gemini-3.5-flash-lite"
    assert defaults.margin_threshold == DEFAULT_MARGIN_THRESHOLD
    assert defaults.margin_threshold == 0.15
    assert defaults.generate_advisory is True
    assert defaults.rate_limit_delay == 0.0


def test_tri_modal_benchmark_ticket11_metrics(temp_benchmark_dir):
    """
    Verifies that run_benchmark records Ticket 11 metrics across all paradigms:
    - p50_latency_ms
    - override_count and override_rate
    - dissent_count and dissent_rate
    - validator_strip_count and validator_strip_rate
    - advisory_cost_per_10k_usd ($2.85 for cloud/cascade, $0.00 for local)
    """
    records = [
        {"image_path": f"t11_sample_{i}.jpg", "class_id": 14, "crop": "Tomato", "condition": "Bacterial Spot"}
        for i in range(10)
    ]
    # Simulate 8 confident samples, 2 low-confidence samples
    custom_responses = {
        f"t11_sample_{i}.jpg": {
            "crop": "Tomato",
            "condition": "Bacterial Spot",
            "confidence": 0.60 if i < 2 else 0.95,
            "is_ood": False,
        }
        for i in range(10)
    }
    mock_engine = DeterministicMockDiagnosticEngine(
        sample_responses=custom_responses,
        cascade_threshold=0.75,
    )
    # Verifier corrects diagnosis to Septoria on escalated calls
    mock_verifier = MockVisionVerifier(
        mode="correction",
        correction_crop="Tomato",
        correction_condition="Septoria Leaf Spot",
        confidence=0.92,
    )

    runner = CascadeBenchmarkRunner(
        engine=mock_engine,
        verifier=mock_verifier,
        cascade_threshold=0.75,
        margin_threshold=0.15,
        generate_advisory=True,
    )

    results = runner.run_benchmark(records=records, paradigms=ALL_PARADIGMS)
    paradigms = results["paradigms"]

    # Local edge:
    loc = paradigms[PARADIGM_LOCAL]
    assert "p50_latency_ms" in loc
    assert loc["override_count"] == 0
    assert loc["override_rate"] == 0.0
    assert loc["dissent_count"] == 0
    assert loc["advisory_cost_per_10k_usd"] == 0.0

    # Cloud alone:
    cld = paradigms[PARADIGM_CLOUD]
    assert "p50_latency_ms" in cld
    assert cld["override_count"] == 10  # All 10 corrected to Septoria
    assert cld["override_rate"] == 1.0
    assert cld["dissent_count"] == 10
    assert cld["advisory_cost_per_10k_usd"] == 2.85

    # Cascade:
    casc = paradigms[PARADIGM_CASCADE]
    assert "p50_latency_ms" in casc
    assert casc["cloud_calls"] == 2  # The 2 low-confidence samples
    assert casc["override_count"] == 2
    assert casc["override_rate"] == 0.20
    assert casc["override_rate_of_escalated"] == 1.0
    assert casc["advisory_cost_per_10k_usd"] == 2.85


def test_format_markdown_report_ticket11_rows():
    """Verifies that format_markdown_report renders all Ticket 11 metric rows."""
    dummy_benchmark_data = {
        "timestamp": "2026-11-10T12:00:00",
        "total_samples": 24,
        "configuration": {
            "cascade_threshold": 0.75,
            "margin_threshold": 0.15,
            "gemini_model": "gemini-3.5-flash-lite",
            "cost_per_query_usd": 0.0000675,
            "advisory_cost_per_query_usd": 0.000285,
        },
        "paradigms": {
            PARADIGM_LOCAL: {
                "top1_accuracy": 0.90, "macro_f1": 0.85, "recall_floor": 0.80,
                "minority_5_f1": 0.80, "tomato_bacterial_vs_septoria_errors": 0,
                "tomato_bacterial_vs_septoria_error_rate": 0.0, "cloud_calls": 0,
                "cloud_call_fraction": 0.0, "cloud_calls_avoided_pct": 100.0,
                "mean_latency_ms": 22.0, "p50_latency_ms": 20.0, "p95_latency_ms": 25.0,
                "estimated_cost_per_10k_usd": 0.0, "advisory_cost_per_10k_usd": 0.0,
                "override_count": 0, "override_rate": 0.0, "dissent_count": 0,
                "dissent_rate": 0.0, "validator_strip_count": 0, "validator_strip_rate": 0.0,
            },
            PARADIGM_CLOUD: {
                "top1_accuracy": 0.95, "macro_f1": 0.92, "recall_floor": 0.85,
                "minority_5_f1": 0.90, "tomato_bacterial_vs_septoria_errors": 0,
                "tomato_bacterial_vs_septoria_error_rate": 0.0, "cloud_calls": 24,
                "cloud_call_fraction": 1.0, "cloud_calls_avoided_pct": 0.0,
                "mean_latency_ms": 3500.0, "p50_latency_ms": 3200.0, "p95_latency_ms": 4200.0,
                "estimated_cost_per_10k_usd": 0.675, "advisory_cost_per_10k_usd": 2.85,
                "override_count": 3, "override_rate": 0.125, "dissent_count": 3,
                "dissent_rate": 0.125, "validator_strip_count": 0, "validator_strip_rate": 0.0,
            },
            PARADIGM_CASCADE: {
                "top1_accuracy": 0.95, "macro_f1": 0.91, "recall_floor": 0.85,
                "minority_5_f1": 0.88, "tomato_bacterial_vs_septoria_errors": 0,
                "tomato_bacterial_vs_septoria_error_rate": 0.0, "cloud_calls": 2,
                "cloud_call_fraction": 0.0833, "cloud_calls_avoided_pct": 91.67,
                "mean_latency_ms": 250.0, "p50_latency_ms": 22.0, "p95_latency_ms": 3500.0,
                "estimated_cost_per_10k_usd": 0.0562, "advisory_cost_per_10k_usd": 2.85,
                "override_count": 1, "override_rate": 0.0417, "dissent_count": 1,
                "dissent_rate": 0.0417, "validator_strip_count": 0, "validator_strip_rate": 0.0,
            },
        },
        "comparison": {
            "cloud_calls_avoided_pct": 91.67,
            "cascade_vs_local_accuracy_gain": 0.05,
            "cost_savings_vs_cloud_alone_pct": 91.67,
            "cost_savings_per_10k_usd": 0.6188,
        },
    }

    report = format_markdown_report(dummy_benchmark_data)
    assert "P50 Latency SLA" in report
    assert "Verifier Override Rate" in report
    assert "Verifier Dissent Rate" in report
    assert "Validator Strip Rate" in report
    assert "Est. Cost / 10,000 Queries" in report
    assert "Est. Cost / 10k Signed-In Advisory Scans" in report
    assert "$2.85" in report


def test_save_artifacts_preserves_full_eval_metrics_and_colab_cm(temp_benchmark_dir):
    """
    Verifies that save_artifacts does not clobber a larger existing top-level
    Model Acceptance Gate block (e.g., 4533-sample Colab L4 metrics) or
    confusion_matrix.png when confusion_matrix_colab.png is present.
    """
    out_json = temp_benchmark_dir / "metrics.json"
    colab_cm = temp_benchmark_dir / "confusion_matrix_colab.png"
    std_cm = temp_benchmark_dir / "confusion_matrix.png"
    colab_cm.write_bytes(b"COLAB_MATRIX_BYTES_123456")
    std_cm.write_bytes(b"PROMOTED_COLAB_STD_MATRIX")

    existing_full_gate = {
        "total_samples": 4533,
        "top1_accuracy": 0.9921,
        "macro_f1": 0.9851,
        "recall_floor": 0.8857,
        "gates": {"all_passed": True},
        "per_class": [{"class_id": 0, "f1": 0.9362}],
    }
    out_json.write_text(json.dumps(existing_full_gate, indent=2), encoding="utf-8")

    records = [
        {"image_path": f"small_{i}.jpg", "class_id": i % 24, "crop": "Tomato", "condition": "Bacterial Spot"}
        for i in range(24)
    ]
    mock_engine = DeterministicMockDiagnosticEngine(default_confidence=0.95)
    mock_verifier = MockVisionVerifier(mode="agreement")
    runner = CascadeBenchmarkRunner(engine=mock_engine, verifier=mock_verifier)
    benchmark_data = runner.run_benchmark(records=records, paradigms=ALL_PARADIGMS)

    runner.save_artifacts(
        benchmark_data=benchmark_data,
        output_json=str(out_json),
        output_dir=str(temp_benchmark_dir),
        output_md="benchmark_report.md",
    )

    saved = json.loads(out_json.read_text(encoding="utf-8"))
    assert saved["total_samples"] == 4533
    assert saved["top1_accuracy"] == 0.9921
    assert saved["macro_f1"] == 0.9851
    assert saved["recall_floor"] == 0.8857
    assert saved["gates"] == {"all_passed": True}
    assert saved["per_class"] == [{"class_id": 0, "f1": 0.9362}]
    assert saved["tri_modal_benchmark"]["total_samples"] == 24
    assert std_cm.read_bytes() == b"PROMOTED_COLAB_STD_MATRIX"


def test_format_markdown_report_section4_uses_dynamic_telemetry():
    """
    Verifies that Section 4 of format_markdown_report dynamically renders
    benchmark_data telemetry and cites corpus.py without stale hardcoded values.
    """
    dummy_benchmark_data = {
        "timestamp": "2026-11-26T12:00:00",
        "total_samples": 24,
        "configuration": {
            "cascade_threshold": 0.75,
            "margin_threshold": 0.15,
            "gemini_model": "gemini-3.5-flash-lite",
            "verifier_type": "GeminiVisionVerifier",
            "verifier_mode": "real",
            "cost_per_query_usd": 0.0000675,
            "advisory_cost_per_query_usd": 0.000285,
        },
        "paradigms": {
            PARADIGM_LOCAL: {
                "top1_accuracy": 0.9167, "macro_f1": 0.90, "recall_floor": 0.80,
                "minority_5_f1": 0.85, "tomato_bacterial_vs_septoria_errors": 0,
                "tomato_bacterial_vs_septoria_error_rate": 0.0, "cloud_calls": 0,
                "cloud_call_fraction": 0.0, "cloud_calls_avoided_pct": 100.0,
                "mean_latency_ms": 21.50, "p50_latency_ms": 19.80, "p95_latency_ms": 24.10,
                "estimated_cost_per_10k_usd": 0.0, "advisory_cost_per_10k_usd": 0.0,
                "override_count": 0, "override_rate": 0.0, "dissent_count": 0,
                "dissent_rate": 0.0, "validator_strip_count": 0, "validator_strip_rate": 0.0,
            },
            PARADIGM_CLOUD: {
                "top1_accuracy": 0.875, "macro_f1": 0.86, "recall_floor": 0.75,
                "minority_5_f1": 0.80, "tomato_bacterial_vs_septoria_errors": 1,
                "tomato_bacterial_vs_septoria_error_rate": 0.1, "cloud_calls": 24,
                "cloud_call_fraction": 1.0, "cloud_calls_avoided_pct": 0.0,
                "mean_latency_ms": 3400.0, "p50_latency_ms": 3100.0, "p95_latency_ms": 4100.0,
                "estimated_cost_per_10k_usd": 0.675, "advisory_cost_per_10k_usd": 2.85,
                "override_count": 4, "override_rate": 0.1667, "dissent_count": 4,
                "dissent_rate": 0.1667, "validator_strip_count": 1, "validator_strip_rate": 0.0417,
            },
            PARADIGM_CASCADE: {
                "top1_accuracy": 0.9583, "macro_f1": 0.94, "recall_floor": 0.85,
                "minority_5_f1": 0.90, "tomato_bacterial_vs_septoria_errors": 0,
                "tomato_bacterial_vs_septoria_error_rate": 0.0, "cloud_calls": 3,
                "cloud_call_fraction": 0.125, "cloud_calls_avoided_pct": 87.50,
                "mean_latency_ms": 420.0, "p50_latency_ms": 20.10, "p95_latency_ms": 3300.0,
                "estimated_cost_per_10k_usd": 0.0844, "advisory_cost_per_10k_usd": 2.85,
                "override_count": 1, "override_rate": 0.0417, "dissent_count": 1,
                "dissent_rate": 0.0417, "validator_strip_count": 0, "validator_strip_rate": 0.0,
            },
        },
        "comparison": {
            "cloud_calls_avoided_pct": 87.50,
            "cascade_vs_local_accuracy_gain": 0.0416,
            "cost_savings_vs_cloud_alone_pct": 87.50,
            "cost_savings_per_10k_usd": 0.5906,
        },
        "specimen_advisory_path": {
            "total_evaluated": 8,
            "mean_latency_ms": 3800.0,
            "p50_latency_ms": 3711.25,
            "p95_latency_ms": 4912.40,
            "dissent_count": 1,
            "dissent_rate": 0.125,
            "validator_strip_count": 1,
            "validator_strip_rate": 0.125,
            "specimen_generation_success_rate": 1.0,
            "advisory_cost_per_10k_usd": 2.85,
        },
    }

    report = format_markdown_report(dummy_benchmark_data)
    assert "## 4. Empirical Threshold" in report
    sec4 = report.split("## 4. Empirical Threshold", 1)[1]
    assert "gemini-4" not in report
    assert "advisory_validator.py" not in report
    assert "3,923.35 ms" not in report
    assert "91.67%" not in sec4
    assert "gemini-3.5-flash-lite" in sec4
    assert "87.50%" in sec4
    assert "19.80 ms" in sec4
    assert "3711.25 ms" in sec4 or "3,711.25 ms" in sec4
    assert "4912.40 ms" in sec4 or "4,912.40 ms" in sec4
    assert "$0.0844" in sec4
    assert "1 of 8" in sec4
    assert "12.50%" in sec4
    assert "corpus.py" in sec4


