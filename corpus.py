"""
corpus.py - Curated Advisory Corpus Module
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0011, ADR-0025, ADR-0026, Ticket 01
"""

import json
from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Union

# Regex pattern to strip dose expressions (e.g. '(5ml/L)', '(5g/L)', '5ml/L')
DOSE_PATTERN = re.compile(
    r"\s*\(?\b\d+(?:\.\d+)?\s*(?:ml|g|tbsp|tsp|kg|ppm)\s*/\s*(?:L|ha|gal|liter|litro)\b\)?",
    re.IGNORECASE,
)


def strip_dose_expressions(text: str) -> str:
    """Removes numeric dose expressions from remediation text."""
    cleaned = DOSE_PATTERN.sub("", text)
    # Collapse multiple spaces or orphaned spaces before commas/semicolons/periods
    cleaned = re.sub(r"\s+", " ", cleaned)
    cleaned = re.sub(r"\s+([,.;])", r"\1", cleaned)
    return cleaned.strip()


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

    cleaned_text = strip_dose_expressions(text)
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

        resolved_crop = entry.get("crop", crop)
        resolved_crop_fil = entry.get("crop_fil", resolved_crop)
        resolved_cond = entry.get("condition", condition)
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
