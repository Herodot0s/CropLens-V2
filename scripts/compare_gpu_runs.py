"""
scripts/compare_gpu_runs.py - Local RTX 3070 vs. Google Colab GPU Benchmark Comparison
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0005, ADR-0029
"""

import json
import argparse
from pathlib import Path
from typing import Dict, Any, List, Optional


KEY_BOTTLENECK_CLASS_IDS = {1, 2, 8, 22}


def _load_json(path: Optional[str]) -> Optional[Dict[str, Any]]:
    if not path:
        return None
    p = Path(path)
    if not p.exists():
        return None
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)


def _compute_minority_5_f1(per_class: List[Dict[str, Any]]) -> float:
    if not per_class:
        return 0.0
    ordered = sorted(per_class, key=lambda item: (item.get("support", 0), item.get("class_id", 0)))
    subset = ordered[: min(5, len(ordered))]
    return sum(item.get("f1", 0.0) for item in subset) / len(subset)


def _fmt_pct(val: float) -> str:
    return f"{val * 100:.2f}%"


def _fmt_delta_pp(new_val: float, old_val: float) -> str:
    diff_pp = (new_val - old_val) * 100.0
    sign = "+" if diff_pp >= 0 else ""
    return f"{sign}{diff_pp:.2f} pp"


def generate_gpu_comparison_report(
    local_metrics_path: str = "reports/metrics.json",
    colab_metrics_path: str = "reports/metrics_colab.json",
    local_telemetry_path: Optional[str] = None,
    colab_telemetry_path: Optional[str] = "reports/training_telemetry_colab.json",
    output_path: str = "reports/gpu_comparison_report.md",
) -> str:
    local_metrics = _load_json(local_metrics_path)
    if local_metrics is None:
        raise FileNotFoundError(f"Local baseline metrics not found: {local_metrics_path}")

    colab_metrics = _load_json(colab_metrics_path)
    if colab_metrics is None:
        raise FileNotFoundError(f"Colab metrics not found: {colab_metrics_path}")

    local_tel = _load_json(local_telemetry_path)
    colab_tel = _load_json(colab_telemetry_path)

    local_label = (
        local_tel.get("hardware", {}).get("device_name", "Local RTX 3070 (8GB)")
        if local_tel
        else "Local RTX 3070 (8GB)"
    )
    colab_label = (
        colab_tel.get("hardware", {}).get("device_name", "Google Colab GPU")
        if colab_tel
        else "Google Colab GPU"
    )

    local_top1 = float(local_metrics.get("top1_accuracy", 0.0))
    colab_top1 = float(colab_metrics.get("top1_accuracy", 0.0))

    local_f1 = float(local_metrics.get("macro_f1", 0.0))
    colab_f1 = float(colab_metrics.get("macro_f1", 0.0))

    local_floor = float(local_metrics.get("recall_floor", 0.0))
    colab_floor = float(colab_metrics.get("recall_floor", 0.0))

    local_per_class = local_metrics.get("per_class", [])
    colab_per_class = colab_metrics.get("per_class", [])

    local_min5 = _compute_minority_5_f1(local_per_class)
    colab_min5 = _compute_minority_5_f1(colab_per_class)

    local_passed = bool(local_metrics.get("gates", {}).get("all_passed", False))
    colab_passed = bool(colab_metrics.get("gates", {}).get("all_passed", False))

    lines: List[str] = []
    lines.append("# CropLens V2: Local GPU vs. Google Colab Benchmark Report")
    lines.append("")
    lines.append(f"- **Local Baseline**: `{local_label}` (`{local_metrics_path}`)")
    lines.append(f"- **Cloud Run**: `{colab_label}` (`{colab_metrics_path}`)")
    lines.append("")

    # Section 1: Executive Summary & Model Acceptance Gate Verdict
    lines.append("## 1. Executive Summary & Model Acceptance Gate Verdict")
    lines.append("")
    lines.append("| Model Acceptance Gate Metric | Target | Local GPU | Google Colab GPU | Delta |")
    lines.append("| :--- | :---: | :---: | :---: | :---: |")
    lines.append(
        f"| **Top-1 Accuracy** | >= 95.00% | {_fmt_pct(local_top1)} | {_fmt_pct(colab_top1)} | {_fmt_delta_pp(colab_top1, local_top1)} |"
    )
    lines.append(
        f"| **Macro F1** | >= 90.00% | {_fmt_pct(local_f1)} | {_fmt_pct(colab_f1)} | {_fmt_delta_pp(colab_f1, local_f1)} |"
    )
    lines.append(
        f"| **Per-Class Recall Floor** | >= 80.00% | {_fmt_pct(local_floor)} | {_fmt_pct(colab_floor)} | {_fmt_delta_pp(colab_floor, local_floor)} |"
    )
    lines.append(
        f"| **Minority-5 F1** (5 lowest-support classes) | — | {_fmt_pct(local_min5)} | {_fmt_pct(colab_min5)} | {_fmt_delta_pp(colab_min5, local_min5)} |"
    )
    lines.append(
        f"| **Overall Acceptance Gate** | All 3 Met | {'**PASSED**' if local_passed else '**FAILED**'} | {'**PASSED**' if colab_passed else '**FAILED**'} | "
        f"{'CLEARED GATE' if (not local_passed and colab_passed) else ('PASSED' if colab_passed else 'NEEDS TUNING')} |"
    )
    lines.append("")

    # Section 2: Hardware & Training Telemetry Comparison
    lines.append("## 2. Hardware & Training Telemetry Comparison")
    lines.append("")
    local_hw = local_tel.get("hardware", {}) if local_tel else {}
    local_hp = local_tel.get("hyperparameters", {}) if local_tel else {}
    local_sum = local_tel.get("summary", {}) if local_tel else {}

    colab_hw = colab_tel.get("hardware", {}) if colab_tel else {}
    colab_hp = colab_tel.get("hyperparameters", {}) if colab_tel else {}
    colab_sum = colab_tel.get("summary", {}) if colab_tel else {}

    def _val_or(val: Any, fallback: str) -> str:
        return str(val) if val not in (None, "") else fallback

    local_vram_cap = f"{local_hw['vram_total_mb']:.0f} MB" if local_hw.get("vram_total_mb") else "8,192 MB (ADR-0003)"
    colab_vram_cap = f"{colab_hw['vram_total_mb']:.0f} MB" if colab_hw.get("vram_total_mb") else "N/A"

    local_peak_vram = f"{local_hw['peak_vram_mb']:.0f} MB" if local_hw.get("peak_vram_mb") else "<= 5,500 MB (ADR-0003)"
    colab_peak_vram = f"{colab_hw['peak_vram_mb']:.0f} MB" if colab_hw.get("peak_vram_mb") else "N/A"

    local_time = f"{local_sum['total_training_time_s']:.1f} s" if local_sum.get("total_training_time_s") else "Not logged"
    colab_time = f"{colab_sum['total_training_time_s']:.1f} s" if colab_sum.get("total_training_time_s") else "N/A"

    colab_epochs = colab_tel.get("epochs", []) if colab_tel else []
    colab_avg_epoch = (
        f"{sum(e.get('epoch_time_s', 0.0) for e in colab_epochs) / len(colab_epochs):.1f} s/epoch"
        if colab_epochs
        else "N/A"
    )
    local_epochs = local_tel.get("epochs", []) if local_tel else []
    local_avg_epoch = (
        f"{sum(e.get('epoch_time_s', 0.0) for e in local_epochs) / len(local_epochs):.1f} s/epoch"
        if local_epochs
        else "Not logged"
    )

    lines.append("| Configuration / Telemetry Field | Local RTX 3070 Baseline | Google Colab Run |")
    lines.append("| :--- | :--- | :--- |")
    lines.append(f"| **Accelerator** | {local_label} | {colab_label} |")
    lines.append(f"| **Total VRAM** | {local_vram_cap} | {colab_vram_cap} |")
    lines.append(f"| **Peak Training VRAM** | {local_peak_vram} | {colab_peak_vram} |")
    lines.append(f"| **Batch Size** | {_val_or(local_hp.get('batch_size'), '8 (default)')} | {_val_or(colab_hp.get('batch_size'), 'N/A')} |")
    lines.append(
        f"| **Max Train Samples / Class** | {_val_or(local_hp.get('max_train_samples'), '1500 (default)')} | "
        f"{_val_or(colab_hp.get('max_train_samples'), 'All (uncapped)' if colab_hp else 'N/A')} |"
    )
    lines.append(f"| **Fine-Tune Epochs** | {_val_or(local_hp.get('finetune_epochs'), '8 (default)')} | {_val_or(colab_hp.get('finetune_epochs'), 'N/A')} |")
    lines.append(
        f"| **Effective Backbone / Head LR** | "
        f"{local_hp.get('effective_base_lr', 1e-4):.2e} / {local_hp.get('effective_head_lr', 1e-3):.2e} | "
        f"{colab_hp.get('effective_base_lr', 0):.2e} / {colab_hp.get('effective_head_lr', 0):.2e} |"
        if colab_hp
        else f"| **Effective Backbone / Head LR** | 1.00e-04 / 1.00e-03 | N/A |"
    )
    lines.append(
        f"| **Checkpoint Selection** | {_val_or(local_hp.get('selection_metric'), 'val_acc (legacy)')} | "
        f"{_val_or(colab_hp.get('selection_metric'), 'gate')} |"
    )
    lines.append(f"| **Avg Fine-Tune Epoch Time** | {local_avg_epoch} | {colab_avg_epoch} |")
    lines.append(f"| **Total Training Time** | {local_time} | {colab_time} |")
    lines.append("")

    # Section 3: 24-Class Per-Class Recall & F1 Delta Table
    lines.append("## 3. 24-Class Per-Class Recall & F1 Delta Table")
    lines.append("")
    lines.append("Classes marked with `[*]` were key recall bottlenecks in the local RTX 3070 baseline.")
    lines.append("")
    lines.append("| ID | Crop | Condition | Support | Local Recall | Colab Recall | Recall Delta | Local F1 | Colab F1 | Colab Gate (>=80%) |")
    lines.append("| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |")

    local_by_id = {int(c["class_id"]): c for c in local_per_class}
    colab_by_id = {int(c["class_id"]): c for c in colab_per_class}
    all_ids = sorted(set(local_by_id.keys()) | set(colab_by_id.keys()))

    for cid in all_ids:
        lc = local_by_id.get(cid, {})
        cc = colab_by_id.get(cid, {})
        crop = cc.get("crop") or lc.get("crop") or "Unknown"
        cond = cc.get("condition") or lc.get("condition") or "Unknown"
        support = cc.get("support", lc.get("support", 0))
        lr_val = float(lc.get("recall", 0.0))
        cr_val = float(cc.get("recall", 0.0))
        lf_val = float(lc.get("f1", 0.0))
        cf_val = float(cc.get("f1", 0.0))
        tag = " `[*]`" if cid in KEY_BOTTLENECK_CLASS_IDS else ""
        gate_str = "PASS" if cr_val >= 0.80 else "**FAIL**"
        lines.append(
            f"| {cid} | {crop} | {cond}{tag} | {support} | {_fmt_pct(lr_val)} | {_fmt_pct(cr_val)} | "
            f"{_fmt_delta_pp(cr_val, lr_val)} | {_fmt_pct(lf_val)} | {_fmt_pct(cf_val)} | {gate_str} |"
        )
    lines.append("")

    # Section 4: Promotion Command
    lines.append("## 4. Production Promotion Command")
    lines.append("")
    if colab_passed:
        lines.append("All three Model Acceptance Gate targets passed on the Google Colab artifact. Promote it locally with:")
    else:
        lines.append("Colab artifact did not clear every gate yet. Once a Colab run clears `all_passed == True`, promote it with:")
    lines.append("")
    lines.append("```powershell")
    lines.append("# 1. Promote Colab TorchScript artifact to production runtime path (after copying from Google Drive)")
    lines.append("Copy-Item croplens_dinov3_vitb16_512_colab.pt croplens_dinov3_vitb16_512.pt -Force")
    lines.append("Copy-Item reports/metrics_colab.json reports/metrics.json -Force")
    lines.append("")
    lines.append("# 2. Verify local RTX 3070 inference parity & diagnostic test suite")
    lines.append('C:\\Users\\Brittol\\AppData\\Local\\Python\\bin\\python.exe -m pytest tests/test_diagnostic_engine.py tests/test_train.py -v')
    lines.append("```")
    lines.append("")

    report_text = "\n".join(lines)
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    with open(out_file, "w", encoding="utf-8") as f:
        f.write(report_text)

    print(f"Comparison report written to: {out_file}")
    return report_text


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Compare Local GPU vs Google Colab CropLens evaluation runs")
    parser.add_argument("--local-metrics", type=str, default="reports/metrics.json")
    parser.add_argument("--colab-metrics", type=str, default="reports/metrics_colab.json")
    parser.add_argument("--local-telemetry", type=str, default=None)
    parser.add_argument("--colab-telemetry", type=str, default="reports/training_telemetry_colab.json")
    parser.add_argument("--output", type=str, default="reports/gpu_comparison_report.md")
    return parser


def main() -> None:
    parser = build_arg_parser()
    args = parser.parse_args()
    generate_gpu_comparison_report(
        local_metrics_path=args.local_metrics,
        colab_metrics_path=args.colab_metrics,
        local_telemetry_path=args.local_telemetry,
        colab_telemetry_path=args.colab_telemetry,
        output_path=args.output,
    )


if __name__ == "__main__":
    main()
