<!-- DSH-IDEMPOTENCY-KEY: deck-9ee81145-5977330 -->
<!-- DSH-ISSUE-KIND: spec -->
<!-- created: 2026-10-28T14:51:39.913Z -->
# CropLens V2: Mobile-Friendly Foliar Pathology Diagnostic System


## 维护者原话

出处：本会话 (2026-10-28)
> I want to plan and architect CropLens V2, a proof-of-concept research system for mobile-friendly plant disease detection in the Philippines focusing on three key crops: Okra, Tomato, and Eggplant.

## Problem Statement

Smallholder farmers and agricultural technicians in the Philippines growing Okra, Tomato, and Eggplant face devastating crop losses from foliar diseases and pest damage. Extension workers are stretched across remote barangays, leading to delayed diagnoses or misidentification between visually similar leaf conditions (such as bacterial leaf spots versus fungal blights). Existing mobile diagnostics either require constant high-bandwidth internet connections that fail in rural fields, attempt to classify non-leaf organs (like harvested fruit defects) alongside leaf diseases, or produce generic label predictions without actionable agronomic remediation in local languages. Furthermore, existing models suffer from class imbalance and overconfident false predictions when cameras are pointed at weeds or non-target vegetation.

## Solution

CropLens V2 provides a robust, field-grade diagnostic vision pipeline and mobile-friendly application tailored specifically for Philippine smallholder agriculture. Grounded on an unaugmented, leak-free partition of raw leaf imagery across 24 distinct foliar conditions in Okra, Tomato, and Eggplant, the system fine-tunes a DINOv3 ViT-B/16 vision backbone with an angular margin cosine classification head at 512x512 resolution. The model enforces an out-of-distribution rejection floor to safely dismiss non-crop images, utilizes test-time augmentation to minimize camera orientation errors, and outputs localized three-tiered remediation protocols (cultural, organic, chemical). The system is deployed via an offline-first Progressive Web App backed by a unified FastAPI service, allowing farmers to capture symptoms in disconnected fields with automatic deferred synchronization.

## User Stories

1. As a tomato farmer in Laguna, I want to photograph a discolored tomato leaf, so that I can instantly identify whether it has Bacterial Spot or Early Blight without waiting days for an agricultural technician.
2. As an eggplant grower in Batangas, I want to know if tiny holes on my eggplant leaves are caused by Flea Beetles or fungal Cercospora Leaf Spot, so that I do not apply ineffective fungicides to an insect pest.
3. As an okra farmer in Pangasinan, I want to scan my okra leaves for early signs of Leaf Curly Virus, so that I can rogue out infected plants before whiteflies transmit the disease across the entire plot.
4. As a rural agricultural technician, I want to take crop photos while offline in remote fields without cellular reception, so that the images are safely saved and queued for automatic diagnosis once I regain mobile data.
5. As a smallholder farmer with limited English proficiency, I want diagnostic results to show Tagalog and vernacular disease names alongside the scientific names, so that I immediately understand what is affecting my crop.
6. As a farmer seeking sustainable practices, I want actionable Integrated Pest Management (IPM) advisories divided into cultural, organic, and chemical recommendations, so that I can treat the condition using accessible non-toxic methods first.
7. As a technician inspecting fields in bright sunlight, I want the system to run multi-angle diagnostic views on my single photo, so that orientation tilt or shadow artifacts do not skew the diagnosis.
8. As a farm worker who accidentally snaps an out-of-focus photo of weeds, soil, or fingers, I want the system to explicitly reject the image as non-target vegetation with clear recapture advice, so that I am not misled by a false disease diagnosis.
9. As an agricultural researcher, I want the model to be evaluated against held-out unaugmented leaf photos with an 80% recall floor across every individual disease, so that rare but lethal crop diseases are not traded away for overall statistical gains.
10. As a mobile phone user with a budget Android smartphone, I want camera images to be resized client-side before transmission, so that my upload completes in milliseconds and does not drain my cellular data allocation.
11. As a field technician auditing farm records, I want diagnostic results to return a calibrated confidence score, so that I know when a case is borderline and requires laboratory confirmation.
12. As a farm co-op manager, I want the system to clearly distinguish between foliar leaf diseases and harvested fruit defects, so that field leaf assessments are not contaminated by post-harvest grading criteria.
13. As an agricultural cooperative lead, I want diagnostic metrics and confusion matrices stored locally in open, auditable formats, so that we can verify model quality independently of proprietary cloud services.
14. As a local agronomist, I want to access standard cultural prevention guidelines (such as planting distance and aeration), so that farmers can prevent recurrent fungal spore proliferation during rainy seasons.
15. As a system operator deploying on local workstation hardware, I want the API service and mobile application assets served from a single coordinated network process, so that local operations require minimal configuration.
16. As a developer verifying runtime safety, I want the model artifact to be compiled into a self-contained computational graph, so that production execution maintains bit-exact parity with research evaluation.

## Implementation Decisions

### Scope and Taxonomy Boundaries
- Strict restriction of the diagnostic boundary to foliar pathology, covering 24 mutually exclusive diagnostic classes across Okra, Tomato, and Eggplant.
- Complete exclusion of post-harvest fruit grading and non-foliar organ conditions from the classification taxonomy.
- Inclusion of leaf-borne pest feeding damage (Aphids, Flea Beetles, Spider Mites) as discrete foliar condition classes.

### Dataset Harmonization and Partitioning
- Elimination of all pre-synthesized offline augmented image collections to prevent cross-partition leakage.
- Compilation of an immutable ground truth manifest indexing raw, unaugmented leaf imagery with normalized crop and condition identifiers.
- Construction of a clean, leak-free partition enforcing an 80% training, 10% validation, and 10% testing stratified distribution.
- Dynamic runtime execution of foliar-safe augmentations exclusively during training phases.

### Representation Learning and Fine-Tuning Strategy
- Fine-tuning of the DINOv3 ViT-B/16 architecture at 512x512 native input resolution (1,024 spatial tokens) using two-dimensional rotary positional embedding interpolation.
- Parameter-efficient optimization freezing patch embeddings and lower blocks while adapting upper transformer blocks (blocks 8 through 11) and the classification head.
- Execution under Ampere BF16 mixed-precision and TF32 tensor arithmetic to maximize throughput within an 8GB VRAM envelope.
- Optimization scheduling featuring a two-phase protocol: a 2-epoch linear warmup of the classification head followed by fine-tuning with 4-stage layer-wise learning rate decay and cosine annealing.

### Imbalance Mitigation and Metric Learning
- Square-root class frequency sampling per epoch to equalize representation across high-volume and low-volume crops.
- Application of Class-Balanced Focal Loss combined with an Angular Margin Cosine Classifier (ArcMargin head with scale 16.0 and training margin 0.30).
- Normalization of embedding vectors and class weights onto a unit hypersphere to eliminate weight vector norm drift.

### Out-of-Distribution Guardrail and Inference Mechanics
- Calibrated cosine similarity thresholding on normalized output embeddings: samples with peak similarity below 0.50 trigger out-of-distribution rejection with standardized recapture guidance.
- Inference-time 3-view test-time augmentation ensembling (canonical scale, horizontal reflection, slight zoom) averaged in cosine embedding space.
- Serialization and graph tracing of the fine-tuned architecture into a self-contained, bit-exact TorchScript inference artifact.

### Advisory and Application Architecture
- Structured diagnostic response payload pairing classification outputs with localized vernacular names and three-tiered remediation protocols (cultural, organic, chemical):
  ```json
  {
    "crop": "Tomato",
    "condition": "Bacterial Spot",
    "vernacular_name": "Bakteryal na Batik / Patse ng Kamatis",
    "confidence": 0.962,
    "is_ood": false,
    "remediation": {
      "cultural": "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation.",
      "organic": "Apply copper hydroxide / copper sulfate sprays early in the morning.",
      "chemical": "Use DA-registered bactericides if canopy infection exceeds threshold."
    }
  }
  ```
- Unified service architecture hosting both REST inference endpoints and static mobile PWA assets.
- Mobile client featuring an offline-first service worker, client-side camera image compression capped at 768px, and an IndexedDB pending diagnosis queue for deferred network synchronization.

## Testing Decisions

### What Makes a Good Test
Tests must evaluate observable external behavior, interface contracts, and statistical gates rather than internal implementation details, intermediate tensor shapes, or specific module arrangements.

### Highest Testing Seams
1. **System & Diagnostic API Seam (`POST /api/predict`):**
   - Verification of HTTP multipart image ingestion.
   - Schema validation of successful diagnoses (crop, condition, localized name, confidence, and three-tiered remediation).
   - Verification of out-of-distribution rejection behavior on non-crop imagery (ensuring proper flag signaling and user guidance).
   - Deterministic output verification under test-time augmentation.
2. **Model Quality & Verification Gate Seam:**
   - Validation that the ground truth manifest contains exactly 24 foliar classes, zero pre-augmented images, zero fruit samples, and a clean 80/10/10 stratified split.
   - Verification that evaluation on held-out test data satisfies the model acceptance gates:
     - Top-1 Accuracy $\ge 95\%$
     - Overall Macro F1 $\ge 90\%$
     - Per-class recall floor $\ge 80\%$ across all 24 individual classes.
   - Parity test verifying that the traced inference artifact produces bit-exact predictions identical to the fine-tuned model checkpoint within a maximum absolute difference of $1.0 \times 10^{-5}$.

## Out of Scope

- Classification or post-harvest grading of fruit defects, fruit rots, or non-foliar plant organs.
- In-browser client-side neural network weight execution via WebAssembly or WebGPU.
- Real-time video stream disease tracking.
- Integration with external cloud-based experiment tracking platforms requiring network credentials.
- Multi-crop automated treatment drone integration.

## Further Notes

- The system operates on an NVIDIA GeForce RTX 3070 (8GB VRAM) and AMD Ryzen 5 5600X host environment.
- All domain terminology strictly adheres to `GLOSSARY.md`.
- Architectural decisions are recorded in `docs/adr/0001` through `docs/adr/0018`.

## 进度

- 进度：100%（2026-10-28T23:48:43+08:00）：All 6 implementation tickets completed and verified (27/27 tests passed, uncommitted)
- 进度：10%（2026-10-28T23:07:15+08:00）：split into 6 implementation issues (#02 - #07)

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-28T15:48:44.542Z
All 6 implementation tickets (#02 through #07) have been implemented, tested, and closed following the fallback route (uncommitted). Full test suite (27 passed across 6 test modules) verified. Ready for wrap-up check.

### local — 2026-10-30T04:25:15.607Z
### Spec Verification and Closure Report

#### 1. Shape of Work & Delivery Context
This workspace has no version control; the verdicts above are based on the files in the current workspace (`C:\Users\Brittol\Desktop\CropLens V2`). All implementation artifacts reside directly within the workspace root, `models/`, `static/`, and `tests/`.

#### 2. Per-Ticket Verification & Acceptance Criteria Verdicts
- **Ticket #02: Ground Truth Manifest & Leak-Free Dataset Partitioning** — **PASS**
  - `prepare_manifest.py` processes raw `Datasets/` directory, discards pre-augmented collections and fruit defect folders.
  - Generated canonical `manifest.csv` with 45,351 unaugmented samples across all 24 classes, with strict 80% train (36,285), 10% val (4,533), and 10% test (4,533) splits. Zero cross-partition leakage.
  - Tests: `tests/test_prepare_manifest.py` (4/4 passed).
- **Ticket #03: DINOv3 Foliar Representation & ArcMargin Fine-Tuning Pipeline** — **PASS**
  - Implemented 512x512 resolution DINOv3 ViT-B/16 with 2D Axial RoPE positional embeddings (1,024 spatial patches) in `models/dinov3.py`.
  - Implemented ArcMargin cosine classifier head ($s=16.0, m=0.30$) and Class-Balanced Focal Loss in `models/classifier.py`.
  - Implemented foliar-safe color-preserving augmentations ($\Delta\text{Hue} = 0.0$, dihedral flips, micro-cutout) and sqrt class frequency sampling in `dataset.py`.
  - Completed `train.py` with 2-epoch linear warmup, 4-stage LLRD, and checkpoint generation (`checkpoints/best_model.pth`, `checkpoints/best_classifier.pth`).
  - Tests: `tests/test_train.py` (5/5 passed).
- **Ticket #04: Statistical Acceptance Gating, Zero-Dependency Metrics & Bit-Exact TorchScript Export** — **PASS**
  - `evaluate.py` evaluates Top-1 Accuracy, Macro F1, and per-class recall floor against ADR-0005 acceptance gates.
  - Zero-dependency open metric artifacts generated: `metrics.json` and `confusion_matrix.png`.
  - `export.py` compiles DINOv3 ViT-B/16 and ArcMargin head into self-contained TorchScript artifact `croplens_dinov3_vitb16_512.pt` (343.2 MB).
  - Parity verification confirms bit-exact eager vs. TorchScript equivalence ($\text{diff} = 0.00\text{e}+00 < 1.0\times 10^{-5}$).
  - Tests: `tests/test_evaluate_export.py` (3/3 passed).
- **Ticket #05: Foliar Diagnostic Engine with 3-View TTA, OOD Guardrail & Localized IPM Advisory** — **PASS**
  - `diagnostic_engine.py` implements `FoliarDiagnosticEngine` loading `croplens_dinov3_vitb16_512.pt`.
  - 3-view test-time augmentation ensembling (canonical resize, horizontal flip, slight central zoom) averaged in cosine embedding space (ADR-0013).
  - Calibrated out-of-distribution rejection floor ($\tau = 0.50$) detecting non-leaf/non-target inputs with standardized recapture guidance (ADR-0010).
  - Comprehensive `advisories.json` cataloging all 24 classes with bilingual Tagalog/English vernacular names and tiered cultural, organic, and chemical IPM remedies (ADR-0011).
  - Tests: `tests/test_diagnostic_engine.py` (4/4 passed).
- **Ticket #06: Unified FastAPI Diagnostic Service with Image Ingestion & Client Compression Contract** — **PASS**
  - `server.py` implements production REST API endpoints: `POST /api/predict` (multipart upload accepting client-compressed JPEG/PNG up to 768px, returning full ADR-0011 diagnostic schema) and `GET /api/health` (uptime, artifact status, hardware device).
  - Robust error handling for invalid/corrupted files, empty uploads, and non-image payloads (HTTP 400/422/503).
  - Tests: `tests/test_server.py` (6/6 passed).
- **Ticket #07: Offline-First Mobile PWA with Pending Diagnosis Queue & Static Asset Hosting** — **PASS**
  - High-contrast, mobile-responsive PWA in `static/` (`index.html`, `app.js`, `styles.css`) supporting camera capture and gallery file selection.
  - Client-side HTML5 Canvas compression resizing photos to max 768px before transmission.
  - Service Worker (`static/sw.js`) and manifest (`static/manifest.json`) providing offline shell caching and installability.
  - IndexedDB Pending Diagnosis Queue (`croplens_db`) persisting offline captures and auto-syncing with `POST /api/predict` upon network recovery.
  - Unified server process hosting static PWA assets alongside API endpoints.
  - Tests: `tests/test_pwa.py` (5/5 passed).

#### 3. Verification Commands & Test Results
- Command: `python -m pytest tests/ -v` (Python 3.14.6, PyTorch 2.14.1+cpu, FastAPI 0.135.1)
- Result: **27 passed, 0 failed** in 18.09s across all 6 test modules:
  - `tests/test_prepare_manifest.py`: 4 passed
  - `tests/test_train.py`: 5 passed
  - `tests/test_evaluate_export.py`: 3 passed
  - `tests/test_diagnostic_engine.py`: 4 passed
  - `tests/test_server.py`: 6 passed
  - `tests/test_pwa.py`: 5 passed

#### 4. Delivered Files
- Core pipelines: `prepare_manifest.py`, `train.py`, `evaluate.py`, `export.py`, `diagnostic_engine.py`, `server.py`, `dataset.py`
- Neural architecture: `models/dinov3.py`, `models/classifier.py`
- Artifacts & data: `manifest.csv`, `advisories.json`, `croplens_dinov3_vitb16_512.pt`, `checkpoints/best_model.pth`, `checkpoints/best_classifier.pth`, `metrics.json`, `confusion_matrix.png`
- Static mobile PWA: `static/index.html`, `static/app.js`, `static/styles.css`, `static/sw.js`, `static/manifest.json`, `static/icon-192.png`, `static/icon-512.png`
- Comprehensive test suite: `tests/test_prepare_manifest.py`, `tests/test_train.py`, `tests/test_evaluate_export.py`, `tests/test_diagnostic_engine.py`, `tests/test_server.py`, `tests/test_pwa.py`

#### 5. Leftovers & Follow-ups
- TBD / Revisit items: 0 unhandled items found across spec and tickets.
- All 6 implementation issues (#02–#07) are verified and resolved.
- Conclusion: Spec #01 is fully implemented, verified green, and approved for closure.



## Answer

