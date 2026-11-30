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
from typing import Any, Dict, List, Literal, Optional, Protocol, Sequence, Tuple, Type, TypeVar, Union, runtime_checkable
from pydantic import BaseModel, Field

SchemaT = TypeVar("SchemaT", bound=BaseModel)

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
# Canonical Specimen Integrity Rejection Reasons (ADR-0036)
# ============================================================================

RejectionReason = Literal[
    "composite_or_collage",
    "multi_species_frame",
    "digitally_edited_or_annotated",
    "indirect_or_synthetic_media",
    "insufficient_leaf_quality",
]

CANONICAL_REJECTION_REASONS: Tuple[str, ...] = (
    "composite_or_collage",
    "multi_species_frame",
    "digitally_edited_or_annotated",
    "indirect_or_synthetic_media",
    "insufficient_leaf_quality",
)


def normalize_rejection_reason(
    value: Optional[str],
    default: Optional[str] = None,
) -> Optional[str]:
    """
    Normalizes a specimen integrity rejection reason to one of the 5 canonical codes,
    returning `default` when absent, blank/null, or unrecognized.
    """
    if value is None:
        return default
    cleaned = str(value).strip().lower().replace("-", "_").replace(" ", "_")
    cleaned = re.sub(r"_+", "_", cleaned).strip("_")
    if not cleaned or cleaned in ("none", "null"):
        return default
    if cleaned in CANONICAL_REJECTION_REASONS:
        return cleaned
    return default


# ============================================================================
# Pydantic Schemas for Structured Output Enforcement (ADR-0026, ADR-0035, ADR-0036)
# ============================================================================

class SymptomProfileSchema(BaseModel):
    spot_diameter: str
    chlorotic_halo: str
    concentric_rings: str
    sporulation: str
    leaf_texture: str


class BilingualRemediationDirectiveSchema(BaseModel):
    en: str
    fil: str
    source_ref_ids: List[str] = Field(default_factory=list)


class PairedRemediationProtocolSchema(BaseModel):
    cultural: List[BilingualRemediationDirectiveSchema]
    organic: List[BilingualRemediationDirectiveSchema]
    chemical: List[BilingualRemediationDirectiveSchema]


class RemediationProtocolSchema(BaseModel):
    cultural: List[str]
    organic: List[str]
    chemical: List[str]


class LocalizedAdvisoryBlockSchema(BaseModel):
    clinical_description: str
    symptom_profile: SymptomProfileSchema
    lesion_distribution: str
    remediation: Optional[RemediationProtocolSchema] = None


class SpecimenAdvisorySchema(BaseModel):
    foliar_severity_pct: float = Field(ge=0.0, le=100.0)
    disease_stage: Literal["early", "mid", "late"]
    prioritised_tier: Literal["cultural", "organic", "chemical"]
    en: LocalizedAdvisoryBlockSchema
    fil: LocalizedAdvisoryBlockSchema
    remediation_directives: Optional[PairedRemediationProtocolSchema] = None


class SpecimenIntegritySchema(BaseModel):
    integrity_ok: bool
    rejection_reason: Optional[RejectionReason] = None
    is_ood: bool = False
    detected_crop: Optional[str] = None
    confidence: float
    rationale: str


class UnifiedAssessmentSchema(BaseModel):
    verified_crop: str
    verified_condition: str
    confidence: float
    differential_rationale: str
    is_ood: bool = False
    rejection_reason: Optional[RejectionReason] = None
    specimen_advisory: Optional[SpecimenAdvisorySchema] = None


@dataclass
class CloudVerificationResult:
    """
    Structured outcome of a cloud multimodal vision verification (ADR-0019, ADR-0026, ADR-0035, ADR-0036).

    Attributes:
        verified_crop: Canonical crop name (e.g. Tomato, Okra, Eggplant).
        verified_condition: Verified foliar condition or healthy foliage.
        confidence: Normalized confidence score between 0.0 and 1.0.
        differential_rationale: Morphological rationale detailing visual pathology evidence.
        verification_status: Status code (e.g. 'cloud_verified', 'integrity_rejected', 'local_timeout_fallback').
        raw_response: Raw dictionary response or diagnostics from the verifier.
        fallback_to_standard: Whether execution fell back to Standard Advisory.
        specimen_advisory: Leaf-specific bilingual specimen advisory payload if generated.
        verifier_dissent: Gemini dissent record when override is disallowed.
        is_ood: Whether the cloud verifier determined the image to be Out-of-Distribution.
        rejection_reason: Canonical specimen integrity rejection code when rejected.
        retrieved_citations: Grounding chunks retrieved from Gemini File Search if active.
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
    rejection_reason: Optional[str] = None
    retrieved_citations: Optional[List[Dict[str, Any]]] = None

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
            "rejection_reason": self.rejection_reason,
            "retrieved_citations": self.retrieved_citations,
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
    Protocol defining the injectable Cloud Vision Verifier contract (ADR-0019, ADR-0026, ADR-0036).
    """
    def check_integrity(
        self,
        image_bytes: bytes,
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Lightweight multimodal specimen integrity and species-agreement gate.
        """
        ...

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
    Google Gemini Flash-Lite multimodal vision verifier adapter (ADR-0019, ADR-0035).

    Features:
    - Sourced from GEMINI_API_KEY and optional GEMINI_FILE_SEARCH_STORE_ID environment variables.
    - Configured with timeout budgets: DEFAULT_BORDERLINE_TIMEOUT = 10.0s for borderline verification and DEFAULT_ADVISORY_TIMEOUT = 45.0s for advisory generation with live File Search RAG.
    - Multimodal differential prompt seeded with local candidate priors.
    - Structured JSON output parsing with optional markdown fence stripping when response.parsed is absent.
    - Fail-open fallback to local model prediction on timeouts, quota limits, or network errors.
    - Strict credential isolation (API keys are never logged or stored in diagnostic payloads).
    """

    DEFAULT_BORDERLINE_TIMEOUT: float = 10.0
    DEFAULT_ADVISORY_TIMEOUT: float = 45.0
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
        file_search_store_name: Optional[str] = None,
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
        if file_search_store_name is not None:
            self.file_search_store_name: Optional[str] = file_search_store_name.strip() or None
        else:
            self.file_search_store_name = (os.environ.get("GEMINI_FILE_SEARCH_STORE_ID") or "").strip() or None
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

    @staticmethod
    def _format_specimen_integrity_rules() -> str:
        """
        Shared specimen integrity rejection rules and Philippine urban-farm allow-list
        boundaries used by both _format_integrity_prompt() and _format_unified_prompt() (ADR-0036).
        """
        lines = [
            "Specimen Integrity Gate Rules (ADR-0036 — Evaluate BEFORE Leaf Pathology):",
            "Reject the image (set rejection_reason to the single best matching canonical code and is_ood = true) ONLY if any of these 5 integrity failures is clearly present:",
            "1. composite_or_collage: Stitched multi-image collages, split-screens, side-by-side grids, before/after panels, or picture-in-picture inlays — EVEN when all panels show the same crop species.",
            "2. multi_species_frame: Two or more distinct crop species positioned as foreground co-subjects in the same frame (e.g., an Okra leaf and a Tomato leaf held or placed together).",
            "3. digitally_edited_or_annotated: Drawn marker/pen strokes, digital circles, arrows, bounding boxes, stickers, emojis, text overlays drawn over or around the leaf, or artificial painted spots / synthetic color manipulation.",
            "4. indirect_or_synthetic_media: Phone/device screenshots showing UI chrome, status bars, navigation bars, gallery controls, or black letterboxing; photos taken of a monitor, laptop, or phone screen; printed paper photos; illustrations, drawings, 3D renders, or AI-generated foliage.",
            "5. insufficient_leaf_quality: Extreme motion blur or out-of-focus blur, unusable harsh glare or severe darkness/underexposure, or distant whole-plant / canopy shots lacking an inspectable foreground leaf.",
            "",
            "Philippine Urban-Farm Allow-List Boundaries (PERMITTED — do NOT reject for these):",
            "- Normal single-leaf photo cropping or tight framing around a single leaf is ALLOWED.",
            "- Non-overlapping corner phone camera watermarks or date/time stamps (e.g., Redmi, Realme, Tecno, Xiaomi corner brand/date stamps away from the leaf blade) are ALLOWED (never flag as digitally_edited_or_annotated).",
            "- Naturally compound Tomato leaves (multiple leaflets attached along one stem/rachis) and blurred out-of-focus same-species background foliage behind the primary foreground leaf are ALLOWED (never flag as multi_species_frame or composite_or_collage).",
            "- Natural Philippine urban-farm backgrounds (soil, garden beds, pots, plastic mulch, concrete, or hands holding a single leaf petiole) are ALLOWED.",
            "- Give ambiguous natural organic leaf deposits the benefit of the doubt: powdery mildew, dark sooty mold, dried mud/soil splatters, and chalky foliar spray residue are ALLOWED (never flag natural field deposits as digitally_edited_or_annotated).",
        ]
        return "\n".join(lines)

    def _format_integrity_prompt(self, crop_context: Optional[str] = None) -> str:
        """
        Formats a compact multimodal specimen integrity and species-agreement prompt
        for locally confident scans (no corpus dump or advisory schema).
        """
        lines = [
            "You are CropLens V2's multimodal Specimen Integrity & Species Verifier for Philippine urban vegetable crops (Okra, Tomato, Eggplant).",
            "",
            self._format_specimen_integrity_rules(),
            "",
            "Non-Leaf / Out-of-Distribution Check:",
            "- If the image fails any Specimen Integrity Gate rule above: set integrity_ok = false, rejection_reason = <canonical code>, is_ood = true, and detected_crop = 'Out of Distribution'.",
            "- Otherwise, if the image is a genuine unedited photo that does NOT depict recognizable vegetative leaf tissue of Tomato, Eggplant, or Okra (e.g., soil only, fruit only, hand, weed, or unsupported plant): set integrity_ok = true, rejection_reason = null, is_ood = true, and detected_crop = 'Out of Distribution'.",
            "- Otherwise (valid single-crop vegetative leaf): set integrity_ok = true, rejection_reason = null, and is_ood = false.",
            "",
            "Botanical Species Check (for valid leaf specimens):",
            "- Tomato (Solanum lycopersicum): Odd-pinnately compound leaf with multiple leaflets along a rachis, OR a leaflet with deeply serrate, jagged, or sharply toothed margins and an acute pointed tip.",
            "- Eggplant (Solanum melongena): Single large, simple (undivided), broad-ovate leaf blade with smooth or shallowly wavy/sinuate margins (no sharp serrate teeth) and thick midrib.",
            "- Okra (Abelmoschus esculentus): Palmately 5-7 cleft/lobed leaf blade with main veins radiating from the petiole junction.",
            "- Set detected_crop to 'Tomato', 'Eggplant', or 'Okra' matching the visible leaf blade (or 'Out of Distribution' when rejected/non-leaf).",
        ]
        if crop_context:
            lines.append(
                f"- Client selected target crop: {crop_context}. Report the ACTUALLY visible species in detected_crop even if it disagrees with {crop_context}."
            )
        lines.extend([
            "",
            "Output Requirement:",
            "Respond strictly with valid JSON adhering to SpecimenIntegritySchema with fields 'integrity_ok', 'rejection_reason', 'is_ood', 'detected_crop', 'confidence', and 'rationale'.",
        ])
        return "\n".join(lines)

    def _format_unified_prompt(
        self,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
        corpus_entries: Optional[List[Dict[str, Any]]] = None,
        allow_override: bool = True,
        generate_advisory: bool = True,
        retrieved_citations: Optional[List[Dict[str, Any]]] = None,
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
                (
                    "Curated Advisory Corpus Grounding Facts (Botanical, Clinical, and Chemical Allowlist):"
                    if self.file_search_store_name
                    else "Curated Advisory Corpus Grounding Facts (Use ONLY these botanical and remediation facts):"
                ),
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
                if generate_advisory and not self.file_search_store_name:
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
            self._format_specimen_integrity_rules(),
            "",
            "Integrity-First & Out-of-Distribution Gating (ADR-0027, ADR-0036):",
            "- Evaluate Specimen Integrity Gate rules FIRST. If any integrity failure applies, you MUST set is_ood = true, rejection_reason to the matching canonical code ('composite_or_collage', 'multi_species_frame', 'digitally_edited_or_annotated', 'indirect_or_synthetic_media', or 'insufficient_leaf_quality'), verified_crop = 'Out of Distribution', verified_condition = 'Specimen Integrity Rejected', and specimen_advisory = null — EVEN IF genuine Tomato, Eggplant, or Okra foliage appears inside the collage, annotated frame, or screenshot.",
            "- If specimen integrity passes (rejection_reason = null), set is_ood = true (with rejection_reason = null and specimen_advisory = null) whenever the image does not depict recognizable vegetative leaf tissue of Tomato, Eggplant, or Okra (e.g., non-leaf object, soil bed, pots, plastic mulch, fruit/stem alone, weed, hands, or unsupported crop). In such cases, set verified_crop = 'Out of Distribution' and verified_condition = 'Unrecognized / Non-Leaf Image'.",
            "- Set is_ood = false (and rejection_reason = null) ONLY when the specimen passes all Specimen Integrity Gate rules AND depicts genuine vegetative leaf tissue of Tomato, Eggplant, or Okra (including against natural farm backgrounds, soil, or pots).",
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
            ])
            if self.file_search_store_name:
                known_ref_ids: List[str] = []
                try:
                    from corpus import AdvisoryCorpus, normalize_crop_name

                    corpus = AdvisoryCorpus()
                    seen_ids: set[str] = set()
                    target_crops: set[str] = set()
                    if crop_context:
                        norm_crop = normalize_crop_name(crop_context)
                        if norm_crop:
                            target_crops.add(norm_crop.lower())
                    for c in candidates or []:
                        c_crop = normalize_crop_name(str(c.get("crop", "")))
                        if c_crop:
                            target_crops.add(c_crop.lower())
                    for _, raw_entry in corpus.iter_class_entries():
                        entry_crop = str(raw_entry.get("crop", "")).strip().lower()
                        if target_crops and entry_crop not in target_crops:
                            continue
                        for ref in raw_entry.get("references", []):
                            rid = str(ref.get("id", "")).strip() if isinstance(ref, dict) else ""
                            if rid and rid not in seen_ids:
                                seen_ids.add(rid)
                                known_ref_ids.append(rid)
                except Exception:
                    known_ref_ids = []

                ref_hint = ", ".join(known_ref_ids) if known_ref_ids else "(use ref_id from retrieved chunk custom_metadata)"
                lines.extend([
                    "- LIVE FILE SEARCH RAG FOR IPM REMEDIATION (ADR-0035):",
                    "  * Consult the Philippine Agricultural Document Store via file_search to ground Suggested IPM Actions.",
                    "  * Populate specimen_advisory.remediation_directives with paired bilingual objects { en, fil, source_ref_ids } under 'cultural', 'organic', and 'chemical' grounded strictly in the retrieved Philippine documents (keeping EN and FIL directives 1:1 aligned).",
                    f"  * Include valid ref_id strings from the retrieved file_search chunks in each directive's source_ref_ids array (ID format reference for this crop: {ref_hint}).",
                    "  * NEVER emit raw URLs (https://...) or inline bibliographic/bracket citations inside directive text, clinical_description, or symptom_profile; keep clinical_description and symptom_profile completely uncited.",
                ])
                if retrieved_citations:
                    lines.append("")
                    lines.append("Retrieved Philippine Agricultural Document Passages (Live File Search Results — cite ONLY these exact ref_ids in remediation_directives[].source_ref_ids):")
                    for idx, cite in enumerate(retrieved_citations, start=1):
                        r_id = str(cite.get("ref_id") or "").strip()
                        if not r_id:
                            continue
                        r_title = str(cite.get("title") or r_id).strip()
                        r_pub = str(cite.get("publisher") or "").strip()
                        r_year = cite.get("year")
                        r_page = cite.get("page_number")
                        r_excerpt = str(cite.get("excerpt") or "").strip()
                        meta_parts = [p for p in (r_pub, str(r_year) if r_year is not None else "", f"p. {r_page}" if r_page is not None else "") if p]
                        meta_str = f" ({', '.join(meta_parts)})" if meta_parts else ""
                        lines.append(f"  [{idx}] ref_id=\"{r_id}\" | {r_title}{meta_str}")
                        if r_excerpt:
                            lines.append(f"      Passage: {r_excerpt}")
            else:
                lines.extend([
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
            "Respond strictly with valid JSON adhering to UnifiedAssessmentSchema with fields 'verified_crop', 'verified_condition', 'confidence', 'differential_rationale', 'is_ood', 'rejection_reason', and 'specimen_advisory'.",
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

    @staticmethod
    def _strip_json_fences(raw_text: str) -> str:
        """Strips optional outer markdown ```json ... ``` code fences when response.parsed is absent."""
        stripped = raw_text.strip()
        if stripped.startswith("```"):
            match = re.match(r"^```(?:json)?\s*\r?\n(.*?)\r?\n```\s*$", stripped, flags=re.DOTALL | re.IGNORECASE)
            if match:
                return match.group(1).strip()
        return stripped

    @staticmethod
    def _is_mock_value(val: Any) -> bool:
        return val is not None and (
            hasattr(val, "_mock_return_value") or type(val).__name__.endswith("Mock")
        )

    @classmethod
    def _read_attr(cls, obj: Any, name: str) -> Any:
        val = obj.get(name) if isinstance(obj, dict) else getattr(obj, name, None)
        if cls._is_mock_value(val):
            return None
        return val

    @classmethod
    def _build_corpus_ref_index(
        cls,
        corpus: Optional[Any] = None,
    ) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, str], Dict[str, str], Dict[str, str]]:
        """Builds lookup maps from canonical corpus references keyed by ID, URL, and title."""
        corpus_refs: Dict[str, Dict[str, Any]] = {}
        try:
            if corpus is None:
                from corpus import AdvisoryCorpus

                corpus = AdvisoryCorpus()
            corpus_refs = corpus.get_all_references_by_id()
        except Exception:
            corpus_refs = {}

        url_to_ref_id: Dict[str, str] = {}
        title_to_ref_id: Dict[str, str] = {}
        id_lower_to_ref_id: Dict[str, str] = {}
        for cid, cref in corpus_refs.items():
            id_lower_to_ref_id[cid.strip().lower()] = cid
            c_url = str(cref.get("url", "")).strip().rstrip("/").lower()
            if c_url:
                url_to_ref_id[c_url] = cid
            c_title = str(cref.get("title", "")).strip().lower()
            if c_title:
                title_to_ref_id[c_title] = cid

        return corpus_refs, url_to_ref_id, title_to_ref_id, id_lower_to_ref_id

    @classmethod
    def _unpack_custom_metadata(cls, raw_meta: Any) -> Dict[str, Any]:
        """Unpacks GroundingChunkRetrievedContext.custom_metadata (dict or list) into a plain dict."""
        meta_dict: Dict[str, Any] = {}
        if isinstance(raw_meta, dict):
            for mk, mv in raw_meta.items():
                if not cls._is_mock_value(mv):
                    meta_dict[str(mk)] = mv
            return meta_dict

        if isinstance(raw_meta, (list, tuple)):
            for item in raw_meta:
                if item is None or cls._is_mock_value(item):
                    continue
                key = cls._read_attr(item, "key")
                if not key:
                    continue
                sv = cls._read_attr(item, "string_value")
                nv = cls._read_attr(item, "numeric_value")
                slv = cls._read_attr(item, "string_list_value")
                if sv is not None:
                    meta_dict[str(key)] = str(sv)
                elif nv is not None and not isinstance(nv, bool):
                    num = float(nv)
                    meta_dict[str(key)] = int(num) if num.is_integer() else num
                elif slv is not None:
                    vals = cls._read_attr(slv, "values")
                    meta_dict[str(key)] = list(vals) if isinstance(vals, (list, tuple)) else []
        return meta_dict

    @classmethod
    def _extract_grounding_citations(
        cls,
        response: Any,
        corpus: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """
        Extracts retrieved Philippine document chunks from Gemini response.candidates[0].grounding_metadata.grounding_chunks
        and resolves ref_id from custom_metadata['ref_id'] or canonical corpus URL/title lookup.
        """
        candidates = getattr(response, "candidates", None)
        if not isinstance(candidates, (list, tuple)) or not candidates:
            return []

        grounding_metadata = cls._read_attr(candidates[0], "grounding_metadata")
        if grounding_metadata is None:
            return []

        grounding_chunks = cls._read_attr(grounding_metadata, "grounding_chunks")
        if not isinstance(grounding_chunks, (list, tuple)) or not grounding_chunks:
            return []

        corpus_refs, url_to_ref_id, title_to_ref_id, id_lower_to_ref_id = cls._build_corpus_ref_index(corpus)

        citations: List[Dict[str, Any]] = []
        for chunk in grounding_chunks:
            ctx = cls._read_attr(chunk, "retrieved_context")
            if ctx is None:
                continue

            text_val = cls._read_attr(ctx, "text")
            page_val = cls._read_attr(ctx, "page_number")
            title_val = cls._read_attr(ctx, "title")
            uri_val = cls._read_attr(ctx, "uri")
            meta_dict = cls._unpack_custom_metadata(cls._read_attr(ctx, "custom_metadata"))

            ref_id_raw = meta_dict.get("ref_id")
            ref_id: Optional[str] = str(ref_id_raw).strip() if ref_id_raw else None

            meta_url = meta_dict.get("url")
            candidate_url = str(meta_url).strip() if meta_url else (str(uri_val).strip() if uri_val else None)

            if not ref_id and candidate_url:
                ref_id = url_to_ref_id.get(candidate_url.rstrip("/").lower())
            if not ref_id and title_val:
                title_key = str(title_val).strip().lower()
                ref_id = id_lower_to_ref_id.get(title_key) or title_to_ref_id.get(title_key)

            publisher_val = meta_dict.get("publisher")
            year_val = meta_dict.get("year")
            kind_val = meta_dict.get("kind")

            if ref_id and ref_id in corpus_refs:
                cref = corpus_refs[ref_id]
                if not candidate_url:
                    candidate_url = cref.get("url")
                if not title_val:
                    title_val = cref.get("title")
                if not publisher_val:
                    publisher_val = cref.get("publisher")
                if year_val is None:
                    year_val = cref.get("year")
                if not kind_val:
                    kind_val = cref.get("kind")

            norm_page = int(page_val) if isinstance(page_val, (int, float)) and not isinstance(page_val, bool) else None
            norm_year = int(year_val) if isinstance(year_val, (int, float)) and not isinstance(year_val, bool) else None

            excerpt_text = str(text_val).strip() if text_val else ""
            citations.append(
                {
                    "ref_id": ref_id,
                    "excerpt": excerpt_text,
                    "text": excerpt_text,
                    "page_number": norm_page,
                    "title": str(title_val).strip() if title_val else None,
                    "uri": str(uri_val).strip() if uri_val else None,
                    "url": str(candidate_url).strip() if candidate_url else None,
                    "publisher": str(publisher_val).strip() if publisher_val else None,
                    "year": norm_year,
                    "kind": str(kind_val).strip() if kind_val else None,
                    "custom_metadata": meta_dict,
                }
            )

        return citations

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

    def _invoke_with_failover(
        self,
        client: Any,
        candidate_models: Sequence[str],
        contents: Any,
        config: Any = None,
    ) -> Any:
        """Executes client.models.generate_content with retryable model failover."""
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
        return response

    @staticmethod
    def _truncate_excerpt(text: str, max_chars: int = 600) -> str:
        raw = (text or "").strip()
        if raw.startswith("---"):
            stripped_fm = re.sub(r"^---\s*\n.*?\n---\s*", "", raw, count=1, flags=re.DOTALL).strip()
            if stripped_fm:
                raw = stripped_fm
        cleaned = re.sub(r"\s+", " ", raw).strip()
        if len(cleaned) <= max_chars:
            return cleaned
        cutoff = cleaned.rfind(" ", 0, max_chars - 1)
        if cutoff < max_chars // 2:
            cutoff = max_chars - 1
        return cleaned[:cutoff].rstrip(" ,;:") + "..."

    def _retrieve_file_search_citations(
        self,
        client: Any,
        candidate_models: Sequence[str],
        crop: str,
        condition: str,
        allowlist: Sequence[str],
        remaining_timeout_s: float,
    ) -> List[Dict[str, Any]]:
        """
        Phase 1 retrieval against the Philippine Agricultural Document Store using Gemini's
        built-in file_search tool (without response_schema, since Gemini skips tool calls
        when response_mime_type='application/json' / response_schema is active).
        """
        if not self.file_search_store_name or not (GENAI_AVAILABLE and types is not None):
            return []
        if remaining_timeout_s <= 0:
            raise TimeoutError("Cloud verifier timed out before file_search retrieval")

        norm_crop: Optional[str] = None
        try:
            from corpus import CROP_ALIASES, normalize_crop_name

            candidate_crop = normalize_crop_name(crop)
            if candidate_crop and candidate_crop in set(CROP_ALIASES.values()):
                norm_crop = candidate_crop
        except Exception:
            norm_crop = None

        allowlist_str = ", ".join(allowlist) if allowlist else "none (no curative synthetic chemical)"
        target_label = f"{norm_crop or crop} {condition}".strip()
        query = (
            f"Search the Philippine Department of Agriculture (DA, ATI, BPI, BAFS, RFO), "
            f"DOST-PCAARRD, Philippine state university (UPLB, VSU, BSU, CLSU) guides, and FPA "
            f"Registered Pesticides list for {target_label}. "
            f"Summarize the official Philippine cultural/sanitation practices, organic/biological options, "
            f"and FPA-registered chemical guidance (allowlist: {allowlist_str})."
        )

        deadline = time.monotonic() + remaining_timeout_s
        attempts: List[Optional[str]] = [f'crops:"{norm_crop}"', None] if norm_crop else [None]
        raw_citations: List[Dict[str, Any]] = []

        for idx, meta_filter in enumerate(attempts):
            rem = deadline - time.monotonic()
            if rem <= 0:
                raise TimeoutError("Cloud verifier timed out during file_search retrieval")
            if idx > 0 and rem <= 10.0:
                break

            retrieval_budget = min(20.0, rem * 0.45) if idx == 0 else min(12.0, rem * 0.45)
            timeout_ms = max(1, int(retrieval_budget * 1000))
            fs_kwargs: Dict[str, Any] = {"file_search_store_names": [self.file_search_store_name]}
            if meta_filter:
                fs_kwargs["metadata_filter"] = meta_filter

            retrieval_cfg = types.GenerateContentConfig(
                tools=[types.Tool(file_search=types.FileSearch(**fs_kwargs))],
                temperature=0.1,
                http_options=types.HttpOptions(timeout=timeout_ms),
            )
            retrieval_resp = self._invoke_with_failover(
                client=client,
                candidate_models=candidate_models,
                contents=query,
                config=retrieval_cfg,
            )
            raw_citations = self._extract_grounding_citations(retrieval_resp)
            if raw_citations:
                break

        deduped: List[Dict[str, Any]] = []
        seen_keys: set[Tuple[str, Optional[int], str]] = set()
        for cite in raw_citations:
            ref_id = str(cite.get("ref_id") or "").strip()
            excerpt = self._truncate_excerpt(str(cite.get("excerpt") or ""), max_chars=600)
            if not ref_id or not excerpt:
                continue
            page_num = cite.get("page_number")
            dedup_key = (ref_id, page_num if isinstance(page_num, int) else None, excerpt[:120].lower())
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)
            updated_cite = dict(cite)
            updated_cite["excerpt"] = excerpt
            updated_cite["text"] = excerpt
            deduped.append(updated_cite)
            if len(deduped) >= 8:
                break

        return deduped

    @classmethod
    def _parse_structured_response(cls, response: Any, schema_cls: Type[SchemaT]) -> SchemaT:
        """
        Parses a Gemini response into the target Pydantic schema, supporting
        response.parsed, optional ```json markdown-fenced response.text, dict, and str.
        """
        parsed_attr = getattr(response, "parsed", None)
        if parsed_attr is not None and not cls._is_mock_value(parsed_attr):
            if isinstance(parsed_attr, schema_cls):
                return parsed_attr
            return schema_cls.model_validate(parsed_attr)

        raw_text = getattr(response, "text", None)
        if isinstance(raw_text, str):
            return schema_cls.model_validate_json(cls._strip_json_fences(raw_text))
        if isinstance(raw_text, dict):
            return schema_cls.model_validate(raw_text)
        if isinstance(response, dict):
            return schema_cls.model_validate(response)
        if isinstance(response, str):
            return schema_cls.model_validate_json(cls._strip_json_fences(response))
        raise ValueError(f"Empty or unsupported response received from Gemini API: {type(response)}")

    @staticmethod
    def _normalize_confidence(raw_conf: Any) -> float:
        """Normalizes confidence values (0..1 or 0..100 percentages) into [0.0, 1.0]."""
        conf = round(float(raw_conf), 4)
        if 1.0 < conf <= 100.0:
            conf = round(conf / 100.0, 4)
        return max(0.0, min(1.0, conf))

    def _handle_verifier_exception(
        self,
        exc: Exception,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """Re-raises when fail_open=False, otherwise returns a redacted fail-open fallback."""
        if not self.fail_open:
            raise exc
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

    def check_integrity(
        self,
        image_bytes: bytes,
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Lightweight multimodal specimen integrity and species-agreement gate for
        locally confident scans (ADR-0036). Uses temperature=0.1, borderline_timeout
        (10.0s), SpecimenIntegritySchema, and no corpus/advisory overhead.
        """
        client = self._get_client()
        if client is None:
            if self.fail_open:
                return self._create_fallback_result(
                    [],
                    "Gemini API key not configured or client unavailable",
                    crop_context=crop_context,
                )
            raise ValueError("GEMINI_API_KEY is not configured or google-genai is unavailable.")

        selected_timeout = self.borderline_timeout
        mime_type = self._detect_mime_type(image_bytes)

        try:
            candidate_models = [self.model_name] + [
                m for m in self.fallback_models if m != self.model_name
            ]
            prompt = self._format_integrity_prompt(crop_context=crop_context)

            if GENAI_AVAILABLE and types is not None:
                part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
                contents: Any = [part, prompt]
                config: Any = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=SpecimenIntegritySchema,
                    temperature=0.1,
                    http_options=types.HttpOptions(timeout=max(1, int(selected_timeout * 1000))),
                )
            else:
                contents = [image_bytes, prompt]
                config = None

            response = self._invoke_with_failover(
                client=client,
                candidate_models=candidate_models,
                contents=contents,
                config=config,
            )

            integrity = self._parse_structured_response(response, SpecimenIntegritySchema)
            conf = self._normalize_confidence(integrity.confidence)
            norm_reason = normalize_rejection_reason(
                integrity.rejection_reason,
                default="insufficient_leaf_quality" if not integrity.integrity_ok else None,
            )

            if not integrity.integrity_ok or norm_reason is not None:
                return CloudVerificationResult(
                    verified_crop="Out of Distribution",
                    verified_condition="Specimen Integrity Rejected",
                    confidence=conf,
                    differential_rationale=integrity.rationale,
                    verification_status="integrity_rejected",
                    fallback_to_standard=False,
                    specimen_advisory=None,
                    verifier_dissent=None,
                    is_ood=True,
                    rejection_reason=norm_reason or "insufficient_leaf_quality",
                    raw_response=integrity.model_dump(),
                )

            if bool(integrity.is_ood):
                return CloudVerificationResult(
                    verified_crop="Out of Distribution",
                    verified_condition="Unrecognized / Non-Leaf Image",
                    confidence=conf,
                    differential_rationale=integrity.rationale,
                    verification_status="cloud_verified",
                    fallback_to_standard=False,
                    specimen_advisory=None,
                    verifier_dissent=None,
                    is_ood=True,
                    rejection_reason=None,
                    raw_response=integrity.model_dump(),
                )

            detected_crop = (integrity.detected_crop or crop_context or "Unknown").strip()
            return CloudVerificationResult(
                verified_crop=detected_crop,
                verified_condition="Specimen Integrity Passed",
                confidence=conf,
                differential_rationale=integrity.rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=None,
                verifier_dissent=None,
                is_ood=False,
                rejection_reason=None,
                raw_response=integrity.model_dump(),
            )
        except Exception as exc:
            return self._handle_verifier_exception(exc, [], crop_context=crop_context)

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
        Uses 45.0s timeout budget (DEFAULT_ADVISORY_TIMEOUT) when generate_advisory=True or allow_override=False,
        and 10.0s (DEFAULT_BORDERLINE_TIMEOUT) when allow_override=True and generate_advisory=False.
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

        selected_timeout = (
            self.advisory_timeout
            if (generate_advisory or not allow_override)
            else self.borderline_timeout
        )
        mime_type = self._detect_mime_type(image_bytes)

        try:
            candidate_models = [self.model_name] + [
                m for m in self.fallback_models if m != self.model_name
            ]
            deadline = time.monotonic() + selected_timeout

            phase1_citations: List[Dict[str, Any]] = []
            ran_phase1 = False
            if generate_advisory and self.file_search_store_name and GENAI_AVAILABLE and types is not None:
                ran_phase1 = True
                top_cand = candidates[0] if candidates else {}
                query_crop = str(top_cand.get("crop") or crop_context or "").strip()
                query_cond = str(top_cand.get("condition") or "").strip()
                allowlist_terms: List[str] = []
                if corpus_entries:
                    first_entry = corpus_entries[0]
                    for item in first_entry.get("chemical_allowlist", []):
                        if isinstance(item, dict):
                            name = str(item.get("name_en") or item.get("id") or "").strip()
                            if name:
                                allowlist_terms.append(name)
                phase1_citations = self._retrieve_file_search_citations(
                    client=client,
                    candidate_models=candidate_models,
                    crop=query_crop,
                    condition=query_cond,
                    allowlist=allowlist_terms,
                    remaining_timeout_s=deadline - time.monotonic(),
                )

            prompt = self._format_unified_prompt(
                candidates=candidates,
                crop_context=crop_context,
                corpus_entries=corpus_entries,
                allow_override=allow_override,
                generate_advisory=generate_advisory,
                retrieved_citations=phase1_citations or None,
            )

            if GENAI_AVAILABLE and types is not None:
                rem = (deadline - time.monotonic()) if ran_phase1 else selected_timeout
                if rem <= 0:
                    raise TimeoutError("Cloud verifier timed out before structured advisory generation")
                part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
                contents = [part, prompt]
                config = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=UnifiedAssessmentSchema,
                    temperature=0.1,
                    http_options=types.HttpOptions(timeout=max(1, int(rem * 1000))),
                )
            else:
                contents = [image_bytes, prompt]
                config = None

            response = self._invoke_with_failover(
                client=client,
                candidate_models=candidate_models,
                contents=contents,
                config=config,
            )

            # Parse strictly via UnifiedAssessmentSchema (stripping optional ```json fences when parsed is absent)
            assessment = self._parse_structured_response(response, UnifiedAssessmentSchema)
            conf = self._normalize_confidence(assessment.confidence)
            norm_reason = normalize_rejection_reason(getattr(assessment, "rejection_reason", None))
            is_ood = bool(getattr(assessment, "is_ood", False))

            if norm_reason is not None:
                return CloudVerificationResult(
                    verified_crop="Out of Distribution",
                    verified_condition="Specimen Integrity Rejected",
                    confidence=conf,
                    differential_rationale=assessment.differential_rationale,
                    verification_status="integrity_rejected",
                    fallback_to_standard=False,
                    specimen_advisory=None,
                    verifier_dissent=None,
                    is_ood=True,
                    rejection_reason=norm_reason,
                    retrieved_citations=None,
                    raw_response=assessment.model_dump(),
                )

            if is_ood:
                return CloudVerificationResult(
                    verified_crop="Out of Distribution",
                    verified_condition="Unrecognized / Non-Leaf Image",
                    confidence=conf,
                    differential_rationale=assessment.differential_rationale,
                    verification_status="cloud_verified",
                    fallback_to_standard=False,
                    specimen_advisory=None,
                    verifier_dissent=None,
                    is_ood=True,
                    rejection_reason=None,
                    retrieved_citations=None,
                    raw_response=assessment.model_dump(),
                )

            specimen_adv_dict: Optional[Dict[str, Any]] = None
            if generate_advisory:
                if assessment.specimen_advisory is None:
                    raise ValueError("Missing specimen_advisory in Gemini structured response")
                specimen_adv_dict = assessment.specimen_advisory.model_dump()

            extracted_citations = phase1_citations or self._extract_grounding_citations(response)
            retrieved_citations: Optional[List[Dict[str, Any]]]
            if extracted_citations or (generate_advisory and self.file_search_store_name):
                retrieved_citations = extracted_citations
            else:
                retrieved_citations = None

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

            return CloudVerificationResult(
                verified_crop=final_crop,
                verified_condition=final_cond,
                confidence=conf,
                differential_rationale=assessment.differential_rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=specimen_adv_dict,
                verifier_dissent=dissent,
                is_ood=False,
                rejection_reason=None,
                retrieved_citations=retrieved_citations,
                raw_response=assessment.model_dump(),
            )

        except Exception as exc:
            return self._handle_verifier_exception(exc, candidates, crop_context=crop_context)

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


def _build_mock_retrieved_citations(
    crop: str,
    ref_ids: Optional[Sequence[str]] = None,
) -> List[Dict[str, Any]]:
    """Builds deterministic mock retrieved_citations payloads for offline File Search RAG tests."""
    target_ids = list(ref_ids) if ref_ids else ["da-bpi-tomato-2024"]
    citations: List[Dict[str, Any]] = []
    for rid in target_ids:
        if rid == "da-bpi-tomato-2024":
            citations.append(
                {
                    "ref_id": "da-bpi-tomato-2024",
                    "excerpt": "Prune infected lower leaves and improve spacing.",
                    "text": "Prune infected lower leaves and improve spacing.",
                    "page_number": 4,
                    "title": "Tomato Production Guide",
                    "publisher": "Department of Agriculture - Bureau of Plant Industry (DA-BPI)",
                    "year": 2024,
                    "url": "https://buplant.da.gov.ph/images/1641530347-Tomato%20Production%20Guide.pdf",
                    "kind": "government",
                }
            )
        else:
            citations.append(
                {
                    "ref_id": rid,
                    "excerpt": f"Official Philippine IPM guidance for {crop}.",
                    "text": f"Official Philippine IPM guidance for {crop}.",
                    "page_number": 1,
                    "title": f"Philippine {crop} IPM Reference",
                    "publisher": "Department of Agriculture (DA)",
                    "year": 2024,
                    "url": "https://buplant.da.gov.ph/",
                    "kind": "government",
                }
            )
    return citations


def _generate_mock_specimen_advisory(
    crop: str,
    condition: str,
    unlisted_chemical_and_dose: bool = False,
    include_paired_directives: bool = False,
    source_ref_ids: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Generates a valid specimen advisory payload matching SpecimenAdvisorySchema."""
    if unlisted_chemical_and_dose:
        chem_en = ["Apply paraquat (5ml/L) immediately.", "Spray chlorpyrifos 10 g/L."]
        chem_fil = ["Mag-spray ng paraquat 5ml/L.", "Gamitin ang chlorpyrifos 10 g/L sa halaman."]
    else:
        chem_en = ["Apply copper hydroxide following the product label or consult your municipal agriculturist for dosage."]
        chem_fil = ["Mag-spray ng copper hydroxide ayon sa label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat."]

    cult_en = ["Prune and destroy infected leaves.", "Improve air circulation."]
    cult_fil = ["Tanggalin at sunugin o ibaon ang mga infected na dahon.", "Bigyan ng sapat na spacing para gumanda ang airflow."]
    org_en = ["Apply neem oil extract preventively."]
    org_fil = ["Mag-spray ng neem oil extract bilang pang-iwas."]

    payload: Dict[str, Any] = {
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
                "cultural": cult_en,
                "organic": org_en,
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
                "cultural": cult_fil,
                "organic": org_fil,
                "chemical": chem_fil,
            },
        },
    }

    if include_paired_directives:
        refs = list(source_ref_ids) if source_ref_ids is not None else ["da-bpi-tomato-2024"]
        payload["remediation_directives"] = {
            "cultural": [
                {"en": en_txt, "fil": fil_txt, "source_ref_ids": list(refs)}
                for en_txt, fil_txt in zip(cult_en, cult_fil)
            ],
            "organic": [
                {"en": en_txt, "fil": fil_txt, "source_ref_ids": list(refs)}
                for en_txt, fil_txt in zip(org_en, org_fil)
            ],
            "chemical": [
                {"en": en_txt, "fil": fil_txt, "source_ref_ids": list(refs)}
                for en_txt, fil_txt in zip(chem_en, chem_fil)
            ],
        }

    return payload


class MockVisionVerifier:
    """
    Offline mock vision verifier for deterministic testing of cascade pipelines (ADR-0019, ADR-0026).
    Supports simulated agreement, differential correction, dissent, valid specimen advisories,
    non-allowlisted chemicals with doses, schema-invalid outputs, timeouts, rate limits,
    and optional paired RAG remediation_directives + retrieved_citations.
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
        include_paired_directives: bool = False,
        retrieved_citations: Optional[List[Dict[str, Any]]] = None,
        rejection_reason: Optional[str] = None,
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
        self.include_paired_directives = bool(include_paired_directives)
        self.retrieved_citations = list(retrieved_citations) if retrieved_citations is not None else None
        self.rejection_reason = normalize_rejection_reason(rejection_reason)

        # Call tracking for assertions
        self.call_count: int = 0
        self.integrity_call_count: int = 0
        self.last_image_bytes: Optional[bytes] = None
        self.last_candidates: Optional[List[Dict[str, Any]]] = None
        self.last_crop_context: Optional[str] = None
        self.last_corpus_entries: Optional[List[Dict[str, Any]]] = None
        self.last_allow_override: Optional[bool] = None
        self.last_generate_advisory: Optional[bool] = None

    def __repr__(self) -> str:
        return f"MockVisionVerifier(mode='{self.mode}', simulated_delay={self.simulated_delay}s)"

    def _resolve_non_diagnosis_mode(
        self,
        top_crop: str,
        top_cond: str,
        top_conf: float,
    ) -> Optional[CloudVerificationResult]:
        """Handles integrity_rejected, OOD, timeout, error, and schema_invalid modes uniformly."""
        if self.mode in ("integrity_rejected",) + CANONICAL_REJECTION_REASONS:
            reason = (
                self.rejection_reason
                or (self.mode if self.mode in CANONICAL_REJECTION_REASONS else "insufficient_leaf_quality")
            )
            rationale = (
                self.differential_rationale
                or f"Mock cloud verifier rejected specimen integrity ({reason})."
            )
            return CloudVerificationResult(
                verified_crop="Out of Distribution",
                verified_condition="Specimen Integrity Rejected",
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="integrity_rejected",
                fallback_to_standard=False,
                specimen_advisory=None,
                verifier_dissent=None,
                is_ood=True,
                rejection_reason=reason,
                raw_response={
                    "verified_crop": "Out of Distribution",
                    "verified_condition": "Specimen Integrity Rejected",
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                    "is_ood": True,
                    "rejection_reason": reason,
                    "specimen_advisory": None,
                },
            )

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
                rejection_reason=None,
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

        if self.mode in ("error", "rate_limit"):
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

        if self.mode in ("schema_invalid", "schema-invalid"):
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

        return None

    def check_integrity(
        self,
        image_bytes: bytes,
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """Simulates lightweight specimen integrity check without incrementing assess call_count."""
        self.integrity_call_count += 1
        self.last_image_bytes = image_bytes
        self.last_crop_context = crop_context

        if self.simulated_delay > 0:
            time.sleep(self.simulated_delay)

        fallback_crop = crop_context or "Tomato"
        non_diag = self._resolve_non_diagnosis_mode(fallback_crop, "Unknown", 0.0)
        if non_diag is not None:
            return non_diag

        if self.mode in (
            "agreement",
            "agree",
            "specimen",
            "valid_specimen",
            "valid specimen advisory",
            "non_allowlisted_chemical_and_dose",
            "unlisted_chemical",
            "file_search_rag",
            "grounded",
        ):
            detected_crop = self.verified_crop or fallback_crop
            rationale = (
                self.differential_rationale
                or f"Mock integrity gate passed for {detected_crop} specimen."
            )
            return CloudVerificationResult(
                verified_crop=detected_crop,
                verified_condition="Specimen Integrity Passed",
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=None,
                verifier_dissent=None,
                is_ood=False,
                rejection_reason=None,
                raw_response={
                    "integrity_ok": True,
                    "rejection_reason": None,
                    "is_ood": False,
                    "detected_crop": detected_crop,
                    "confidence": self.confidence,
                    "rationale": rationale,
                },
            )

        if self.mode in ("correction", "disagreement", "disagree", "dissent"):
            detected_crop = self.correction_crop or self.verified_crop or fallback_crop
            rationale = (
                self.differential_rationale
                or f"Mock integrity gate detected {detected_crop} foliage."
            )
            return CloudVerificationResult(
                verified_crop=detected_crop,
                verified_condition="Specimen Integrity Passed",
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=None,
                verifier_dissent=None,
                is_ood=False,
                rejection_reason=None,
                raw_response={
                    "integrity_ok": True,
                    "rejection_reason": None,
                    "is_ood": False,
                    "detected_crop": detected_crop,
                    "confidence": self.confidence,
                    "rationale": rationale,
                },
            )

        raise ValueError(f"Unknown MockVisionVerifier mode: '{self.mode}'")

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

        non_diag = self._resolve_non_diagnosis_mode(top_crop, top_cond, top_conf)
        if non_diag is not None:
            return non_diag

        if self.mode in (
            "agreement",
            "agree",
            "specimen",
            "valid_specimen",
            "valid specimen advisory",
            "non_allowlisted_chemical_and_dose",
            "unlisted_chemical",
            "file_search_rag",
            "grounded",
        ):
            agreed_crop = self.verified_crop or top_crop
            rationale = (
                self.differential_rationale
                or f"Mock cloud verifier confirmed {agreed_crop} {top_cond} based on clear symptom alignment."
            )
            use_paired = self.include_paired_directives or self.mode in ("file_search_rag", "grounded")
            mock_citations: Optional[List[Dict[str, Any]]] = None
            if generate_advisory and (use_paired or self.retrieved_citations is not None):
                mock_citations = (
                    list(self.retrieved_citations)
                    if self.retrieved_citations is not None
                    else _build_mock_retrieved_citations(agreed_crop)
                )
            source_ref_ids = [c["ref_id"] for c in (mock_citations or []) if c.get("ref_id")]

            advisory = None
            if generate_advisory:
                unlisted = self.mode in ("non_allowlisted_chemical_and_dose", "unlisted_chemical")
                advisory = _generate_mock_specimen_advisory(
                    agreed_crop,
                    top_cond,
                    unlisted_chemical_and_dose=unlisted,
                    include_paired_directives=use_paired,
                    source_ref_ids=source_ref_ids or None,
                )

            return CloudVerificationResult(
                verified_crop=agreed_crop,
                verified_condition=top_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=advisory,
                verifier_dissent=None,
                retrieved_citations=mock_citations,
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

            use_paired = self.include_paired_directives
            mock_citations: Optional[List[Dict[str, Any]]] = None
            if generate_advisory and (use_paired or self.retrieved_citations is not None):
                mock_citations = (
                    list(self.retrieved_citations)
                    if self.retrieved_citations is not None
                    else _build_mock_retrieved_citations(final_crop)
                )
            source_ref_ids = [c["ref_id"] for c in (mock_citations or []) if c.get("ref_id")]

            advisory = None
            if generate_advisory:
                advisory = _generate_mock_specimen_advisory(
                    final_crop,
                    final_cond,
                    include_paired_directives=use_paired,
                    source_ref_ids=source_ref_ids or None,
                )

            return CloudVerificationResult(
                verified_crop=final_crop,
                verified_condition=final_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                fallback_to_standard=False,
                specimen_advisory=advisory,
                verifier_dissent=dissent,
                retrieved_citations=mock_citations,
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
