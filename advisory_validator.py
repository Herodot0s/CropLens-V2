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

from corpus import (
    AdvisoryCorpus,
    DOSE_PATTERNS,
    ensure_dosage_guidance,
    is_philippine_institutional_url,
    split_remediation_directives,
    strip_dose_from_text,
)

logger = logging.getLogger(__name__)

__all__ = [
    "DOSE_PATTERNS",
    "strip_dose_from_text",
    "KNOWN_CHEMICAL_ACTIVE_INGREDIENTS",
    "GENERIC_PESTICIDE_TERMS",
    "NEGATIVE_GUIDANCE_TERMS",
    "SAFETY_REMINDER_TERMS",
    "AdvisoryValidator",
    "validate_specimen_advisory",
]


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
    "walang kailangang chemical",
    "hindi kailangan ng chemical",
    "walang chemical",
    "walang gamot na chemical",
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
    "magtanong sa",
    "tamang sukat",
    "proteksyon sa katawan",
    "protective gear",
    "rehistradong",
    "da-registered",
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


RAW_URL_PATTERN = re.compile(
    r"https?://[^\s\)\]>\"']*[^\s\)\]>\"'.,;:!?]",
    re.IGNORECASE,
)


def _strip_raw_urls_from_text(text: str) -> Tuple[str, int]:
    """Strips any leaked raw http(s):// URLs from directive copy and returns (cleaned, removed_count)."""
    if not text:
        return "", 0
    matches = RAW_URL_PATTERN.findall(text)
    if not matches:
        return text, 0
    cleaned = RAW_URL_PATTERN.sub("", text)
    cleaned = re.sub(r"\(\s*\)", "", cleaned)
    cleaned = re.sub(r"\s+([,.;])", r"\1", cleaned)
    cleaned = re.sub(r"[ \t]+", " ", cleaned).strip()
    cleaned = re.sub(r"[,;]+\s*\.", ".", cleaned)
    cleaned = re.sub(r"\.{2,}", ".", cleaned)
    if cleaned in ("", ".", ",", ";", "-", "/"):
        return "", len(matches)
    return cleaned, len(matches)


def _get_corpus_tier_with_refs(
    corpus_entry: Dict[str, Any],
    tier: str,
    corpus: Optional[AdvisoryCorpus] = None,
) -> Tuple[List[str], List[str], List[List[str]]]:
    """
    Retrieves canonical bilingual directives and per-directive reference IDs for a tier
    from the Curated Advisory Corpus.
    """
    if corpus is not None and "crop" in corpus_entry and "condition" in corpus_entry:
        std_adv = corpus.build_standard_advisory(
            corpus_entry.get("crop", ""),
            corpus_entry.get("condition", ""),
        )
        en_list = list(std_adv.get("en", {}).get("remediation", {}).get(tier, []))
        fil_list = list(std_adv.get("fil", {}).get("remediation", {}).get(tier, []))
        raw_refs = std_adv.get("remediation_references", {}).get(tier, [])
        refs_list = [list(r) for r in raw_refs] if isinstance(raw_refs, list) else []
        while len(refs_list) < len(en_list):
            refs_list.append([])
        return en_list, fil_list, refs_list[: len(en_list)]

    rem_en = corpus_entry.get("remediation", {})
    rem_fil = corpus_entry.get("remediation_fil", {})
    has_active_chems = len(corpus_entry.get("chemical_allowlist", [])) > 0

    en_raw = rem_en.get(tier, "") if isinstance(rem_en, dict) else (str(rem_en) if tier == "chemical" else "")
    fil_raw = rem_fil.get(tier, "") if isinstance(rem_fil, dict) else (str(rem_fil) if tier == "chemical" else "")

    is_chem = tier == "chemical"
    en_list = split_remediation_directives(
        en_raw,
        is_chemical=is_chem,
        is_fil=False,
        has_active_chemicals=has_active_chems,
    )
    fil_list = split_remediation_directives(
        fil_raw,
        is_chemical=is_chem,
        is_fil=True,
        has_active_chemicals=has_active_chems,
    )

    if is_chem:
        if not en_list:
            en_list = ["Consult DA guidelines and follow product label for registered treatments."]
        if not fil_list:
            fil_list = ["Magtanong sa DA o municipal agriculturist at sundin ang label ng produkto para sa tamang sukat."]

    raw_tier_refs = (corpus_entry.get("remediation_references") or {}).get(tier, [])
    refs_list = [list(r) for r in raw_tier_refs] if isinstance(raw_tier_refs, list) else []
    while len(refs_list) < len(en_list):
        refs_list.append([])
    return en_list, fil_list, refs_list[: len(en_list)]


def _get_corpus_chemical_tier(
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus] = None,
) -> Tuple[List[str], List[str]]:
    """
    Retrieves the canonical bilingual chemical tier remediation lists from corpus.
    """
    en_chem, fil_chem, _ = _get_corpus_tier_with_refs(corpus_entry, "chemical", corpus=corpus)
    return en_chem, fil_chem


def _build_corpus_refs_lookup(
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus],
) -> Dict[str, Dict[str, Any]]:
    refs_by_id: Dict[str, Dict[str, Any]] = {}
    if corpus is not None:
        refs_by_id.update(corpus.get_all_references_by_id())
    for ref in corpus_entry.get("references", []) or []:
        if isinstance(ref, dict):
            rid = str(ref.get("id", "")).strip()
            if rid and rid not in refs_by_id:
                refs_by_id[rid] = dict(ref)
    return refs_by_id


def _build_retrieved_lookup(
    retrieved_grounding: Optional[List[Dict[str, Any]]],
) -> Dict[str, Dict[str, Any]]:
    """Indexes API-returned grounding chunks by resolved ref_id."""
    by_ref_id: Dict[str, Dict[str, Any]] = {}
    for chunk in retrieved_grounding or []:
        if not isinstance(chunk, dict):
            continue
        meta = chunk.get("custom_metadata") if isinstance(chunk.get("custom_metadata"), dict) else {}
        ref_id = str(chunk.get("ref_id") or meta.get("ref_id") or "").strip()
        if not ref_id:
            continue
        if ref_id not in by_ref_id:
            by_ref_id[ref_id] = {
                "ref_id": ref_id,
                "excerpt": str(chunk.get("excerpt") or chunk.get("text") or "").strip(),
                "page_number": chunk.get("page_number"),
                "title": chunk.get("title"),
                "publisher": chunk.get("publisher") or meta.get("publisher"),
                "year": chunk.get("year") if chunk.get("year") is not None else meta.get("year"),
                "url": chunk.get("url") or meta.get("url") or chunk.get("uri"),
                "kind": chunk.get("kind") or meta.get("kind"),
            }
    return by_ref_id


def _is_verified_philippine_source(
    ref_id: str,
    retrieved_chunk: Dict[str, Any],
    corpus_refs_by_id: Dict[str, Dict[str, Any]],
) -> bool:
    """
    Layer 2: Verifies that a retrieved ref_id resolves to an official https:// *.gov.ph or *.edu.ph
    Philippine institutional source (rejecting foreign or spoofed URLs even if ref_id matches).
    """
    chunk_url = str(retrieved_chunk.get("url") or "").strip()
    if chunk_url:
        return is_philippine_institutional_url(chunk_url)

    corpus_ref = corpus_refs_by_id.get(ref_id)
    if corpus_ref is not None:
        corpus_url = str(corpus_ref.get("url") or "").strip()
        return is_philippine_institutional_url(corpus_url)

    return False


def _ensure_dosage_guidance(
    directives: List[str],
    is_fil: bool,
    has_active_chemicals: bool,
) -> List[str]:
    """
    Ensures the chemical directives list includes guidance instructing farmers
    to follow the product label or consult their municipal agriculturist for dosage.
    Delegates to corpus.ensure_dosage_guidance.
    """
    return ensure_dosage_guidance(
        directives=directives,
        is_fil=is_fil,
        has_active_chemicals=has_active_chemicals,
    )


# ============================================================================
# Main Post-Generation Advisory Validator Function & Class
# ============================================================================

class AdvisoryValidator:
    """
    Sanitizes LLM-generated Specimen Advisories and enforces the 4-layer zero-hallucination guardrail:
    - Layer 1: API-metadata cross-check against retrieved Gemini grounding_chunks + raw URL stripping.
    - Layer 2: Strict Philippine institutional domain lock (*.gov.ph / *.edu.ph).
    - Layer 3: FPA chemical allowlist validation, numeric dose stripping, and label/agriculturist guidance.
    - Layer 4: Per-tier & whole-advisory fail-open to Curated Advisory Corpus directives and references.
    """

    def __init__(self, corpus: Optional[AdvisoryCorpus] = None):
        self.corpus = corpus

    def validate(
        self,
        specimen_advisory: Dict[str, Any],
        corpus_entry: Dict[str, Any],
        retrieved_grounding: Optional[List[Dict[str, Any]]] = None,
        require_grounding: bool = False,
    ) -> Tuple[Dict[str, Any], int]:
        """Validates and sanitizes specimen advisory, returning (sanitized_dict, removed_count)."""
        return validate_specimen_advisory(
            specimen_advisory,
            corpus_entry,
            corpus=self.corpus,
            retrieved_grounding=retrieved_grounding,
            require_grounding=require_grounding,
        )


def _sanitize_directive_text(raw_text: Any) -> Tuple[str, int]:
    """Strips leaked URLs and numeric doses from a single directive string."""
    url_clean, url_count = _strip_raw_urls_from_text(str(raw_text))
    dose_clean, dose_count = strip_dose_from_text(url_clean)
    return dose_clean, url_count + dose_count


def _filter_tier_directives(
    directives: List[Any],
    tier: str,
    allowed_terms: Set[str],
) -> Tuple[List[str], int]:
    """
    Shared single-language directive sanitizer and chemical allowlist filter.
    Returns (kept_directives, removed_count).
    """
    cleaned: List[str] = []
    removed_count = 0
    for item in directives:
        clean_item, strip_count = _sanitize_directive_text(item)
        removed_count += strip_count
        if not clean_item:
            if tier == "chemical":
                removed_count += 1
            continue
        if tier == "chemical" and not _is_chemical_directive_allowlisted(clean_item, allowed_terms):
            removed_count += 1
            continue
        cleaned.append(clean_item)
    return cleaned, removed_count


def _finalize_chemical_directives(
    directives: List[str],
    corpus_fallback: List[str],
    is_fil: bool,
    has_active_chemicals: bool,
    allowlist_reviewed: bool,
) -> Tuple[List[str], bool]:
    """
    Shared chemical-tier finalizer: falls back to corpus directives when unreviewed
    or emptied, otherwise ensures label/agriculturist dosage guidance.
    Returns (final_directives, fell_back_to_corpus).
    """
    if not allowlist_reviewed or not directives:
        return list(corpus_fallback), True
    return (
        _ensure_dosage_guidance(
            list(directives),
            is_fil=is_fil,
            has_active_chemicals=has_active_chemicals,
        ),
        False,
    )


def _verify_directive_ref_ids(
    raw_ref_ids: List[str],
    retrieved_by_ref_id: Dict[str, Dict[str, Any]],
    corpus_refs_by_id: Dict[str, Dict[str, Any]],
) -> Tuple[List[str], int]:
    """
    Layers 1 & 2: deduplicates directive ref_ids, verifies presence in retrieved
    grounding_chunks, and enforces Philippine institutional domain lock.
    """
    verified_ids: List[str] = []
    seen_dir_ids: Set[str] = set()
    removed_count = 0
    for rid in raw_ref_ids:
        if rid in seen_dir_ids:
            continue
        seen_dir_ids.add(rid)
        chunk = retrieved_by_ref_id.get(rid)
        if chunk is None or not _is_verified_philippine_source(rid, chunk, corpus_refs_by_id):
            removed_count += 1
            continue
        verified_ids.append(rid)
    return verified_ids, removed_count


def _hydrate_retrieved_citations(
    verified_ref_ids: List[str],
    retrieved_by_ref_id: Dict[str, Dict[str, Any]],
    corpus_refs_by_id: Dict[str, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Builds deduplicated retrieved_citations records for surviving verified PH sources."""
    hydrated: List[Dict[str, Any]] = []
    for rid in verified_ref_ids:
        chunk = retrieved_by_ref_id.get(rid)
        if chunk is None:
            continue
        cref = corpus_refs_by_id.get(rid, {})
        hydrated.append(
            {
                "ref_id": rid,
                "excerpt": chunk.get("excerpt") or "",
                "page_number": chunk.get("page_number"),
                "title": chunk.get("title") or cref.get("title"),
                "publisher": chunk.get("publisher") or cref.get("publisher"),
                "year": chunk.get("year") if chunk.get("year") is not None else cref.get("year"),
                "url": chunk.get("url") or cref.get("url"),
                "kind": chunk.get("kind") or cref.get("kind"),
            }
        )
    return hydrated


def _validate_legacy_unpaired(
    advisory: Dict[str, Any],
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus],
    allowed_terms: Set[str],
    has_active_chemicals: bool,
    allowlist_reviewed: bool,
) -> Tuple[Dict[str, Any], int]:
    """Preserves legacy validation for un-paired en.remediation / fil.remediation blocks."""
    validator_removed_count = 0

    for lang in ("en", "fil"):
        lang_block = advisory.get(lang)
        if not isinstance(lang_block, dict):
            continue
        remediation = lang_block.get("remediation")
        if not isinstance(remediation, dict):
            continue
        for tier in ("cultural", "organic", "chemical"):
            directives = remediation.get(tier, [])
            if not isinstance(directives, list):
                continue
            filtered, tier_removed = _filter_tier_directives(directives, tier, allowed_terms)
            validator_removed_count += tier_removed
            remediation[tier] = filtered

    corpus_chem_en, corpus_chem_fil, corpus_chem_refs = _get_corpus_tier_with_refs(
        corpus_entry, "chemical", corpus=corpus
    )

    en_block = advisory.get("en", {})
    fil_block = advisory.get("fil", {})
    en_rem = en_block.get("remediation", {}) if isinstance(en_block, dict) else {}
    fil_rem = fil_block.get("remediation", {}) if isinstance(fil_block, dict) else {}

    chem_fell_back = False
    for rem_block, corpus_chem, is_fil in (
        (en_rem, corpus_chem_en, False),
        (fil_rem, corpus_chem_fil, True),
    ):
        if not isinstance(rem_block, dict):
            continue
        final_chem, fell_back = _finalize_chemical_directives(
            directives=rem_block.get("chemical", []) if isinstance(rem_block.get("chemical"), list) else [],
            corpus_fallback=corpus_chem,
            is_fil=is_fil,
            has_active_chemicals=has_active_chemicals,
            allowlist_reviewed=allowlist_reviewed,
        )
        rem_block["chemical"] = final_chem
        chem_fell_back = chem_fell_back or fell_back

    if isinstance(en_rem, dict) or isinstance(fil_rem, dict):
        advisory.setdefault(
            "remediation_references",
            {
                "cultural": [[] for _ in (en_rem.get("cultural", []) if isinstance(en_rem, dict) else [])],
                "organic": [[] for _ in (en_rem.get("organic", []) if isinstance(en_rem, dict) else [])],
                "chemical": (
                    [list(r) for r in corpus_chem_refs]
                    if chem_fell_back
                    else [[] for _ in (en_rem.get("chemical", []) if isinstance(en_rem, dict) else [])]
                ),
            },
        )
    advisory.setdefault("retrieved_citations", [])
    return advisory, validator_removed_count


def validate_specimen_advisory(
    specimen_advisory: Dict[str, Any],
    corpus_entry: Dict[str, Any],
    corpus: Optional[AdvisoryCorpus] = None,
    retrieved_grounding: Optional[List[Dict[str, Any]]] = None,
    require_grounding: bool = False,
) -> Tuple[Dict[str, Any], int]:
    """
    Validates and sanitizes a Specimen Advisory payload, enforcing the 4-layer
    zero-hallucination citation guardrail when grounding or paired directives are active.

    Returns:
        (sanitised_advisory, validator_removed_count)
    """
    advisory = copy.deepcopy(specimen_advisory)
    raw_paired = advisory.pop("remediation_directives", None)
    has_paired_directives = isinstance(raw_paired, dict)
    grounding_active = bool(require_grounding or retrieved_grounding is not None or has_paired_directives)

    allowed_terms = _extract_allowed_terms(corpus_entry)
    has_active_chemicals = len(corpus_entry.get("chemical_allowlist", [])) > 0
    allowlist_reviewed = bool(corpus_entry.get("allowlist_reviewed", False))

    if not grounding_active:
        return _validate_legacy_unpaired(
            advisory=advisory,
            corpus_entry=corpus_entry,
            corpus=corpus,
            allowed_terms=allowed_terms,
            has_active_chemicals=has_active_chemicals,
            allowlist_reviewed=allowlist_reviewed,
        )

    validator_removed_count = 0
    corpus_refs_by_id = _build_corpus_refs_lookup(corpus_entry, corpus)
    retrieved_by_ref_id = _build_retrieved_lookup(retrieved_grounding)

    if not isinstance(advisory.get("en"), dict):
        advisory["en"] = {}
    if not isinstance(advisory.get("fil"), dict):
        advisory["fil"] = {}

    en_remediation: Dict[str, List[str]] = {}
    fil_remediation: Dict[str, List[str]] = {}
    remediation_references: Dict[str, List[List[str]]] = {}
    verified_retrieved_ids_used: List[str] = []
    seen_retrieved_ids: Set[str] = set()

    en_legacy_rem = advisory["en"].get("remediation") if isinstance(advisory["en"].get("remediation"), dict) else {}
    fil_legacy_rem = advisory["fil"].get("remediation") if isinstance(advisory["fil"].get("remediation"), dict) else {}

    for tier in ("cultural", "organic", "chemical"):
        paired_inputs: List[Tuple[str, str, List[str]]] = []
        if has_paired_directives:
            raw_tier_items = raw_paired.get(tier, [])
            if isinstance(raw_tier_items, list):
                for item in raw_tier_items:
                    if not isinstance(item, dict):
                        continue
                    en_val = str(item.get("en") or "")
                    fil_val = str(item.get("fil") or "")
                    raw_ids = item.get("source_ref_ids") or []
                    ref_ids = [str(r).strip() for r in raw_ids if r is not None and str(r).strip()]
                    paired_inputs.append((en_val, fil_val, ref_ids))
        else:
            en_list = en_legacy_rem.get(tier, []) if isinstance(en_legacy_rem.get(tier), list) else []
            fil_list = fil_legacy_rem.get(tier, []) if isinstance(fil_legacy_rem.get(tier), list) else []
            pair_len = max(len(en_list), len(fil_list))
            for idx in range(pair_len):
                en_val = str(en_list[idx]) if idx < len(en_list) else ""
                fil_val = str(fil_list[idx]) if idx < len(fil_list) else ""
                paired_inputs.append((en_val, fil_val, []))

        kept_en: List[str] = []
        kept_fil: List[str] = []
        kept_refs: List[List[str]] = []

        for raw_en, raw_fil, raw_ref_ids in paired_inputs:
            clean_en, en_strip_count = _sanitize_directive_text(raw_en)
            clean_fil, fil_strip_count = _sanitize_directive_text(raw_fil)
            validator_removed_count += en_strip_count + fil_strip_count

            if not clean_en or not clean_fil:
                validator_removed_count += 1
                continue

            if tier == "chemical":
                en_ok = _is_chemical_directive_allowlisted(clean_en, allowed_terms)
                fil_ok = _is_chemical_directive_allowlisted(clean_fil, allowed_terms)
                if not (en_ok and fil_ok):
                    validator_removed_count += (0 if en_ok else 1) + (0 if fil_ok else 1)
                    continue

            verified_ids, ref_removed = _verify_directive_ref_ids(
                raw_ref_ids, retrieved_by_ref_id, corpus_refs_by_id
            )
            validator_removed_count += ref_removed

            if not verified_ids:
                validator_removed_count += 1
                continue

            kept_en.append(clean_en)
            kept_fil.append(clean_fil)
            kept_refs.append(verified_ids)

        use_corpus_fallback = (len(kept_en) == 0) or (tier == "chemical" and not allowlist_reviewed)
        if use_corpus_fallback:
            fb_en, fb_fil, fb_refs = _get_corpus_tier_with_refs(corpus_entry, tier, corpus=corpus)
            en_remediation[tier] = fb_en
            fil_remediation[tier] = fb_fil
            remediation_references[tier] = fb_refs
        else:
            if tier == "chemical":
                kept_en, _ = _finalize_chemical_directives(
                    kept_en, [], is_fil=False,
                    has_active_chemicals=has_active_chemicals,
                    allowlist_reviewed=allowlist_reviewed,
                )
                kept_fil, _ = _finalize_chemical_directives(
                    kept_fil, [], is_fil=True,
                    has_active_chemicals=has_active_chemicals,
                    allowlist_reviewed=allowlist_reviewed,
                )
            en_remediation[tier] = kept_en
            fil_remediation[tier] = kept_fil
            remediation_references[tier] = kept_refs
            for dir_refs in kept_refs:
                for rid in dir_refs:
                    if rid not in seen_retrieved_ids:
                        seen_retrieved_ids.add(rid)
                        verified_retrieved_ids_used.append(rid)

    advisory["en"]["remediation"] = en_remediation
    advisory["fil"]["remediation"] = fil_remediation
    advisory["remediation_references"] = remediation_references
    advisory["retrieved_citations"] = _hydrate_retrieved_citations(
        verified_retrieved_ids_used, retrieved_by_ref_id, corpus_refs_by_id
    )

    return advisory, validator_removed_count
