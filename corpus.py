"""
corpus.py - Curated Advisory Corpus Module
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0011, ADR-0025, ADR-0026, Ticket 01
"""

import json
from pathlib import Path
import re
from typing import Any, Dict, FrozenSet, List, Optional, Tuple, Union

# ============================================================================
# Canonical Crop Aliases, Etiology Taxonomy, and Healthy Condition Helpers
# ============================================================================

CROP_ALIASES: Dict[str, str] = {
    "tomato": "Tomato",
    "kamatis": "Tomato",
    "eggplant": "Eggplant",
    "talong": "Eggplant",
    "okra": "Okra",
}

AUTO_CROP_ALIASES: Tuple[str, ...] = ("", "auto", "none", "awtomatiko")

LEGACY_HEALTHY_ALIASES: Tuple[str, ...] = ("Fresh Healthy Leaf", "Fresh Tomato Leaf")

ETIOLOGY_CATEGORIES: Tuple[str, ...] = (
    "Fungal",
    "Bacterial",
    "Viral & Pests",
    "Healthy",
)

_HEALTHY_CONDITIONS: FrozenSet[str] = frozenset(
    {"healthy", "fresh eggplant leaf", *(a.lower() for a in LEGACY_HEALTHY_ALIASES)}
)
_BACTERIAL_CONDITIONS: FrozenSet[str] = frozenset({"leaf wilt", "bacterial spot"})
_VIRAL_PEST_CONDITIONS: FrozenSet[str] = frozenset(
    {
        "aphids",
        "flea beetles",
        "tobacco mosaic virus",
        "leaf curly virus",
        "mosaic virus",
        "spider mites",
        "yellow leaf curl virus",
    }
)


def resolve_etiology_category(condition: Optional[str]) -> str:
    """
    Resolves the canonical Etiology Category ('Fungal', 'Bacterial', 'Viral & Pests', 'Healthy')
    for a Diagnostic Class condition or legacy healthy alias.
    """
    normalized = (condition or "").strip().lower()
    if normalized in _HEALTHY_CONDITIONS:
        return "Healthy"
    if normalized in _BACTERIAL_CONDITIONS:
        return "Bacterial"
    if normalized in _VIRAL_PEST_CONDITIONS:
        return "Viral & Pests"
    return "Fungal"


def is_healthy_condition(condition: Optional[str]) -> bool:
    """
    Returns True if condition matches a Healthy corpus class or documented legacy healthy alias.
    """
    if not condition or not isinstance(condition, str):
        return False
    return condition.strip().lower() in _HEALTHY_CONDITIONS


def to_class_slug(crop: str, condition: str) -> str:
    """Builds canonical URL slug from (crop, condition), e.g. 'eggplant-cercospora-leaf-spot'."""
    return re.sub(r"[^a-z0-9]+", "-", f"{crop}-{condition}".lower()).strip("-")


def normalize_crop_name(crop: Optional[str], strict: bool = False) -> Optional[str]:
    """
    Normalizes crop string to canonical crop name ('Tomato', 'Eggplant', 'Okra'),
    or returns None if crop is None, empty, or an auto alias ('auto', 'none', 'awtomatiko').
    When strict=True, raises ValueError on unsupported non-empty non-auto crops.
    """
    if not crop or not isinstance(crop, str):
        return None
    cleaned = crop.strip().lower()
    if cleaned in AUTO_CROP_ALIASES:
        return None
    if cleaned in CROP_ALIASES:
        return CROP_ALIASES[cleaned]
    if strict:
        raise ValueError(
            f"Unsupported crop context '{crop.strip()}'. "
            "Allowed values: tomato, eggplant, okra, auto."
        )
    return cleaned.capitalize()

# ============================================================================
# Dose and Concentration Expression Regular Expressions (Four-Pattern Bilingual)
# ============================================================================

DOSE_PATTERNS: List[re.Pattern] = [
    # 1. Parenthesized dose expressions: e.g. (5ml/L), (10 g/L), (2 tbsp/gal), (500 ppm)
    re.compile(
        r"\(\s*\b\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*"
        r"(?:ml|mL|kg|g|tablespoons?|teaspoons?|tbsp|tsp|l|L|ppm|%)\s*"
        r"(?:(?:/|per|bawat|kada)\s*(?:liter|litro|gallon|galon|gal|hectare|ektarya|ha|(?:16\s*(?:liter|l|L)\s*)?knapsack(?:\s*sprayer)?|l|L)\b)?\s*\)",
        re.IGNORECASE,
    ),
    # 2. Rate expressions with slash or per/bawat/kada:
    # e.g. 5ml/L, 5 ml/L, 10 g/L, 2.5 mL per liter, 2 tbsp/gal, 2-3 tbsp per gallon, 2 L/ha, 500 g/ha, 5 ml bawat litro
    re.compile(
        r"\b\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*"
        r"(?:ml|mL|kg|g|tablespoons?|teaspoons?|tbsp|tsp|l|L)\s*"
        r"(?:/|per|bawat|kada)\s*"
        r"(?:liter|litro|gallon|galon|gal|hectare|ektarya|ha|(?:16\s*(?:liter|l|L)\s*)?knapsack(?:\s*sprayer)?|l|L)\b",
        re.IGNORECASE,
    ),
    # 3. Knapsack rates: e.g. 10 ml / 16L knapsack sprayer, 10 ml per 16 L knapsack
    re.compile(
        r"\b\d+(?:\.\d+)?\s*(?:ml|mL|g|tbsp|tsp)\s*(?:/|per|bawat|kada)?\s*16\s*(?:liter|l|L)?\s*knapsack(?:\s*sprayer)?\b",
        re.IGNORECASE,
    ),
    # 4. Standalone ppm rate: e.g. 500 ppm
    re.compile(
        r"\b\d+(?:\.\d+)?\s*ppm\b",
        re.IGNORECASE,
    ),
]


def strip_dose_from_text(text: str) -> Tuple[str, int]:
    """
    Strips numeric dose/concentration/rate expressions from a single directive string.
    Returns (cleaned_text, match_count).
    """
    if not text:
        return "", 0

    cleaned = text
    total_matches = 0

    for pattern in DOSE_PATTERNS:
        matches = pattern.findall(cleaned)
        if matches:
            total_matches += len(matches)
            cleaned = pattern.sub("", cleaned)

    # Post-stripping cleanup
    # Remove empty parentheses: (), ( ), etc.
    cleaned = re.sub(r"\(\s*\)", "", cleaned)
    # Remove orphaned prepositions left immediately before punctuation when doses are stripped
    if total_matches > 0:
        cleaned = re.sub(
            r"\s*\b(?:at|ng|sa|of|na|for)\s*([,.;])",
            r"\1",
            cleaned,
            flags=re.IGNORECASE,
        )
    # Remove spaces before punctuation
    cleaned = re.sub(r"\s+([,.;])", r"\1", cleaned)
    # Collapse multiple whitespaces
    cleaned = re.sub(r"[ \t]+", " ", cleaned).strip()

    # Clean redundant punctuation like '..' or '.,' or ';.'
    cleaned = re.sub(r"[,;]+\s*\.", ".", cleaned)
    cleaned = re.sub(r"\.{2,}", ".", cleaned)

    # If the remaining string is only punctuation or whitespace, empty it
    if cleaned in ("", ".", ",", ";", "-", "/"):
        return "", total_matches

    return cleaned, total_matches


def ensure_dosage_guidance(
    directives: List[str],
    is_fil: bool = False,
    has_active_chemicals: bool = True,
) -> List[str]:
    """
    Ensures the chemical directives list includes guidance instructing farmers
    to follow the product label or consult their municipal agriculturist for dosage.
    """
    if not directives or not has_active_chemicals:
        return directives

    combined_lower = " ".join(directives).lower()
    if is_fil:
        has_guidance = any(
            term in combined_lower for term in ["label", "agriculturist", "sukat"]
        )
        if not has_guidance:
            directives[-1] = (
                f"{directives[-1].rstrip('. ')}. Sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat."
            )
    else:
        has_guidance = any(
            term in combined_lower for term in ["label", "agriculturist"]
        )
        if not has_guidance:
            directives[-1] = (
                f"{directives[-1].rstrip('. ')}. Follow the product label or consult your municipal agriculturist for dosage."
            )

    return directives


def split_remediation_directives(
    text: str,
    is_chemical: bool = False,
    is_fil: bool = False,
    has_active_chemicals: bool = True,
) -> List[str]:
    """
    Splits semicolon-separated directives into a list of trimmed strings.
    Strips raw dose expressions and ensures chemical directives remind farmers
    to follow the product label or consult their municipal agriculturist for dosage.
    """
    if not text:
        return []

    cleaned_text, _ = strip_dose_from_text(text)
    raw_parts = [p.strip() for p in cleaned_text.split(";") if p.strip()]

    if not raw_parts:
        return []

    directives = [
        p[0].upper() + p[1:] if p[0].isalpha() and p[0].islower() else p
        for p in raw_parts
    ]

    if is_chemical:
        directives = ensure_dosage_guidance(
            directives,
            is_fil=is_fil,
            has_active_chemicals=has_active_chemicals,
        )

    return directives


class AdvisoryCorpus:
    """
    Curated Advisory Corpus providing structured grounding facts and
    canonical bilingual Standard Advisories for all diagnostic classes.
    """

    def __init__(self, advisories_path: Union[str, Path] = "advisories.json"):
        self.advisories_path = Path(advisories_path)
        if not self.advisories_path.exists():
            raise FileNotFoundError(f"Advisories file not found: {self.advisories_path}")

        with open(self.advisories_path, "r", encoding="utf-8") as f:
            self.data = json.load(f)

        self.classes: Dict[str, Dict[str, Any]] = self.data.get("classes", {})
        self.ood_advisory: Dict[str, Any] = self.data.get("ood_recapture", {})

    def get_class_entry_by_id(self, class_id: Union[str, int]) -> Optional[Dict[str, Any]]:
        """Retrieves raw class entry by class ID ('0' .. '23')."""
        return self.classes.get(str(class_id))

    def iter_class_entries(self) -> List[Tuple[int, Dict[str, Any]]]:
        """Returns (class_id, entry) pairs sorted numerically by class ID (0..23)."""
        items: List[Tuple[int, Dict[str, Any]]] = []
        for cid_str, entry in self.classes.items():
            try:
                cid_int = int(cid_str)
            except (TypeError, ValueError):
                continue
            items.append((cid_int, entry))
        items.sort(key=lambda pair: pair[0])
        return items

    def get_known_crops(self) -> List[str]:
        """Returns sorted canonical crop names present in the corpus."""
        return sorted(
            {
                str(entry.get("crop", "")).strip()
                for entry in self.classes.values()
                if str(entry.get("crop", "")).strip()
            }
        )

    def get_class_taxonomy(self, class_id: Union[str, int]) -> Optional[Dict[str, Any]]:
        """
        Returns lightweight client-safe taxonomy metadata for a single Diagnostic Class,
        omitting remediation directives and citation/reference arrays.
        """
        entry = self.get_class_entry_by_id(class_id)
        if entry is None:
            return None
        cid_int = int(str(class_id))
        crop = str(entry.get("crop", ""))
        condition = str(entry.get("condition", ""))
        condition_en = str(entry.get("condition_en", condition))
        condition_fil = str(
            entry.get("condition_fil", entry.get("vernacular_name", condition))
        )
        return {
            "classId": cid_int,
            "slug": to_class_slug(crop, condition),
            "crop": crop,
            "crop_fil": str(entry.get("crop_fil", crop)),
            "condition": condition,
            "condition_en": condition_en,
            "condition_fil": condition_fil,
            "vernacular_name": str(entry.get("vernacular_name", condition_fil)),
            "scientific_name": str(entry.get("scientific_name", "")),
            "category": resolve_etiology_category(condition),
            "isHealthy": is_healthy_condition(condition),
        }

    def get_all_class_taxonomies(self) -> List[Dict[str, Any]]:
        """Returns lightweight taxonomy descriptors for all corpus classes in classId order."""
        taxonomies: List[Dict[str, Any]] = []
        for cid_int, _ in self.iter_class_entries():
            taxon = self.get_class_taxonomy(cid_int)
            if taxon is not None:
                taxonomies.append(taxon)
        return taxonomies

    def get_ood_taxonomy(self) -> Dict[str, Any]:
        """
        Returns lightweight client-safe Out-of-Distribution recapture metadata,
        omitting remediation directives and reference arrays.
        """
        ood = self.ood_advisory or {}
        return {
            "crop": ood.get("crop", "Unknown"),
            "crop_fil": ood.get("crop_fil", "Hindi Ma-identify"),
            "condition": ood.get("condition", "Out of Distribution / Non-Target Foliage"),
            "condition_en": ood.get("condition_en", "Unrecognized Foliage / Out of Distribution"),
            "condition_fil": ood.get("condition_fil", "Hindi Ma-recognize na Dahon o Bagay"),
            "vernacular_name": ood.get("vernacular_name", "Hindi Ma-recognize na Dahon o Bagay"),
            "scientific_name": ood.get("scientific_name", "Non-target specimen / Unrecognized foliage"),
            "clinical_description_en": ood.get("clinical_description_en", ""),
            "clinical_description_fil": ood.get("clinical_description_fil", ""),
            "symptoms_en": dict(ood.get("symptoms_en", {})),
            "symptoms_fil": dict(ood.get("symptoms_fil", {})),
        }

    def get_catalog_entry(self, class_id: Union[str, int]) -> Optional[Dict[str, Any]]:
        """
        Returns full Diagnostic Class Catalog entry for class_id (0..23),
        including normalized allowlist and pre-built bilingual Standard Advisory.
        """
        entry = self.get_class_entry_by_id(class_id)
        taxon = self.get_class_taxonomy(class_id)
        if entry is None or taxon is None:
            return None

        allowlist: List[Dict[str, Any]] = []
        for item in entry.get("chemical_allowlist", []):
            if not isinstance(item, dict):
                continue
            normalized_item: Dict[str, Any] = {
                "id": str(item.get("id", "")),
                "name_en": str(item.get("name_en", "")),
                "name_fil": str(item.get("name_fil", item.get("name_en", ""))),
            }
            if isinstance(item.get("reference_ids"), list):
                normalized_item["reference_ids"] = [str(r) for r in item["reference_ids"]]
            allowlist.append(normalized_item)

        return {
            **taxon,
            "imagePath": f"/classes/class-{taxon['classId']:02d}.jpg",
            "allowlist_reviewed": bool(entry.get("allowlist_reviewed", False)),
            "chemical_allowlist": allowlist,
            "standardAdvisory": self._build_standard_advisory_from_entry(entry),
        }

    def get_all_catalog_entries(self) -> List[Dict[str, Any]]:
        """Returns full Diagnostic Class Catalog entries for all classes in classId order."""
        entries: List[Dict[str, Any]] = []
        for cid_int, _ in self.iter_class_entries():
            catalog_entry = self.get_catalog_entry(cid_int)
            if catalog_entry is not None:
                entries.append(catalog_entry)
        return entries

    def build_ood_fallback_advisory(
        self,
        crop: Optional[str] = None,
        condition: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Builds a pre-split, dose-stripped Standard Advisory payload from the corpus's
        ood_recapture entry for use as a fallback when no class matches.
        """
        ood = self.ood_advisory or {}
        resolved_crop = crop if crop is not None else str(ood.get("crop", "Unknown"))
        resolved_condition = (
            condition
            if condition is not None
            else str(ood.get("condition", "Out of Distribution / Non-Target Foliage"))
        )
        rem_en = ood.get("remediation") or {}
        rem_fil = ood.get("remediation_fil") or {}

        en_remediation = {
            "cultural": split_remediation_directives(
                rem_en.get(
                    "cultural",
                    "Inspect foliage regularly, sanitize tools, and prune diseased leaves.",
                )
            ),
            "organic": split_remediation_directives(
                rem_en.get(
                    "organic",
                    "Apply botanical extract or bio-fungicide preventively.",
                )
            ),
            "chemical": split_remediation_directives(
                rem_en.get(
                    "chemical",
                    "Consult DA guidelines and follow product label for registered treatments.",
                ),
                is_chemical=True,
                is_fil=False,
                has_active_chemicals=False,
            ),
        }
        fil_remediation = {
            "cultural": split_remediation_directives(
                rem_fil.get(
                    "cultural",
                    "I-check ang mga dahon, linisin ang mga tools, at tanggalin ang infected na dahon.",
                ),
                is_fil=True,
            ),
            "organic": split_remediation_directives(
                rem_fil.get(
                    "organic",
                    "Mag-spray ng organic botanical extract o bio-fungicide bilang proteksyon.",
                ),
                is_fil=True,
            ),
            "chemical": split_remediation_directives(
                rem_fil.get(
                    "chemical",
                    "Magtanong sa DA o municipal agriculturist at sundin ang label ng produkto para sa tamang sukat.",
                ),
                is_chemical=True,
                is_fil=True,
                has_active_chemicals=False,
            ),
        }

        sci_name = (
            f"{resolved_crop} sp."
            if crop is not None
            else str(ood.get("scientific_name", "Non-target specimen / Unrecognized foliage"))
        )
        crop_fil = resolved_crop if crop is not None else str(ood.get("crop_fil", resolved_crop))
        cond_en = resolved_condition if condition is not None else str(ood.get("condition_en", resolved_condition))
        cond_fil = resolved_condition if condition is not None else str(ood.get("condition_fil", resolved_condition))
        vernacular = (
            f"{resolved_crop} - {resolved_condition}"
            if (crop is not None or condition is not None)
            else str(ood.get("vernacular_name", cond_fil))
        )

        return {
            "crop": resolved_crop,
            "crop_fil": crop_fil,
            "condition": resolved_condition,
            "condition_en": cond_en,
            "condition_fil": cond_fil,
            "vernacular_name": vernacular,
            "scientific_name": sci_name,
            "en": {
                "title": cond_en,
                "scientific_name": sci_name,
                "clinical_description": str(
                    ood.get(
                        "clinical_description_en",
                        "General foliar condition. Monitor foliage for progression.",
                    )
                ),
                "symptom_profile": dict(
                    ood.get("symptoms_en")
                    or {
                        "spot_diameter": "Variable",
                        "chlorotic_halo": "Present or absent",
                        "concentric_rings": "Absent",
                        "sporulation": "None observed",
                        "leaf_texture": "Normal to slightly wilted",
                    }
                ),
                "remediation": en_remediation,
            },
            "fil": {
                "title": cond_fil,
                "scientific_name": sci_name,
                "clinical_description": str(
                    ood.get(
                        "clinical_description_fil",
                        "General na kondisyon ng dahon. I-check ang halaman regularly.",
                    )
                ),
                "symptom_profile": dict(
                    ood.get("symptoms_fil")
                    or {
                        "spot_diameter": "Iba-iba",
                        "chlorotic_halo": "Pwedeng meron o wala",
                        "concentric_rings": "Wala",
                        "sporulation": "Walang nakitang amag o spores",
                        "leaf_texture": "Normal hanggang medyo nalalanta",
                    }
                ),
                "remediation": fil_remediation,
            },
            "references": [],
            "remediation_references": {"cultural": [], "organic": [], "chemical": []},
            "symptom_references": {},
            "clinical_references": [],
            "claim_references": {},
            "reviewed_by": None,
            "reviewed_at": None,
        }

    def find_entry(self, crop: str, condition: str) -> Optional[Dict[str, Any]]:
        """
        Locates advisory entry for a given crop and foliar condition.
        Performs exact match, relaxed match within crop, and cross-crop match.
        Returns None if no matching entry is found.
        """
        crop_clean = crop.strip().lower()
        cond_clean = condition.strip().lower()

        # 1. Exact match on crop and condition
        for adv in self.classes.values():
            if (
                adv.get("crop", "").strip().lower() == crop_clean
                and adv.get("condition", "").strip().lower() == cond_clean
            ):
                return adv

        # 2. Relaxed matching within the same crop
        for adv in self.classes.values():
            if adv.get("crop", "").strip().lower() == crop_clean:
                adv_cond = adv.get("condition", "").strip().lower()
                if cond_clean in adv_cond or adv_cond in cond_clean:
                    return adv
                # Handle healthy / fresh foliage synonyms
                is_target_healthy = "healthy" in cond_clean or "fresh" in cond_clean
                is_adv_healthy = "healthy" in adv_cond or "fresh" in adv_cond
                if is_target_healthy and is_adv_healthy:
                    return adv

        # 3. Match across any crop by condition name
        for adv in self.classes.values():
            if adv.get("condition", "").strip().lower() == cond_clean:
                return adv

        return None

    def get_grounding_payload(self, crop: str, condition: str) -> Dict[str, Any]:
        """
        Returns structured grounding facts for a given class to ground
        LLM / Gemini generation prompts.
        """
        entry = self.find_entry(crop, condition)
        if entry is None:
            entry = {
                "crop": crop,
                "crop_fil": crop,
                "condition": condition,
                "condition_en": condition,
                "condition_fil": condition,
                "vernacular_name": f"{crop} - {condition}",
                "scientific_name": f"{crop} sp.",
                "clinical_description_en": "General foliar condition.",
                "clinical_description_fil": "General na kondisyon ng dahon.",
                "symptoms_en": {
                    "spot_diameter": "Variable",
                    "chlorotic_halo": "Variable",
                    "concentric_rings": "Absent",
                    "sporulation": "None",
                    "leaf_texture": "Normal to distorted",
                },
                "symptoms_fil": {
                    "spot_diameter": "Iba-iba",
                    "chlorotic_halo": "Iba-iba",
                    "concentric_rings": "Wala",
                    "sporulation": "Wala",
                    "leaf_texture": "Normal hanggang medyo kulubot o damaged",
                },
                "remediation": {
                    "cultural": "Inspect foliage regularly and prune diseased leaves.",
                    "organic": "Apply botanical extract preventively.",
                    "chemical": "Consult DA guidelines for approved treatments.",
                },
                "remediation_fil": {
                    "cultural": "I-check ang mga dahon at tanggalin ang mga may sakit.",
                    "organic": "Mag-spray ng organic botanical extract.",
                    "chemical": "Magtanong sa DA o municipal agriculturist at sundin ang label ng produkto para sa tamang sukat.",
                },
                "chemical_allowlist": [],
                "allowlist_reviewed": False,
            }

        return {
            "crop": entry.get("crop", crop),
            "crop_fil": entry.get("crop_fil", crop),
            "condition": entry.get("condition", condition),
            "condition_en": entry.get("condition_en", entry.get("condition", condition)),
            "condition_fil": entry.get("condition_fil", entry.get("vernacular_name", condition)),
            "vernacular_name": entry.get("vernacular_name", f"{crop} - {condition}"),
            "scientific_name": entry.get("scientific_name", f"{crop} sp."),
            "clinical_description_en": entry.get("clinical_description_en", ""),
            "clinical_description_fil": entry.get("clinical_description_fil", ""),
            "symptoms_en": entry.get("symptoms_en", {}),
            "symptoms_fil": entry.get("symptoms_fil", {}),
            "remediation_en": entry.get("remediation", {}),
            "remediation_fil": entry.get("remediation_fil", {}),
            "chemical_allowlist": entry.get("chemical_allowlist", []),
            "allowlist_reviewed": entry.get("allowlist_reviewed", False),
        }

    def get_canonical_conditions(self, crop: str) -> List[str]:
        """Returns the list of canonical condition names for a given crop."""
        crop_clean = crop.strip().lower()
        conditions: List[str] = []
        for adv in self.classes.values():
            if adv.get("crop", "").strip().lower() == crop_clean:
                cond = adv.get("condition")
                if cond and cond not in conditions:
                    conditions.append(cond)
        return conditions

    def get_crop_grounding(self, crop: str) -> List[Dict[str, Any]]:
        """Returns grounding payloads for all canonical conditions of a given crop."""
        crop_clean = crop.strip().lower()
        payloads: List[Dict[str, Any]] = []
        for adv in self.classes.values():
            if adv.get("crop", "").strip().lower() == crop_clean:
                payloads.append(
                    self.get_grounding_payload(
                        adv.get("crop", crop),
                        adv.get("condition", ""),
                    )
                )
        return payloads

    def get_candidates_grounding(self, candidates: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Returns grounding payloads for a list of candidate diagnosis dicts."""
        return [
            self.get_grounding_payload(
                c.get("crop", ""),
                c.get("condition", ""),
            )
            for c in candidates
        ]

    def _build_standard_advisory_from_entry(
        self,
        entry: Dict[str, Any],
        fallback_crop: str = "",
        fallback_condition: str = "",
    ) -> Dict[str, Any]:
        """Builds a bilingual Standard Advisory dictionary from a specific corpus entry."""
        resolved_crop = entry.get("crop", fallback_crop)
        resolved_crop_fil = entry.get("crop_fil", resolved_crop)
        resolved_cond = entry.get("condition", fallback_condition)
        resolved_cond_en = entry.get("condition_en", resolved_cond)
        resolved_cond_fil = entry.get("condition_fil", entry.get("vernacular_name", resolved_cond))
        vernacular_name = entry.get("vernacular_name", resolved_cond_fil)
        scientific_name = entry.get("scientific_name", "")

        has_active_chemicals = len(entry.get("chemical_allowlist", [])) > 0
        rem_en = entry.get("remediation", {})
        rem_fil = entry.get("remediation_fil", {})

        en_remediation = {
            "cultural": split_remediation_directives(rem_en.get("cultural", "")),
            "organic": split_remediation_directives(rem_en.get("organic", "")),
            "chemical": split_remediation_directives(
                rem_en.get("chemical", ""),
                is_chemical=True,
                is_fil=False,
                has_active_chemicals=has_active_chemicals,
            ),
        }

        fil_remediation = {
            "cultural": split_remediation_directives(rem_fil.get("cultural", ""), is_fil=True),
            "organic": split_remediation_directives(rem_fil.get("organic", ""), is_fil=True),
            "chemical": split_remediation_directives(
                rem_fil.get("chemical", ""),
                is_chemical=True,
                is_fil=True,
                has_active_chemicals=has_active_chemicals,
            ),
        }

        raw_rem_refs = entry.get("remediation_references") or {}
        remediation_references = {
            tier: [list(ref_ids) for ref_ids in raw_rem_refs.get(tier, [])]
            for tier in ("cultural", "organic", "chemical")
        }
        raw_sym_refs = entry.get("symptom_references") or {}
        symptom_references = {
            trait: list(ref_ids)
            for trait, ref_ids in raw_sym_refs.items()
        }
        clinical_references = list(entry.get("clinical_references") or [])
        raw_claim_refs = entry.get("claim_references") or {}
        claim_references = {
            claim_key: list(ref_ids)
            for claim_key, ref_ids in raw_claim_refs.items()
        }

        return {
            "crop": resolved_crop,
            "crop_fil": resolved_crop_fil,
            "condition": resolved_cond,
            "condition_en": resolved_cond_en,
            "condition_fil": resolved_cond_fil,
            "vernacular_name": vernacular_name,
            "scientific_name": scientific_name,
            "en": {
                "title": resolved_cond_en,
                "scientific_name": scientific_name,
                "clinical_description": entry.get("clinical_description_en", ""),
                "symptom_profile": entry.get("symptoms_en", {}),
                "remediation": en_remediation,
            },
            "fil": {
                "title": resolved_cond_fil,
                # Latin binomial strictly preserved in Filipino (ADR-0025)
                "scientific_name": scientific_name,
                "clinical_description": entry.get("clinical_description_fil", ""),
                "symptom_profile": entry.get("symptoms_fil", {}),
                "remediation": fil_remediation,
            },
            "references": list(entry.get("references", [])),
            "remediation_references": remediation_references,
            "symptom_references": symptom_references,
            "clinical_references": clinical_references,
            "claim_references": claim_references,
            "reviewed_by": entry.get("reviewed_by", None),
            "reviewed_at": entry.get("reviewed_at", None),
        }

    def build_standard_advisory(self, crop: str, condition: str) -> Dict[str, Any]:
        """
        Builds the complete bilingual Standard Advisory dictionary for any
        in-distribution class, with safe fallback for unknown conditions.
        """
        entry = self.find_entry(crop, condition)
        if entry is None:
            # Fallback advisory
            return {
                "crop": crop,
                "crop_fil": crop,
                "condition": condition,
                "condition_en": condition,
                "condition_fil": condition,
                "vernacular_name": f"{crop} - {condition}",
                "scientific_name": f"{crop} sp.",
                "en": {
                    "title": condition,
                    "scientific_name": f"{crop} sp.",
                    "clinical_description": "General foliar condition. Monitor foliage for progression.",
                    "symptom_profile": {
                        "spot_diameter": "Variable",
                        "chlorotic_halo": "Present or absent",
                        "concentric_rings": "Absent",
                        "sporulation": "None observed",
                        "leaf_texture": "Normal to slightly wilted",
                    },
                    "remediation": {
                        "cultural": ["Inspect foliage regularly, sanitize tools, and prune diseased leaves."],
                        "organic": ["Apply botanical extract or bio-fungicide preventively."],
                        "chemical": ["Consult DA guidelines and follow product label for registered treatments."],
                    },
                },
                "fil": {
                    "title": condition,
                    "scientific_name": f"{crop} sp.",
                    "clinical_description": "General na kondisyon ng dahon. I-check ang halaman regularly.",
                    "symptom_profile": {
                        "spot_diameter": "Iba-iba",
                        "chlorotic_halo": "Pwedeng meron o wala",
                        "concentric_rings": "Wala",
                        "sporulation": "Walang nakitang amag o spores",
                        "leaf_texture": "Normal hanggang medyo nalalanta",
                    },
                    "remediation": {
                        "cultural": ["I-check ang mga dahon, linisin ang mga tools, at tanggalin ang infected na dahon."],
                        "organic": ["Mag-spray ng organic botanical extract o bio-fungicide bilang proteksyon."],
                        "chemical": ["Magtanong sa DA o municipal agriculturist at sundin ang label ng produkto para sa tamang sukat."],
                    },
                },
                "references": [],
                "remediation_references": {"cultural": [], "organic": [], "chemical": []},
                "symptom_references": {},
                "clinical_references": [],
                "claim_references": {},
                "reviewed_by": None,
                "reviewed_at": None,
            }

        return self._build_standard_advisory_from_entry(entry, crop, condition)
