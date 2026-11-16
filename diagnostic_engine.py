"""
diagnostic_engine.py - Foliar Diagnostic Runtime with 3-View TTA, OOD Guardrail & Localized IPM Advisory
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0010, ADR-0011, ADR-0013, ADR-0014, ADR-0019, ADR-0026
"""

import io
import json
import os
from pathlib import Path
from typing import Dict, Any, Union, List, Tuple, Optional
from PIL import Image
import torch
import torch.nn.functional as F
import torchvision.transforms.functional as TF

from verifier import CloudVisionVerifier
from corpus import AdvisoryCorpus
from advisory_validator import validate_specimen_advisory
from export import load_inference_artifact


def resolve_inference_device(device: Optional[str] = None) -> str:
    """
    Resolves the inference execution device.
    Defaults to CUDA GPU when available (with CROPLENS_DEVICE env override),
    falling back cleanly to CPU when no CUDA device is present.
    """
    if device is None or str(device).strip().lower() in ("", "auto"):
        env_device = os.environ.get("CROPLENS_DEVICE", "").strip()
        if env_device:
            return env_device
        return "cuda" if torch.cuda.is_available() else "cpu"
    return str(device)


class FoliarDiagnosticEngine:
    """
    Core field diagnostic engine (ADR-0013, ADR-0010, ADR-0011, ADR-0019, ADR-0026).
    Consumes compiled TorchScript artifact, runs 3-view TTA, enforces OOD guardrail,
    evaluates confidence and margin cascade gates against cloud vision verifier,
    and returns localized Philippine IPM remediation advisories.
    """
    def __init__(
        self,
        artifact_path: str = "croplens_dinov3_vitb16_512.pt",
        advisories_path: str = "advisories.json",
        ood_threshold: float = 0.50,
        hard_ood_threshold: float = 0.25,
        logit_scale: float = 20.0,
        device: Optional[str] = None,
        verifier: Optional[CloudVisionVerifier] = None,
        cascade_threshold: Optional[float] = None,
        margin_threshold: Optional[float] = None,
    ):
        self.artifact_path = Path(artifact_path)
        self.advisories_path = Path(advisories_path)
        self.ood_threshold = float(ood_threshold)
        self.hard_ood_threshold = min(float(hard_ood_threshold), self.ood_threshold)
        self.logit_scale = float(logit_scale)
        resolved_device = resolve_inference_device(device)
        self.device = torch.device(resolved_device)
        if self.device.type == "cuda":
            torch.backends.cuda.matmul.allow_tf32 = True
            torch.backends.cudnn.allow_tf32 = True
        self.verifier = verifier

        if cascade_threshold is not None:
            self.cascade_threshold = float(cascade_threshold)
        else:
            env_thresh = os.environ.get("CASCADE_CONFIDENCE_THRESHOLD") or os.environ.get("CASCADE_THRESHOLD")
            self.cascade_threshold = float(env_thresh) if env_thresh is not None else 0.75

        if margin_threshold is not None:
            self.margin_threshold = float(margin_threshold)
        else:
            env_margin = os.environ.get("CASCADE_MARGIN_THRESHOLD")
            self.margin_threshold = float(env_margin) if env_margin is not None else 0.15

        if not self.artifact_path.exists():
            raise FileNotFoundError(f"Model artifact not found: {self.artifact_path}")
        if not self.advisories_path.exists():
            raise FileNotFoundError(f"Advisories file not found: {self.advisories_path}")

        self.model = load_inference_artifact(self.artifact_path, device=self.device)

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
        Generates 3 Foreground Leaf Isolation Diagnostic Views (ADR-0013 / ADR-0027):
        1. View 1: 100% canonical frame resized to 512x512.
        2. View 2: 85% central crop resized to 512x512 with horizontal reflection (FLIP_LEFT_RIGHT).
        3. View 3: 70% tight central crop resized to 512x512 (strips ~51% of outer frame area).
        """
        img = img.convert("RGB")
        w, h = img.size

        # View 1: 100% canonical resize to 512x512
        v1 = img.resize((512, 512), Image.Resampling.BILINEAR)

        # View 2: 85% central crop resized to 512x512 with horizontal reflection
        crop_w2 = int(w * 0.85)
        crop_h2 = int(h * 0.85)
        left2 = (w - crop_w2) // 2
        top2 = (h - crop_h2) // 2
        v2 = (
            img.crop((left2, top2, left2 + crop_w2, top2 + crop_h2))
            .resize((512, 512), Image.Resampling.BILINEAR)
            .transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        )

        # View 3: 70% tight central crop resized to 512x512 (strips ~51% outer frame area)
        crop_w3 = int(w * 0.70)
        crop_h3 = int(h * 0.70)
        left3 = (w - crop_w3) // 2
        top3 = (h - crop_h3) // 2
        v3 = (
            img.crop((left3, top3, left3 + crop_w3, top3 + crop_h3))
            .resize((512, 512), Image.Resampling.BILINEAR)
        )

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
        margin_threshold: Optional[float] = None,
        generate_advisory: bool = False,
    ) -> Dict[str, Any]:
        """
        Executes end-to-end diagnostic workflow on an input image.
        Implements Confidence-Gated Cascade Cloud Vision Verification (ADR-0019, ADR-0026).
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

        effective_verifier = verifier if verifier is not None else self.verifier

        # 4. Out-of-Distribution Guardrail (ADR-0010, ADR-0027)
        # Tier 1: Hard OOD Floor (< 0.25) -> Immediate local rejection, verifier NEVER called
        if peak_cosine < self.hard_ood_threshold:
            return {
                "crop": self.ood_advisory["crop"],
                "condition": self.ood_advisory["condition"],
                "vernacular_name": self.ood_advisory["vernacular_name"],
                "confidence": round(max(0.0, peak_cosine), 4),
                "is_ood": True,
                "crop_mismatch": False,
                "detected_crop": None,
                "remediation": self.ood_advisory["remediation"],
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": [],
                "advisory_source": "none",
                "standard_advisory": None,
                "specimen_advisory": None,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }

        # Check if candidate falls in borderline OOD band [hard_ood_threshold, ood_threshold)
        is_borderline_ood = peak_cosine < self.ood_threshold

        # Borderline candidate with no verifier configured -> immediate OOD rejection
        if is_borderline_ood and effective_verifier is None:
            return {
                "crop": self.ood_advisory["crop"],
                "condition": self.ood_advisory["condition"],
                "vernacular_name": self.ood_advisory["vernacular_name"],
                "confidence": round(max(0.0, peak_cosine), 4),
                "is_ood": True,
                "crop_mismatch": False,
                "detected_crop": None,
                "remediation": self.ood_advisory["remediation"],
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": [],
                "advisory_source": "none",
                "standard_advisory": None,
                "specimen_advisory": None,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }

        # 5. Local unmasked taxonomic check (ADR-0027, Ticket 05)
        scaled_logits = avg_cosine * self.logit_scale
        target_crop = self.normalize_crop_name(crop_context)
        unmasked_probabilities = F.softmax(scaled_logits, dim=-1)
        unmasked_crop_scores = self.aggregate_crop_probabilities(unmasked_probabilities)

        global_peak_cid = int(avg_cosine.argmax().item())
        global_best_crop = self.class_crop_map.get(global_peak_cid, "")
        global_peak_cosine = float(avg_cosine[global_peak_cid].item())

        local_crop_conflict = False
        severe_local_conflict = False
        detected_local_crop: Optional[str] = None
        best_other_crop: Optional[str] = None
        best_other_mass: float = 0.0
        target_crop_mass: float = 0.0

        if target_crop is not None:
            target_cids = self.get_crop_classes(target_crop)
            if not target_cids:
                raise ValueError(
                    f"Unsupported crop_context '{crop_context}'. Expected one of {self.known_crops} or 'auto'."
                )
            target_crop_mass = unmasked_crop_scores.get(target_crop, 0.0)
            other_crops = [c for c in self.known_crops if c.lower() != target_crop.lower()]
            if other_crops:
                best_other_crop = max(other_crops, key=lambda c: unmasked_crop_scores.get(c, 0.0))
                best_other_mass = unmasked_crop_scores.get(best_other_crop, 0.0)
                mass_lead = best_other_mass - target_crop_mass
            else:
                best_other_crop = None
                best_other_mass = 0.0
                mass_lead = -1.0

            target_peak_cid = max(target_cids, key=lambda cid: float(avg_cosine[cid].item()))
            target_peak_cosine = float(avg_cosine[target_peak_cid].item())

            cosine_margin = global_peak_cosine - target_peak_cosine

            # Conflict rule: another crop's aggregate mass exceeds target crop's mass by >= 0.20,
            # OR global peak cosine belongs to another crop with margin >= 0.05 over target crop's best cosine
            if mass_lead >= 0.20 or (global_best_crop.lower() != target_crop.lower() and cosine_margin >= 0.05):
                local_crop_conflict = True
                detected_local_crop = best_other_crop if (best_other_crop and best_other_mass >= unmasked_crop_scores.get(global_best_crop, 0.0)) else global_best_crop

            # Severe conflict rule (without verifier / fail-open):
            # other crop mass >= 0.65 AND lead >= 0.35, with peak_cosine >= 0.50
            if (
                best_other_crop is not None
                and best_other_mass >= 0.65
                and mass_lead >= 0.35
                and peak_cosine >= 0.50
            ):
                severe_local_conflict = True
                detected_local_crop = best_other_crop

            # Hierarchical in-crop logit masking (-1e9)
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
            # Automatic mode (None or 'auto'): unmasked 24-class inference
            probabilities = unmasked_probabilities
            predicted_crop = max(unmasked_crop_scores, key=unmasked_crop_scores.get) if unmasked_crop_scores else "Unknown"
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

        # Top-2 probability margin calculation
        p1 = float(probabilities[crop_indices[0]].item()) if len(crop_indices) > 0 else confidence
        p2 = float(probabilities[crop_indices[1]].item()) if len(crop_indices) > 1 else 0.0
        top2_margin = p1 - p2

        effective_verifier = verifier if verifier is not None else self.verifier
        effective_threshold = self.cascade_threshold if cascade_threshold is None else float(cascade_threshold)
        effective_margin_threshold = self.margin_threshold if margin_threshold is None else float(margin_threshold)

        # Escalation condition (borderline OOD, local taxonomic conflict, or cascade uncertainty)
        is_borderline = (
            is_borderline_ood
            or local_crop_conflict
            or (confidence < effective_threshold)
            or (top2_margin < effective_margin_threshold)
        )

        # 6. Confidence-Gated Cascade Decision (ADR-0019, ADR-0026)
        # Confident resolution: verifier is bypassed
        if not is_borderline:
            return {
                "crop": local_crop,
                "condition": local_condition,
                "vernacular_name": local_vernacular,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "crop_mismatch": False,
                "detected_crop": None,
                "remediation": local_remediation,
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": top_diagnoses,
                "advisory_source": "pending" if generate_advisory else "standard",
                "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
                "specimen_advisory": None,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }

        # Case C: Borderline but no verifier available -> check severe conflict or resolve locally
        if effective_verifier is None:
            if severe_local_conflict:
                return {
                    "crop": target_crop,
                    "condition": "Crop Mismatch",
                    "vernacular_name": "Hindi Tugmang Pananim (Crop Mismatch)",
                    "confidence": round(best_other_mass, 4),
                    "is_ood": True,
                    "crop_mismatch": True,
                    "detected_crop": detected_local_crop,
                    "remediation": self.ood_advisory["remediation"],
                    "verifier_used": False,
                    "verification_status": "crop_mismatch",
                    "diagnostic_rationale": (
                        f"Local taxonomic conflict detected: selected crop was '{target_crop}', "
                        f"but foliar morphology and unmasked probability mass strongly indicate '{detected_local_crop}' "
                        f"({best_other_mass:.1%} aggregate mass vs. {target_crop_mass:.1%} for {target_crop})."
                    ),
                    "top_diagnoses": [],
                    "advisory_source": "none",
                    "standard_advisory": None,
                    "specimen_advisory": None,
                    "verifier_dissent": None,
                    "validator_removed_count": 0,
                }
            return {
                "crop": local_crop,
                "condition": local_condition,
                "vernacular_name": local_vernacular,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "crop_mismatch": False,
                "detected_crop": None,
                "remediation": local_remediation,
                "verifier_used": False,
                "verification_status": "local_resolved",
                "diagnostic_rationale": None,
                "top_diagnoses": top_diagnoses,
                "advisory_source": "standard",
                "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
                "specimen_advisory": None,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }

        # 7. Escalation: Borderline and verifier is provided
        # Build candidates including global leaders and in-crop leader
        if target_crop is not None:
            global_order = list(range(unmasked_probabilities.shape[-1]))
            global_order.sort(key=lambda cid: float(unmasked_probabilities[cid].item()), reverse=True)
            verifier_cids = []
            for cid in global_order[:2]:
                if cid not in verifier_cids:
                    verifier_cids.append(cid)
            if crop_indices and crop_indices[0] not in verifier_cids:
                verifier_cids.append(crop_indices[0])
            for cid in global_order[2:]:
                if len(verifier_cids) >= 3:
                    break
                if cid not in verifier_cids:
                    verifier_cids.append(cid)

            candidates = [
                {
                    "crop": self.classes_advisories.get(str(cid), {}).get("crop", self.class_crop_map.get(cid, "")),
                    "condition": self.classes_advisories.get(str(cid), {}).get("condition", "Unknown"),
                    "confidence": round(float(unmasked_probabilities[cid].item()), 4),
                }
                for cid in verifier_cids
            ]
        else:
            candidates = [
                {
                    "crop": d["crop"],
                    "condition": d["condition"],
                    "confidence": d["confidence"],
                }
                for d in top_diagnoses
            ]

        if effective_crop and effective_crop != "Unknown":
            corpus_entries = list(self.corpus.get_crop_grounding(effective_crop))
            if target_crop is not None:
                existing_pairs = {(e.get("crop", "").lower(), e.get("condition", "").lower()) for e in corpus_entries}
                for c in candidates:
                    pair = (c.get("crop", "").lower(), c.get("condition", "").lower())
                    if pair not in existing_pairs and c.get("crop") and c.get("condition"):
                        p = self.corpus.get_grounding_payload(c["crop"], c["condition"])
                        if p:
                            corpus_entries.append(p)
                            existing_pairs.add(pair)
        else:
            corpus_entries = self.corpus.get_candidates_grounding(candidates)

        try:
            if hasattr(effective_verifier, "assess"):
                res = effective_verifier.assess(
                    img_bytes,
                    candidates,
                    crop_context=effective_crop,
                    corpus_entries=corpus_entries,
                    allow_override=True,
                    generate_advisory=generate_advisory,
                )
            else:
                res = effective_verifier.verify(
                    img_bytes,
                    candidates,
                    crop_context=effective_crop,
                )

            verification_status = getattr(res, "verification_status", "cloud_verified")
            fallback_to_standard = getattr(res, "fallback_to_standard", False)
            verifier_is_ood = bool(getattr(res, "is_ood", False))

            if verification_status == "cloud_verified" and not fallback_to_standard:
                if verifier_is_ood:
                    rationale = getattr(res, "differential_rationale", None)
                    return {
                        "crop": "Out of Distribution",
                        "condition": "Unrecognized / Non-Leaf Image",
                        "vernacular_name": self.ood_advisory.get("vernacular_name", "Hindi Makilalang Dahon o Bagay"),
                        "confidence": float(getattr(res, "confidence", round(max(0.0, peak_cosine), 4))),
                        "is_ood": True,
                        "crop_mismatch": False,
                        "detected_crop": None,
                        "remediation": self.ood_advisory["remediation"],
                        "verifier_used": True,
                        "verification_status": "cloud_verified",
                        "diagnostic_rationale": rationale,
                        "top_diagnoses": [],
                        "advisory_source": "none",
                        "standard_advisory": None,
                        "specimen_advisory": None,
                        "verifier_dissent": None,
                        "validator_removed_count": 0,
                    }

                verified_crop = getattr(res, "verified_crop", local_crop)
                verified_condition = getattr(res, "verified_condition", local_condition)
                verified_confidence = float(getattr(res, "confidence", confidence))
                rationale = getattr(res, "differential_rationale", None)
                verifier_dissent = getattr(res, "verifier_dissent", None)
                norm_verified_crop = self.normalize_crop_name(verified_crop) or verified_crop.strip().capitalize()

                # Taxonomic Crop Mismatch Rejection (ADR-0027, Ticket 05)
                # When target_crop is selected, but verifier identifies another supported crop
                if target_crop is not None and norm_verified_crop.lower() != target_crop.lower() and norm_verified_crop in self.known_crops:
                    mismatch_rationale = rationale or (
                        f"Taxonomic Crop Mismatch: Selected crop was '{target_crop}', "
                        f"but visual foliar morphology exhibits '{norm_verified_crop}' leaf characteristics."
                    )
                    return {
                        "crop": target_crop,
                        "condition": "Crop Mismatch",
                        "vernacular_name": "Hindi Tugmang Pananim (Crop Mismatch)",
                        "confidence": round(verified_confidence, 4),
                        "is_ood": True,
                        "crop_mismatch": True,
                        "detected_crop": norm_verified_crop,
                        "remediation": self.ood_advisory["remediation"],
                        "verifier_used": True,
                        "verification_status": "crop_mismatch",
                        "diagnostic_rationale": mismatch_rationale,
                        "top_diagnoses": [],
                        "advisory_source": "none",
                        "standard_advisory": None,
                        "specimen_advisory": None,
                        "verifier_dissent": None,
                        "validator_removed_count": 0,
                    }

                # Hierarchical Crop Gating:
                # If target_crop is confirmed by verifier (or matches), enforce in-crop taxonomy
                if target_crop is not None:
                    verified_crop = target_crop
                    target_crop_clean = target_crop.strip().lower()
                    cond_clean = verified_condition.strip().lower()
                    matched_in_target = False
                    for adv in self.classes_advisories.values():
                        if adv.get("crop", "").strip().lower() == target_crop_clean:
                            adv_cond = adv.get("condition", "").strip().lower()
                            if adv_cond == cond_clean or cond_clean in adv_cond or adv_cond in cond_clean:
                                matched_in_target = True
                                break
                    if not matched_in_target:
                        verified_condition = local_condition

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

                standard_adv = self.corpus.build_standard_advisory(verified_crop, verified_condition)

                if generate_advisory and getattr(res, "specimen_advisory", None) is not None:
                    corpus_entry = self.corpus.find_entry(verified_crop, verified_condition) or {}
                    sanitised_advisory, removed_count = validate_specimen_advisory(
                        res.specimen_advisory,
                        corpus_entry,
                        corpus=self.corpus,
                    )
                    return {
                        "crop": verified_crop,
                        "condition": verified_condition,
                        "vernacular_name": matched_adv.get("vernacular_name", local_vernacular),
                        "confidence": round(verified_confidence, 4),
                        "is_ood": False,
                        "crop_mismatch": False,
                        "detected_crop": None,
                        "remediation": matched_adv.get("remediation", local_remediation),
                        "verifier_used": True,
                        "verification_status": "cloud_verified",
                        "diagnostic_rationale": rationale,
                        "top_diagnoses": updated_top[:3],
                        "advisory_source": "specimen",
                        "standard_advisory": standard_adv,
                        "specimen_advisory": sanitised_advisory,
                        "verifier_dissent": verifier_dissent,
                        "validator_removed_count": removed_count,
                    }
                else:
                    return {
                        "crop": verified_crop,
                        "condition": verified_condition,
                        "vernacular_name": matched_adv.get("vernacular_name", local_vernacular),
                        "confidence": round(verified_confidence, 4),
                        "is_ood": False,
                        "crop_mismatch": False,
                        "detected_crop": None,
                        "remediation": matched_adv.get("remediation", local_remediation),
                        "verifier_used": True,
                        "verification_status": "cloud_verified",
                        "diagnostic_rationale": rationale,
                        "top_diagnoses": updated_top[:3],
                        "advisory_source": "standard",
                        "standard_advisory": standard_adv,
                        "specimen_advisory": None,
                        "verifier_dissent": verifier_dissent,
                        "validator_removed_count": 0,
                    }
            else:
                # Verifier returned fallback (timeout, error, schema_invalid)
                rationale = getattr(res, "differential_rationale", None)
                if is_borderline_ood:
                    return {
                        "crop": self.ood_advisory["crop"],
                        "condition": self.ood_advisory["condition"],
                        "vernacular_name": self.ood_advisory["vernacular_name"],
                        "confidence": round(max(0.0, peak_cosine), 4),
                        "is_ood": True,
                        "crop_mismatch": False,
                        "detected_crop": None,
                        "remediation": self.ood_advisory["remediation"],
                        "verifier_used": False,
                        "verification_status": verification_status,
                        "diagnostic_rationale": rationale,
                        "top_diagnoses": [],
                        "advisory_source": "none",
                        "standard_advisory": None,
                        "specimen_advisory": None,
                        "verifier_dissent": None,
                        "validator_removed_count": 0,
                    }
                if severe_local_conflict:
                    return {
                        "crop": target_crop,
                        "condition": "Crop Mismatch",
                        "vernacular_name": "Hindi Tugmang Pananim (Crop Mismatch)",
                        "confidence": round(best_other_mass, 4),
                        "is_ood": True,
                        "crop_mismatch": True,
                        "detected_crop": detected_local_crop,
                        "remediation": self.ood_advisory["remediation"],
                        "verifier_used": False,
                        "verification_status": "crop_mismatch",
                        "diagnostic_rationale": (
                            f"Local taxonomic conflict detected (fail-open fallback): selected crop was '{target_crop}', "
                            f"but foliar morphology strongly indicates '{detected_local_crop}' "
                            f"({best_other_mass:.1%} aggregate mass vs. {target_crop_mass:.1%} for {target_crop})."
                        ),
                        "top_diagnoses": [],
                        "advisory_source": "none",
                        "standard_advisory": None,
                        "specimen_advisory": None,
                        "verifier_dissent": None,
                        "validator_removed_count": 0,
                    }
                return {
                    "crop": local_crop,
                    "condition": local_condition,
                    "vernacular_name": local_vernacular,
                    "confidence": round(confidence, 4),
                    "is_ood": False,
                    "crop_mismatch": False,
                    "detected_crop": None,
                    "remediation": local_remediation,
                    "verifier_used": False,
                    "verification_status": verification_status,
                    "diagnostic_rationale": rationale,
                    "top_diagnoses": top_diagnoses,
                    "advisory_source": "standard",
                    "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
                    "specimen_advisory": None,
                    "verifier_dissent": None,
                    "validator_removed_count": 0,
                }
        except Exception as exc:
            if is_borderline_ood:
                return {
                    "crop": self.ood_advisory["crop"],
                    "condition": self.ood_advisory["condition"],
                    "vernacular_name": self.ood_advisory["vernacular_name"],
                    "confidence": round(max(0.0, peak_cosine), 4),
                    "is_ood": True,
                    "crop_mismatch": False,
                    "detected_crop": None,
                    "remediation": self.ood_advisory["remediation"],
                    "verifier_used": False,
                    "verification_status": "local_timeout_fallback",
                    "diagnostic_rationale": f"Fail-open fallback: {exc}",
                    "top_diagnoses": [],
                    "advisory_source": "none",
                    "standard_advisory": None,
                    "specimen_advisory": None,
                    "verifier_dissent": None,
                    "validator_removed_count": 0,
                }
            if severe_local_conflict:
                return {
                    "crop": target_crop,
                    "condition": "Crop Mismatch",
                    "vernacular_name": "Hindi Tugmang Pananim (Crop Mismatch)",
                    "confidence": round(best_other_mass, 4),
                    "is_ood": True,
                    "crop_mismatch": True,
                    "detected_crop": detected_local_crop,
                    "remediation": self.ood_advisory["remediation"],
                    "verifier_used": False,
                    "verification_status": "crop_mismatch",
                    "diagnostic_rationale": (
                        f"Local taxonomic conflict detected (fail-open fallback): selected crop was '{target_crop}', "
                        f"but foliar morphology strongly indicates '{detected_local_crop}' "
                        f"({best_other_mass:.1%} aggregate mass vs. {target_crop_mass:.1%} for {target_crop})."
                    ),
                    "top_diagnoses": [],
                    "advisory_source": "none",
                    "standard_advisory": None,
                    "specimen_advisory": None,
                    "verifier_dissent": None,
                    "validator_removed_count": 0,
                }
            # Verifier raised exception; fail open to local prediction
            return {
                "crop": local_crop,
                "condition": local_condition,
                "vernacular_name": local_vernacular,
                "confidence": round(confidence, 4),
                "is_ood": False,
                "crop_mismatch": False,
                "detected_crop": None,
                "remediation": local_remediation,
                "verifier_used": False,
                "verification_status": "local_timeout_fallback",
                "diagnostic_rationale": f"Fail-open fallback: {exc}",
                "top_diagnoses": top_diagnoses,
                "advisory_source": "standard",
                "standard_advisory": self.corpus.build_standard_advisory(local_crop, local_condition),
                "specimen_advisory": None,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }


    def generate_advisory(
        self,
        image_input: Union[Image.Image, str, Path, bytes],
        crop: str,
        condition: str,
        candidates: Optional[List[Dict[str, Any]]] = None,
        verifier: Optional[CloudVisionVerifier] = None,
    ) -> Dict[str, Any]:
        """
        Generates grounded foliar advisory for confirmed scan (ADR-0026, Ticket 05).
        Runs unified assessment with allow_override=False, never altering confirmed diagnosis.
        Dissent is captured in verifier_dissent for retraining harvesting, never applied.
        Applies advisory validator to enforce chemical allowlist and dose stripping.
        Fails open to standard advisory on any timeout, error, or unconfigured verifier.
        """
        if isinstance(image_input, bytes):
            img_bytes = image_input
        elif isinstance(image_input, (str, Path)):
            img_bytes = Path(image_input).read_bytes()
        elif isinstance(image_input, Image.Image):
            buf = io.BytesIO()
            if image_input.mode in ("RGBA", "P"):
                image_input.convert("RGB").save(buf, format="JPEG", quality=90)
            else:
                image_input.save(buf, format="JPEG", quality=90)
            img_bytes = buf.getvalue()
        else:
            raise ValueError(f"Unsupported image input type: {type(image_input)}")

        standard_adv = self.corpus.build_standard_advisory(crop, condition)

        candidate_list: List[Dict[str, Any]] = []
        if candidates and isinstance(candidates, list):
            candidate_list = [dict(c) for c in candidates if isinstance(c, dict)]

        # Ensure Rank-1 candidate matches confirmed crop and condition
        rank1_matches = (
            len(candidate_list) > 0
            and str(candidate_list[0].get("crop", "")).strip().lower() == crop.strip().lower()
            and str(candidate_list[0].get("condition", "")).strip().lower() == condition.strip().lower()
        )
        if not rank1_matches:
            found_idx = next(
                (
                    i for i, c in enumerate(candidate_list)
                    if str(c.get("crop", "")).strip().lower() == crop.strip().lower()
                    and str(c.get("condition", "")).strip().lower() == condition.strip().lower()
                ),
                None,
            )
            if found_idx is not None:
                confirmed_c = candidate_list.pop(found_idx)
                candidate_list.insert(0, confirmed_c)
            else:
                candidate_list.insert(0, {
                    "crop": crop,
                    "condition": condition,
                    "confidence": 1.0,
                })

        corpus_entries = self.corpus.get_candidates_grounding(candidate_list)
        if not corpus_entries:
            corpus_entries = [self.corpus.get_grounding_payload(crop, condition)]

        effective_verifier = verifier if verifier is not None else self.verifier
        if effective_verifier is None:
            return {
                "crop": crop,
                "condition": condition,
                "advisory_source": "standard",
                "specimen_advisory": None,
                "standard_advisory": standard_adv,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }

        try:
            if hasattr(effective_verifier, "assess"):
                res = effective_verifier.assess(
                    img_bytes,
                    candidate_list,
                    crop_context=crop,
                    corpus_entries=corpus_entries,
                    allow_override=False,
                    generate_advisory=True,
                )
            else:
                res = effective_verifier.verify(
                    img_bytes,
                    candidate_list,
                    crop_context=crop,
                )

            verification_status = getattr(res, "verification_status", "cloud_verified")
            fallback_to_standard = getattr(res, "fallback_to_standard", False)
            specimen_adv = getattr(res, "specimen_advisory", None)

            if verification_status == "cloud_verified" and not fallback_to_standard and specimen_adv is not None:
                verifier_dissent = getattr(res, "verifier_dissent", None)
                corpus_entry = self.corpus.find_entry(crop, condition)
                if corpus_entry is None:
                    corpus_entry = {
                        "crop": crop,
                        "condition": condition,
                        "allowlist_reviewed": False,
                        "chemical_allowlist": [],
                    }

                sanitised_advisory, removed_count = validate_specimen_advisory(
                    specimen_adv,
                    corpus_entry,
                    corpus=self.corpus,
                )

                return {
                    "crop": crop,
                    "condition": condition,
                    "advisory_source": "specimen",
                    "specimen_advisory": sanitised_advisory,
                    "standard_advisory": standard_adv,
                    "verifier_dissent": verifier_dissent,
                    "validator_removed_count": removed_count,
                }
            else:
                return {
                    "crop": crop,
                    "condition": condition,
                    "advisory_source": "standard",
                    "specimen_advisory": None,
                    "standard_advisory": standard_adv,
                    "verifier_dissent": None,
                    "validator_removed_count": 0,
                }
        except Exception:
            return {
                "crop": crop,
                "condition": condition,
                "advisory_source": "standard",
                "specimen_advisory": None,
                "standard_advisory": standard_adv,
                "verifier_dissent": None,
                "validator_removed_count": 0,
            }
