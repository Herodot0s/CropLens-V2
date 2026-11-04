text = """# 3. Detailed Design

This chapter establishes the technical specifications, development controls, formal objectives, boundary constraints, modular execution logic, and deployment configurations governing the implementation of CropLens V2.

### 3.1 Management Requirements
To ensure software reliability, operational security, and maintainability across the software lifecycle, the following management controls are enforced:
1. **Unified Development Standards:** Frontend development strictly adheres to TypeScript 5.x and Next.js 14 App Router patterns. Backend vision inference services are written in Python 3.10+ following PEP 8 style standards, with automated unit and regression testing enforced via `pytest`.
2. **Containerization & Process Supervision:** In production environments, the FastAPI inference service is supervised via `systemd` with automatic restart policies and resource memory bounds. The Next.js web application is built as a standalone Node.js production server fronted by Nginx.
3. **Continuous Health & Latency Telemetry:** The backend exposes an asynchronous `/api/health` monitoring endpoint. The endpoint continuously validates the PyTorch TorchScript JIT execution graph, verifies GPU VRAM allocation or CPU thread pools, and reports real-time inference latency to ensure adherence to system service level agreements (SLAs).
4. **Database Security & Row Level Security (RLS):** All interactions with Supabase PostgreSQL are strictly governed by PostgreSQL Row Level Security (RLS) policies. To eliminate recursion vulnerabilities and performance bottlenecks, RLS policies evaluate `(SELECT auth.uid())` once per query rather than per row. Dedicated `SECURITY DEFINER` functions with search path pinning (`public.is_admin()`) protect administrative queries. All user diagnostic scans are isolated such that regular users can only query, insert, or update records matching their authenticated user UUID, while administrative users possess campus-wide read authorization.

### 3.2 Objectives

#### 3.2.1 General Objective
To design, implement, and validate an integrated, web-based foliar plant disease diagnostic and multi-tiered remediation advisory system for Okra (*Abelmoschus esculentus*), Tomato (*Solanum lycopersicum*), and Eggplant (*Solanum melongena*) utilizing deep vision transformers and generative artificial intelligence to support Philippine vegetable production.

#### 3.2.2 Specific Objectives
1. **Dataset Engineering & Stratified Curation:** To curate, verify, and stratify a leak-free multi-crop foliar image dataset comprising 24 discrete classes (21 pathological conditions and 3 healthy controls) across Okra, Tomato, and Eggplant, ensuring strict patient-level separation across training, validation, and testing splits.
2. **Vision Transformer Training & Optimization:** To fine-tune a foundation Vision Transformer (DINOv3 / DINOv2 ViT-B/16) at high resolution ($512 \\times 512$ pixels) using 2D Axial Rotary Position Embedding (RoPE), foliar-safe data augmentations, square-root class balancing, and a hyperspherical Sub-Center ArcMargin metric head to achieve $> 90\\%$ diagnostic accuracy.
3. **Out-of-Distribution (OOD) Metric Guardrail:** To engineer an anomaly detection gate using cosine similarity projection against learned class prototypes, automatically rejecting non-crop foliage, background debris, and corrupted images below a similarity threshold of $\\tau = 0.50$.
4. **Agronomic Advisory Formulation & Vernacular Localization:** To establish a structured Three-Tiered Integrated Pest Management (IPM) knowledge base providing Cultural, Organic, and DA-registered Chemical remedies paired with Filipino (Tagalog) vernacular translations.
5. **Progressive Web App (PWA) Offline Deployment:** To build an offline-first mobile web application featuring client-side resolution downsampling (1024px), Service Worker caching, and an IndexedDB-backed `PendingDiagnoses` queue to guarantee field usability in rural connectivity deserts.
6. **System Evaluation & Benchmark Validation:** To empirically validate the end-to-end system against real-world test sets, verifying inference latency ($< 25$ ms SLA), VRAM efficiency ($< 1$ GB), black-box operational stability, and database query accuracy across 10 specialized management reports.

### 3.3 Scope and Limitations

#### 3.3.1 Scope
* **Target Botanical Crops:** The diagnostic scope is restricted exclusively to three commercially and nutritionally vital vegetable crops in the Philippines: Okra (*Abelmoschus esculentus*), Tomato (*Solanum lycopersicum*), and Eggplant (*Solanum melongena*).
* **Foliar Vegetative Boundary:** The system evaluates foliar tissues (leaf blades, petioles, and foliar margins). It specifically identifies leaf spots, blights, powdery mildews, foliar wilts, viral mosaics, and insect feeding symptoms.
* **Diagnostic Class Taxonomy:** The classification taxonomy encompasses 24 discrete diagnostic classes:
  - *Okra (6 classes):* Alternaria Leaf Spot, Cercospora Leaf Spot, Downy Mildew, Healthy Leaf, Leaf Curl Virus, Phyllosticta Leaf Spot.
  - *Tomato (10 classes):* Bacterial Spot, Early Blight, Healthy Leaf, Late Blight, Leaf Mold, Mosaic Virus, Septoria Leaf Spot, Spider Mites, Target Spot, Yellow Leaf Curl Virus.
  - *Eggplant (8 classes):* Aphids, Cercospora Leaf Spot, Flea Beetles, Fresh Healthy Leaf, Leaf Wilt, Phytophthora Blight, Powdery Mildew, Tobacco Mosaic Virus.
* **Integrated Pest Management (IPM) Protocols:** Every diagnosed condition yields actionable, tiered remediation countermeasures (Cultural, Organic, Chemical) verified against the regulatory guidelines of the Philippine Department of Agriculture (DA) and the Fertilizer and Pesticide Authority (FPA).
* **Bilingual Vernacular Output:** All user-facing clinical summaries, physical symptom descriptions, and remediation instructions provide instantaneous toggling between English and Filipino/Tagalog.
* **Cross-Platform PWA Delivery:** Delivered through a responsive web application optimized for mobile smartphone displays, fully functional across modern mobile web browsers without requiring native app store downloads.

#### 3.3.2 Limitations
* **Pre-Symptomatic / Latent Infection Boundary:** The vision model identifies diseases exclusively once visible morphological alterations (e.g., chlorosis, necrosis, haloing, leaf deformation, or pest colonies) have physically manifested on the leaf blade. It cannot detect internal, latent, or pre-symptomatic viral or fungal incubations.
* **Image Quality & Optical Degradation:** The diagnostic accuracy is contingent upon adequate optical fidelity. Extreme motion blur, severe lens distortion, intense specular glare, or severe underexposure will trigger the Out-of-Distribution (OOD) guardrail, requiring the user to recapture the photograph.
* **Network Requirement for Dynamic Generative AI Synthesis:** While edge Vision Transformer inference, OOD gating, and baseline three-tiered advisories operate fully offline on the client or local server, dynamic conversational explanations powered by Google Gemini 2.5 Flash require active internet connectivity.
* **Single-Leaf Macro Framing:** The vision engine is optimized for individual, focused leaf photographs where the primary leaf fills at least 60% of the image frame. It is not designed for wide-area drone canopy surveillance or mixed-crop field photography.
* **Non-Foliar Pathologies Excluded:** The system does not diagnose root-knot nematodes, underground tuber rot, vascular stem split, or post-harvest fruit storage blemishes.

### 3.4 Process and Control

#### Module 1: Foliar Image Acquisition and Preprocessing
* **CONTROL SPECIFICATIONS:**
  - *Input Restrictions:* Accepts standard image MIME formats (`image/jpeg`, `image/png`, `image/webp`). Non-image files, executable scripts, and corrupt file headers are rejected at the edge gateway with an HTTP 415 (Unsupported Media Type) response.
  - *Payload Size Limits:* Maximum raw upload payload is restricted to 15 MB.
  - *Client-Side Downsampling:* An HTML5 Canvas pipeline inspects captured images. If the maximum dimension exceeds 1024 pixels, the image is proportionally resized and re-encoded as JPEG at 85% compression quality. This reduces cellular transmission size from ~5 MB to ~350 KB, accelerating upload speeds by 80% on weak 3G rural networks.
  - *EXIF Orientation Normalization:* Client Canvas logic parses EXIF metadata and applies rotation matrices to ensure leaves are presented in upright orientation prior to transmission.
* **PROCESS FLOW:**
  1. User triggers camera capture or selects a file from the device gallery.
  2. Canvas element receives the raw byte stream, reads EXIF tags, downsamples the image to $\\le 1024$ px, and converts it to a compressed Blob.
  3. A temporary Object URL is generated to render an instant local client preview.

#### Module 2: Vision Transformer Inference and Out-of-Distribution Guardrail
* **CONTROL SPECIFICATIONS:**
  - *Execution Engine:* PyTorch TorchScript JIT graph loaded into memory via `torch.jit.load('croplens_dinov3_vitb16_512.pt')`.
  - *Input Tensor Dimensions:* Exactly $[1, 3, 512, 512]$ float32 tensor normalized using ImageNet channel means $(\\mu = [0.485, 0.456, 0.406])$ and standard deviations $(\\sigma = [0.229, 0.224, 0.225])$.
  - *Interpolation Method:* Bicubic interpolation with antialiasing enabled to preserve microscopic necrotic margins and fungal spore textures.
  - *Out-of-Distribution (OOD) Threshold:* Cosine similarity threshold fixed at $\\tau = 0.50$.
  - *Angular Margin Head:* Sub-Center ArcMargin projection mapping feature embeddings onto a unit hypersphere ($S^{767}$), enforcing inter-class angular separation penalties.
* **PROCESS FLOW:**
  1. FastAPI receives multipart image upload and decodes bytes into an RGB PIL image.
  2. Transform pipeline resizes and normalizes the tensor to $[1, 3, 512, 512]$.
  3. TorchScript model performs forward inference pass under `torch.no_grad()`.
  4. The model extracts a 768-dimensional L2-normalized foliar feature embedding $f \\in \\mathbb{R}^{768}$.
  5. Cosine similarities between embedding $f$ and class centroid prototypes $W$ are computed: $S_i = \\cos(\\theta_i) = f^T W_i$.
  6. Maximum cosine similarity $S_{\\max} = \\max_i(S_i)$ is evaluated:
     - If $S_{\\max} < 0.50$, the system flags `is_ood = true`, halts disease classification, and returns an OOD rejection notice.
     - If $S_{\\max} \\ge 0.50$, the system applies Softmax over scaled cosine logits to produce class probabilities. Top-1 and top-3 candidate classes with corresponding confidence scores are returned.

#### Module 3: Three-Tiered Remediation Formulation and Cloud Verifier Cascade
* **CONTROL SPECIFICATIONS:**
  - *Confidence Cascade Threshold:* Fixed at $\\gamma = 0.75$.
  - *Local Resolution Criteria:* Diagnoses with confidence $\\ge 0.75$ and valid foliar margins are resolved locally, setting `verifier_used = false` and `verification_status = 'local_resolved'`.
  - *Cloud Escalation Criteria:* Diagnoses with confidence $< 0.75$, conflicting top-2 candidate probabilities (margin $< 0.15$), or severe lesion ambiguity trigger automated escalation to Google Gemini 2.5 Flash (`gemini-2.5-flash`), setting `verifier_used = true` and `verification_status = 'cloud_verified'`.
  - *Regulatory Validation:* Every chemical recommendation must specify active ingredients registered with the Philippine Department of Agriculture (DA-BPI) and Fertilizer and Pesticide Authority (FPA), accompanied by mandatory personal protective equipment (PPE) warnings and pre-harvest intervals (PHI).
* **PROCESS FLOW:**
  1. Diagnostic engine evaluates classification confidence score $C$.
  2. If $C < 0.75$, the image buffer and local top-3 candidate classes are dispatched via HTTPS to the Gemini 2.5 Flash API with a structured prompt requesting differential pathology verification.
  3. The synthesized outcome is mapped against the local agronomic advisory database (`advisories.json`).
  4. Remediation payloads are constructed across Cultural, Organic, and Chemical tiers.
  5. The complete diagnostic payload (crop, pathology, vernacular title, confidence, remediation tiers, physical symptom profile) is serialized to JSON and returned to the client.

#### Module 4: Offline Staging and Synchronization Management
* **CONTROL SPECIFICATIONS:**
  - *Client Storage Quota:* IndexedDB database `croplens_db` configured with object store `PendingDiagnoses`. Storage allocated must not exceed 50 MB.
  - *Network State Monitoring:* Uses `navigator.onLine` combined with active window event listeners (`window.addEventListener('online')` and `'offline'`).
  - *Queue Concurrency:* Background synchronization processes pending records sequentially using a FIFO (First-In, First-Out) pipeline to prevent network congestion upon reconnection.
* **PROCESS FLOW:**
  1. User initiates a diagnostic scan while device is offline.
  2. Client-side downsampled image Blob, user-selected crop context, and local UTC timestamp are packaged into an object:
     `{ id: UUID, imageBlob: Blob, cropContext: string, timestamp: ISO8601, status: 'pending' }`.
  3. Record is written to IndexedDB `PendingDiagnoses`.
  4. Client UI displays an informational notice: *\"Offline: Scan saved to pending queue. It will automatically upload when network is restored.\"*
  5. Upon network restoration (`online` event fires), the Service Worker wakes and triggers the background sync handler.
  6. The client retrieves pending items from IndexedDB, dispatches each via `multipart/form-data` to `/api/predict`, receives diagnostic outcomes, updates the local scan history, and purges the synced item from the pending queue.

### 3.5 System Configuration
The operational environment configuration is governed by strict network bindings, environment parameters, and hardware settings summarized in the tables below:

#### Production Server & Network Endpoints
| Component | Host / IP Binding | Port | Protocol | Purpose / Description |
| :--- | :--- | :--- | :--- | :--- |
| **Nginx Reverse Proxy** | `0.0.0.0` | `80`, `443` | HTTP, HTTPS (TLS 1.3)| Edge reverse proxy, SSL termination, static caching |
| **Next.js Web Server** | `127.0.0.1` | `3000` | HTTP | Node.js 20 production server, App Router SSR |
| **FastAPI Inference Server**| `127.0.0.1` | `8000` | HTTP / ASGI | Python ASGI backend, TorchScript model execution |
| **Supabase PgBouncer** | `aws-0-ap-southeast-1.pooler.supabase.com`| `6543` | PostgreSQL (SSL) | Transaction-mode connection pooler for API routes |
| **Supabase Direct DB** | `aws-0-ap-southeast-1.pooler.supabase.com`| `5432` | PostgreSQL (SSL) | Direct session connection for Prisma schema migrations|
| **Google Cloud AI API** | `generativelanguage.googleapis.com`| `443` | HTTPS (gRPC/REST)| Google Gemini 2.5 Flash cloud verifier endpoint |

#### Environment Variables Configuration (`.env`)
```bash
# Web Application & Database Configuration
NODE_ENV="production"
PORT=3000
NEXT_PUBLIC_APP_URL="https://croplens.qcu.edu.ph"

# Supabase PostgreSQL Connection Strings
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"

# Supabase Auth & Storage API Keys
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT_REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
NEXT_PUBLIC_STORAGE_BUCKET="scan-images"

# Computer Vision & Inference Configuration
INFERENCE_API_URL="http://127.0.0.1:8000"
MODEL_PATH="models/croplens_dinov3_vitb16_512.pt"
MODEL_INPUT_SIZE=512
OOD_COSINE_THRESHOLD=0.50
CASCADE_CONFIDENCE_THRESHOLD=0.75
DEVICE="cuda" # Falls back to "cpu" if CUDA is unavailable

# Generative AI Verifier Configuration
GEMINI_API_KEY="AIzaSyB..."
GEMINI_MODEL="gemini-2.5-flash"
VERIFIER_ADAPTER="gemini"
```
"""
