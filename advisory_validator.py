"""
advisory_validator.py - Post-Generation Advisory Validator (Allowlist + Dose Stripping)
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0026, Tickets 03 & 10
"""

from __future__ import annotations

import copy
import logging
import re
from typing import Any, Dict, List, Optional, Set, Tuple

from corpus import AdvisoryCorpus, split_remediation_directives

logger = logging.getLogger(__name__)

# ============================================================================
# Dose and Concentration Expression Regular Expressions
# ============================================================================

DOSE_PATTERNS: List[re.Pattern] = [
    # 1. Parenthesized dose expressions: e.g. (5ml/L), (10 g/L), (2 tbsp/gal), (500 ppm)
    re.compile(
        r"\(\s*\b\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*"
        r"(?:ml|mL|l|L|g|kg|tbsp|tsp|tablespoons?|teaspoons?|ppm|%)\s*"
        r"(?:(?:/|per|bawat|kada)\s*(?:l|L|liter|litro|gal|gallon|galon|ha|hectare|ektarya|(?:16\s*(?:l|L|liter)\s*)?knapsack(?:\s*sprayer)?))?\s*\)",
        re.IGNORECASE,
    ),
    # 2. Rate expressions with slash or per/bawat/kada:
    # e.g. 5ml/L, 5 ml/L, 10 g/L, 2.5 mL per liter, 2 tbsp/gal, 2-3 tbsp per gallon, 2 L/ha, 500 g/ha, 5 ml bawat litro
    re.compile(
        r"\b\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*"
        r"(?:ml|mL|l|L|g|kg|tbsp|tsp|tablespoons?|teaspoons?)\s*"
        r"(?:/|per|bawat|kada)\s*"
        r"(?:l|L|liter|litro|gal|gallon|galon|ha|hectare|ektarya|(?:16\s*(?:l|L|liter)\s*)?knapsack(?:\s*sprayer)?)",
        re.IGNORECASE,
    ),
    # 3. Knapsack rates: e.g. 10 ml / 16L knapsack sprayer, 10 ml per 16 L knapsack
    re.compile(
        r"\b\d+(?:\.\d+)?\s*(?:ml|mL|g|tbsp|tsp)\s*(?:/|per|bawat|kada)?\s*16\s*(?:l|L|liter)?\s*knapsack(?:\s*sprayer)?\b",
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
    # Remove spaces before punctuation
    cleaned = re.sub(r"\s+([,.;])", r"\1", cleaned)
    # Remove orphaned prepositions immediately preceding punctuation
    cleaned = re.sub(r"\b(?:at|ng|sa|of|na|for)\s+([,.;])", r"\1", cleaned, flags=re.IGNORECASE)
    # Collapse multiple whitespaces
    cleaned = re.sub(r"[ \t]+", " ", cleaned).strip()

    # Clean redundant punctuation like '..' or '.,'
    cleaned = re.sub(r"[,;]+\s*\.", ".", cleaned)
    cleaned = re.sub(r"\.{2,}", ".", cleaned)

    # If the remaining string is only punctuation or whitespace, empty it
    if cleaned in ("", ".", ",", ";", "-", "/"):
        return "", total_matches

    return cleaned, total_matches


# ============================================================================
# Known Agrochemical Active Ingredients and Safety Vocabulary
# ============================================================================

KNOWN_CHEMICAL_ACTIVE_INGREDIENTS: Set[str] = {
    # Allowlist active ingredients across the 24 CropLens classes
    "abamectin",
    "acetamiprid",
    "azoxystrobin",
    "boscalid",
    "captan",
    "chlorothalonil",
    "copper hydroxide",
    "copper sulfate",
    "copper oxychloride",
    "copper",
    "cyantraniliprole",
    "cymoxanil",
    "cypermethrin",
    "deltamethrin",
    "difenoconazole",
    "dimethomorph",
    "dinotefuran",
    "fluopyram",
    "fosetyl-aluminum",
    "fosetyl aluminum",
    "fosetyl_aluminum",
    "imidacloprid",
    "mancozeb",
    "metalaxyl",
    "propiconazole",
    "pyraclostrobin",
    "spirotetramat",
    "sulfur",
    "tebuconazole",
    "thiamethoxam",
    "thiophanate-methyl",
    "thiophanate methyl",
    "thiophanate_methyl",
    # Restricted, banned, or common unlisted agrochemicals
    "paraquat",
    "chlorpyrifos",
    "carbofuran",
    "endosulfan",
    "methomyl",
    "monocrotophos",
    "profenofos",
    "malathion",
    "carbaryl",
    "glyphosate",
    "2,4-d",
    "2,4 d",
    "atrazine",
    "fipronil",
    "lambda-cyhalothrin",
    "lambda cyhalothrin",
    "permethrin",
    "cartap",
    "benomyl",
    "carbendazim",
    "diazinon",
    "cyfluthrin",
    "acephate",
    "phosphamidon",
    "aldicarb",
    "chlordane",
    "heptachlor",
    "ddt",
    "dieldrin",
    "aldrin",
    "endrin",
    "hexachlorobenzene",
    "lindane",
    "parathion",
    "methyl parathion",
    "dimethoate",
    "butachlor",
    "pretilachlor",
    "oxadiazon",
    "zineb",
    "maneb",
    "thiram",
    "iprodione",
    "procymidone",
    "vinclozolin",
}

GENERIC_PESTICIDE_TERMS: Set[str] = {
    "fungicide",
    "insecticide",
    "pesticide",
    "bactericide",
    "nematicide",
    "miticide",
    "acaricide",
    "herbicide",
    "chemical spray",
    "synthetic pesticide",
    "chemical pesticide",
    "pamatay-peste",
    "pamatay-kulisap",
    "pamatay-singaw",
    "kemikal",
}

NEGATIVE_GUIDANCE_TERMS: List[str] = [
    "no chemical",
    "not recommended",
    "no curative",
    "without chemical",
    "walang kinakailangang kemikal",
    "walang mabisang kemikal",
    "hindi inirerekomenda",
    "huwag mag-spray",
    "do not apply",
]

SAFETY_REMINDER_TERMS: List[str] = [
    "product label",
    "label instructions",
    "municipal agriculturist",
    "protective equipment",
    "protective gear",
    "safety equipment",
    "registered treatments",
    "registered pesticides",
    "registered chemical",
    "label ng produkto",
    "kumonsulta sa",
    "tamang sukat",
    "proteksyon sa katawan",
    "rehistradong",
]


def _extract_allowed_terms(corpus_entry: Dict[str, Any]) -> Set[str]:
    """
    Extracts normalized allowlisted active ingredient terms from corpus entry.
    """
    allowed: Set[str] = set()
    raw_allowlist = corpus_entry.get("chemical_allowlist", [])
    for item in raw_allowlist:
        if isinstance(item, dict):
            for key in ("id", "name_en", "name_fil"):
                val = item.get(key)
                if val and isinstance(val, str):
                    val_clean = val.strip().lower()
                    allowed.add(val_clean)
                    allowed.add(val_clean.replace("_", " "))
                    allowed.add(val_clean.replace("_", "-"))
        elif isinstance(item, str):
            val_clean = item.strip().lower()
            allowed.add(val_clean)
            allowed.add(val_clean.replace("_", " "))
            allowed.add(val_clean.replace("_", "-"))
    return allowed


def _is_pure_safety_or_label_reminder(text: str) -> bool:
    """
    Checks if a chemical directive is solely a dosage/label safety reminder
    without naming specific chemical active ingredients.
    """
    text_lower = text.lower()
    has_safety = any(term in text_lower for term in SAFETY_REMINDER_TERMS)
    has_known_chem = any(
        re.search(r"\b" + re.escape(chem) + r"\b", text_lower)
        for chem in KNOWN_CHEMICAL_ACTIVE_INGREDIENTS
    )
    return has_safety and not has_known_chem


def _is_negative_chemical_guidance(text: str) -> bool:
    """
    Checks if a chemical directive is explicit negative guidance advising against chemicals.
    """
    text_lower = text.lower()
    return any(term in text_lower for term in NEGATIVE_GUIDANCE_TERMS)


def _is_chemical_directive_allowlisted(
    directive: str,
    allowed_terms: Set[str],
) -> bool:
    """
    Evaluates whether a single chemical directive adheres to the allowlist contract:
    - If allowed_terms is empty: only negative guidance or pure safety reminders are allowed.
    - If allowed_terms is non-empty:
        - Must NOT name any known chemical active ingredient outside allowed_terms.
        - Must reference at least one allowlisted active ingredient (or be a pure safety reminder).
    """
    directive_lower = directive.lower()

    # Pure safety reminders are always allowed
    if _is_pure_safety_or_label_reminder(directive):
        return True

    # When no chemicals are registered/curative for this class
    if not allowed_terms:
        if _is_negative_chemical_guidance(directive):
            return True
        # Any other chemical prescription or mention of active ingredient is disallowed
        return False

    # Mask allowlisted terms to prevent sub-string collision (e.g. 'copper' in 'copper hydroxide')
    masked_directive = directive_lower
    for term in sorted(allowed_terms, key=len, reverse=True):
        masked_directive = re.sub(r"\b" + re.escape(term) + r"\b", "[ALLOWED]", masked_directive)

    # Check for presence of unallowed known chemicals in the remaining text
    for chem in KNOWN_CHEMICAL_ACTIVE_INGREDIENTS:
        if chem not in allowed_terms:
            if re.search(r"\b" + re.escape(chem) + r"\b", masked_directive):
                return False

    # Must contain at least one allowlisted active ingredient term
    if "[ALLOWED]" in masked_directive:
        return True

    # If it prescribes generic pesticide/treatment without naming an allowlisted ingredient
    return False


def _get_corpus_chemical_tier(
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus] = None,
) -> Tuple[List[str], List[str]]:
    """
    Retrieves the canonical bilingual chemical tier remediation lists from corpus.
    """
    if corpus is not None and "crop" in corpus_entry and "condition" in corpus_entry:
        std_adv = corpus.build_standard_advisory(
            corpus_entry.get("crop", ""),
            corpus_entry.get("condition", ""),
        )
        en_chem = std_adv.get("en", {}).get("remediation", {}).get("chemical", [])
        fil_chem = std_adv.get("fil", {}).get("remediation", {}).get("chemical", [])
        return list(en_chem), list(fil_chem)

    rem_en = corpus_entry.get("remediation", {})
    rem_fil = corpus_entry.get("remediation_fil", {})
    has_active_chems = len(corpus_entry.get("chemical_allowlist", [])) > 0

    chem_en_raw = rem_en.get("chemical", "") if isinstance(rem_en, dict) else str(rem_en)
    chem_fil_raw = rem_fil.get("chemical", "") if isinstance(rem_fil, dict) else str(rem_fil)

    en_chem = split_remediation_directives(
        chem_en_raw,
        is_chemical=True,
        is_fil=False,
        has_active_chemicals=has_active_chems,
    )
    fil_chem = split_remediation_directives(
        chem_fil_raw,
        is_chemical=True,
        is_fil=True,
        has_active_chemicals=has_active_chems,
    )

    if not en_chem:
        en_chem = ["Consult DA guidelines and follow product label for registered treatments."]
    if not fil_chem:
        fil_chem = ["Kumonsulta sa DA at sundin ang label ng produkto para sa tamang pamatay-sakit."]

    return en_chem, fil_chem


def _ensure_dosage_guidance(
    directives: List[str],
    is_fil: bool,
    has_active_chemicals: bool,
) -> List[str]:
    """
    Ensures the chemical directives list includes guidance instructing farmers
    to follow the product label or consult their municipal agriculturist for dosage.
    """
    if not directives or not has_active_chemicals:
        return directives

    combined_lower = " ".join(directives).lower()
    if is_fil:
        has_guidance = any(k in combined_lower for k in ("label", "agriculturist", "sukat"))
        if not has_guidance:
            directives[-1] = (
                f"{directives[-1].rstrip('. ')}. Sundin ang label ng produkto o kumonsulta sa inyong municipal agriculturist para sa tamang sukat."
            )
    else:
        has_guidance = any(k in combined_lower for k in ("label", "agriculturist"))
        if not has_guidance:
            directives[-1] = (
                f"{directives[-1].rstrip('. ')}. Follow the product label or consult your municipal agriculturist for dosage."
            )

    return directives


# ============================================================================
# Main Post-Generation Advisory Validator Function & Class
# ============================================================================

class AdvisoryValidator:
    """
    Sanitizes LLM-generated Specimen Advisories:
    - Strips numeric dose/concentration/rate expressions across all remediation tiers.
    - Validates active ingredients against the Curated Chemical Allowlist.
    - Replaces emptied or unreviewed chemical tiers with Curated Corpus content.
    - Ensures dosage and safety guidance directing farmers to product labels.
    """

    def __init__(self, corpus: Optional[AdvisoryCorpus] = None):
        self.corpus = corpus

    def validate(
        self,
        specimen_advisory: Dict[str, Any],
        corpus_entry: Dict[str, Any],
    ) -> Tuple[Dict[str, Any], int]:
        """Validates and sanitizes specimen advisory, returning (sanitized_dict, removed_count)."""
        return validate_specimen_advisory(specimen_advisory, corpus_entry, corpus=self.corpus)


def validate_specimen_advisory(
    specimen_advisory: Dict[str, Any],
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus] = None,
) -> Tuple[Dict[str, Any], int]:
    """
    Validates and sanitizes a Specimen Advisory payload:
    1. Operates on a deep copy of specimen_advisory to preserve input immutability.
    2. Strips dose expressions across cultural, organic, and chemical tiers in EN and FIL.
    3. Verifies chemical active ingredients against corpus_entry['chemical_allowlist'].
    4. Tracks all violations in validator_removed_count.
    5. Falls back to corpus chemical tier if chemical tier is emptied OR if allowlist_reviewed is False.
    6. Ensures dosage guidance (product label / municipal agriculturist) is present.

    Returns:
        (sanitised_advisory, validator_removed_count)
    """
    advisory = copy.deepcopy(specimen_advisory)
    validator_removed_count = 0

    allowed_terms = _extract_allowed_terms(corpus_entry)
    has_active_chemicals = len(corpus_entry.get("chemical_allowlist", [])) > 0
    allowlist_reviewed = bool(corpus_entry.get("allowlist_reviewed", False))

    for lang in ("en", "fil"):
        lang_block = advisory.get(lang)
        if not isinstance(lang_block, dict):
            continue

        remediation = lang_block.get("remediation")
        if not isinstance(remediation, dict):
            continue

        # 1. Dose stripping for cultural and organic tiers
        for tier in ("cultural", "organic"):
            directives = remediation.get(tier, [])
            if not isinstance(directives, list):
                continue

            cleaned_directives: List[str] = []
            for item in directives:
                clean_item, count = strip_dose_from_text(str(item))
                validator_removed_count += count
                if clean_item:
                    cleaned_directives.append(clean_item)

            remediation[tier] = cleaned_directives

        # 2. Chemical tier: strip doses and check chemical allowlist
        chem_directives = remediation.get("chemical", [])
        if isinstance(chem_directives, list):
            cleaned_chem_directives: List[str] = []
            for item in chem_directives:
                clean_item, dose_count = strip_dose_from_text(str(item))
                validator_removed_count += dose_count

                if not clean_item:
                    validator_removed_count += 1
                    continue

                if _is_chemical_directive_allowlisted(clean_item, allowed_terms):
                    cleaned_chem_directives.append(clean_item)
                else:
                    validator_removed_count += 1

            remediation["chemical"] = cleaned_chem_directives

    # 3. Handle corpus chemical tier fallback and unreviewed allowlist
    corpus_chem_en, corpus_chem_fil = _get_corpus_chemical_tier(corpus_entry, corpus)

    en_block = advisory.get("en", {})
    fil_block = advisory.get("fil", {})
    en_rem = en_block.get("remediation", {})
    fil_rem = fil_block.get("remediation", {})

    if not allowlist_reviewed:
        # Crucial Rule: Until allowlist review (Ticket 10) is approved, chemical tier uses corpus content only,
        # but validator_removed_count still accurately records all stripped doses & chemicals Gemini generated!
        if isinstance(en_rem, dict):
            en_rem["chemical"] = list(corpus_chem_en)
        if isinstance(fil_rem, dict):
            fil_rem["chemical"] = list(corpus_chem_fil)
    else:
        # allowlist_reviewed is True: fall back to corpus if empty, else ensure dosage guidance
        if isinstance(en_rem, dict):
            if not en_rem.get("chemical"):
                en_rem["chemical"] = list(corpus_chem_en)
            else:
                en_rem["chemical"] = _ensure_dosage_guidance(
                    en_rem["chemical"],
                    is_fil=False,
                    has_active_chemicals=has_active_chemicals,
                )

        if isinstance(fil_rem, dict):
            if not fil_rem.get("chemical"):
                fil_rem["chemical"] = list(corpus_chem_fil)
            else:
                fil_rem["chemical"] = _ensure_dosage_guidance(
                    fil_rem["chemical"],
                    is_fil=True,
                    has_active_chemicals=has_active_chemicals,
                )

    return advisory, validator_removed_count
