"""
verifier.py - Injectable Cloud Vision Verifier with Gemini Flash-Lite Adapter & Mock Suite
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0019 (Confidence-Gated Cascade Cloud Diagnostic Verifier)
"""

from __future__ import annotations

import io
import json
import logging
import os
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Literal, Optional, Protocol, Sequence, Tuple, Union, runtime_checkable
from pydantic import BaseModel, Field

# Load environment variables from .env if python-dotenv is present
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# Import Google GenAI SDK if installed
try:
    from google import genai
    from google.genai import types
    from google.genai import errors as genai_errors
    GENAI_AVAILABLE = True
except ImportError:
    genai = None  # type: ignore
    types = None  # type: ignore
    genai_errors = None  # type: ignore
    GENAI_AVAILABLE = False

# Import json_repair if available for resilient JSON parsing
try:
    import json_repair
    JSON_REPAIR_AVAILABLE = True
except ImportError:
    json_repair = None  # type: ignore
    JSON_REPAIR_AVAILABLE = False

logger = logging.getLogger(__name__)


# ============================================================================
# Pydantic Schemas for Structured Output Enforcement (ADR-0026)
# ============================================================================

class SymptomProfileSchema(BaseModel):
    spot_diameter: str
    chlorotic_halo: str
    concentric_rings: str
    sporulation: str
    leaf_texture: str


class RemediationProtocolSchema(BaseModel):
    cultural: List[str]
    organic: List[str]
    chemical: List[str]


class LocalizedAdvisoryBlockSchema(BaseModel):
    clinical_description: str
    symptom_profile: SymptomProfileSchema
    lesion_distribution: str
    remediation: RemediationProtocolSchema


class SpecimenAdvisorySchema(BaseModel):
    foliar_severity_pct: float = Field(ge=0.0, le=100.0)
    disease_stage: Literal["early", "mid", "late"]
    prioritised_tier: Literal["cultural", "organic", "chemical"]
    en: LocalizedAdvisoryBlockSchema
    fil: LocalizedAdvisoryBlockSchema


class UnifiedAssessmentSchema(BaseModel):
    verified_crop: str
    verified_condition: str
    confidence: float
    differential_rationale: str
    is_ood: bool = False
    specimen_advisory: Optional[SpecimenAdvisorySchema] = None


@dataclass
class CloudVerificationResult:
    """
    Structured outcome of a cloud multimodal vision verification (ADR-0019, ADR-0026).

    Attributes:
        verified_crop: Canonical crop name (e.g. Tomato, Okra, Eggplant).
        verified_condition: Verified foliar condition or healthy foliage.
        confidence: Normalized confidence score between 0.0 and 1.0.
        differential_rationale: Morphological rationale detailing visual pathology evidence.
        verification_status: Status code (e.g. 'cloud_verified', 'local_timeout_fallback').
        raw_response: Raw dictionary response or diagnostics from the verifier.
        fallback_to_standard: Whether execution fell back to Standard Advisory.
        specimen_advisory: Leaf-specific bilingual specimen advisory payload if generated.
        verifier_dissent: Gemini dissent record when override is disallowed.
        is_ood: Whether the cloud verifier determined the image to be Out-of-Distribution.
    """
    verified_crop: str
    verified_condition: str
    confidence: float
    differential_rationale: Optional[str] = None
    verification_status: str = "cloud_verified"
    raw_response: Optional[Dict[str, Any]] = None
    fallback_to_standard: bool = False
    specimen_advisory: Optional[Dict[str, Any]] = None
    verifier_dissent: Optional[Dict[str, Any]] = None
    is_ood: bool = False

    def to_dict(self) -> Dict[str, Any]:
        """Serializes verification result to a standard dictionary."""
        return {
            "verified_crop": self.verified_crop,
            "verified_condition": self.verified_condition,
            "confidence": self.confidence,
            "differential_rationale": self.differential_rationale,
            "verification_status": self.verification_status,
            "raw_response": self.raw_response,
            "fallback_to_standard": self.fallback_to_standard,
            "specimen_advisory": self.specimen_advisory,
            "verifier_dissent": self.verifier_dissent,
            "is_ood": self.is_ood,
        }

    def __getitem__(self, item: str) -> Any:
        return getattr(self, item)

    def get(self, item: str, default: Any = None) -> Any:
        return getattr(self, item, default)


# Canonical alias (ADR-0026)
CloudAssessmentResult = CloudVerificationResult


@runtime_checkable
class CloudVisionVerifier(Protocol):
    """
    Protocol defining the injectable Cloud Vision Verifier contract (ADR-0019, ADR-0026).
    """
    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Verify foliar pathology candidate hypotheses against multimodal image evidence.
        """
        ...

    def assess(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
        corpus_entries: Optional[List[Dict[str, Any]]] = None,
        allow_override: bool = True,
        generate_advisory: bool = True,
    ) -> CloudVerificationResult:
        """
        Unified assessment evaluating foliar pathology and generating bilingual specimen advisory.
        """
        ...


class GeminiVisionVerifier:
    """
    Google Gemini Flash-Lite multimodal vision verifier adapter (ADR-0019).

    Features:
    - Sourced from GEMINI_API_KEY environment variable.
    - Configured with timeout budgets: DEFAULT_BORDERLINE_TIMEOUT = 10.0s for borderline verification and DEFAULT_ADVISORY_TIMEOUT = 15.0s for advisory generation.
    - Multimodal differential prompt seeded with local candidate priors.
    - Structured JSON output parsing with markdown fence stripping & repair.
    - Fail-open fallback to local model prediction on timeouts, quota limits, or network errors.
    - Strict credential isolation (API keys are never logged or stored in diagnostic payloads).
    """

    DEFAULT_BORDERLINE_TIMEOUT: float = 10.0
    DEFAULT_ADVISORY_TIMEOUT: float = 15.0
    DEFAULT_TIMEOUT: float = DEFAULT_BORDERLINE_TIMEOUT
    DEFAULT_MODEL: str = "gemini-3.5-flash-lite"
    DEFAULT_FALLBACK_MODELS: Tuple[str, ...] = (
        "gemini-3.1-flash-lite",
        "gemini-flash-lite-latest",
        "gemini-3.5-flash",
    )

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None,
        borderline_timeout: Optional[float] = None,
        advisory_timeout: Optional[float] = None,
        timeout: Optional[float] = None,
        fail_open: bool = True,
        client: Optional[Any] = None,
        fallback_models: Optional[Sequence[str]] = None,
    ):
        # Resolve borderline timeout
        if borderline_timeout is not None:
            self.borderline_timeout = float(borderline_timeout)
        elif timeout is not None:
            self.borderline_timeout = float(timeout)
        else:
            env_borderline = (
                os.environ.get("GEMINI_BORDERLINE_TIMEOUT_S")
                or os.environ.get("VERIFIER_TIMEOUT_BORDERLINE")
            )
            self.borderline_timeout = float(env_borderline) if env_borderline else self.DEFAULT_BORDERLINE_TIMEOUT

        # Resolve advisory timeout
        if advisory_timeout is not None:
            self.advisory_timeout = float(advisory_timeout)
        else:
            env_advisory = (
                os.environ.get("GEMINI_ADVISORY_TIMEOUT_S")
                or os.environ.get("VERIFIER_TIMEOUT_ADVISORY")
            )
            self.advisory_timeout = float(env_advisory) if env_advisory else self.DEFAULT_ADVISORY_TIMEOUT

        self.timeout = self.borderline_timeout
        self.fail_open = fail_open
        self.model_name = (
            model_name
            or os.environ.get("GEMINI_MODEL")
            or self.DEFAULT_MODEL
        )
        self.fallback_models: Tuple[str, ...] = (
            tuple(fallback_models)
            if fallback_models is not None
            else self.DEFAULT_FALLBACK_MODELS
        )
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")

        if client is not None:
            self.client = client
        elif self.api_key and GENAI_AVAILABLE:
            self.client = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(timeout=int(self.borderline_timeout * 1000)),
            )
        else:
            self.client = None

    def __repr__(self) -> str:
        key_status = "configured" if (self.api_key or os.environ.get("GEMINI_API_KEY")) else "missing"
        return (
            f"GeminiVisionVerifier(model='{self.model_name}', "
            f"borderline_timeout={self.borderline_timeout}s, advisory_timeout={self.advisory_timeout}s, "
            f"api_key={key_status}, fail_open={self.fail_open})"
        )

    def _get_client(self) -> Optional[Any]:
        """Resolves or lazily instantiates the GenAI client if environment key becomes available."""
        if self.client is not None:
            return self.client

        key = self.api_key or os.environ.get("GEMINI_API_KEY")
        if key and GENAI_AVAILABLE:
            self.api_key = key
            self.client = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(timeout=int(self.timeout * 1000)),
            )
            return self.client
        return None

    @staticmethod
    def _detect_mime_type(image_bytes: bytes) -> str:
        """Detects image MIME type from magic byte headers."""
        if image_bytes.startswith(b"\xff\xd8\xff"):
            return "image/jpeg"
        if image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
            return "image/png"
        if image_bytes.startswith(b"RIFF") and len(image_bytes) >= 12 and image_bytes[8:12] == b"WEBP":
            return "image/webp"
        return "image/jpeg"

    def _redact_key(self, text: str) -> str:
        """Sanitizes text by removing raw Gemini API keys."""
        if not text:
            return text
        key = self.api_key or os.environ.get("GEMINI_API_KEY")
        if key and key in text:
            text = text.replace(key, "[REDACTED]")
        return text

    @staticmethod
    def _is_retryable_model_error(exc: Exception) -> bool:
        """
        Determines whether a Gemini API exception represents a quota/rate-limit
        or model-availability failure suitable for failing over to the next model.
        """
        msg = str(exc).lower()
        return any(
            token in msg
            for token in (
                "429",
                "resource_exhausted",
                "quota",
                "rate limit",
                "404",
                "not_found",
                "no longer available",
                "503",
                "unavailable",
            )
        )

    @staticmethod
    def _format_remediation_tier(value: Any) -> str:
        """Formats a single remediation tier value (list or string) for prompt grounding."""
        if isinstance(value, list):
            parts = [str(item).strip() for item in value if item is not None and str(item).strip()]
            return "; ".join(parts)
        if isinstance(value, str):
            return value.strip()
        return ""

    def _format_unified_prompt(
        self,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
        corpus_entries: Optional[List[Dict[str, Any]]] = None,
        allow_override: bool = True,
        generate_advisory: bool = True,
    ) -> str:
        """
        Formats a prior-conditioned differential pathology verification and advisory prompt.
        """
        lines = [
            "You are CropLens V2's expert plant pathologist and multimodal vision verifier for smallholder vegetable crops (Okra, Tomato, Eggplant) in the Philippines.",
            "",
            "A local edge vision model (DINOv3 ViT-B/16) evaluated this foliar leaf image and generated the following candidate hypotheses:",
        ]

        if candidates:
            for rank, c in enumerate(candidates, start=1):
                crop = c.get("crop", "Unknown")
                cond = c.get("condition", "Unknown")
                conf = c.get("confidence", c.get("probability", c.get("score", 0.0)))
                try:
                    conf_str = f"{float(conf):.4f}"
                except (ValueError, TypeError):
                    conf_str = str(conf)
                lines.append(f"  Rank {rank}: Crop={crop}, Condition={cond}, Local Confidence={conf_str}")
        else:
            lines.append("  (No specific candidate priors provided; evaluate image directly)")

        if crop_context:
            canonical_conditions: List[str] = []
            try:
                from corpus import AdvisoryCorpus
                corpus = AdvisoryCorpus()
                canonical_conditions = corpus.get_canonical_conditions(crop_context)
                if corpus_entries is None:
                    corpus_entries = corpus.get_crop_grounding(crop_context)
                else:
                    existing_conds = {
                        e.get("condition", "").strip().lower()
                        for e in corpus_entries
                        if e.get("crop", "").strip().lower() == crop_context.strip().lower()
                    }
                    for cond in canonical_conditions:
                        if cond.strip().lower() not in existing_conds:
                            corpus_entries.append(corpus.get_grounding_payload(crop_context, cond))
            except Exception:
                canonical_conditions = []

            lines.extend([
                "",
                f"Client Crop Context constraint: {crop_context} (Target crop selected by client).",
                "Inspect leaf morphology carefully. If the leaf exhibits foliar morphology of another species (Tomato, Eggplant, Okra), report the actually visible species in verified_crop.",
            ])
            if canonical_conditions:
                lines.extend([
                    "",
                    f"Canonical {crop_context} Condition Menu ({len(canonical_conditions)} classes):",
                ])
                for c_name in canonical_conditions:
                    lines.append(f"  - {c_name}")

        if corpus_entries:
            lines.extend([
                "",
                "Curated Advisory Corpus Grounding Facts (Use ONLY these botanical and remediation facts):",
            ])
            for entry in corpus_entries:
                c_crop = entry.get("crop", "")
                c_cond = entry.get("condition", "")
                c_sci = entry.get("scientific_name", "")
                c_desc_en = entry.get("clinical_description_en", "")
                c_desc_fil = entry.get("clinical_description_fil", "")
                c_allowlist = [
                    item.get("name_en", item.get("id", ""))
                    for item in entry.get("chemical_allowlist", [])
                    if isinstance(item, dict)
                ]
                lines.append(f"- Crop: {c_crop}, Condition: {c_cond} ({c_sci})")
                if c_desc_en:
                    lines.append(f"  Clinical EN: {c_desc_en}")
                if c_desc_fil:
                    lines.append(f"  Clinical FIL: {c_desc_fil}")
                if c_allowlist:
                    lines.append(f"  Chemical Active Ingredient Allowlist: {', '.join(c_allowlist)}")
                else:
                    lines.append("  Chemical Active Ingredient Allowlist: [None registered / curative]")
                if generate_advisory:
                    rem_en = entry.get("remediation_en") or entry.get("remediation")
                    rem_fil = entry.get("remediation_fil")
                    for heading, rem_block in (
                        ("Permitted IPM Remediation EN:", rem_en),
                        ("Permitted IPM Remediation FIL:", rem_fil),
                    ):
                        if not isinstance(rem_block, dict):
                            continue
                        tier_lines: List[str] = []
                        for tier_key, tier_label in (
                            ("cultural", "Cultural"),
                            ("organic", "Organic"),
                            ("chemical", "Chemical"),
                        ):
                            formatted_tier = self._format_remediation_tier(rem_block.get(tier_key))
                            if formatted_tier:
                                tier_lines.append(f"    - {tier_label}: {formatted_tier}")
                        if tier_lines:
                            lines.append(f"  {heading}")
                            lines.extend(tier_lines)

        lines.extend([
            "",
            "Diagnostic Instructions:",
            "1. Inspect the vegetative foliar tissue in the provided leaf image.",
            "2. Examine diagnostic lesion morphological markers (e.g. chlorotic halos, necrotic margins, circular/angular geometry, stippling, concentric rings, fruiting bodies, pest feeding injury).",
        ])

        if allow_override:
            lines.extend([
                "3. If Rank 1 candidate is correct, verify and confirm it.",
                "4. If Rank 1 is ambiguous or incorrect and another candidate or condition matches better, perform differential correction.",
                "5. If the leaf is completely healthy with no pathological lesion, identify as 'Fresh <Crop> Leaf'.",
                "6. Report your own independent visual diagnostic confidence in 'confidence' (0.0 to 1.0, e.g., 0.80–0.98 when visual morphology is clear) rather than copying the local candidate confidence numbers.",
            ])
        else:
            lines.extend([
                "3. Rank 1 is the confirmed diagnosis. Restrict your assessment to Rank 1.",
                "4. If you strongly disagree with Rank 1 based on clear visual morphological evidence, state your suggested crop/condition and differential rationale, but your specimen advisory must be grounded.",
            ])

        if crop_context and allow_override:
            lines.extend([
                "",
                "Step 0 — Independent Botanical Species Verification (Inspect BEFORE Condition Priors):",
                f"Note: The candidate priors above were computed AFTER constraining the local classifier to the user's selected crop ({crop_context}), so they do NOT confirm that the leaf is actually {crop_context}.",
                "Verify the botanical species of the photographed leaf strictly from its gross leaf-blade outline and margin geometry (NEVER from circular spot lesions, which look similar on Eggplant and Tomato):",
                "- Tomato (Solanum lycopersicum): Odd-pinnately compound leaf with multiple leaflets along a rachis, OR a leaflet with deeply serrate, jagged, or sharply toothed margins and an acute pointed tip.",
                "- Eggplant (Solanum melongena): Single large, simple (undivided), broad-ovate leaf blade with smooth or shallowly wavy/sinuate/bluntly undulating margins (no sharp serrate teeth), thick midrib, and velvety/pubescent surface.",
                "- Okra (Abelmoschus esculentus): Palmately 5–7 cleft/lobed leaf blade with main veins radiating from the petiole junction.",
                f"- Decision Rule for verified_crop: If the leaf blade exhibits the sharply toothed/serrate compound leaflets of Tomato (or palmate lobes of Okra) rather than {crop_context}, you MUST set verified_crop to the actual visible species ('Tomato', 'Eggplant', or 'Okra'). Conversely, if the leaf blade is a simple, broad-ovate, wavy-margined Eggplant leaf, keep verified_crop = 'Eggplant' even when covered in circular necrotic spots with tan centers or yellow halos.",
            ])

        lines.extend([
            "",
            "Out-of-Distribution & Non-Leaf Detection (ADR-0027):",
            "- Set is_ood = true (and specimen_advisory = null) whenever the image does not depict recognizable vegetative leaf tissue of Tomato, Eggplant, or Okra (e.g., non-leaf object, soil bed, pots, plastic mulch, fruit/stem alone, weed, hands, or unsupported crop). In such cases, set verified_crop = 'Out of Distribution' and verified_condition = 'Unrecognized / Non-Leaf Image'.",
            "- Set is_ood = false whenever genuine vegetative leaf tissue of Tomato, Eggplant, or Okra is present, even when photographed against cluttered farm backgrounds or soil.",
        ])

        if generate_advisory:
            lines.extend([
                "",
                "Specimen Advisory Instructions:",
                "Generate a leaf-specific bilingual Specimen Advisory adhering strictly to the JSON schema:",
                "- foliar_severity_pct: estimated percentage of total foliar leaf blade affected by lesions/damage (0.0 to 100.0).",
                "- disease_stage: 'early', 'mid', or 'late' based on lesion progression.",
                "- prioritised_tier: 'cultural', 'organic', or 'chemical' indicating the most urgent remediation tier for this leaf.",
                "- en & fil blocks: clinical_description, 5-trait symptom_profile (spot_diameter, chlorotic_halo, concentric_rings, sporulation, leaf_texture), lesion_distribution, and 3-tier remediation (cultural, organic, chemical).",
                "- LANGUAGE & TONE FOR 'fil' BLOCK:",
                "  * Register & Voice: Write the entire 'fil' block in warm, direct everyday Metro Manila / Quezon City Taglish used by Filipino urban farmers and students. Use the informal 'mo'/'ka' register with NO 'po' clutter and zero conyo filler. Use natural 'i-'/'mag-' verbs ('i-check', 'i-prune', 'mag-spray') and everyday borrowed nouns ('spots', 'brown', 'gray', 'yellow', 'humid', 'airflow', 'drainage', 'damage', and 'tanim' instead of 'pananim').",
                "  * Banned Archaic, Textbook & Legacy Terms (NEVER use): 'maalinsangan', 'mahalumigmig', 'mapusyaw', 'tsokolateng batik', 'sisidlan ng binhi', 'kapaki-pakinabang na mikrobyo', 'pananim', 'pungusin', 'salot', 'magsagawa', 'Salain', 'Kumpiyansa', 'Nag-iinit', 'Pakisuri', 'Lagda', 'Maagang Salot', 'Bakteryal na Batik', 'Pagkahiwalay'.",
                "  * Banned Jargon, Cure Claims & Parenthetical Clutter: NEVER use specialist pathology jargon ('pycnidia', 'chlorotic halo', 'water-soaked lesions') — describe traits plainly in everyday Taglish (e.g., 'dilaw na gilid', 'parang basang spots', 'maliliit na itim na tuldok'). NEVER use cure-implying 'lunas' (non-guarantee disclaimers are handled outside your text; frame advice honestly as 'pag-aalaga' or 'mga pwedeng gawin'). NEVER add redundant English-in-parentheses labels (such as 'Mataas (High)' or 'Spots (Lesions)') or filler condition parentheticals in the 'fil' output.",
                "  * Concrete Everyday QC Taglish Examples:",
                "    - Symptom / Clinical example: \"Maraming maliliit (2-5mm) na bilog na spots na gray ang gitna at dark brown ang gilid; may maliliit na itim na tuldok na parang paminta sa loob ng spots, kadalasang nakikita sa ibabang mga dahon.\"",
                "    - IPM Directive example: \"Bigyan ng sapat na espasyo ang mga tanim para maganda ang airflow; i-check ang ilalim ng dahon at tanggalin ang mga infected na bahagi.\"",
                "- CHEMICAL SAFETY: Recommend ONLY active ingredients explicitly listed in the Chemical Active Ingredient Allowlist. NEVER generate numeric doses, rates, or mixing quantities. Always instruct the farmer to follow the product label or consult their municipal agriculturist.",
                "- STRICT CORPUS IPM GROUNDING: Base every item in en.remediation and fil.remediation (cultural, organic, and chemical) STRICTLY on the Permitted IPM Remediation facts provided above for the verified crop/condition. You may select, order, and tailor emphasis to the leaf's observed severity and disease stage, but MUST NOT invent new treatments, unverified home remedies, numeric thresholds or intervals, or practices absent from the corpus. If a tier has no permitted corpus actions (or the leaf is healthy with no chemical control), do not invent actions for it.",
                "- NO GENERATED CITATIONS (ADR-0030): NEVER include URLs, publication titles, or inline bibliographic citations in the advisory text; curated Advisory References are attached automatically by the application.",
            ])
        else:
            lines.extend([
                "",
                "Advisory Generation: Not requested. Set specimen_advisory to null.",
            ])

        lines.extend([
            "",
            "Output Requirement:",
            "Respond strictly with valid JSON adhering to UnifiedAssessmentSchema with fields 'verified_crop', 'verified_condition', 'confidence', 'differential_rationale', 'is_ood', and 'specimen_advisory'.",
        ])

        return "\n".join(lines)

    def _format_candidates_prompt(
        self,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> str:
        """Backward-compatible prompt formatter delegating to _format_unified_prompt."""
        return self._format_unified_prompt(
            candidates=candidates,
            crop_context=crop_context,
            corpus_entries=None,
            allow_override=True,
            generate_advisory=False,
        )

    @classmethod
    def _parse_json_response(cls, text: str) -> UnifiedAssessmentSchema:
        """
        Parses and validates model response text strictly against UnifiedAssessmentSchema.
        Retires legacy regex fence-stripping and json_repair heuristics (ADR-0026).
        """
        return UnifiedAssessmentSchema.model_validate_json(text)

    def _create_fallback_result(
        self,
        candidates: List[Dict[str, Any]],
        reason: str,
        crop_context: Optional[str] = None,
        raw_error: Optional[Any] = None,
    ) -> CloudVerificationResult:
        """
        Creates a safe fail-open CloudVerificationResult adhering to local prediction priors.
        """
        if candidates:
            top = candidates[0]
            top_crop = top.get("crop", crop_context or "Unknown")
            top_cond = top.get("condition", "Unknown")
            top_conf = float(top.get("confidence", top.get("probability", 0.0)))
        else:
            top_crop = crop_context or "Unknown"
            top_cond = "Unknown"
            top_conf = 0.0

        clean_reason = self._redact_key(reason)
        clean_error = self._redact_key(str(raw_error)) if raw_error else clean_reason

        return CloudVerificationResult(
            verified_crop=top_crop,
            verified_condition=top_cond,
            confidence=round(top_conf, 4),
            differential_rationale=f"Fail-open fallback: {clean_reason}",
            verification_status="local_timeout_fallback",
            fallback_to_standard=True,
            specimen_advisory=None,
            verifier_dissent=None,
            raw_response={
                "error": clean_error,
                "status": "local_timeout_fallback",
            },
        )

    def assess(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
        corpus_entries: Optional[List[Dict[str, Any]]] = None,
        allow_override: bool = True,
        generate_advisory: bool = True,
    ) -> CloudVerificationResult:
        """
        Unified assessment evaluating foliar pathology and generating bilingual specimen advisory.
        Uses 10.0s timeout budget (DEFAULT_BORDERLINE_TIMEOUT) when allow_override=True, 15.0s (DEFAULT_ADVISORY_TIMEOUT) when allow_override=False.
        Enforces structured output schema and fails open to standard advisory on any failure.
        """
        client = self._get_client()
        if client is None:
            if self.fail_open:
                return self._create_fallback_result(
                    candidates,
                    "Gemini API key not configured or client unavailable",
                    crop_context=crop_context,
                )
            raise ValueError("GEMINI_API_KEY is not configured or google-genai is unavailable.")

        selected_timeout = self.borderline_timeout if allow_override else self.advisory_timeout
        prompt = self._format_unified_prompt(
            candidates=candidates,
            crop_context=crop_context,
            corpus_entries=corpus_entries,
            allow_override=allow_override,
            generate_advisory=generate_advisory,
        )
        mime_type = self._detect_mime_type(image_bytes)

        try:
            if GENAI_AVAILABLE and types is not None:
                part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
                contents = [part, prompt]
                config = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=UnifiedAssessmentSchema,
                    temperature=0.1,
                    http_options=types.HttpOptions(timeout=int(selected_timeout * 1000)),
                )
            else:
                contents = [image_bytes, prompt]
                config = None

            candidate_models = [self.model_name] + [
                m for m in self.fallback_models if m != self.model_name
            ]
            response = None
            last_exc: Optional[Exception] = None
            for idx, current_model in enumerate(candidate_models):
                try:
                    if hasattr(client, "models") and hasattr(client.models, "generate_content"):
                        kwargs: Dict[str, Any] = {"model": current_model, "contents": contents}
                        if config is not None:
                            kwargs["config"] = config
                        response = client.models.generate_content(**kwargs)
                    elif callable(client):
                        response = client(model=current_model, contents=contents)
                    else:
                        raise RuntimeError(f"Unsupported client interface: {type(client)}")
                    last_exc = None
                    break
                except Exception as model_exc:
                    last_exc = model_exc
                    has_next = idx < (len(candidate_models) - 1)
                    if has_next and self._is_retryable_model_error(model_exc):
                        logger.warning(
                            "Gemini model '%s' failed with retryable quota/availability error (%s); failing over to '%s'.",
                            current_model,
                            self._redact_key(str(model_exc)),
                            candidate_models[idx + 1],
                        )
                        continue
                    raise

            if last_exc is not None:
                raise last_exc

            # Parse strictly via UnifiedAssessmentSchema
            assessment: UnifiedAssessmentSchema
            parsed_attr = getattr(response, "parsed", None)
            is_mock = hasattr(parsed_attr, "_mock_return_value") or type(parsed_attr).__name__.endswith("Mock")
            if parsed_attr is not None and not is_mock:
                if isinstance(parsed_attr, UnifiedAssessmentSchema):
                    assessment = parsed_attr
                else:
                    assessment = UnifiedAssessmentSchema.model_validate(parsed_attr)
            else:
                raw_text = getattr(response, "text", None)
                if isinstance(raw_text, str):
                    assessment = UnifiedAssessmentSchema.model_validate_json(raw_text)
                elif isinstance(raw_text, dict):
                    assessment = UnifiedAssessmentSchema.model_validate(raw_text)
                elif isinstance(response, dict):
                    assessment = UnifiedAssessmentSchema.model_validate(response)
                elif isinstance(response, str):
                    assessment = UnifiedAssessmentSchema.model_validate_json(response)
                else:
                    raise ValueError(f"Empty or unsupported response received from Gemini API: {type(response)}")

            specimen_adv_dict: Optional[Dict[str, Any]] = None
            if generate_advisory:
                if assessment.specimen_advisory is None:
                    raise ValueError("Missing specimen_advisory in Gemini structured response")
                specimen_adv_dict = assessment.specimen_advisory.model_dump()

            top_cand = candidates[0] if candidates else {}
            top_crop = top_cand.get("crop", crop_context or "Unknown")
            top_cond = top_cand.get("condition", "Unknown")

            dissent: Optional[Dict[str, Any]] = None
            if not allow_override:
                # Rank 1 diagnosis MUST remain confirmed; dissent recorded if model disagrees
                final_crop = top_crop
                final_cond = top_cond
                gemini_crop = assessment.verified_crop.strip()
                gemini_cond = assessment.verified_condition.strip()
                if (
                    gemini_crop.lower() != top_crop.strip().lower()
                    or gemini_cond.lower() != top_cond.strip().lower()
                ):
                    dissent = {
                        "suggested_crop": gemini_crop,
                        "suggested_condition": gemini_cond,
                        "confidence": round(float(assessment.confidence), 4),
                        "rationale": assessment.differential_rationale,
                    }
            else:
                final_crop = assessment.verified_crop
                final_cond = assessment.verified_condition
                dissent = None

            conf = round(float(assessment.confidence), 4)
            if conf > 1.0 and conf <= 100.0:
                conf = round(conf / 100.0, 4)
            conf = max(0.0, min(1.0, conf))

            is_ood = bool(getattr(assessment, "is_ood", False))

            return CloudVerificationResult(
                verified_crop=final_crop,
                verified_condition=final_cond,
                confidence=conf,
                differential_rationale=assessment.differential_rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=specimen_adv_dict,
                verifier_dissent=dissent,
                is_ood=is_ood,
                raw_response=assessment.model_dump(),
            )

        except Exception as exc:
            if not self.fail_open:
                raise

            error_msg = self._redact_key(str(exc))
            is_timeout = (
                isinstance(exc, TimeoutError)
                or "timeout" in error_msg.lower()
                or "timed out" in error_msg.lower()
                or "deadline" in error_msg.lower()
            )
            reason = "Cloud verifier timed out" if is_timeout else f"Cloud verifier error: {type(exc).__name__}"

            return self._create_fallback_result(
                candidates,
                reason,
                crop_context=crop_context,
                raw_error=error_msg,
            )

    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Verifies foliar pathology candidates against the image using Gemini Flash-Lite.
        Enforces borderline timeout budget and safe fail-open fallback.
        """
        return self.assess(
            image_bytes=image_bytes,
            candidates=candidates,
            crop_context=crop_context,
            corpus_entries=None,
            allow_override=True,
            generate_advisory=False,
        )


def _generate_mock_specimen_advisory(
    crop: str,
    condition: str,
    unlisted_chemical_and_dose: bool = False,
) -> Dict[str, Any]:
    """Generates a valid specimen advisory payload matching SpecimenAdvisorySchema."""
    if unlisted_chemical_and_dose:
        chem_en = ["Apply paraquat (5ml/L) immediately.", "Spray chlorpyrifos 10 g/L."]
        chem_fil = ["Mag-spray ng paraquat 5ml/L.", "Gamitin ang chlorpyrifos 10 g/L sa halaman."]
    else:
        chem_en = ["Apply copper hydroxide following the product label or consult your municipal agriculturist for dosage."]
        chem_fil = ["Mag-spray ng copper hydroxide ayon sa label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat."]

    return {
        "foliar_severity_pct": 25.0,
        "disease_stage": "early",
        "prioritised_tier": "cultural",
        "en": {
            "clinical_description": f"Observed foliar lesions on {crop} consistent with {condition}.",
            "symptom_profile": {
                "spot_diameter": "2-4 mm",
                "chlorotic_halo": "Present",
                "concentric_rings": "Absent",
                "sporulation": "None",
                "leaf_texture": "Slightly brittle",
            },
            "lesion_distribution": "Concentrated along lower leaf margins",
            "remediation": {
                "cultural": ["Prune and destroy infected leaves.", "Improve air circulation."],
                "organic": ["Apply neem oil extract preventively."],
                "chemical": chem_en,
            },
        },
        "fil": {
            "clinical_description": f"May mga nakitang spots sa dahon ng {crop} na tugma sa {condition}.",
            "symptom_profile": {
                "spot_diameter": "2-4 mm",
                "chlorotic_halo": "Meron",
                "concentric_rings": "Wala",
                "sporulation": "Wala",
                "leaf_texture": "Medyo malutong",
            },
            "lesion_distribution": "Nasa ibabang gilid ng dahon",
            "remediation": {
                "cultural": ["Tanggalin at sunugin o ibaon ang mga infected na dahon.", "Bigyan ng sapat na spacing para gumanda ang airflow."],
                "organic": ["Mag-spray ng neem oil extract bilang pang-iwas."],
                "chemical": chem_fil,
            },
        },
    }


class MockVisionVerifier:
    """
    Offline mock vision verifier for deterministic testing of cascade pipelines (ADR-0019, ADR-0026).
    Supports simulated agreement, differential correction, dissent, valid specimen advisories,
    non-allowlisted chemicals with doses, schema-invalid outputs, timeouts, and rate limits.
    """

    def __init__(
        self,
        mode: str = "agreement",
        simulated_delay: float = 0.0,
        correction_crop: Optional[str] = None,
        correction_condition: Optional[str] = None,
        confidence: float = 0.95,
        differential_rationale: Optional[str] = None,
        raise_exceptions: bool = False,
        is_ood: bool = False,
        verified_crop: Optional[str] = None,
    ):
        self.mode = mode.lower()
        self.simulated_delay = float(simulated_delay)
        self.correction_crop = correction_crop
        self.correction_condition = correction_condition
        self.confidence = float(confidence)
        self.differential_rationale = differential_rationale
        self.raise_exceptions = raise_exceptions
        self.is_ood = is_ood
        self.verified_crop = verified_crop

        # Call tracking for assertions
        self.call_count: int = 0
        self.last_image_bytes: Optional[bytes] = None
        self.last_candidates: Optional[List[Dict[str, Any]]] = None
        self.last_crop_context: Optional[str] = None
        self.last_corpus_entries: Optional[List[Dict[str, Any]]] = None
        self.last_allow_override: Optional[bool] = None
        self.last_generate_advisory: Optional[bool] = None

    def __repr__(self) -> str:
        return f"MockVisionVerifier(mode='{self.mode}', simulated_delay={self.simulated_delay}s)"

    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """Simulates cloud vision verification, delegating to assess()."""
        return self.assess(
            image_bytes=image_bytes,
            candidates=candidates,
            crop_context=crop_context,
            corpus_entries=None,
            allow_override=True,
            generate_advisory=False,
        )

    def assess(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
        corpus_entries: Optional[List[Dict[str, Any]]] = None,
        allow_override: bool = True,
        generate_advisory: bool = True,
    ) -> CloudVerificationResult:
        """Unified assessment simulation adhering to ADR-0026 testing contracts."""
        self.call_count += 1
        self.last_image_bytes = image_bytes
        self.last_candidates = candidates
        self.last_crop_context = crop_context
        self.last_corpus_entries = corpus_entries
        self.last_allow_override = allow_override
        self.last_generate_advisory = generate_advisory

        if self.simulated_delay > 0:
            time.sleep(self.simulated_delay)

        top_cand = candidates[0] if candidates else {}
        top_crop = top_cand.get("crop", crop_context or "Tomato")
        top_cond = top_cand.get("condition", "Unknown")
        top_conf = float(top_cand.get("confidence", 0.0))

        if self.mode in ("ood", "out_of_distribution") or self.is_ood:
            rationale = (
                self.differential_rationale
                or "Mock cloud verifier identified image as out-of-distribution (non-leaf / unsupported object)."
            )
            return CloudVerificationResult(
                verified_crop="Out of Distribution",
                verified_condition="Unrecognized / Non-Leaf Image",
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=None,
                verifier_dissent=None,
                is_ood=True,
                raw_response={
                    "verified_crop": "Out of Distribution",
                    "verified_condition": "Unrecognized / Non-Leaf Image",
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                    "is_ood": True,
                    "specimen_advisory": None,
                },
            )

        if self.mode == "timeout":
            if self.raise_exceptions:
                raise TimeoutError("Simulated cloud vision verification timed out after 3.0s")
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=top_conf,
                differential_rationale="Fail-open fallback: Mock verifier simulated timeout.",
                verification_status="local_timeout_fallback",
                fallback_to_standard=True,
                specimen_advisory=None,
                verifier_dissent=None,
                raw_response={"error": "timeout", "mode": "timeout"},
            )

        elif self.mode in ("error", "rate_limit"):
            if self.raise_exceptions:
                msg = "HTTP 429 ResourceExhausted" if self.mode == "rate_limit" else "HTTP 500 InternalServerError"
                raise RuntimeError(f"Simulated cloud verifier failure: {msg}")
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=top_conf,
                differential_rationale=f"Fail-open fallback: Mock verifier simulated {self.mode}.",
                verification_status="local_timeout_fallback",
                fallback_to_standard=True,
                specimen_advisory=None,
                verifier_dissent=None,
                raw_response={"error": self.mode, "simulated": True},
            )

        elif self.mode in ("schema_invalid", "schema-invalid"):
            if self.raise_exceptions:
                raise ValueError("Simulated schema-invalid response from verifier")
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=top_conf,
                differential_rationale="Fail-open fallback: Mock verifier simulated schema-invalid response.",
                verification_status="local_timeout_fallback",
                fallback_to_standard=True,
                specimen_advisory=None,
                verifier_dissent=None,
                raw_response={"error": "schema_invalid", "simulated": True},
            )

        elif self.mode in (
            "agreement",
            "agree",
            "specimen",
            "valid_specimen",
            "valid specimen advisory",
            "non_allowlisted_chemical_and_dose",
            "unlisted_chemical",
        ):
            agreed_crop = self.verified_crop or top_crop
            rationale = (
                self.differential_rationale
                or f"Mock cloud verifier confirmed {agreed_crop} {top_cond} based on clear symptom alignment."
            )
            advisory = None
            if generate_advisory:
                unlisted = self.mode in ("non_allowlisted_chemical_and_dose", "unlisted_chemical")
                advisory = _generate_mock_specimen_advisory(agreed_crop, top_cond, unlisted_chemical_and_dose=unlisted)

            return CloudVerificationResult(
                verified_crop=agreed_crop,
                verified_condition=top_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=advisory,
                verifier_dissent=None,
                raw_response={
                    "verified_crop": agreed_crop,
                    "verified_condition": top_cond,
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                    "specimen_advisory": advisory,
                },
            )

        elif self.mode in ("correction", "disagreement", "disagree", "dissent"):
            if self.correction_crop:
                corr_crop = self.correction_crop
            elif self.verified_crop:
                corr_crop = self.verified_crop
            elif crop_context:
                corr_crop = crop_context
            else:
                corr_crop = top_crop

            if self.correction_condition:
                corr_cond = self.correction_condition
            elif len(candidates) > 1:
                corr_cond = candidates[1].get("condition", "Septoria Leaf Spot")
            else:
                corr_cond = "Septoria Leaf Spot" if top_cond != "Septoria Leaf Spot" else "Bacterial Spot"

            rationale = (
                self.differential_rationale
                or f"Mock cloud verifier corrected diagnosis to {corr_crop} {corr_cond} due to distinctive necrotic lesion margins."
            )

            # When allow_override is False: diagnosis remains confirmed Rank 1, record dissent
            if not allow_override:
                final_crop = top_crop
                final_cond = top_cond
                dissent: Optional[Dict[str, Any]] = {
                    "suggested_crop": corr_crop,
                    "suggested_condition": corr_cond,
                    "confidence": self.confidence,
                    "rationale": rationale,
                }
            else:
                final_crop = corr_crop
                final_cond = corr_cond
                dissent = None

            advisory = None
            if generate_advisory:
                advisory = _generate_mock_specimen_advisory(final_crop, final_cond)

            return CloudVerificationResult(
                verified_crop=final_crop,
                verified_condition=final_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=advisory,
                verifier_dissent=dissent,
                raw_response={
                    "verified_crop": corr_crop,
                    "verified_condition": corr_cond,
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                    "specimen_advisory": advisory,
                    "verifier_dissent": dissent,
                },
            )

        else:
            raise ValueError(f"Unknown MockVisionVerifier mode: '{self.mode}'")
