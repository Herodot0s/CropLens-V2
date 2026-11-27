"""
tests/test_scoped_bilingual_localization.py - Scoped Bilingual Localization Contract Test Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System

Validates system contracts for scoped English-default web shell and bilingual diagnostic findings:
1. English-Default Web App Shell:
   - Root layout (<html lang="en">) defaults to English.
   - LanguageProvider configures appLanguage="en", initializes diagnosticLanguage="en",
     and routes global t() through the English dictionary.
   - Navbar no longer contains the global site-wide [EN | FIL] toggle pill.
   - Navigation, viewfinder HUD instructions, photography guidelines, crop selector filters,
     and admin dashboard copy strictly default to English.
2. Scoped Diagnostic & Remediation Language Switcher:
   - DiagnosticLanguageToggle component exists with data-testid contracts, accessible aria-labels,
     and interactive [EN | FIL] buttons.
   - Connects to scoped setDiagnosticLanguage/diagnosticLanguage context.
3. Diagnostic Findings & Phased Remediation Coverage:
   - All 21 pathology classes + 3 healthy classes (24 total) + OOD recapture have complete
     botanical taxonomy, English canonical titles, and Tagalog vernacular names.
   - All conditions provide 100% complete, non-empty Phased IPM Remediation directives across
     all 3 tiers: Cultural Sanitation, Organic Solutions, and DA Chemical Controls.
   - IPM phase headers and urgency tier badges have 100% complete bilingual parity.
4. i18n Parity & Regression Safety:
   - 100% key parity between en and fil dictionaries in web/src/lib/i18n.ts.
   - Zero missing keys, zero empty translations.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
from pathlib import Path
from typing import Any, Dict, Set

import pytest


# =========================================================================
# Paths & Fixtures
# =========================================================================

REPO_ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = REPO_ROOT / "web"
APP_DIR = WEB_DIR / "src" / "app"
LIB_DIR = WEB_DIR / "src" / "lib"
COMPONENTS_DIR = WEB_DIR / "src" / "components"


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
    result: dict[str, str] = {}
    for raw_line in block.splitlines():
        line = raw_line.strip().rstrip(",")
        kv_match = kv_pattern.match(line)
        if kv_match:
            val = kv_match.group(2).replace("\\u007D", "}").replace("\\u0027", "'")
            result[kv_match.group(1)] = val
    return result


@pytest.fixture(scope="module")
def layout_source() -> str:
    path = APP_DIR / "layout.tsx"
    assert path.exists(), f"layout.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def navbar_source() -> str:
    path = COMPONENTS_DIR / "navbar.tsx"
    assert path.exists(), f"navbar.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def language_provider_source() -> str:
    path = COMPONENTS_DIR / "language-provider.tsx"
    assert path.exists(), f"language-provider.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def diagnostic_toggle_source() -> str:
    path = COMPONENTS_DIR / "diagnostic-language-toggle.tsx"
    assert path.exists(), f"diagnostic-language-toggle.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def i18n_source() -> str:
    path = LIB_DIR / "i18n.ts"
    assert path.exists(), f"i18n.ts missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def advisories_data() -> dict[str, Any]:
    path = REPO_ROOT / "advisories.json"
    assert path.exists(), f"advisories.json missing at {path}"
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@pytest.fixture(scope="module")
def corpus_taxonomy_data() -> dict[str, Any]:
    path = WEB_DIR / "src" / "generated" / "corpus-taxonomy.json"
    assert path.exists(), f"corpus-taxonomy.json missing at {path}"
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@pytest.fixture(scope="module")
def scan_page_source() -> str:
    from tests.test_web_pwa_arkui import read_scan_page_composite_source
    return read_scan_page_composite_source()


@pytest.fixture(scope="module")
def phased_remediation_source() -> str:
    path = COMPONENTS_DIR / "phased-remediation.tsx"
    assert path.exists(), f"phased-remediation.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def prescription_dialog_source() -> str:
    path = COMPONENTS_DIR / "prescription-card-dialog.tsx"
    assert path.exists(), f"prescription-card-dialog.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def diagnosis_workstation_source() -> str:
    path = APP_DIR / "scan" / "_components" / "DiagnosisWorkstation.tsx"
    assert path.exists(), f"DiagnosisWorkstation.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def history_page_source() -> str:
    path = APP_DIR / "history" / "page.tsx"
    assert path.exists(), f"history/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def home_page_source() -> str:
    path = APP_DIR / "page.tsx"
    assert path.exists(), f"page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def login_page_source() -> str:
    path = APP_DIR / "auth" / "login" / "page.tsx"
    assert path.exists(), f"auth/login/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def register_page_source() -> str:
    path = APP_DIR / "auth" / "register" / "page.tsx"
    assert path.exists(), f"auth/register/page.tsx missing at {path}"
    return path.read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def lib_dir() -> Path:
    return LIB_DIR


# =========================================================================
# 1. English-Default Web App Shell Contract
# =========================================================================

class TestEnglishDefaultWebAppShell:
    """
    Contract assertions ensuring the entire web application shell interface
    defaults strictly to English, while eliminating the global site-wide EN|FIL toggle.
    """

    def test_root_layout_html_lang_english(self, layout_source: str):
        """
        Root layout must set HTML language attribute to English ('en') and use plain farmer footer copy.
        """
        assert '<html lang="en"' in layout_source, (
            "Root layout in web/src/app/layout.tsx must render <html lang=\"en\">"
        )
        assert "Leaf Disease &amp; Pest Guide &bull; Practical 3-Step IPM Care" in layout_source
        assert "DINOv3 ViT-B/16 Metric Taxonomy" not in layout_source

    def test_auth_pages_open_email_labels_and_dock_clearance(
        self, login_page_source: str, register_page_source: str
    ):
        for src in (login_page_source, register_page_source):
            assert "Campus Email Address" not in src
            assert "campus email address" not in src
            assert "Email Address" in src
            assert "farmer@qcu.edu.ph or personal email" in src
            assert "pb-24 md:pb-10" in src

    def test_language_provider_defaults_to_english(self, language_provider_source: str):
        """
        LanguageProvider must enforce English default for appLanguage, initialize
        diagnosticLanguage to 'en', and set document.documentElement.lang = 'en'.
        """
        assert 'appLanguage: "en"' in language_provider_source, (
            "LanguageProvider must specify appLanguage as 'en'"
        )
        assert 'useState<Language>("en")' in language_provider_source, (
            "LanguageProvider state must initialize with 'en'"
        )
        assert 'document.documentElement.lang = "en"' in language_provider_source, (
            "LanguageProvider must establish document.documentElement.lang as 'en'"
        )
        # Verify app-shell translation helper 't' defaults to English
        assert 'translate(key, "en"' in language_provider_source, (
            "Global t() helper in LanguageProvider must translate app shell keys in English"
        )

    def test_navbar_no_longer_contains_site_wide_toggle(self, navbar_source: str):
        """
        Navbar header must NOT contain the global site-wide [EN | FIL] toggle pill.
        """
        assert 'aria-label="Language selector"' not in navbar_source, (
            "Navbar must not contain a whole-site 'Language selector' toggle group"
        )
        assert 'Switch language to English' not in navbar_source, (
            "Navbar must not contain global 'Switch language to English' button"
        )
        assert 'Lumipat sa wikang Filipino' not in navbar_source, (
            "Navbar must not contain global 'Lumipat sa wikang Filipino' button"
        )
        # Ensure navbar does not invoke language mutating actions
        assert 'setLanguage(' not in navbar_source, (
            "Navbar must not mutate language state directly"
        )
        assert 'setDiagnosticLanguage(' not in navbar_source, (
            "Navbar must not contain diagnostic language switchers"
        )

    def test_landing_hero_no_longer_contains_toggle(self, home_page_source: str):
        """
        Landing page hero must NOT contain DiagnosticLanguageToggle under ADR 0025.
        """
        assert "DiagnosticLanguageToggle" not in home_page_source, (
            "Landing page hero in web/src/app/page.tsx must not import or render DiagnosticLanguageToggle"
        )

    def test_auth_pages_no_longer_contain_toggle(
        self, login_page_source: str, register_page_source: str
    ):
        """
        Authentication pages (/auth/login, /auth/register) must NOT contain DiagnosticLanguageToggle under ADR 0025.
        """
        assert "DiagnosticLanguageToggle" not in login_page_source, (
            "Login page must not import or render DiagnosticLanguageToggle"
        )
        assert "DiagnosticLanguageToggle" not in register_page_source, (
            "Register page must not import or render DiagnosticLanguageToggle"
        )

    def test_scan_page_prescan_header_no_longer_contains_toggle(self, scan_page_source: str):
        """
        Pre-scan intake header in scan/page.tsx must NOT contain DiagnosticLanguageToggle under ADR 0025.
        """
        # The header wrapper around Foliar Leaf Scanner must not render DiagnosticLanguageToggle
        header_section = scan_page_source.split('{!result ?')[0]
        assert "<DiagnosticLanguageToggle" not in header_section, (
            "Pre-scan intake header above {!result ?} must not render <DiagnosticLanguageToggle"
        )

    def test_navigation_keys_default_to_english(self, i18n_source: str):
        """
        All navigation keys must be present and provide valid English copy.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        nav_keys = [
            "nav.home",
            "nav.scan",
            "nav.history",
            "nav.admin",
            "nav.login",
            "nav.logout",
            "nav.tagline",
        ]
        for key in nav_keys:
            assert key in en_dict, f"Missing navigation key: {key}"
            assert len(en_dict[key].strip()) > 0, f"Empty value for {key}"

        assert en_dict["nav.home"] == "Home"
        assert en_dict["nav.scan"] == "Scan Leaf"
        assert en_dict["nav.history"] == "History"
        assert en_dict["nav.admin"] == "Admin"

    def test_viewfinder_instructions_default_to_english(self, i18n_source: str):
        """
        Optical camera viewfinder instructions and HUD must default to English.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        viewfinder_keys = [
            "scan.title",
            "scan.subtitle",
            "scan.cameraInstruction",
            "scan.frameLeaf",
            "scan.avoidFruit",
            "scan.lighting",
            "scan.shutter",
            "scan.upload",
        ]
        for key in viewfinder_keys:
            assert key in en_dict, f"Missing viewfinder key: {key}"
            val = en_dict[key].strip()
            assert len(val) > 0, f"Empty viewfinder copy for {key}"
            assert not any(tag in val.lower() for tag in ["dahon", "kunan", "itapat"]), (
                f"Viewfinder key {key} contains Tagalog text instead of English: '{val}'"
            )

    def test_photography_guidelines_default_to_english(self, i18n_source: str):
        """
        Photography guidelines and leaf isolation directives must default to English.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        guideline_keys = [
            "guidelines.title",
            "guidelines.centering",
            "guidelines.lighting",
            "guidelines.distance",
            "guidelines.singleLeaf",
        ]
        for key in guideline_keys:
            assert key in en_dict, f"Missing photography guidelines key: {key}"
            val = en_dict[key].strip()
            assert len(val) > 0, f"Empty guideline value for {key}"
            assert not any(tag in val.lower() for tag in ["dahon", "liwanag", "distansya"]), (
                f"Guideline key {key} contains Tagalog text instead of English: '{val}'"
            )

    def test_crop_selector_and_admin_default_to_english(self, i18n_source: str):
        """
        Crop species selectors and admin portal dashboard labels must default to English.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        expected_keys = [
            "crop.auto",
            "crop.tomato",
            "crop.eggplant",
            "crop.okra",
            "admin.title",
            "admin.subtitle",
            "admin.filterCrop",
        ]
        for key in expected_keys:
            assert key in en_dict, f"Missing required shell key: {key}"
            assert len(en_dict[key].strip()) > 0, f"Empty value for {key}"


# =========================================================================
# 2. Scoped DiagnosticLanguageToggle Component Contract
# =========================================================================

class TestScopedDiagnosticLanguageToggle:
    """
    Contract assertions verifying the dedicated, scoped [EN | FIL] language
    switcher for diagnostic findings and IPM remediation.
    """

    def test_component_exists_and_exports_cleanly(self, diagnostic_toggle_source: str):
        """
        Component must exist and export DiagnosticLanguageToggle.
        """
        assert "export function DiagnosticLanguageToggle" in diagnostic_toggle_source, (
            "diagnostic-language-toggle.tsx must export DiagnosticLanguageToggle"
        )

    def test_dom_accessibility_and_test_ids(self, diagnostic_toggle_source: str):
        """
        Component must adhere to accessible ARIA patterns and data-testid contracts.
        """
        assert 'data-testid="diagnostic-language-toggle"' in diagnostic_toggle_source, (
            "Component must have data-testid='diagnostic-language-toggle'"
        )
        assert 'data-testid="toggle-diagnostic-en"' in diagnostic_toggle_source, (
            "Component must have data-testid='toggle-diagnostic-en'"
        )
        assert 'data-testid="toggle-diagnostic-fil"' in diagnostic_toggle_source, (
            "Component must have data-testid='toggle-diagnostic-fil'"
        )
        assert 'role="group"' in diagnostic_toggle_source, (
            "Component must render role='group' for accessible toggle group"
        )
        assert 'aria-label="Diagnostic findings and remediation language selector"' in diagnostic_toggle_source, (
            "Component must declare descriptive aria-label for findings language switcher"
        )

    def test_scoped_state_coupling(self, diagnostic_toggle_source: str):
        """
        Component must connect to diagnosticLanguage and setDiagnosticLanguage from useLanguage().
        """
        assert "useLanguage" in diagnostic_toggle_source, (
            "DiagnosticLanguageToggle must import useLanguage hook"
        )
        assert "diagnosticLanguage" in diagnostic_toggle_source, (
            "DiagnosticLanguageToggle must consume diagnosticLanguage"
        )
        assert "setDiagnosticLanguage" in diagnostic_toggle_source, (
            "DiagnosticLanguageToggle must consume setDiagnosticLanguage"
        )
        assert 'setDiagnosticLanguage("en")' in diagnostic_toggle_source, (
            "Toggle must trigger setDiagnosticLanguage('en')"
        )
        assert 'setDiagnosticLanguage("fil")' in diagnostic_toggle_source, (
            "Toggle must trigger setDiagnosticLanguage('fil')"
        )


# =========================================================================
# 3. Diagnostic Findings & 21-Class Coverage Contract
# =========================================================================

class TestDiagnosticFindingsAndClassCoverage:
    """
    Contract assertions ensuring 100% complete botanical taxonomy, canonical
    English titles, and Tagalog vernacular names across all 21 classes + Healthy + OOD.
    """

    # The 21 pathology conditions + 3 healthy controls = 24 dataset classes
    EXPECTED_CROP_CONDITIONS = [
        # Eggplant (8 classes: 7 diseases + 1 healthy)
        ("Eggplant", "Aphids"),
        ("Eggplant", "Cercospora Leaf Spot"),
        ("Eggplant", "Flea Beetles"),
        ("Eggplant", "Fresh Eggplant Leaf"),
        ("Eggplant", "Leaf Wilt"),
        ("Eggplant", "Phytophthora Blight"),
        ("Eggplant", "Powdery Mildew"),
        ("Eggplant", "Tobacco Mosaic Virus"),
        # Okra (6 classes: 5 diseases + 1 healthy)
        ("Okra", "Alternaria Leaf Spot"),
        ("Okra", "Cercospora Leaf Spot"),
        ("Okra", "Downy Mildew"),
        ("Okra", "Healthy"),
        ("Okra", "Leaf Curly Virus"),
        ("Okra", "Phyllosticta Leaf Spot"),
        # Tomato (10 classes: 9 diseases + 1 healthy)
        ("Tomato", "Bacterial Spot"),
        ("Tomato", "Early Blight"),
        ("Tomato", "Healthy"),
        ("Tomato", "Late Blight"),
        ("Tomato", "Leaf Mold"),
        ("Tomato", "Mosaic Virus"),
        ("Tomato", "Septoria Leaf Spot"),
        ("Tomato", "Spider Mites"),
        ("Tomato", "Target Spot"),
        ("Tomato", "Yellow Leaf Curl Virus"),
    ]

    def test_botanical_taxonomy_covers_all_crops(
        self,
        i18n_source: str,
        corpus_taxonomy_data: dict[str, Any],
        advisories_data: dict[str, Any],
    ):
        """
        Generated corpus-taxonomy.json must match advisories.json across all 24 (crop, condition)
        classes, aliases, and OOD metadata, while i18n.ts exposes getVernacularTitle and getScientificName.
        """
        assert "export function getVernacularTitle" in i18n_source
        assert "export function getScientificName" in i18n_source

        classes = corpus_taxonomy_data.get("classes", {})
        assert len(classes) == 24
        actual_pairs = {(entry["crop"], entry["condition"]) for entry in classes.values()}
        assert actual_pairs == set(self.EXPECTED_CROP_CONDITIONS)

        expected_classes = advisories_data["classes"]
        for idx in range(24):
            adv_entry = expected_classes[str(idx)]
            composite_key = f"{adv_entry['crop']}::{adv_entry['condition']}"
            assert composite_key in classes, f"Missing {composite_key} in corpus-taxonomy.json"
            tax_entry = classes[composite_key]
            assert tax_entry["classId"] == idx
            assert tax_entry["scientific_name"] == adv_entry["scientific_name"]
            assert tax_entry["vernacular_name"] == adv_entry["vernacular_name"]
            assert tax_entry["condition_fil"] == adv_entry["condition_fil"]
            assert tax_entry["condition_en"] == adv_entry["condition_en"]
            assert tax_entry["crop_fil"] == adv_entry["crop_fil"]

        scientific_blob = " ".join(entry["scientific_name"] for entry in classes.values())
        assert "Solanum melongena" in scientific_blob  # Eggplant
        assert "Abelmoschus esculentus" in scientific_blob  # Okra
        assert "Solanum lycopersicum" in scientific_blob  # Tomato

        assert classes["Eggplant::Cercospora Leaf Spot"]["scientific_name"] != (
            classes["Okra::Cercospora Leaf Spot"]["scientific_name"]
        )
        assert classes["Tomato::Healthy"]["scientific_name"] != (
            classes["Okra::Healthy"]["scientific_name"]
        )

        assert corpus_taxonomy_data["cropAliases"] == {
            "tomato": "Tomato",
            "kamatis": "Tomato",
            "eggplant": "Eggplant",
            "talong": "Eggplant",
            "okra": "Okra",
        }
        assert corpus_taxonomy_data["legacyHealthyAliases"] == [
            "Fresh Healthy Leaf",
            "Fresh Tomato Leaf",
        ]
        ood = corpus_taxonomy_data["oodRecapture"]
        assert ood["condition"] == advisories_data["ood_recapture"]["condition"]
        assert ood["scientific_name"] == advisories_data["ood_recapture"]["scientific_name"]
        assert ood["vernacular_name"] == advisories_data["ood_recapture"]["vernacular_name"]

    def test_advisories_json_24_classes_coverage(self, advisories_data: dict[str, Any]):
        """
        advisories.json must define all 24 classes (indices 0 through 23) + ood_recapture.
        """
        classes = advisories_data.get("classes", {})
        assert len(classes) >= 24, f"Expected at least 24 classes in advisories.json, found {len(classes)}"

        # Assert every class 0..23 exists
        for idx in range(24):
            key = str(idx)
            assert key in classes, f"Class index {key} missing in advisories.json"
            class_entry = classes[key]
            assert "crop" in class_entry and len(class_entry["crop"]) > 0
            assert "condition" in class_entry and len(class_entry["condition"]) > 0
            assert "vernacular_name" in class_entry and len(class_entry["vernacular_name"]) > 0
            assert "remediation" in class_entry

        assert "ood_recapture" in advisories_data, "ood_recapture entry missing in advisories.json"

    def test_vernacular_tagalog_names_presence(self, advisories_data: dict[str, Any]):
        """
        Verifies specific, authentic Philippine Tagalog vernacular names in advisories.json.
        """
        classes = advisories_data["classes"]
        vernaculars = {c["condition"]: c["vernacular_name"] for c in classes.values()}

        # Core vernacular checkpoints
        assert "Aphids" in vernaculars
        assert "Aphids sa Talong" in vernaculars["Aphids"]

        assert "Flea Beetles" in vernaculars
        assert "Flea Beetles sa Talong" in vernaculars["Flea Beetles"]

        assert "Leaf Wilt" in vernaculars
        assert "Bacterial Wilt" in vernaculars["Leaf Wilt"]

        assert "Early Blight" in vernaculars
        assert "Early Blight sa Kamatis" in vernaculars["Early Blight"]

        assert "Late Blight" in vernaculars
        assert "Late Blight sa Kamatis" in vernaculars["Late Blight"]

        assert "Spider Mites" in vernaculars
        assert "Spider Mites sa Kamatis" in vernaculars["Spider Mites"]

        assert "Yellow Leaf Curl Virus" in vernaculars
        assert "Yellow Leaf Curl Virus sa Kamatis" in vernaculars["Yellow Leaf Curl Virus"]

    def test_phased_ipm_remediation_all_three_tiers_complete(self, advisories_data: dict[str, Any]):
        """
        All classes must provide non-empty directives for Cultural Sanitation,
        Organic Solutions, and DA Chemical Controls.
        """
        classes = advisories_data["classes"]
        for key, class_entry in classes.items():
            remedy = class_entry.get("remediation", {})
            condition = class_entry.get("condition")
            crop = class_entry.get("crop")

            cultural = remedy.get("cultural", "").strip()
            organic = remedy.get("organic", "").strip()
            chemical = remedy.get("chemical", "").strip()

            assert len(cultural) > 10, f"Class {key} ({crop} - {condition}) missing cultural remediation"
            assert len(organic) > 10, f"Class {key} ({crop} - {condition}) missing organic remediation"
            assert len(chemical) > 10, f"Class {key} ({crop} - {condition}) missing chemical remediation"

        # Check OOD recapture directives
        ood_remedy = advisories_data["ood_recapture"]["remediation"]
        assert len(ood_remedy.get("cultural", "").strip()) > 10
        assert len(ood_remedy.get("organic", "").strip()) > 10
        assert len(ood_remedy.get("chemical", "").strip()) > 10


# =========================================================================
# 3b. Authoritative Bilingual Remediation Dataset Contract (remediation-bilingual.ts)
# =========================================================================

class TestBilingualRemediationDatasetContracts:
    """
    Contract assertions ensuring frontend remediation-bilingual catalogue is removed
    and backend advisories.json serves as the authoritative single source of truth (ADR 0026).
    """

    def test_remediation_bilingual_file_removed(self):
        """
        web/src/lib/remediation-bilingual.ts must be completely removed to eliminate frontend drift.
        """
        assert not (LIB_DIR / "remediation-bilingual.ts").exists(), (
            "remediation-bilingual.ts must not exist; single source of truth is backend advisories.json"
        )

    def test_all_24_classes_and_ood_in_backend_advisories_corpus(self, advisories_data: dict[str, Any]):
        """
        advisories.json must contain entries for all 24 class IDs ('0'..'23') plus ood_recapture.
        """
        classes = advisories_data.get("classes", {})
        for idx in range(24):
            class_id_str = str(idx)
            assert class_id_str in classes, (
                f"Missing class_id '{idx}' in backend advisories.json classes"
            )
        assert "ood_recapture" in advisories_data, (
            "Missing ood_recapture entry in backend advisories.json"
        )

    def test_bilingual_remediation_has_both_languages_for_all_tiers(self, advisories_data: dict[str, Any]):
        """
        Every condition record must define both remediation and remediation_fil
        with cultural, organic, and chemical tiers.
        """
        classes = advisories_data.get("classes", {})
        for idx in range(24):
            entry = classes[str(idx)]
            for tier in ["cultural", "organic", "chemical"]:
                assert tier in entry.get("remediation", {}), f"Class {idx} missing remediation.{tier}"
                assert len(entry["remediation"][tier].strip()) > 10
                assert tier in entry.get("remediation_fil", {}), f"Class {idx} missing remediation_fil.{tier}"
                assert len(entry["remediation_fil"][tier].strip()) > 10

        ood = advisories_data["ood_recapture"]
        for tier in ["cultural", "organic", "chemical"]:
            assert tier in ood.get("remediation", {})
            assert tier in ood.get("remediation_fil", {})

    def test_bilingual_symptoms_and_clinical_descriptions(self, advisories_data: dict[str, Any]):
        """
        Every condition record must define clinical descriptions and symptoms in both EN and FIL.
        """
        classes = advisories_data.get("classes", {})
        required_symptoms = ["spot_diameter", "chlorotic_halo", "concentric_rings", "sporulation", "leaf_texture"]
        for idx in range(24):
            entry = classes[str(idx)]
            assert len(entry.get("clinical_description_en", "").strip()) >= 15
            assert len(entry.get("clinical_description_fil", "").strip()) >= 15
            for s_key in required_symptoms:
                assert s_key in entry.get("symptoms_en", {}), f"Class {idx} missing symptoms_en.{s_key}"
                assert s_key in entry.get("symptoms_fil", {}), f"Class {idx} missing symptoms_fil.{s_key}"


# =========================================================================
# 4. Scoped UI Integration Contracts
# =========================================================================

class TestScopedUIIntegration:
    """
    Contract assertions ensuring scoped bilingual controls and remediation
    rendering across scan results, phased remediation, prescription cards, and history.
    """

    def test_phased_remediation_component_tier_badges_and_structure(
        self, phased_remediation_source: str
    ):
        """
        PhasedRemediation component must define the 3 IPM tiers with appropriate badges.
        """
        assert 'data-testid="phased-remediation"' in phased_remediation_source
        assert 'ipm.sanitationTitle' in phased_remediation_source
        assert 'ipm.organicTitle' in phased_remediation_source
        assert 'ipm.chemicalTitle' in phased_remediation_source
        assert 'ipm.urgencyImmediate' in phased_remediation_source
        assert 'ipm.urgencyMedium' in phased_remediation_source
        assert 'ipm.urgencyControlled' in phased_remediation_source

    def test_scan_page_integrates_diagnostic_toggle_and_remediation(
        self, scan_page_source: str
    ):
        """
        Scan page must import and render DiagnosticLanguageToggle for findings.
        """
        assert "DiagnosticLanguageToggle" in scan_page_source
        assert "<DiagnosticLanguageToggle" in scan_page_source
        assert "PhasedRemediation" in scan_page_source

    def test_phased_remediation_integrates_diagnostic_toggle_and_dataset(
        self, phased_remediation_source: str
    ):
        """
        Per ADR-0030, PhasedRemediation must remove its own DiagnosticLanguageToggle and
        consume localized advisoryRemediation and view-model props without remediation-bilingual.
        """
        assert "DiagnosticLanguageToggle" not in phased_remediation_source
        assert "<DiagnosticLanguageToggle" not in phased_remediation_source
        assert "advisoryRemediation" in phased_remediation_source
        assert "visibleTiers" in phased_remediation_source
        assert "chemicalWithheldReason" in phased_remediation_source
        assert "remediation-bilingual" not in phased_remediation_source
        assert "Gamutan" not in phased_remediation_source
        assert "tDiagnostic" in phased_remediation_source

    def test_prescription_card_dialog_integrates_localization(
        self, prescription_dialog_source: str
    ):
        """
        PrescriptionCardDialog must consume useLanguage, render DiagnosticLanguageToggle,
        display persisted advisory (including Foliar Severity and Disease Stage),
        and not import remediation-bilingual.
        """
        assert "useLanguage" in prescription_dialog_source
        assert "DiagnosticLanguageToggle" in prescription_dialog_source
        assert "<DiagnosticLanguageToggle" in prescription_dialog_source
        assert "remediation-bilingual" not in prescription_dialog_source
        assert "advisorySource" in prescription_dialog_source
        assert "specimenAdvisory" in prescription_dialog_source
        assert "standardAdvisory" in prescription_dialog_source
        assert "foliar_severity_pct" in prescription_dialog_source or "Foliar Severity" in prescription_dialog_source
        assert "disease_stage" in prescription_dialog_source or "Disease Stage" in prescription_dialog_source
        assert "rx.title" in prescription_dialog_source
        assert "rx.subtitle" in prescription_dialog_source
        assert "rx.printButton" in prescription_dialog_source

    def test_history_page_integrates_diagnostic_toggle_and_findings(
        self, history_page_source: str
    ):
        """
        History inspection modal must import DiagnosticLanguageToggle, render persisted advisory,
        and not import remediation-bilingual.
        """
        assert "DiagnosticLanguageToggle" in history_page_source
        assert "<DiagnosticLanguageToggle" in history_page_source
        assert "remediation-bilingual" not in history_page_source
        assert "specimenAdvisory" in history_page_source
        assert "standardAdvisory" in history_page_source

    def test_diagnosis_workstation_localized_labels(
        self, diagnosis_workstation_source: str
    ):
        """
        Under ADR 0025, diagnostic workstation labels must use t() localization
        instead of hard-coded English literals in JSX.
        """
        prohibited_jsx_patterns = [
            r">\s*Standard advisory\s*<",
            r">\s*Advisory Generating\.\.\.\s*<",
            r">\s*Severity:\s*<",
            r">\s*Stage:\s*<",
            r">\s*Lesion distribution:\s*<",
        ]
        for pattern in prohibited_jsx_patterns:
            assert not re.search(pattern, diagnosis_workstation_source), (
                f"DiagnosisWorkstation.tsx contains hard-coded English JSX literal matching '{pattern}'"
            )
        assert "% of leaf blade affected</span>" not in diagnosis_workstation_source, (
            "DiagnosisWorkstation.tsx must localize '% of leaf blade affected'"
        )

        advisory_path = LIB_DIR / "advisory.ts"
        assert advisory_path.exists(), f"advisory.ts missing at {advisory_path}"
        advisory_source = advisory_path.read_text(encoding="utf-8")
        combined_diagnostic_source = f"{diagnosis_workstation_source}\n{advisory_source}"

        required_rx_keys = [
            "rx.standardAdvisory",
            "rx.advisoryGenerating",
            "rx.severityLabel",
            "rx.leafBladeAffected",
            "rx.stageLabel",
            "rx.lesionDistributionLabel",
        ]
        for key in required_rx_keys:
            assert key in combined_diagnostic_source, (
                f"DiagnosisWorkstation.tsx / advisory.ts must use translation key '{key}'"
            )

    def test_ipm_headers_and_urgency_in_i18n(self, i18n_source: str):
        """
        IPM headers and urgency tiers must exist in both English and Filipino dictionaries.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        required_ipm_keys = [
            "ipm.sanitationTitle",
            "ipm.organicTitle",
            "ipm.chemicalTitle",
            "ipm.urgencyImmediate",
            "ipm.urgencyMedium",
            "ipm.urgencyControlled",
        ]

        for k in required_ipm_keys:
            assert k in en_dict, f"Missing {k} in English dictionary"
            assert k in fil_dict, f"Missing {k} in Filipino dictionary"
            assert len(en_dict[k].strip()) > 0
            assert len(fil_dict[k].strip()) > 0
            assert en_dict[k] != fil_dict[k], f"Key {k} is not translated between EN and FIL"


# =========================================================================
# 5. Scoped i18n Dictionary Contracts & Verification Script (ADR 0025)
# =========================================================================

class TestI18nKeyParityAndZeroRegressions:
    """
    Contract assertions ensuring scoped bilingual dictionary contracts (ADR 0025)
    and automated verification script success without regressions.
    """

    def test_scoped_filipino_dictionary_contracts(self, i18n_source: str):
        """
        Under ADR 0025:
        1. fil dictionary must NOT contain non-diagnostic shell keys (nav.*, auth.*, admin.*, guidelines.*, home.*).
        2. All keys in fil dictionary must be valid keys recognized in en dictionary.
        3. Core diagnostic keys (ipm.*, condition.*, ood.*, rx.*, matrix.*, telemetry.*) must be present in fil.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        en_keys = set(en_dict.keys())
        fil_keys = set(fil_dict.keys())

        # No unknown keys in fil
        extra_in_fil = fil_keys - en_keys
        assert extra_in_fil == set(), f"Keys in Filipino dictionary not in English: {extra_in_fil}"

        # Prohibited shell keys in fil
        prohibited_in_fil = [
            k for k in fil_keys
            if k.startswith("nav.")
            or k.startswith("auth.")
            or k.startswith("admin.")
            or k.startswith("guidelines.")
            or k.startswith("home.")
            or k.startswith("reticle.")
            or (k.startswith("scan.") and not k.startswith("scan.subnav"))
        ]
        assert prohibited_in_fil == [], f"Non-diagnostic shell keys found in Filipino dictionary: {prohibited_in_fil}"

        # Required diagnostic keys in fil
        required_diagnostic_keys = [
            "crop.auto", "crop.tomato", "crop.eggplant", "crop.okra",
            "ood.title", "ood.subtitle", "ood.reason", "ood.recapture",
            "ipm.sanitationTitle", "ipm.organicTitle", "ipm.chemicalTitle",
            "rx.title", "rx.subtitle", "rx.printButton", "rx.confidenceScore",
            "rx.standardAdvisory", "rx.advisoryGenerating", "rx.severityLabel",
            "rx.leafBladeAffected", "rx.stageLabel", "rx.lesionDistributionLabel",
            "matrix.title", "matrix.spotDiameter", "matrix.chloroticHalo",
            "telemetry.arcmarginTitle", "telemetry.tierHigh",
        ]
        for k in required_diagnostic_keys:
            assert k in fil_dict, f"Mandatory diagnostic key '{k}' missing from fil dictionary"

    def test_zero_empty_translations(self, i18n_source: str):
        """
        No key in en or fil should contain an empty or whitespace-only string.
        """
        en_dict = parse_typescript_object(i18n_source, "en")
        fil_dict = parse_typescript_object(i18n_source, "fil")

        for k, v in en_dict.items():
            assert len(v.strip()) > 0, f"English key '{k}' has empty translation"
        for k, v in fil_dict.items():
            assert len(v.strip()) > 0, f"Filipino key '{k}' has empty translation"

    def test_verify_i18n_script_contracts(self):
        """
        Verifies scripts/verify-i18n.js exists and enforces scoped dictionary contracts.
        """
        verify_script = WEB_DIR / "scripts" / "verify-i18n.js"
        assert verify_script.exists(), f"verify-i18n.js missing at {verify_script}"
        script_content = verify_script.read_text(encoding="utf-8")

        assert "Checking scoped i18n dictionary contracts (ADR 0025)" in script_content
        assert "prohibitedInFil" in script_content
        assert "ALL I18N AND REMEDIATION CONTRACT VERIFICATIONS PASSED!" in script_content


class TestCrossLayerQcTaglishDenylist:
    """
    Cross-layer contract assertions enforcing everyday QC Taglish and ADR-0030
    honest care framing across all 6 localization artifacts:
    - web/src/lib/i18n.ts
    - web/src/locales/fil.json
    - advisories.json
    - web/src/generated/corpus-advisories.json
    - web/src/lib/demo-samples.ts
    - web/public/samples/*.json
    """

    BANNED_CROSS_LAYER_FIL_PATTERNS = (
        r"\bmaagang\s+salot\b",
        r"\bbakteryal\s+na\s+batik\b",
        r"\bpagkahiwalay\b",
        r"\bnag-iinit\b",
        r"\bsalain\b",
        r"\bkumpiyansa\b",
        r"\bmaalinsangan\b",
        r"\balinsangan\b",
        r"\bmahalumigmig\b",
        r"\bmapusyaw\b",
        r"\btsokolate(?:ng)?(?:\s+batik)?\b",
        r"\bsisidlan\s+ng\s+binhi\b",
        r"\bkapaki-pakinabang\s+na\s+mikrobyo\b",
        r"\bpungusin\b",
        r"\bsalot\b",
        r"\bmagsagawa\b",
        r"\bpakisuri\b",
        r"\blagda\b",
        r"\bgamutan\b",
        r"\bpananim\b",
        r"\bkumonsulta\b",
        r"\bpinagbatayang\s+sanggunian\b",
        r"\baking\s+profile\b",
        r"\bpelus\b",
        r"\bnaaangkop\b",
        r"\bbatik\b",
        r"\bpatse\b",
        r"\bkayumanggi\w*\b",
        r"\babong\b",
        r"\blanta\s+ng\s+dahon\b",
        r"\bkuping\s+amag\b",
        r"\bcercospora\s+patse\b",
        r"\bhigh\s+separation\s*\(\s*malinaw\s*\)",
        # Specialist pathology jargon in Filipino text
        r"\bpycnidia\b",
        r"\bconidia\b",
        r"\bchlorotic\s+halo\b",
        r"\bwater-soaked(?:\s+lesions?|\s+spots)?\b",
        r"\bbacterial\s+ooze\b",
        r"\bsooty\s+mold\b",
        r"\bshot-holes?\b",
        # Redundant / filler parentheticals and legacy language wording
        r"\(\s*(?:High|Moderate|Low|Language|English|Sources|Reference basis|Spot Diameter|Kusa|Batik sa Dahon|Pagkalanta ng Dahon|Walang Sakit|Itim na Patse|Amag sa Dahon|TYLCV / Kulot|overhead sprinkler|target-board rings)\s*\)",
        r"\btagalog\b",
        r"\btaglish\b",
    )

    @staticmethod
    def _assert_clean_fil_text(
        source_label: str,
        text: str,
        allow_disclaimer_lunas: bool = False,
        allow_sources_title_sanggunian: bool = False,
    ) -> None:
        for pattern in TestCrossLayerQcTaglishDenylist.BANNED_CROSS_LAYER_FIL_PATTERNS:
            assert not re.search(pattern, text, re.IGNORECASE), (
                f"{source_label} matches banned QC Taglish pattern '{pattern}': {text!r}"
            )
        if re.search(r"\bsanggunian\b", text, re.IGNORECASE):
            assert allow_sources_title_sanggunian and text.strip() == "Mga Sanggunian", (
                f"{source_label} contains prohibited 'sanggunian' outside sources.title: {text!r}"
            )
        if re.search(r"\blunas\b", text, re.IGNORECASE):
            assert allow_disclaimer_lunas and "hindi garantisadong diagnosis o lunas" in text.lower(), (
                f"{source_label} contains prohibited 'lunas' outside explicit disclaimer: {text!r}"
            )
            assert len(re.findall(r"\blunas\b", text, re.IGNORECASE)) == 1

    @staticmethod
    def _extract_demo_samples_fil_strings(demo_ts: str) -> list[tuple[str, str]]:
        extracted: list[tuple[str, str]] = []
        scalar_pattern = re.compile(
            r'\b(title_fil|crop_fil|condition_fil|vernacular_name|description_fil|tier_tagalog|diagnostic_rationale_fil)\s*:\s*"([^"]*)"'
        )
        for match in scalar_pattern.finditer(demo_ts):
            extracted.append((match.group(1), match.group(2)))

        for match in re.finditer(r"\bfil\s*:\s*\{", demo_ts):
            start = match.end() - 1
            depth = 0
            in_str = False
            esc = False
            end = start
            for idx in range(start, len(demo_ts)):
                ch = demo_ts[idx]
                if esc:
                    esc = False
                    continue
                if ch == "\\":
                    esc = True
                    continue
                if ch == '"':
                    in_str = not in_str
                    continue
                if not in_str:
                    if ch == "{":
                        depth += 1
                    elif ch == "}":
                        depth -= 1
                        if depth == 0:
                            end = idx + 1
                            break
            block = demo_ts[start:end]
            for line in block.splitlines():
                for str_match in re.finditer(r'"([^"]*)"', line):
                    extracted.append(("fil_block", str_match.group(1)))

        return extracted

    def test_cross_layer_i18n_and_locales_fil_denylist(self, i18n_source: str):
        fil_dict = parse_typescript_object(i18n_source, "fil")
        fil_json_path = WEB_DIR / "src" / "locales" / "fil.json"
        assert fil_json_path.exists(), f"Missing {fil_json_path}"
        fil_json = json.loads(fil_json_path.read_text(encoding="utf-8"))
        assert fil_json == fil_dict, "web/src/locales/fil.json must match web/src/lib/i18n.ts fil"

        for src_label, dictionary in (("i18n.ts fil", fil_dict), ("locales/fil.json", fil_json)):
            for key, val in dictionary.items():
                self._assert_clean_fil_text(
                    f"{src_label}[{key}]",
                    val,
                    allow_disclaimer_lunas=(key in {"ipm.disclaimer", "rx.notes"}),
                    allow_sources_title_sanggunian=(key == "sources.title"),
                )

    def test_cross_layer_advisories_and_generated_corpus_denylist(self, advisories_data: dict[str, Any]):
        for cid in range(24):
            entry = advisories_data["classes"][str(cid)]
            fil_parts = [
                entry.get("condition_fil", ""),
                entry.get("vernacular_name", ""),
                entry.get("clinical_description_fil", ""),
                *entry.get("symptoms_fil", {}).values(),
                *entry.get("remediation_fil", {}).values(),
            ]
            self._assert_clean_fil_text(f"advisories.json class {cid}", " ".join(str(p) for p in fil_parts))

        ood = advisories_data["ood_recapture"]
        ood_parts = [
            ood.get("condition_fil", ""),
            ood.get("vernacular_name", ""),
            ood.get("clinical_description_fil", ""),
            *ood.get("symptoms_fil", {}).values(),
            *ood.get("remediation_fil", {}).values(),
        ]
        self._assert_clean_fil_text("advisories.json ood_recapture", " ".join(str(p) for p in ood_parts))

        corpus_adv_path = WEB_DIR / "src" / "generated" / "corpus-advisories.json"
        assert corpus_adv_path.exists(), f"Missing {corpus_adv_path}"
        corpus_adv = json.loads(corpus_adv_path.read_text(encoding="utf-8"))

        for entry in corpus_adv["classes"]:
            cid = entry["classId"]
            adv_fil = entry["standardAdvisory"]["fil"]
            parts = [
                entry.get("condition_fil", ""),
                entry.get("vernacular_name", ""),
                adv_fil.get("title", ""),
                adv_fil.get("clinical_description", ""),
                *adv_fil.get("symptom_profile", {}).values(),
                *[d for tier in adv_fil.get("remediation", {}).values() for d in tier],
            ]
            self._assert_clean_fil_text(f"corpus-advisories.json class {cid}", " ".join(str(p) for p in parts))

        ood_gen = corpus_adv["oodRecapture"]
        ood_gen_fil = ood_gen["fil"]
        ood_gen_parts = [
            ood_gen.get("condition_fil", ""),
            ood_gen.get("vernacular_name", ""),
            ood_gen_fil.get("title", ""),
            ood_gen_fil.get("clinical_description", ""),
            *ood_gen_fil.get("symptom_profile", {}).values(),
            *[d for tier in ood_gen_fil.get("remediation", {}).values() for d in tier],
        ]
        self._assert_clean_fil_text("corpus-advisories.json oodRecapture", " ".join(str(p) for p in ood_gen_parts))

    def test_cross_layer_demo_samples_ts_denylist(self):
        demo_path = LIB_DIR / "demo-samples.ts"
        assert demo_path.exists(), f"Missing {demo_path}"
        demo_ts = demo_path.read_text(encoding="utf-8")
        fil_strings = self._extract_demo_samples_fil_strings(demo_ts)
        assert len(fil_strings) >= 100, f"Expected >= 100 Filipino strings in demo-samples.ts, found {len(fil_strings)}"

        tier_tagalogs = [val for key, val in fil_strings if key == "tier_tagalog"]
        assert len(tier_tagalogs) == 4, f"Expected 4 tier_tagalog entries in demo-samples.ts, got {tier_tagalogs}"
        for tier_val in tier_tagalogs:
            assert tier_val == "Malinaw ang Agwat", f"Expected 'Malinaw ang Agwat', got {tier_val!r}"

        for field_name, val in fil_strings:
            self._assert_clean_fil_text(f"demo-samples.ts[{field_name}]", val)

    def test_cross_layer_packaged_public_samples_denylist(self):
        samples_dir = WEB_DIR / "public" / "samples"
        expected_ids = [
            "tomato-bacterial-spot",
            "tomato-septoria-leaf-spot",
            "eggplant-phytophthora-blight",
            "okra-alternaria-leaf-spot",
        ]

        manifest_path = samples_dir / "manifest.json"
        assert manifest_path.exists(), f"Missing {manifest_path}"
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        manifest_samples = manifest.get("samples", [])
        assert [s.get("id") for s in manifest_samples] == expected_ids

        def collect_sample_fil_fields(sample_obj: dict[str, Any]) -> list[tuple[str, str]]:
            items: list[tuple[str, str]] = [
                ("title_fil", str(sample_obj.get("title_fil", ""))),
                ("crop_fil", str(sample_obj.get("crop_fil", ""))),
                ("vernacular_name", str(sample_obj.get("vernacular_name", ""))),
                ("description_fil", str(sample_obj.get("description_fil", ""))),
                ("delta_theta.tier_tagalog", str(sample_obj.get("delta_theta", {}).get("tier_tagalog", ""))),
            ]
            if "diagnostic_rationale_fil" in sample_obj:
                items.append(("diagnostic_rationale_fil", str(sample_obj["diagnostic_rationale_fil"])))
            for idx, diag in enumerate(sample_obj.get("top_diagnoses", [])):
                items.append((f"top_diagnoses[{idx}].vernacular_name", str(diag.get("vernacular_name", ""))))
            return items

        for sample_id in expected_ids:
            sample_path = samples_dir / f"{sample_id}.json"
            assert sample_path.exists(), f"Missing packaged sample JSON: {sample_path}"
            data = json.loads(sample_path.read_text(encoding="utf-8"))

            assert data.get("delta_theta", {}).get("tier_tagalog") == "Malinaw ang Agwat"
            assert isinstance(data.get("saliency_matrix"), list) and len(data["saliency_matrix"]) == 16
            assert all(isinstance(row, list) and len(row) == 16 for row in data["saliency_matrix"])

            for field_name, val in collect_sample_fil_fields(data):
                assert val.strip(), f"{sample_id}.json missing Filipino field {field_name}"
                self._assert_clean_fil_text(f"{sample_id}.json[{field_name}]", val)

        for idx, m_entry in enumerate(manifest_samples):
            assert m_entry.get("delta_theta", {}).get("tier_tagalog") == "Malinaw ang Agwat"
            for field_name, val in collect_sample_fil_fields(m_entry):
                assert val.strip(), f"manifest.json samples[{idx}] missing Filipino field {field_name}"
                self._assert_clean_fil_text(f"manifest.json[{idx}].{field_name}", val)

