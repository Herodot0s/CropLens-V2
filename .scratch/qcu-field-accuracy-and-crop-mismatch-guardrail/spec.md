<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Zero-Cost Lab-to-Field Domain Adaptation, Mandatory Crop Selection, and Taxonomic Crop Mismatch Rejection for QCU Urban Farms -->
<!-- DSH-STATUS: open -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-qcu-field-accuracy-and-crop-mismatch-guardrail-20261111 -->
<!-- DSH-CREATED: 2026-11-11T01:56:00.000Z -->

## Origin

Grilling session (2026-11-11)
> /grill-with-docs How can we actually Improve the Detection and Classification Of Diseases, Since the Datasets has been collected in the internet though those datasets have studies and research paper but the system will use on urban farm in Quezon City University. How to make it accurate with the help Of AI models and Without Spending Money and Classifying taking pictures and classying and detecting Disease in actual in QCU urban Farms. Is there Any way? lets be real.

Decisions recorded in ADR-0027 (amends ADR-0008, ADR-0010, ADR-0013, ADR-0019, ADR-0020, ADR-0022) and GLOSSARY.md (Foreground Leaf Isolation, Crop Mismatch Rejection; updated Foliar-Safe Augmentation, Diagnostic View, Out-of-Distribution Rejection, Cloud Diagnostic Verifier, Confidence-Gated Cascade, Hierarchical Crop Gating).

## Problem Statement

When Urban Farmers at Quezon City University (QCU) use the system in real urban farm plots, five domain-shift and calibration bottlenecks undermine diagnostic reliability:
1. **Lab-to-Field Background and Optical Shift**: The underlying Ground Truth Manifest comprises academic datasets captured mostly against uniform studio backgrounds under controlled lighting. In QCU urban plots, smartphone captures include peripheral soil, pots, plastic mulch, hydroponic pipes, hands holding the leaf, harsh tropical shadows, variable camera distance, and slight optical blur. Because the current test-time Diagnostic Views only crop at most 10% of the outer frame and the training pipeline omits scale-crop framing and optical blur augmentations, non-foliar background tokens pollute the local vision backbone's representations.
2. **Artificially Inflated Local Confidence Blocking the Cloud Diagnostic Verifier**: The local classifier head trains with a cosine scale of `16.0`, but the runtime diagnostic engine multiplies cosine similarities by `48.0` before softmax. Even when the local model is highly uncertain on a field-shifted QCU leaf (e.g., top-2 cosines of `0.52` vs `0.48`), multiplying by `48.0` inflates top-1 softmax probability above `87%`, bypassing the `0.75` Confidence-Gated Cascade threshold and blocking the Cloud Diagnostic Verifier from correcting field misclassifications.
3. **False Out-of-Distribution Rejections on Cluttered Farm Backgrounds**: Any scan whose local peak cosine falls below `0.50` is immediately rejected as Out-of-Distribution without consulting the Cloud Diagnostic Verifier. Genuine QCU Tomato, Eggplant, and Okra leaves surrounded by soil or greenhouse structures frequently score in the `0.25–0.49` cosine band on a studio-trained backbone and are falsely rejected, while the Cloud Diagnostic Verifier currently lacks an explicit schema field (`is_ood`) to reject true non-plant objects if consulted.
4. **Unnecessary 24-Class Auto-Crop Guessing and Blind Cross-Crop Masking**: Allowing an `"auto"` crop-selection mode forces the classifier to guess across all 24 Diagnostic Classes at once, even though an Urban Farmer standing in front of a plot already knows whether they are inspecting Tomato, Eggplant, or Okra. Worse, when a farmer explicitly selects a crop (e.g., Eggplant) and accidentally photographs a different crop (e.g., a Tomato leaf), the engine blindly masks out all Tomato logits (`-1e9`), forces a fake Eggplant diagnosis, and even overwrites the Cloud Diagnostic Verifier's `verified_crop` back to Eggplant.
5. **Under-Trained Local Artifact and Lingering Offline Claims**: The default training configuration caps training at `150–200` samples per class for only `3–4` fine-tuning epochs, leaving four minority Okra and Eggplant classes at `0%` recall on the held-out evaluation split. Meanwhile, the landing page and localization dictionaries still advertise a `WifiOff` *"Zero Data Consumption in Offline Mode"* guarantee card despite offline features being retired in favor of a strictly online web application.

## Solution

Bridge the lab-to-field domain gap for QCU urban farms at **\$0 cost** and **without collecting or labeling new field datasets** through five coordinated upgrades across the online web client, the diagnostic engine, the Cloud Diagnostic Verifier, and the local training pipeline:
1. **Strictly Online Web Application Positioning**:
   - Remove all remaining "Offline Mode" UI guarantees and copy from the landing page and bilingual dictionaries, replacing the fourth field guarantee card with **Dual-Stage AI Verification** (pairing fine-tuned DINOv3 metric classification with multimodal Cloud Diagnostic Verifier inspection).
2. **Mandatory Step 1 Crop Selection & Taxonomic Crop Mismatch Rejection**:
   - Remove the `"auto"` (`Auto-Detect`) option from the Step 1 target crop selector on the scan workstation. Step 1 presents a clean 3-crop selector (**Tomato**, **Eggplant**, **Okra**) that starts unselected (`null`) on direct navigation, obliging the Urban Farmer to select the target crop before capturing or analyzing a leaf and narrowing every disease classification from 24 classes down to **6 (Okra)**, **8 (Eggplant)**, or **10 (Tomato)**.
   - Replace blind cross-crop logit masking with **Crop Mismatch Rejection**: before restricting disease candidates to the selected crop, the diagnostic engine inspects unmasked cross-crop probability mass and Cloud Diagnostic Verifier species identification. If the captured leaf belongs to a different crop than selected (e.g., selecting **Eggplant** while capturing a **Tomato** leaf), the engine withholds disease classification (`is_ood: true`, `verification_status: "crop_mismatch"`, `detected_crop: "Tomato"`) and displays a **Crop Mismatch Alert** with a one-tap action to switch Step 1 to the detected crop or retake the photo.
3. **Calibrated Confidence-Gated Cascade & Complete Canonical Crop Menu**:
   - Calibrate the runtime cosine logit multiplier from `48.0` down to `20.0` so field-uncertain local embeddings produce realistic softmax probabilities and reliably escalate to the free-tier Gemini 3.5 Flash-Lite Cloud Diagnostic Verifier when confidence (`< 0.75`) or top-2 margin (`< 0.15`) is low.
   - Seed the Cloud Diagnostic Verifier prompt with the complete canonical condition list and Curated Advisory Corpus grounding for the target crop so the verifier is never blinded when the local model ranks the true QCU condition outside the Top-3.
4. **Verifier-Assisted Borderline Out-of-Distribution Rescue**:
   - Split the Out-of-Distribution guardrail into a hard floor (`peak_cosine < 0.25`, rejected immediately) and a borderline band (`0.25 <= peak_cosine < 0.50`) that escalates to the Cloud Diagnostic Verifier.
   - Add an explicit `is_ood: bool` field to the verifier's structured output schema so genuine QCU crop leaves in cluttered farm backgrounds (`is_ood: false`) are rescued and diagnosed, while true non-target objects, weeds, or non-foliar organs (`is_ood: true`) are rejected with the recapture checklist.
5. **Foreground Leaf Isolation & Full-Capacity Field-Optical DINOv3 Training**:
   - Upgrade the 3 test-time Diagnostic Views to **Foreground Leaf Isolation** perspectives (`100%` canonical frame, `85%` central crop with horizontal flip, and `70%` tight central crop stripping `51%` of peripheral farm background clutter).
   - Expand **Foliar-Safe Augmentation** during training with random scale-crop framing (`65%–100%`) and mild optical defocus blur while strictly preserving $\Delta \text{Hue} = 0.0$, and remove the `150`-sample / `3`-epoch cap to train a full-capacity local inference artifact on the Ground Truth Manifest.

## User Stories

1. As an Urban Farmer at QCU, I want to be required to select Tomato, Eggplant, or Okra in Step 1 before capturing or analyzing a leaf photo, so that the diagnostic engine evaluates only the diseases specific to my crop rather than guessing across all 24 classes.
2. As an Urban Farmer arriving on the scan workstation without a pre-selected crop link, I want Step 1 to start unselected and Step 2 to prompt me to select a target crop first, so that I never accidentally scan an Eggplant or Okra leaf under a default Tomato selection.
3. As an Urban Farmer who selected Eggplant in Step 1 but accidentally photographed a Tomato leaf, I want the system to detect the taxonomic conflict and withhold a fake Eggplant disease diagnosis, so that I am never given the wrong treatment protocol for my plant.
4. As an Urban Farmer receiving a Crop Mismatch Rejection alert, I want the alert to clearly tell me which crop I selected versus which crop leaf was detected (e.g., *"You selected Eggplant, but this leaf appears to be Tomato"*), so that I immediately understand why the diagnosis was withheld.
5. As an Urban Farmer viewing a Crop Mismatch Rejection alert, I want a one-tap button to switch Step 1 to the detected crop and re-run the diagnosis on my current photo (alongside a button to retake the photo), so that I do not have to re-upload or re-capture the leaf if I simply tapped the wrong crop tab.
6. As an Urban Farmer photographing a real QCU leaf with soil, pots, hydroponic pipes, or my hand in the background, I want the multi-scale Diagnostic Views (`100%`, `85%` flipped, `70%` center crop) to isolate the central leaf blade framed inside the Foliar Alignment Reticle, so that peripheral farm clutter does not corrupt the diagnosis.
7. As an Urban Farmer whose real QCU leaf photo has a cluttered background that pulls local cosine similarity into the borderline range (`0.25–0.49`), I want the scan escalated to the Cloud Diagnostic Verifier rather than immediately rejected as Out-of-Distribution, so that genuine farm leaves are rescued and accurately diagnosed.
8. As an Urban Farmer who accidentally photographs a non-leaf object, garden tool, soil bed, or unsupported plant species, I want the Cloud Diagnostic Verifier (or the `< 0.25` hard cosine floor) to flag the scan as Out-of-Distribution (`is_ood: true`), so that non-target photos are still cleanly rejected with the recapture quality checklist.
9. As an Urban Farmer scanning a leaf with ambiguous or early-stage lesions in outdoor lighting, I want the local classifier's softmax confidence to be honestly calibrated (`logit_scale = 20.0` instead of `48.0`), so that uncertain local predictions reliably trigger Cloud Diagnostic Verifier inspection instead of pretending to be 85%+ confident.
10. As an Urban Farmer whose scan is verified by the Cloud Diagnostic Verifier, I want the verifier to see the full list of canonical conditions for my selected crop rather than only the local model's Top-3 guesses, so that the true disease can still be identified even if the local model ranked it 4th or lower due to field lighting.
11. As an Urban Farmer photographing a leaf at varying camera distances (`15–35 cm`) or with slight hand-shake blur in the QCU garden, I want the local DINOv3 model trained with scale-crop (`65%–100%`) and mild optical blur Foliar-Safe Augmentations ($\Delta \text{Hue} = 0.0$), so that local predictions remain stable under real hand-held phone optics.
12. As an Urban Farmer inspecting minority Okra and Eggplant conditions (such as Eggplant Aphids, Eggplant Leaf Wilt, Okra Alternaria Leaf Spot, or Okra Downy Mildew), I want the local DINOv3 model trained on the full minority class split for the complete warmup and fine-tuning schedule rather than capped at 150 samples and 3 epochs, so that minority conditions do not suffer from `0%` recall.
13. As an Urban Farmer visiting the CropLens V2 home page, I want the four field guarantee cards to reflect the system's real online capabilities—including **Dual-Stage AI Verification** instead of a misleading *"Zero Data Consumption in Offline Mode"* card—so that the application does not promise offline features that do not exist.
14. As a Bilingual Urban Farmer toggling between English and Filipino (`[EN | FIL]`), I want all new Crop Mismatch Rejection alerts, mandatory Step 1 crop selection prompts, and Dual-Stage AI Verification guarantee copy to have complete, natural English and Tagalog translations.
15. As an Academic Evaluator or Researcher clicking a demonstration specimen voucher or a crop-specific quick link (`?crop=tomato`, `?demo=...`), I want Step 1 to automatically populate with the specimen's crop so that one-click demo evaluation continues to work seamlessly.
16. As an Admin inspecting diagnostic telemetry, I want scans that were rescued by the verifier or rejected due to Crop Mismatch to record accurate `verification_status` values (`cloud_verified`, `crop_mismatch`, `local_resolved`), so that audit logs reflect how each scan was resolved.
17. As a Maintainer running the automated test suite, I want deterministic unit and integration tests covering calibrated cascade escalation, borderline OOD rescue, verifier non-foliar OOD rejection, Taxonomic Crop Mismatch Rejection, mandatory Step 1 crop selection, and bilingual i18n parity, so that every lab-to-field adaptation mechanism is verified automatically.

## Implementation Decisions

### 1. Mandatory Step 1 Crop Selection & Removal of Auto-Detect
- **Client Crop Selector Contract**:
  - Remove `"auto"` from the selectable crop choices in the Step 1 crop selector component on the scan workstation. The selectable choices are strictly `"tomato"`, `"eggplant"`, and `"okra"`, rendered in a balanced 3-column grid with their localized labels and italicized Linnaean binomials (*Solanum lycopersicum*, *Solanum melongena*, *Abelmoschus esculentus*).
  - On the scan page, initialize the selected crop state to `null` (unselected) unless populated by a URL query parameter (`?crop=tomato|eggplant|okra`), a staged session, or a demonstration specimen.
  - While the selected crop is `null`, display a clear inline prompt in Step 1/Step 2 instructing the farmer to select **Tomato**, **Eggplant**, or **Okra** first, and disable the camera/upload submission triggers until a crop is selected.
- **Backend Fallback Normalization**:
  - The FastAPI prediction endpoint and diagnostic engine continue to accept `crop_context` strings (`"Tomato"`, `"Eggplant"`, `"Okra"`, and Tagalog aliases `"kamatis"`, `"talong"`, `"okra"`). If an API caller omits `crop_context` or passes `"auto"` programmatically (e.g., legacy benchmark scripts), the engine still supports unmasked crop inference as a backward-compatible fallback, while the user-facing web client always sends an explicit target crop.

### 2. Taxonomic Crop Mismatch Rejection
- **Extended Diagnostic Payload Fields**:
  - Extend the diagnostic engine result and FastAPI `DiagnosticResponse` schema with two optional fields:
    - `detected_crop: Optional[str] = None` (the crop species visually identified in the image when a mismatch occurs)
    - `crop_mismatch: bool = False` (true when the photographed leaf's visual species conflicts with the user-selected `crop_context`)
- **Two-Stage Crop Mismatch Detection Logic**:
  - When an explicit `target_crop` is provided:
    1. **Local Unmasked Taxonomic Check**: Using the calibrated unmasked 24-class probability distribution (`scaled_logits = avg_cosine * logit_scale`), compute aggregate probability mass per crop (`Tomato`, `Eggplant`, `Okra`) and the peak cosine within `target_crop` versus the global peak cosine across all 24 classes.
    2. **Escalation on Taxonomic Conflict**: If the global best crop is not `target_crop` (i.e., another crop's aggregate probability mass exceeds `target_crop`'s probability mass by at least `0.20` or the global peak cosine belongs to another crop with a margin $\ge 0.05$), mark the scan as having a `local_crop_conflict`.
    3. **Resolution with Cloud Diagnostic Verifier**:
       - When a verifier is available and `local_crop_conflict` (or borderline confidence/margin/cosine) triggers escalation, pass the user's `target_crop` alongside the full 24-class top candidates and instruct the verifier to identify the actual visible crop species in `verified_crop` rather than blindly forcing `target_crop`.
       - If the verifier returns `is_ood = False` and a `verified_crop` that is one of the supported crops (`Tomato`, `Eggplant`, `Okra`) but differs from `target_crop`, return a **Crop Mismatch Rejection** payload:
         - `is_ood = True`
         - `crop_mismatch = True`
         - `crop = target_crop`
         - `detected_crop = verified_crop`
         - `condition = "Crop Mismatch"`
         - `verification_status = "crop_mismatch"`
         - `verifier_used = True`
         - `diagnostic_rationale` explaining that the selected crop was `<target_crop>` but the leaf exhibits `<verified_crop>` foliar morphology.
    4. **Resolution without Cloud Diagnostic Verifier (or on Verifier Timeout/Fallback)**:
       - If no verifier is configured (or the verifier fails open) and `local_crop_conflict` is severe (another crop's unmasked probability mass is $\ge 0.65$ and exceeds `target_crop` by $\ge 0.35$), return the same **Crop Mismatch Rejection** payload using the locally predicted crop as `detected_crop` and `verification_status = "crop_mismatch"`.
- **Client UI Crop Mismatch Alert**:
  - When the scan response has `crop_mismatch === true` (or `verification_status === "crop_mismatch"`), the OOD warning dialog and alert card render a dedicated **Crop Mismatch Rejection** state displaying both the user-selected crop and the `detected_crop`, with a primary action button **"Switch to `<detected_crop>` & Diagnose"** (which updates `selectedCrop` to `detected_crop` and immediately re-submits the existing staged image file) alongside **"Retake Photo"**.

### 3. Calibrated Logit Scaling, Borderline OOD Rescue & Complete Canonical Crop Menu
- **Calibrated Cosine Logit Multiplier**:
  - Change the default `logit_scale` in the diagnostic engine from `48.0` to `20.0` (aligning closely with the `16.0` ArcMargin training scale while providing calibrated softmax separation across the 6–10 intra-crop classes).
- **Two-Tier Out-of-Distribution Guardrail (`hard_ood_threshold = 0.25`, `ood_threshold = 0.50`)**:
  - Add `hard_ood_threshold: float = 0.25` to the diagnostic engine:
    - If `peak_cosine < hard_ood_threshold` (`0.25`), reject immediately as Out-of-Distribution (`is_ood = True`, `verification_status = "local_resolved"`) without invoking the cloud verifier.
    - If `hard_ood_threshold <= peak_cosine < ood_threshold` (`0.25 <= peak_cosine < 0.50`), treat the scan as a **borderline OOD candidate**:
      - If a Cloud Diagnostic Verifier is configured, escalate the scan to the verifier.
      - If no Cloud Diagnostic Verifier is configured (or if the verifier times out / errors out on a scan with `peak_cosine < ood_threshold`), reject as Out-of-Distribution (`is_ood = True`).
- **Verifier Schema `is_ood` Support & Complete Canonical Condition Grounding**:
  - Add `is_ood: bool = False` to `UnifiedAssessmentSchema` and `CloudVerificationResult` in the verifier module.
  - Instruct the verifier in `_format_unified_prompt` to set `is_ood = True` (and `specimen_advisory = None`) whenever the image does not depict vegetative leaf tissue of Tomato, Eggplant, or Okra (e.g., non-plant objects, soil/pots alone, fruits/stems alone, or other plant species).
  - When `is_ood = True` is returned by the verifier, the diagnostic engine returns the standard Out-of-Distribution recapture response (`is_ood = True`, `verifier_used = True`, `verification_status = "cloud_verified"`).
  - When formatting the verifier prompt for a scan with `target_crop`, include all canonical condition names and Curated Advisory Corpus grounding entries for `target_crop` (6 for Okra, 8 for Eggplant, 10 for Tomato) in addition to highlighting the local model's Top-3 candidate priors, ensuring the verifier can select any valid condition of that crop even if the local model ranked it 4th or lower.

### 4. Foreground Leaf Isolation Diagnostic Views & Full-Capacity Local Training
- **Multi-Scale Foreground Leaf Isolation (`_prepare_views`)**:
  - Update the 3 test-time Diagnostic Views in the diagnostic engine from `(100% resize, 100% horizontal flip, 90% central crop)` to:
    - **View 1**: `100%` canonical resize to $512\times512$.
    - **View 2**: `85%` central crop resized to $512\times512$ with horizontal reflection (`FLIP_LEFT_RIGHT`).
    - **View 3**: `70%` tight central crop resized to $512\times512$ (stripping `51%` of the outer frame area to isolate the leaf blade centered inside the Foliar Alignment Reticle from surrounding QCU soil, pots, or hands).
- **Field-Optical Foliar-Safe Augmentation (`FoliarSafeAugmentation`)**:
  - Enhance training-time `FoliarSafeAugmentation` while strictly maintaining $\Delta \text{Hue} = 0.0$:
    - Apply random scale-crop framing (`65%–100%` of image dimensions) before resizing to $512\times512$ so the backbone learns scale and framing invariance.
    - Apply mild optical defocus blur (`GaussianBlur` with radius `0.5–1.2` at `25%` probability) alongside existing dihedral $D_4$ symmetries, $\pm 15\%$ brightness/contrast scaling, and $16\times16\text{–}32\times32$ botanical cutout.
- **Full-Capacity Training Defaults (`train.py` & `dataset.py`)**:
  - Update default training parameters to align with ADR-0012 (`warmup_epochs = 2`, `finetune_epochs = 8`, `max_train_samples = 1500` per class with square-root frequency sampling, and full validation/test split evaluation without the `100`-sample cap) so retraining on local GPU utilizes 100% of all minority Okra and Eggplant training images.

### 5. Removal of Remaining Offline Mode UI Claims
- Replace the fourth guarantee card on the home page (`WifiOff` icon, `home.guarantees.offlineTitle` / `home.guarantees.offlineDesc`) and its corresponding telemetry summary (`home.telemetry.controlsTitle` / `home.telemetry.controlsVal`) with **Dual-Stage AI Verification** copy in both English and Filipino dictionaries (retaining the dictionary keys so no i18n parity lookups break, while updating their rendered text and icon to reflect online DINOv3 + Gemini verification).

## Testing Decisions

- **Good tests verify observable external behavior and contracts** (input image + crop selection $\rightarrow$ diagnostic payload / mismatch rejection / OOD rescue / UI state) rather than internal implementation details.
- **Seam 1 (Primary) — Diagnostic Engine & Verifier Integration Seam (`pytest`)**:
  - Prior art: existing diagnostic engine, verifier, and server contract suites.
  - Behaviors to test at this seam:
    1. **Multi-Scale Foreground Leaf Isolation**: `_prepare_views` produces 3 tensors of shape `(3, 512, 512)` corresponding to `100%`, `85%` flipped, and `70%` center-cropped perspectives.
    2. **Calibrated Cascade Escalation**: With `logit_scale = 20.0`, moderately uncertain cosine distributions trigger the Confidence-Gated Cascade instead of being artificially inflated above `0.75`.
    3. **Borderline OOD Rescue vs. Hard OOD Floor**:
       - `peak_cosine < 0.25` rejects immediately as `is_ood = True` without calling the verifier.
       - `0.25 <= peak_cosine < 0.50` calls the verifier; when the verifier confirms a valid crop condition (`is_ood = False`), the scan is rescued (`is_ood = False`, `verification_status = "cloud_verified"`); when the verifier returns `is_ood = True` (or fails/times out), the scan returns `is_ood = True`.
    4. **Taxonomic Crop Mismatch Rejection**:
       - When `crop_context = "Eggplant"` is passed, but the verifier (or unmasked local crop distribution) identifies `"Tomato"`, the engine returns `is_ood = True`, `crop_mismatch = True`, `detected_crop = "Tomato"`, and `verification_status = "crop_mismatch"` instead of forcing a fake Eggplant condition.
       - When `crop_context = "Tomato"` matches the verifier's `verified_crop = "Tomato"`, the engine returns the confirmed Tomato diagnosis normally (`crop_mismatch = False`, `is_ood = False`).
    5. **Full Crop Condition Menu in Verifier Prompt**: When `crop_context` is specified, the verifier prompt contains all canonical conditions for that crop so conditions ranked outside the local Top-3 remain selectable.
- **Seam 2 — Scan Flow UI, Mandatory Crop Selection & i18n Parity Seam (`pytest` + `verify-i18n.js` + Next.js build)**:
  - Prior art: existing scan flow reticle, scoped bilingual localization, and web UI contract suites.
  - Behaviors to test at this seam:
    1. Step 1 crop selector renders the 3 canonical crops (`tomato`, `eggplant`, `okra`) without `"auto"`, and initializes unselected (`null`) on `/scan` unless a query/demo crop is present.
    2. The OOD warning dialog and alert card support the Crop Mismatch Rejection state (`crop_mismatch` / `detected_crop`) and provide the one-tap crop-switch action.
    3. The home page no longer displays `"Zero Data Consumption in Offline Mode"` or the `WifiOff` guarantee card, displaying Dual-Stage AI Verification instead.
    4. `node web/scripts/verify-i18n.js` and `npm run build` pass with zero errors.

## Out of Scope

- Collecting, photographing, or manually labeling new leaf datasets at Quezon City University (deferred to the academic paper's Recommendations for Future Work).
- Building post-deployment active learning or database dissent-harvesting scripts.
- Training a separate bounding-box object detection model (e.g., YOLO or Faster R-CNN).
- Supporting any offline PWA mode, Service Worker caching, or IndexedDB queuing.
- Adding new crops or expanding beyond the 24 canonical Diagnostic Classes.

## Further Notes

- Full local DINOv3 retraining (`train.py` + `export.py`) should be executed on the local CUDA GPU (RTX 3070) to regenerate `croplens_dinov3_vitb16_512.pt` and refresh `reports/metrics.json` and `reports/benchmark_report.md` once the code tickets land.
