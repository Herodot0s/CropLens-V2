import json
import re
from pathlib import Path
import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent


def parse_typescript_object(ts_text: str, object_name: str) -> dict[str, str]:
    """
    Extracts key-value pairs from an exported object in a TypeScript file.
    Matches lines like: "key.name": "value",
    """
    pattern = rf"export const {object_name}\s*(?::\s*[^=]+)?\s*=\s*\{{([^}}]+)\}}"
    match = re.search(pattern, ts_text, re.DOTALL)
    assert match, f"Object {object_name} not found in TypeScript source"

    block = match.group(1)
    kv_pattern = re.compile(r'^"([^"]+)"\s*:\s*"(.*)"$')
    result = {}
    for raw_line in block.splitlines():
        line = raw_line.strip().rstrip(",")
        kv_match = kv_pattern.match(line)
        if kv_match:
            val = kv_match.group(2).replace("\\u007D", "}").replace("\\u0027", "'")
            result[kv_match.group(1)] = val
    return result


@pytest.fixture(scope="module")
def i18n_source():
    path = REPO_ROOT / "web" / "src" / "lib" / "i18n.ts"
    assert path.exists(), f"i18n file missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def advisories_data():
    path = REPO_ROOT / "advisories.json"
    assert path.exists(), f"advisories.json missing at {path}"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def corpus_taxonomy_data():
    path = REPO_ROOT / "web" / "src" / "generated" / "corpus-taxonomy.json"
    assert path.exists(), f"corpus-taxonomy.json missing at {path}"
    return json.loads(path.read_text(encoding="utf-8"))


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
    assert en_dict.get("nav.classes") == "Classes"
    assert en_dict.get("dock.classes") == "Classes"
    assert en_dict.get("dock.guide") == "Classes"


def test_i18n_plain_language_en_and_scoped_fil_guide_and_history_keys(i18n_source):
    en_dict = parse_typescript_object(i18n_source, "en")
    fil_dict = parse_typescript_object(i18n_source, "fil")

    assert en_dict["crop.tomato"] == "Tomato"
    assert en_dict["crop.eggplant"] == "Eggplant"
    assert en_dict["crop.okra"] == "Okra"
    assert fil_dict["crop.tomato"] == "Kamatis"
    assert fil_dict["crop.eggplant"] == "Talong"
    assert fil_dict["crop.okra"] == "Okra"

    assert en_dict["auth.emailLabel"] == "Email Address"
    assert en_dict["auth.emailPlaceholder"] == "farmer@qcu.edu.ph or personal email"
    assert en_dict["auth.institutionalSeal"] == "QCU Urban Farming Community"
    assert "organic pest and disease remedies" in en_dict["home.subheadline"]

    for key in (
        "classes.eyebrow",
        "classes.title",
        "classes.subtitle",
        "classes.searchPlaceholder",
        "classes.allCrops",
        "classes.allCategories",
        "classes.categoryFungal",
        "classes.categoryViralPests",
        "classes.categoryBacterial",
        "classes.categoryHealthy",
        "classes.showingCount",
        "classes.reset",
        "classes.emptyTitle",
        "classes.emptyDesc",
        "classes.showAll",
        "classes.inspectCta",
        "classes.dispatchTitle",
        "classes.dispatchDesc",
        "classes.scanCropCta",
        "classes.prev",
        "classes.next",
        "history.archiveEyebrow",
        "history.title",
        "history.subtitle",
        "history.allCrops",
        "history.recordsCount",
    ):
        assert key in en_dict and len(en_dict[key].strip()) > 0, f"Missing en key {key}"
        assert key in fil_dict and len(fil_dict[key].strip()) > 0, f"Missing fil key {key}"
        assert en_dict[key] != fil_dict[key], f"Expected distinct fil translation for {key}"


    for key in (
        "sources.title",
        "sources.attribution",
        "sources.provenanceSpecimenLive",
        "sources.excerptPage",
        "sources.jumpToSourceAria",
    ):
        assert key in en_dict and len(en_dict[key].strip()) > 0, f"Missing en key {key}"
        assert key in fil_dict and len(fil_dict[key].strip()) > 0, f"Missing fil key {key}"
        assert en_dict[key] != fil_dict[key], f"Expected distinct fil translation for {key}"
    assert en_dict["sources.title"] == "Philippine Sources"
    assert fil_dict["sources.title"] == "Mga Sanggunian"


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


def test_botanical_taxonomy_present_and_complete(i18n_source, advisories_data, corpus_taxonomy_data):
    assert "export function getVernacularTitle" in i18n_source
    assert "export function getScientificName" in i18n_source

    assert corpus_taxonomy_data["canonicalCrops"] == ["Tomato", "Eggplant", "Okra"]
    assert corpus_taxonomy_data["cropAliases"] == {
        "tomato": "Tomato",
        "kamatis": "Tomato",
        "eggplant": "Eggplant",
        "talong": "Eggplant",
        "okra": "Okra",
    }
    assert set(corpus_taxonomy_data["autoCropAliases"]) >= {"", "auto", "none", "awtomatiko"}
    assert corpus_taxonomy_data["legacyHealthyAliases"] == [
        "Fresh Healthy Leaf",
        "Fresh Tomato Leaf",
    ]

    classes = corpus_taxonomy_data["classes"]
    assert len(classes) == 24

    expected_classes = advisories_data["classes"]
    for idx in range(24):
        entry = expected_classes[str(idx)]
        composite_key = f"{entry['crop']}::{entry['condition']}"
        assert composite_key in classes, f"Missing {composite_key} in corpus-taxonomy.json"
        taxon = classes[composite_key]
        assert taxon["classId"] == idx
        for field in (
            "crop",
            "crop_fil",
            "condition",
            "condition_en",
            "condition_fil",
            "vernacular_name",
            "scientific_name",
        ):
            assert taxon[field] == entry[field]
        assert isinstance(taxon["isHealthy"], bool)

    all_scientific = " ".join(t["scientific_name"] for t in classes.values())
    assert "Solanum melongena" in all_scientific
    assert "Abelmoschus esculentus" in all_scientific
    assert "Solanum lycopersicum" in all_scientific

    # (crop, condition) disambiguation for shared condition names
    eggplant_cls = classes["Eggplant::Cercospora Leaf Spot"]
    okra_cls = classes["Okra::Cercospora Leaf Spot"]
    assert eggplant_cls["scientific_name"] == "Cercospora melongenae Welles"
    assert okra_cls["scientific_name"] == "Cercospora abelmoschi / Cercospora malayensis"
    assert eggplant_cls["vernacular_name"] != okra_cls["vernacular_name"]
    assert eggplant_cls["classId"] != okra_cls["classId"]

    ood_expected = advisories_data["ood_recapture"]
    ood_actual = corpus_taxonomy_data["oodRecapture"]
    for field in (
        "crop",
        "crop_fil",
        "condition",
        "condition_en",
        "condition_fil",
        "vernacular_name",
        "scientific_name",
    ):
        assert ood_actual[field] == ood_expected[field]
    assert ood_actual["isHealthy"] is False


def test_i18n_diagnostic_distinctness_and_qc_taglish_denylist(i18n_source):
    """Enforces en != fil distinctness and blocks archaic/textbook phrasing, jargon, and 'lunas' outside disclaimer."""
    en_dict = parse_typescript_object(i18n_source, "en")
    fil_dict = parse_typescript_object(i18n_source, "fil")

    en_json_path = REPO_ROOT / "web" / "src" / "locales" / "en.json"
    fil_json_path = REPO_ROOT / "web" / "src" / "locales" / "fil.json"
    en_json = json.loads(en_json_path.read_text(encoding="utf-8"))
    fil_json = json.loads(fil_json_path.read_text(encoding="utf-8"))

    assert en_json == en_dict, "web/src/locales/en.json must strictly match i18n.ts en"
    assert fil_json == fil_dict, "web/src/locales/fil.json must strictly match i18n.ts fil"

    allowed_identical_fil_keys = {
        "crop.okra",
        "history.okra",
        "common.filipino",
        "common.online",
    }
    identical = [
        k for k, v in fil_dict.items()
        if k not in allowed_identical_fil_keys and v.strip() == en_dict.get(k, "").strip()
    ]
    assert identical == [], f"Expected distinct fil translation vs en for keys: {identical}"

    banned_fil_patterns = (
        r"\bmaagang\s+salot\b",
        r"\bbakteryal\s+na\s+batik\b",
        r"\bpagkahiwalay\b",
        r"\bnag-iinit\b",
        r"\bsalain\b",
        r"\bkumpiyansa\b",
        r"\bmaalinsangan\b",
        r"\bmahalumigmig\b",
        r"\bmapusyaw\b",
        r"\btsokolateng\s+batik\b",
        r"\bsisidlan\s+ng\s+binhi\b",
        r"\bkapaki-pakinabang\s+na\s+mikrobyo\b",
        r"\bpungusin\b",
        r"\bsalot\b",
        r"\bmagsagawa\b",
        r"\bpakisuri\b",
        r"\blagda\b",
        r"\bgamutan\b",
        r"\bpananim\b",
        r"\bpinagbatayang\s+sanggunian\b",
        r"\baking\s+profile\b",
        r"\bpycnidia\b",
        r"\bchlorotic\s+halo\b",
        r"\bwater-soaked\s+lesions?\b",
        r"\btagalog\b",
        r"\btaglish\b",
        r"\((?:High|Moderate|Low|Language|English|Sources|Reference basis|Spot Diameter|Kusa)\)",
        r"\((?:Batik sa Dahon|Pagkalanta ng Dahon|Walang Sakit)\)",
        r"\b(?:Amag \(Fungal\)|Bakterya \(Bacterial\))\b",
    )

    for source_name, dictionary in (("i18n.ts fil", fil_dict), ("locales/fil.json", fil_json)):
        for key, val in dictionary.items():
            for pattern in banned_fil_patterns:
                assert not re.search(pattern, val, re.IGNORECASE), (
                    f"{source_name} key '{key}' matches banned pattern '{pattern}': {val!r}"
                )
            if re.search(r"\bsanggunian\b", val, re.IGNORECASE):
                assert key == "sources.title" and val.strip() == "Mga Sanggunian", (
                    f"{source_name} key '{key}' uses prohibited 'sanggunian' outside sources.title: {val!r}"
                )
            if re.search(r"\blunas\b", val, re.IGNORECASE):
                assert key in {"ipm.disclaimer", "rx.notes"}, (
                    f"{source_name} key '{key}' uses prohibited 'lunas' outside disclaimer: {val!r}"
                )
                assert "hindi garantisadong diagnosis o lunas" in val.lower(), (
                    f"{source_name} key '{key}' must keep 'lunas' strictly inside non-guarantee disclaimer: {val!r}"
                )
                assert len(re.findall(r"\blunas\b", val, re.IGNORECASE)) == 1
