"""
scripts/sync_web_corpus.py - Synchronize Curated Advisory Corpus to Web JSON Artifacts
CropLens V2 - Ticket 02 (ADR-0021, ADR-0025, ADR-0026, ADR-0030)
"""

import argparse
import json
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional, Tuple, Union

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from corpus import (
    AUTO_CROP_ALIASES,
    CROP_ALIASES,
    LEGACY_HEALTHY_ALIASES,
    AdvisoryCorpus,
    is_healthy_condition,
)

DEFAULT_ADVISORIES_PATH = REPO_ROOT / "advisories.json"
DEFAULT_TAXONOMY_PATH = REPO_ROOT / "web" / "src" / "generated" / "corpus-taxonomy.json"
DEFAULT_ADVISORIES_OUTPUT_PATH = REPO_ROOT / "web" / "src" / "generated" / "corpus-advisories.json"

_CANONICAL_CROP_ORDER: Tuple[str, ...] = ("Tomato", "Eggplant", "Okra")


def build_web_corpus_artifacts(
    advisories_path: Union[str, Path] = DEFAULT_ADVISORIES_PATH,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """
    Compiles advisories.json via AdvisoryCorpus into deterministic
    (taxonomy_payload, advisories_payload) dictionaries for the web workspace.
    """
    corpus = AdvisoryCorpus(advisories_path)

    known_crops = corpus.get_known_crops()
    canonical_crops = [c for c in _CANONICAL_CROP_ORDER if c in known_crops] + [
        c for c in known_crops if c not in _CANONICAL_CROP_ORDER
    ]

    classes_by_key: Dict[str, Dict[str, Any]] = {}
    for taxon in corpus.get_all_class_taxonomies():
        composite_key = f"{taxon['crop']}::{taxon['condition']}"
        classes_by_key[composite_key] = taxon

    raw_ood = corpus.get_ood_taxonomy()
    ood_recapture_taxonomy = {
        "crop": raw_ood["crop"],
        "crop_fil": raw_ood["crop_fil"],
        "condition": raw_ood["condition"],
        "condition_en": raw_ood["condition_en"],
        "condition_fil": raw_ood["condition_fil"],
        "vernacular_name": raw_ood["vernacular_name"],
        "scientific_name": raw_ood["scientific_name"],
        "category": None,
        "isHealthy": is_healthy_condition(raw_ood["condition"]),
    }

    taxonomy_payload: Dict[str, Any] = {
        "canonicalCrops": canonical_crops,
        "cropAliases": dict(CROP_ALIASES),
        "autoCropAliases": list(AUTO_CROP_ALIASES),
        "legacyHealthyAliases": list(LEGACY_HEALTHY_ALIASES),
        "classes": classes_by_key,
        "oodRecapture": ood_recapture_taxonomy,
    }

    advisories_payload: Dict[str, Any] = {
        "classes": corpus.get_all_catalog_entries(),
        "oodRecapture": corpus.build_ood_fallback_advisory(),
    }

    return taxonomy_payload, advisories_payload


def format_json_artifact(payload: Dict[str, Any]) -> str:
    """Serializes payload to deterministic LF-normalized UTF-8 JSON with trailing newline."""
    return (json.dumps(payload, indent=2, ensure_ascii=False) + "\n").replace("\r\n", "\n")


def _read_normalized_utf8(path: Path) -> Optional[str]:
    if not path.exists():
        return None
    return path.read_bytes().decode("utf-8").replace("\r\n", "\n")


def sync_web_corpus(
    advisories_path: Union[str, Path] = DEFAULT_ADVISORIES_PATH,
    taxonomy_output_path: Union[str, Path] = DEFAULT_TAXONOMY_PATH,
    advisories_output_path: Union[str, Path] = DEFAULT_ADVISORIES_OUTPUT_PATH,
    check: bool = False,
) -> bool:
    """
    Generates or verifies checked-in web corpus JSON artifacts against advisories.json.
    When check=True, returns True iff both output files exist and match byte-for-byte (LF).
    """
    taxonomy_payload, advisories_payload = build_web_corpus_artifacts(advisories_path)
    expected_taxonomy = format_json_artifact(taxonomy_payload)
    expected_advisories = format_json_artifact(advisories_payload)

    tax_path = Path(taxonomy_output_path)
    adv_path = Path(advisories_output_path)

    if check:
        return (
            _read_normalized_utf8(tax_path) == expected_taxonomy
            and _read_normalized_utf8(adv_path) == expected_advisories
        )

    for target_path, content in (
        (tax_path, expected_taxonomy),
        (adv_path, expected_advisories),
    ):
        target_path.parent.mkdir(parents=True, exist_ok=True)
        with open(target_path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)

    return True


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Synchronize advisories.json via corpus.py into checked-in web JSON artifacts."
    )
    parser.add_argument(
        "--advisories",
        type=Path,
        default=DEFAULT_ADVISORIES_PATH,
        help="Path to advisories.json",
    )
    parser.add_argument(
        "--taxonomy-out",
        type=Path,
        default=DEFAULT_TAXONOMY_PATH,
        help="Output path for client-safe corpus-taxonomy.json",
    )
    parser.add_argument(
        "--advisories-out",
        type=Path,
        default=DEFAULT_ADVISORIES_OUTPUT_PATH,
        help="Output path for server-only corpus-advisories.json",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Verify checked-in web artifacts match advisories.json without modifying files.",
    )
    args = parser.parse_args(argv)

    ok = sync_web_corpus(
        advisories_path=args.advisories,
        taxonomy_output_path=args.taxonomy_out,
        advisories_output_path=args.advisories_out,
        check=args.check,
    )
    if args.check and not ok:
        print(
            "Web corpus artifact drift detected. Run: py scripts/sync_web_corpus.py",
            file=sys.stderr,
        )
        return 1

    action = "verified" if args.check else "synchronized"
    print(f"Web corpus artifacts {action}: {args.taxonomy_out}, {args.advisories_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
