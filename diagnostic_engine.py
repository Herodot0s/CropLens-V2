"""
diagnostic_engine.py - Foliar Diagnostic Runtime with 3-View TTA, OOD Guardrail & Localized IPM Advisory
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0010, ADR-0011, ADR-0013, ADR-0014, ADR-0019
"""

import io
import json
from pathlib import Path
from typing import Dict, Any, Union, List, Tuple, Optional
from PIL import Image
import torch
import torch.nn.functional as F
import torchvision.transforms.functional as TF

from verifier import CloudVisionVerifier
from corpus import AdvisoryCorpus


class FoliarDiagnosticEngine:
    """
    Core field diagnostic engine (ADR-0013, ADR-0010, ADR-0011, ADR-0019).
    Consumes compiled TorchScript artifact, runs 3-view TTA, enforces OOD guardrail,
    evaluates confidence cascade against cloud vision verifier,
    and returns localized Philippine IPM remediation advisories.
    """
    def __init__(
        self,
        artifact_path: str = "croplens_dinov3_vitb16_512.pt",
        advisories_path: str = "advisories.json",
        ood_threshold: float = 0.50,
        logit_scale: float = 48.0,
        device: str = "cpu",
        verifier: Optional[CloudVisionVerifier] = None,
        cascade_threshold: float = 0.75,
    ):
        self.artifact_path = Path(artifact_path)
        self.advisories_path = Path(advisories_path)
        self.ood_threshold = ood_threshold
        self.logit_scale = logit_scale
        self.device = torch.device(device)
        self.verifier = verifier
        self.cascade_threshold = cascade_threshold

        if not self.artifact_path.exists():
            raise FileNotFoundError(f"Model artifact not found: {self.artifact_path}")
        if not self.advisories_path.exists():
            raise FileNotFoundError(f"Advisories file not found: {self.advisories_path}")

        self.model = torch.jit.load(str(self.artifact_path), map_location=self.device)
        self.model.eval()

        with open(self.advisories_path, "r", encoding="utf-8") as f:
            self.advisory_data = json.load(f)

        self.classes_advisories = self.advisory_data["classes"]
        self.ood_advisory = self.advisory_data["ood_recapture"]
        self.corpus = AdvisoryCorpus(self.advisories_path)

        self.class_crop_map: Dict[int, str] = {
            int(k): v.get("crop", "").strip()
            for k, v in self.classes_advisories.items()
        }
        self.known_crops: List[str] = sorted(list({
            v.get("crop", "").strip()
            for v in self.classes_advisories.values()
            if v.get("crop")
        }))

        self.mean = [0.485, 0.456, 0.406]
        self.std = [0.229, 0.224, 0.225]

    @staticmethod
    def normalize_crop_name(crop: Optional[str]) -> Optional[str]:
        """
        Normalizes crop string to canonical crop name ('Tomato', 'Eggplant', 'Okra'),
        or returns None if crop is None, empty, or 'auto'.
        """
        if not crop or not isinstance(crop, str):
            return None
        cleaned = crop.strip().lower()
        if cleaned in ("", "auto", "none", "awtomatiko"):
            return None
        aliases = {
            "tomato": "Tomato",
            "kamatis": "Tomato",
            "eggplant": "Eggplant",
            "talong": "Eggplant",
            "okra": "Okra",
        }
        return aliases.get(cleaned, cleaned.capitalize())

    def get_crop_classes(self, crop_name: str) -> List[int]:
        """Returns list of class indices belonging to the specified crop."""
        crop_clean = crop_name.strip().lower()
        return [
            cid for cid, c in self.class_crop_map.items()
            if c.lower() == crop_clean
        ]

    def aggregate_crop_probabilities(self, probabilities: torch.Tensor) -> Dict[str, float]:
        """
        Computes aggregate probability mass for each known crop taxonomy.
        """
        scores: Dict[str, float] = {crop: 0.0 for crop in self.known_crops}
        for cid in range(probabilities.shape[-1]):
            c = self.class_crop_map.get(cid)
            if c in scores:
                scores[c] += float(probabilities[cid].item())
        return scores

    def _prepare_views(self, img: Image.Image) -> List[torch.Tensor]:
        """
        Generates 3 Diagnostic Views (ADR-0013):
        1. View 1: Canonical 512x512 resize.
        2. View 2: Horizontal reflection.
        3. View 3: Mild scale-zoom (central 90% crop resized to 512x512).
        """
        img = img.convert("RGB")
        w, h = img.size

        # View 1: Standard canonical resize
        v1 = img.resize((512, 512), Image.Resampling.BILINEAR)

        # View 2: Horizontal flip
        v2 = v1.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

        # View 3: Mild central zoom (crop central 90% of image)
        crop_w = int(w * 0.90)
        crop_h = int(h * 0.90)
        left = (w - crop_w) // 2
        top = (h - crop_h) // 2
        v3 = img.crop((left, top, left + crop_w, top + crop_h)).resize((512, 512), Image.Resampling.BILINEAR)

        tensors = []
        for v in (v1, v2, v3):
            t = TF.to_tensor(v)
            t = TF.normalize(t, mean=self.mean, std=self.std)
            tensors.append(t)

        return tensors

    def _find_advisory(self, crop: str, condition: str) -> Dict[str, Any]:
        """
        Locates localized IPM advisory for a given crop and foliar condition.
        Performs exact and relaxed matching against known class metadata.
        """
        crop_clean = crop.strip().lower()
        cond_clean = condition.strip().lower()

        # 1. Exact match on crop and condition
        for adv in self.classes_advisories.values():
            if adv.get("crop", "").strip().lower() == crop_clean and adv.get("condition", "").strip().lower() == cond_clean:
                return adv

        # 2. Relaxed matching within the same crop
        for adv in self.classes_advisories.values():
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
        for adv in self.classes_advisories.values():
            if adv.get("condition", "").strip().lower() == cond_clean:
                return adv

        # 4. Fallback advisory
        return {
            "crop": crop,
            "condition": condition,
            "vernacular_name": f"{crop} - {condition}",
            "remediation": {
                "cultural": "Inspect foliage regularly, sanitize tools, and prune diseased leaves.",
                "organic": "Apply botanical extract (e.g. neem oil) or bio-fungicide preventively.",
                "chemical": "Consult DA guidelines for registered selective treatments labeled for this crop condition.",
            },
        }

    def diagnose(
        self,
        image_input: Union[Image.Image, str, Path, bytes],
        crop_context: Optional[str] = None,
        verifier: Optional[CloudVisionVerifier] = None,
        cascade_threshold: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Executes end-to-end diagnostic workflow on an input image.
        Implements Confidence-Gated Cascade Cloud Vision Verification (ADR-0019).
        Returns non-breaking extended dictionary payload.
        """
        if isinstance(image_input, bytes):
            img_bytes = image_input
            img = Image.open(io.BytesIO(image_input))
        elif isinstance(image_input, (str, Path)):
            path = Path(image_input)
            img_bytes = path.read_bytes()
            img = Image.open(path)
        elif isinstance(image_input, Image.Image):
            img = image_input
            buf = io.BytesIO()
            if img.mode in ("RGBA", "P"):
                img.convert("RGB").save(buf, format="JPEG", quality=90)
            else:
                img.save(buf, format="JPEG", quality=90)
            img_bytes = buf.getvalue()
        else:
            raise ValueError(f"Unsupported image input type: {type(image_input)}")

        # 1. Generate 3-view TTA tensors
        views = self._prepare_views(img)
        batch = torch.stack(views).to(self.device)  # shape (3, 3, 512, 512)

        # 2. Model inference
        with torch.no_grad():
            out = self.model(batch)
            if isinstance(out, (tuple, list)):
                logits, cosines = out[0], out[1]
            else:
                cosines = out
                logits = cosines * 16.0

        # 3. Average in cosine embedding space (ADR-0013)
        avg_cosine = cosines.mean(dim=0)  # shape (24,)
        peak_cosine = float(avg_cosine.max().item())

        # 4. Out-of-Distribution Guardrail (ADR-0010)
        if peak_cosine < self.ood_threshold:
            return {
                "crop": self.ood_advisory["crop"],
                "condition": self.ood_advisory["condition"],
                "vernacular_name": self.ood_advisory["vernacular_name"],
                "confidence": round(max(0.0, peak_cosine), 4),
                "is_ood": True,
                "remediation": self.ood_advisory["remediation"],
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": [],
                "advisory_source": "none",
                "standard_advisory": None,
            }

        # 5. In-Distribution classification with calibrated logits & hierarchical crop gating
        scaled_logits = avg_cosine * self.logit_scale
        target_crop = self.normalize_crop_name(crop_context)

        if target_crop is not None:
            # Explicit crop context provided (!= 'auto'):
            # Apply hard logit mask (-1e9) to all classes belonging to other crops
            masked_logits = scaled_logits.clone()
            for cid in range(scaled_logits.shape[-1]):
                c = self.class_crop_map.get(cid, "")
                if c.lower() != target_crop.lower():
                    masked_logits[cid] = -1e9
            probabilities = F.softmax(masked_logits, dim=-1)
            pred_class_id = int(probabilities.argmax().item())
            confidence = float(probabilities[pred_class_id].item())
            effective_crop = target_crop
        else:
            # Automatic mode (None or 'auto'):
            # Compute unmasked probabilities and predict crop identity from aggregate crop scores
            probabilities = F.softmax(scaled_logits, dim=-1)
            crop_scores = self.aggregate_crop_probabilities(probabilities)
            predicted_crop = max(crop_scores, key=crop_scores.get) if crop_scores else "Unknown"
            pred_class_id = int(probabilities.argmax().item())
            confidence = float(probabilities[pred_class_id].item())
            effective_crop = predicted_crop

        advisory = self.classes_advisories.get(str(pred_class_id), {})
        local_crop = advisory.get("crop", effective_crop)
        local_condition = advisory.get("condition", "Unknown")
        local_vernacular = advisory.get("vernacular_name", "")
        local_remediation = advisory.get("remediation", {})

        # Collect top-3 differential diagnosis candidates within effective_crop (ADR-0021)
        crop_indices = [
            cid for cid in range(probabilities.shape[-1])
            if self.class_crop_map.get(cid, "").lower() == effective_crop.lower()
        ]
        crop_indices.sort(key=lambda cid: float(probabilities[cid].item()), reverse=True)
        top_k = min(3, len(crop_indices))
        top_diagnoses = []
        for idx in crop_indices[:top_k]:
            cid = str(idx)
            adv = self.classes_advisories.get(cid, {})
            top_diagnoses.append({
                "crop": adv.get("crop", effective_crop),
                "condition": adv.get("condition", "Unknown"),
                "vernacular_name": adv.get("vernacular_name", ""),
                "confidence": round(float(probabilities[idx].item()), 4),
                "remediation": adv.get("remediation", {}),
            })

        effective_verifier = verifier if verifier is not None else self.verifier
        effective_threshold = self.cascade_threshold if cascade_threshold is None else float(cascade_threshold)

        # 6. Confidence-Gated Cascade Decision (ADR-0019)
        # If confidence >= cascade_threshold or verifier is None, resolve locally
        if confidence >= effective_threshold or effective_verifier is None:
            return {
                "crop": local_crop,
                "condition": local_condition,
                "vernacular_name": local_vernacular,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "remediation": local_remediation,
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": top_diagnoses,
                "advisory_source": "standard",
                "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
            }

        # 7. Escalation: confidence < cascade_threshold and verifier is provided
        # Gate candidate priors passed to verifier to effective_crop taxonomy
        candidates = [
            {
                "crop": d["crop"],
                "condition": d["condition"],
                "confidence": d["confidence"],
            }
            for d in top_diagnoses
        ]

        try:
            res = effective_verifier.verify(img_bytes, candidates, crop_context=effective_crop)
            verification_status = getattr(res, "verification_status", "cloud_verified")

            if verification_status == "cloud_verified":
                verified_crop = getattr(res, "verified_crop", local_crop)
                verified_condition = getattr(res, "verified_condition", local_condition)
                verified_confidence = float(getattr(res, "confidence", confidence))
                rationale = getattr(res, "differential_rationale", None)

                # Guarantee 0% false predictions of other crops when crop context is pinned
                if target_crop is not None and verified_crop.lower() != target_crop.lower():
                    verified_crop = target_crop

                matched_adv = self._find_advisory(verified_crop, verified_condition)

                verified_candidate = {
                    "crop": verified_crop,
                    "condition": verified_condition,
                    "vernacular_name": matched_adv.get("vernacular_name", local_vernacular),
                    "confidence": round(verified_confidence, 4),
                    "remediation": matched_adv.get("remediation", local_remediation),
                }
                updated_top = [verified_candidate] + [
                    c for c in top_diagnoses
                    if not (c["crop"].lower() == verified_crop.lower() and c["condition"].lower() == verified_condition.lower())
                ]

                return {
                    "crop": verified_crop,
                    "condition": verified_condition,
                    "vernacular_name": matched_adv.get("vernacular_name", local_vernacular),
                    "confidence": round(verified_confidence, 4),
                    "is_ood": False,
                    "remediation": matched_adv.get("remediation", local_remediation),
                    "verifier_used": True,
                    "verification_status": "cloud_verified",
                    "diagnostic_rationale": rationale,
                    "top_diagnoses": updated_top[:3],
                    "advisory_source": "standard",
                    "standard_advisory": self.corpus.build_standard_advisory(verified_crop, verified_condition),
                }
            else:
                # Verifier returned non-cloud_verified status (e.g. timeout / error fallback)
                rationale = getattr(res, "differential_rationale", None)
                return {
                    "crop": local_crop,
                    "condition": local_condition,
                    "vernacular_name": local_vernacular,
                    "confidence": round(confidence, 4),
                    "is_ood": False,
                    "remediation": local_remediation,
                    "verifier_used": False,
                    "verification_status": verification_status,
                    "diagnostic_rationale": rationale,
                    "top_diagnoses": top_diagnoses,
                    "advisory_source": "standard",
                    "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
                }
        except Exception as exc:
            # Verifier raised exception; fail open to local prediction
            return {
                "crop": local_crop,
                "condition": local_condition,
                "vernacular_name": local_vernacular,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "remediation": local_remediation,
                "verifier_used": False,
                "verification_status": "local_timeout_fallback",
                "diagnostic_rationale": f"Fail-open fallback: {exc}",
                "top_diagnoses": top_diagnoses,
                "advisory_source": "standard",
                "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
            }
