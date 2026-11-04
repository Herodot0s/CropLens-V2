import re
from pathlib import Path
import pytest


def parse_typescript_object(ts_text: str, object_name: str) -> dict[str, str]:
    """
    Extracts key-value pairs from an exported object in a TypeScript file.
    Matches lines like: "key.name": "value",
    """
    pattern = rf"export const {object_name}\s*(?::\s*[^=]+)?\s*=\s*\{{([^}}]+)\}}"
    match = re.search(pattern, ts_text, re.DOTALL)
    assert match, f"Object {object_name} not found in TypeScript source"

    block = match.group(1)
    # Match entries like: "nav.home": "Home" or 'nav.home': 'Home'
    kv_pattern = re.compile(r'["\']([^"\']+)["\']\s*:\s*["\']([^"\']*)["\']')
    result = {}
    for line in block.splitlines():
        line = line.strip()
        kv_match = kv_pattern.search(line)
        if kv_match:
            result[kv_match.group(1)] = kv_match.group(2)
    return result


@pytest.fixture(scope="module")
def i18n_source():
    path = Path("web/src/lib/i18n.ts")
    assert path.exists(), f"i18n file missing at {path}"
    return path.read_text(encoding="utf-8")


def test_i18n_scoped_key_contracts(i18n_source):
    """
    ADR 0025: Contract test verifying scoped diagnostic vernacular localization.
    fil dictionary must only contain diagnostic/remediation keys; shell keys default to en.
    """
    en_dict = parse_typescript_object(i18n_source, "en")
    fil_dict = parse_typescript_object(i18n_source, "fil")

    en_keys = set(en_dict.keys())
    fil_keys = set(fil_dict.keys())

    assert len(en_keys) > 0, "English dictionary must not be empty"
    assert len(fil_keys) > 0, "Filipino dictionary must not be empty"

    extra_in_fil = fil_keys - en_keys
    assert extra_in_fil == set(), f"Keys in Filipino dictionary not in English: {extra_in_fil}"

    # Verify shell keys are absent from fil
    prohibited_in_fil = [
        k for k in fil_keys
        if k.startswith("nav.")
        or k.startswith("auth.")
        or k.startswith("admin.")
        or k.startswith("guidelines.")
        or k.startswith("home.")
    ]
    assert prohibited_in_fil == [], f"Non-diagnostic shell keys found in fil: {prohibited_in_fil}"


def test_i18n_required_navigation_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "nav.home",
        "nav.scan",
        "nav.history",
        "nav.admin",
        "nav.login",
        "nav.logout",
        "nav.tagline",
    ]
    for key in required:
        assert key in en_dict, f"Missing required navigation key: {key}"
        assert len(en_dict[key].strip()) > 0, f"Empty value for key {key}"


def test_i18n_required_crop_species_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "crop.auto",
        "crop.tomato",
        "crop.eggplant",
        "crop.okra",
    ]
    for key in required:
        assert key in en_dict, f"Missing required crop species key: {key}"


def test_i18n_required_scan_and_viewfinder_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "scan.title",
        "scan.subtitle",
        "scan.cameraInstruction",
        "scan.frameLeaf",
        "scan.avoidFruit",
        "scan.lighting",
        "scan.shutter",
        "scan.upload",
    ]
    for key in required:
        assert key in en_dict, f"Missing required scan/viewfinder key: {key}"


def test_i18n_required_photography_guidelines_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "guidelines.title",
        "guidelines.centering",
        "guidelines.lighting",
        "guidelines.distance",
        "guidelines.singleLeaf",
    ]
    for key in required:
        assert key in en_dict, f"Missing required guidelines key: {key}"


def test_i18n_required_ood_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "ood.title",
        "ood.subtitle",
        "ood.reason",
        "ood.recapture",
        "ood.tips",
    ]
    for key in required:
        assert key in en_dict, f"Missing required OOD key: {key}"


def test_i18n_required_phased_ipm_remediation_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "ipm.sanitationTitle",
        "ipm.organicTitle",
        "ipm.chemicalTitle",
        "ipm.urgencyImmediate",
        "ipm.urgencyMedium",
        "ipm.urgencyControlled",
    ]
    for key in required:
        assert key in en_dict, f"Missing required IPM remediation key: {key}"


def test_i18n_required_prescription_card_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    required = [
        "rx.title",
        "rx.subtitle",
        "rx.printButton",
        "rx.confidenceScore",
        "rx.modelVerifier",
        "rx.notes",
    ]
    for key in required:
        assert key in en_dict, f"Missing required Prescription Card key: {key}"


def test_botanical_taxonomy_present_and_complete(i18n_source):
    assert "BOTANICAL_TAXONOMY" in i18n_source
    assert "getVernacularTitle" in i18n_source
    assert "getScientificName" in i18n_source
    assert "Solanum melongena" in i18n_source
    assert "Abelmoschus esculentus" in i18n_source
    assert "Solanum lycopersicum" in i18n_source
