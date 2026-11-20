---
status: accepted
---

# Zero-Cost Lab-to-Field Domain Adaptation for Urban Farm Deployment

Academic foliar datasets compiled from internet repositories (PlantVillage and studio-captured Okra/Eggplant collections) exhibit uniform backgrounds and controlled studio lighting, whereas deploying CropLens V2 at Quezon City University (QCU) urban farms exposes the system to soil, pots, hydroponic structures, harsh tropical sunlight, and user framing variance under a strict zero-budget, zero-field-labeling constraint. We decided to bridge the lab-to-field domain gap without manual QCU image collection by combining five mechanisms in our online hybrid pipeline: (1) Mandatory Crop Selection with verifier-confirmed Taxonomic Crop Mismatch Rejection, reducing the classification search space from 24 classes to 6–10 classes per scan while routing any unmasked cross-crop probability conflict solely as an escalation trigger to the Cloud Diagnostic Verifier (`gemini-3.5-flash-lite`), which evaluates in-crop candidate priors alongside an explicit botanical leaf-blade morphology key (failing open to Hierarchical Crop Gating if cloud verification is unavailable); (2) Multi-Scale Foreground Leaf Isolation (`100%`, `85%` flipped, and `70%` center-cropped Diagnostic Views) to strip up to $51\%$ of peripheral farm background clutter; (3) Field-Optical Foliar-Safe Augmentations (random scale-crop framing and optical defocus blur with $\Delta \text{Hue} = 0.0$) alongside full-capacity DINOv3 training; (4) calibrated cosine logit scaling (`logit_scale = 20.0`, replacing the overconfident `48.0` multiplier) so field-uncertain local predictions escalate reliably; and (5) Verifier-Assisted Borderline OOD Rescue ($0.25 \le \cos\theta < 0.50$), delegating background-shifted QCU scans to the free-tier Gemini 3.5 Flash-Lite multimodal verifier seeded with the complete canonical condition menu for the selected crop.

## Considered Options

- **Manual QCU Field Dataset Collection and Annotation:** Prohibitive time and labor cost prior to deployment; deferred to the academic paper's Recommendations for Future Work.
- **Training a Bounding-Box Object Detector (e.g. YOLO):** Requires thousands of bounding-box annotations not present in classification-only internet datasets.
- **Unmodified Studio-Trained Edge Model with Hard `0.50` Cosine OOD Floor and `48.0` Logit Scale:** Falsely rejects real farm leaves with cluttered backgrounds as OOD or suppresses cloud verifier escalation via artificially inflated softmax confidence.

## Consequences

Amends ADR-0008, ADR-0010, ADR-0013, ADR-0019, ADR-0020, and ADR-0022. Offline mode and `"auto"` crop guessing are removed across the application. The system operates strictly online, pairing a field-hardened local DINOv3 classifier with a calibrated, full-crop-menu Cloud Diagnostic Verifier at \$0 API cost on Google AI Studio's free tier.
