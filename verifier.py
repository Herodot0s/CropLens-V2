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
from typing import Any, Dict, List, Optional, Protocol, Union, runtime_checkable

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


@dataclass
class CloudVerificationResult:
    """
    Structured outcome of a cloud multimodal vision verification (ADR-0019).

    Attributes:
        verified_crop: Canonical crop name (e.g. Tomato, Okra, Eggplant).
        verified_condition: Verified foliar condition or healthy foliage.
        confidence: Normalized confidence score between 0.0 and 1.0.
        differential_rationale: Morphological rationale detailing visual pathology evidence.
        verification_status: Status code (e.g. 'cloud_verified', 'local_timeout_fallback').
        raw_response: Raw dictionary response or diagnostics from the verifier.
    """
    verified_crop: str
    verified_condition: str
    confidence: float
    differential_rationale: Optional[str] = None
    verification_status: str = "cloud_verified"
    raw_response: Optional[Dict[str, Any]] = None

    def to_dict(self) -> Dict[str, Any]:
        """Serializes verification result to a standard dictionary."""
        return {
            "verified_crop": self.verified_crop,
            "verified_condition": self.verified_condition,
            "confidence": self.confidence,
            "differential_rationale": self.differential_rationale,
            "verification_status": self.verification_status,
            "raw_response": self.raw_response,
        }

    def __getitem__(self, item: str) -> Any:
        return getattr(self, item)

    def get(self, item: str, default: Any = None) -> Any:
        return getattr(self, item, default)


@runtime_checkable
class CloudVisionVerifier(Protocol):
    """
    Protocol defining the injectable Cloud Vision Verifier contract (ADR-0019).
    """
    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Verify foliar pathology candidate hypotheses against multimodal image evidence.

        Args:
            image_bytes: Encoded leaf image bytes (JPEG / PNG / WebP).
            candidates: Ranked list of candidate hypotheses with crop, condition, and confidence.
            crop_context: Optional client-selected crop constraint (Okra, Tomato, Eggplant).

        Returns:
            CloudVerificationResult containing verified diagnosis and differential rationale.
        """
        ...


class GeminiVisionVerifier:
    """
    Google Gemini Flash-Lite multimodal vision verifier adapter (ADR-0019).

    Features:
    - Sourced from GEMINI_API_KEY environment variable.
    - Configured with strict 3.0-second timeout.
    - Multimodal differential prompt seeded with local candidate priors.
    - Structured JSON output parsing with markdown fence stripping & repair.
    - Fail-open fallback to local model prediction on timeouts, quota limits, or network errors.
    - Strict credential isolation (API keys are never logged or stored in diagnostic payloads).
    """

    DEFAULT_TIMEOUT: float = 3.0
    DEFAULT_MODEL: str = "gemini-2.0-flash-lite"

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None,
        timeout: float = DEFAULT_TIMEOUT,
        fail_open: bool = True,
        client: Optional[Any] = None,
    ):
        self.timeout = float(timeout)
        self.fail_open = fail_open
        self.model_name = (
            model_name
            or os.environ.get("GEMINI_MODEL")
            or self.DEFAULT_MODEL
        )
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")

        if client is not None:
            self.client = client
        elif self.api_key and GENAI_AVAILABLE:
            self.client = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(timeout=int(self.timeout * 1000)),
            )
        else:
            self.client = None

    def __repr__(self) -> str:
        key_status = "configured" if (self.api_key or os.environ.get("GEMINI_API_KEY")) else "missing"
        return (
            f"GeminiVisionVerifier(model='{self.model_name}', "
            f"timeout={self.timeout}s, api_key={key_status}, fail_open={self.fail_open})"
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

    def _format_candidates_prompt(
        self,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> str:
        """
        Formats a prior-conditioned differential pathology verification prompt.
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
            lines.extend([
                "",
                f"Client Crop Context constraint: {crop_context} (Restrict verification strictly to this crop taxonomy).",
            ])

        lines.extend([
            "",
            "Diagnostic Instructions:",
            "1. Inspect the vegetative foliar tissue in the provided leaf image.",
            "2. Examine diagnostic lesion morphological markers (e.g. chlorotic halos, necrotic margins, circular/angular geometry, stippling, concentric rings, fungal fruiting bodies, pest feeding shot-holes).",
            "3. If Rank 1 candidate is correct, verify and confirm it.",
            "4. If Rank 1 is ambiguous or incorrect and another candidate or condition matches better, perform differential correction.",
            "5. If the leaf is completely healthy with no pathological lesion, identify as 'Fresh <Crop> Leaf'.",
            "",
            "Output Requirement:",
            "Respond strictly with a single valid JSON object adhering to this schema (no extra markdown or text outside JSON):",
            "{",
            '  "verified_crop": "<Crop name, e.g. Tomato, Okra, Eggplant>",',
            '  "verified_condition": "<Canonical condition name>",',
            '  "confidence": <float between 0.0 and 1.0>,',
            '  "differential_rationale": "<Concise morphological rationale detailing visual evidence>"',
            "}",
        ])
        return "\n".join(lines)

    @classmethod
    def _parse_json_response(cls, text: str) -> Dict[str, Any]:
        """
        Robustly extracts and parses JSON payload from model response text.
        Handles markdown code fences, surrounding commentary, and minor syntax anomalies.
        """
        cleaned = text.strip()

        # 1. Strip markdown code fences if present
        if cleaned.startswith("```"):
            lines = cleaned.splitlines()
            if lines and lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            cleaned = "\n".join(lines).strip()

        # 2. Attempt standard json.loads
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass

        # 3. Search for outermost JSON object {...}
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            candidate_json = match.group(0)
            try:
                return json.loads(candidate_json)
            except json.JSONDecodeError:
                pass

        # 4. Fallback to json_repair if available
        if JSON_REPAIR_AVAILABLE and json_repair:
            try:
                repaired = json_repair.loads(cleaned)
                if isinstance(repaired, dict):
                    return repaired
            except Exception:
                pass

        raise ValueError(f"Failed to parse valid JSON from Gemini response: {cleaned[:120]}")

    def _extract_verification_result(
        self,
        parsed: Dict[str, Any],
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """Extracts and normalizes fields from parsed JSON into CloudVerificationResult."""
        top_cand = candidates[0] if candidates else {}
        top_crop = top_cand.get("crop") or crop_context or "Unknown"
        top_cond = top_cand.get("condition") or "Unknown"

        crop = str(parsed.get("verified_crop") or parsed.get("crop") or top_crop)
        condition = str(parsed.get("verified_condition") or parsed.get("condition") or top_cond)

        conf_raw = parsed.get("confidence", parsed.get("score", 0.90))
        try:
            conf = float(conf_raw)
            if conf > 1.0 and conf <= 100.0:
                conf = conf / 100.0
            conf = max(0.0, min(1.0, conf))
        except (ValueError, TypeError):
            conf = 0.85

        rationale = (
            parsed.get("differential_rationale")
            or parsed.get("rationale")
            or parsed.get("explanation")
            or f"Cloud verified {crop} {condition}."
        )

        return CloudVerificationResult(
            verified_crop=crop,
            verified_condition=condition,
            confidence=round(conf, 4),
            differential_rationale=str(rationale),
            verification_status="cloud_verified",
            raw_response=parsed,
        )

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

        return CloudVerificationResult(
            verified_crop=top_crop,
            verified_condition=top_cond,
            confidence=round(top_conf, 4),
            differential_rationale=f"Fail-open fallback: {reason}",
            verification_status="local_timeout_fallback",
            raw_response={
                "error": str(raw_error) if raw_error else reason,
                "status": "local_timeout_fallback",
            },
        )

    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """
        Verifies foliar pathology candidates against the image using Gemini Flash-Lite.
        Enforces 3.0s timeout and safe fail-open fallback.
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

        prompt = self._format_candidates_prompt(candidates, crop_context)
        mime_type = self._detect_mime_type(image_bytes)

        try:
            # Build multimodal payload
            if GENAI_AVAILABLE and types is not None:
                part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
                contents = [part, prompt]
                config = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                    http_options=types.HttpOptions(timeout=int(self.timeout * 1000)),
                )
            else:
                contents = [image_bytes, prompt]
                config = None

            # Execute API call via SDK client or injected mock
            if hasattr(client, "models") and hasattr(client.models, "generate_content"):
                kwargs: Dict[str, Any] = {"model": self.model_name, "contents": contents}
                if config is not None:
                    kwargs["config"] = config
                response = client.models.generate_content(**kwargs)
            elif callable(client):
                response = client(model=self.model_name, contents=contents)
            else:
                raise RuntimeError(f"Unsupported client interface: {type(client)}")

            # Extract response text
            raw_text = getattr(response, "text", None)
            if raw_text is None and isinstance(response, dict):
                raw_text = json.dumps(response)
            elif raw_text is None and isinstance(response, str):
                raw_text = response

            if not raw_text:
                raise ValueError("Empty response text received from Gemini API")

            parsed = self._parse_json_response(raw_text)
            return self._extract_verification_result(parsed, candidates, crop_context)

        except Exception as exc:
            if not self.fail_open:
                raise

            error_msg = str(exc)
            # Ensure API key is never exposed in error message or logs
            key = self.api_key or os.environ.get("GEMINI_API_KEY")
            if key and key in error_msg:
                error_msg = error_msg.replace(key, "[REDACTED]")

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


class MockVisionVerifier:
    """
    Offline mock vision verifier for deterministic testing of cascade pipelines (ADR-0019).
    Supports simulated agreement, differential correction (disagreement), simulated delays,
    timeouts, and rate-limiting / server errors.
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
    ):
        self.mode = mode.lower()
        self.simulated_delay = float(simulated_delay)
        self.correction_crop = correction_crop
        self.correction_condition = correction_condition
        self.confidence = float(confidence)
        self.differential_rationale = differential_rationale
        self.raise_exceptions = raise_exceptions

        # Call tracking for assertions
        self.call_count: int = 0
        self.last_image_bytes: Optional[bytes] = None
        self.last_candidates: Optional[List[Dict[str, Any]]] = None
        self.last_crop_context: Optional[str] = None

    def __repr__(self) -> str:
        return f"MockVisionVerifier(mode='{self.mode}', simulated_delay={self.simulated_delay}s)"

    def verify(
        self,
        image_bytes: bytes,
        candidates: List[Dict[str, Any]],
        crop_context: Optional[str] = None,
    ) -> CloudVerificationResult:
        """Simulates cloud vision verification according to configured test mode."""
        self.call_count += 1
        self.last_image_bytes = image_bytes
        self.last_candidates = candidates
        self.last_crop_context = crop_context

        if self.simulated_delay > 0:
            time.sleep(self.simulated_delay)

        top_cand = candidates[0] if candidates else {}
        top_crop = top_cand.get("crop", crop_context or "Tomato")
        top_cond = top_cand.get("condition", "Unknown")

        if self.mode in ("agreement", "agree"):
            rationale = (
                self.differential_rationale
                or f"Mock cloud verifier confirmed {top_crop} {top_cond} based on clear symptom alignment."
            )
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                raw_response={
                    "verified_crop": top_crop,
                    "verified_condition": top_cond,
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                },
            )

        elif self.mode in ("correction", "disagreement", "disagree"):
            # Provide differential correction
            if self.correction_crop:
                corr_crop = self.correction_crop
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
            return CloudVerificationResult(
                verified_crop=corr_crop,
                verified_condition=corr_cond,
                confidence=self.confidence,
                differential_rationale=rationale,
                verification_status="cloud_verified",
                raw_response={
                    "verified_crop": corr_crop,
                    "verified_condition": corr_cond,
                    "confidence": self.confidence,
                    "differential_rationale": rationale,
                },
            )

        elif self.mode == "timeout":
            if self.raise_exceptions:
                raise TimeoutError("Simulated cloud vision verification timed out after 3.0s")
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=float(top_cand.get("confidence", 0.0)),
                differential_rationale="Fail-open fallback: Mock verifier simulated timeout.",
                verification_status="local_timeout_fallback",
                raw_response={"error": "timeout", "mode": "timeout"},
            )

        elif self.mode in ("error", "rate_limit"):
            if self.raise_exceptions:
                msg = "HTTP 429 ResourceExhausted" if self.mode == "rate_limit" else "HTTP 500 InternalServerError"
                raise RuntimeError(f"Simulated cloud verifier failure: {msg}")
            return CloudVerificationResult(
                verified_crop=top_crop,
                verified_condition=top_cond,
                confidence=float(top_cand.get("confidence", 0.0)),
                differential_rationale=f"Fail-open fallback: Mock verifier simulated {self.mode}.",
                verification_status="local_timeout_fallback",
                raw_response={"error": self.mode, "simulated": True},
            )

        else:
            raise ValueError(f"Unknown MockVisionVerifier mode: '{self.mode}'")
