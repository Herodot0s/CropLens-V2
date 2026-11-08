text = """# 2. Proposed System

To resolve the systemic failures of traditional agricultural diagnostics and the operational limitations of cloud-dependent mobile applications, this project proposes **CropLens V2: An Integrated Web-Based Plant Disease Diagnosis and Remediation Advisory System for Okra, Tomato, and Eggplant**. CropLens V2 represents an integrated, multi-tiered software architecture uniting edge-optimized deep vision transformers, multimodal generative artificial intelligence, resilient client-side Progressive Web Application (PWA) engineering, and secure relational database telemetry.

### 2.1 Features and Requirements of the Proposed System

#### 2.1.1 Features
1. **Automated Vision Transformer Foliar Classification:** High-precision classification of foliar leaf imagery across 24 discrete diagnostic classes (covering 21 foliar pathology and arthropod pest conditions plus 3 healthy leaf controls across Okra, Tomato, and Eggplant). The vision backbone is powered by a fine-tuned DINOv3 / DINOv2 ViT-B/16 model operating on high-resolution $512 \\times 512$ pixel inputs with 2D Axial Rotary Position Embeddings (RoPE).
2. **Out-of-Distribution (OOD) Hyperspherical Guardrail:** An automated anomaly rejection mechanism based on cosine similarity metric space projection (threshold $\\tau = 0.50$). The system evaluates whether an incoming image lies within the learned hyperspherical manifold of Okra, Tomato, or Eggplant leaf foliage. If non-leaf objects, soil, weed flora, human hands, or corrupt files are submitted, the system withholds classification and instructs the user to reposition the target leaf.
3. **Three-Tiered Integrated Pest Management (IPM) Protocols:** Every verified diagnosis automatically queries a structured agronomic advisory knowledge base, presenting three progressive remediation tiers:
   - *Tier 1: Cultural Management:* Non-chemical physical practices such as canopy thinning, infected foliar rogueing, furrow irrigation sanitization, spacing enlargement, and non-host crop rotation.
   - *Tier 2: Organic Bio-rationals:* Preparations utilizing natural botanical extracts (e.g., cold-pressed neem oil at 5 mL/L, aqueous chili-garlic extract, potassium bicarbonate) and conservation of indigenous predatory insects (e.g., ladybird beetles, predatory mites).
   - *Tier 3: Chemical Interventions:* Targeted chemical recommendations cross-referenced against official Philippine Department of Agriculture (DA) and Fertilizer and Pesticide Authority (FPA) regulatory registrations, specifying exact active ingredients (e.g., Mancozeb, Azoxystrobin, Imidacloprid), application thresholds, and pre-harvest intervals (PHI).
4. **Bilingual Agronomic Localization (English & Filipino/Tagalog):** Instantaneous language toggle across all user-facing diagnostic outputs, symptom profiles, and remediation cards. Technical pathological conditions are paired with accepted Filipino vernacular designations (e.g., *Maagang Salot ng Kamatis*, *Batik sa Dahon ng Talong*, *Halamanong Kuto*, *Luksong Hanip ng Talong*, *Kuping Amag sa Okra*), bridging the comprehension divide for local vegetable farmers.
5. **Confidence-Gated Hybrid Cloud Verification Cascade:** A multi-tier execution pipeline that dynamically routes diagnostic requests based on classification certainty. Scans achieving confidence $\\ge 0.75$ are resolved instantly on the local inference engine. Ambiguous or low-margin foliar symptoms (confidence $< 0.75$) are automatically escalated to Google Gemini 2.5 Flash for multimodal visual differential diagnosis, achieving optimal diagnostic reliability while avoiding 91.7% of recurring cloud API expenses.
6. **Offline-First PWA Architecture with Pending Queue:** Progressive Web App engineering leveraging Service Workers and client-side IndexedDB persistence. When operating in remote agricultural fields lacking cellular data, the system stores captured leaf imagery, timestamps, and crop contexts within a localized `PendingDiagnoses` queue, automatically synchronizing pending records to the central database upon network re-establishment.
7. **Botanical Physical Symptom Profiling:** Displays an objective physical symptom inspection checklist across five morphological criteria: lesion spot diameter, presence of chlorotic halo, concentric ring patterns, active sporulation signs, and textural leaf changes (e.g., paper-like brittleness or upward curling).
8. **Historical Diagnostic Telemetry & Digital Prescription Card:** Authenticated urban farmers and extension workers can review longitudinal diagnostic timelines, inspect timestamped photographic records, log field recovery progress, and export digital diagnostic prescription cards for record-keeping and agricultural cooperative reporting.
9. **Role-Based Campus & Regional Surveillance Dashboard:** A centralized administrative interface providing agricultural extension administrators with aggregated disease incidence metrics, crop-level distribution charts, geographic cluster analysis, and real-time inference latency telemetry.

#### 2.1.2 Knowledge Requirements
* **Farmer / End-User:** Basic functional literacy in operating a smartphone or tablet web browser. Users require minimal training to launch the application, grant camera permissions, frame a single diseased leaf within the on-screen reticle under natural daylight, and interpret the color-coded three-tiered remediation recommendations.
* **Agricultural Extension Worker / Agronomist:** Comprehensive knowledge of plant pathology, symptom morphology, and Integrated Pest Management (IPM). Extension personnel utilize the system to validate borderline diagnoses, review botanical symptom profiles, update remediation active ingredients in compliance with DA-BPI advisories, and monitor community-wide disease trends.
* **System Engineering & Maintenance Team:** Technical proficiency in TypeScript, React, and Next.js 14 (App Router) for frontend and gateway development; Python, PyTorch, and TorchScript JIT for computer vision model inference; Supabase, PostgreSQL 15, and Prisma ORM for relational data modeling and Row Level Security (RLS) enforcement; and Linux system administration (Uvicorn, Nginx, Docker) for production deployment.

#### 2.1.3 Software Requirements
* **Client Frontend Framework:** Next.js 14 (React 18, App Router architecture) utilizing TypeScript, Tailwind CSS for responsive mobile-first UI styling, and Ark UI / shadcn/ui accessible component primitives.
* **Progressive Web App (PWA) Engine:** Custom Service Worker implementation paired with Workbox for static asset precaching, cache-first runtime routing, and the browser IndexedDB API (via `idb` wrapper) for client-side offline queue persistence.
* **Inference Server Framework:** FastAPI (Python 3.10+) asynchronous ASGI REST API service providing high-concurrency HTTP endpoints (`/api/predict`, `/api/health`, `/api/verify`).
* **Deep Learning & Computer Vision Runtime:** PyTorch 2.x, TorchScript JIT runtime for optimized C++ graph execution, torchvision 0.15+, and Pillow (PIL) for high-performance tensor transformations.
* **Foundation Vision Model:** DINOv3 / DINOv2 Vision Transformer (ViT-B/16 backbone, 86M parameters) fine-tuned at $512 \\times 512$ resolution with 2D Axial Rotary Position Embedding (RoPE) and a hyperspherical Sub-Center ArcMargin metric head.
* **Multimodal Generative AI Service:** Google Gemini 2.5 Flash REST API accessed via the Google GenAI Python SDK (`google-genai`), utilized as the secondary tier of the confidence-gated cascade for differential diagnosis.
* **Relational Database Management System:** Supabase PostgreSQL 15 enterprise database platform, utilizing PgBouncer transaction connection pooling (port 6543) for serverless API routes and direct connection pooling (port 5432) for schema migrations.
* **Object-Relational Mapping (ORM):** Prisma ORM 5.x generating strongly typed TypeScript client interfaces mapped directly to PostgreSQL database schemas.
* **Cloud Storage:** Supabase Storage S3-compliant object bucket (`scan-images`) secured via Row Level Security (RLS) storage policies.
* **Identity & Access Management:** Supabase Auth (GoTrue) delivering secure JSON Web Token (JWT) session management, supporting role-based access control (`urban_farmer` vs. `admin`).
* **Web Server & Reverse Proxy:** Uvicorn ASGI server managed via systemd process supervisor, fronted by Nginx reverse proxy handling SSL/TLS termination, HTTP/2 multiplexing, and Gzip/Brotli payload compression.

#### 2.1.4 Hardware Requirements
* **End-User Client Devices:** Compatible with any standard smartphone, tablet, laptop, or desktop computer equipped with an integrated rear or front camera, HTML5-compliant web browser (Google Chrome, Apple Safari, Mozilla Firefox, Microsoft Edge), and minimum 2 GB RAM. The client UI is optimized for entry-level Android devices operating on low-end processors.
* **Inference Server (Production Host):** Cloud Virtual Private Server (VPS) or on-premise compute node configured with minimum 4 vCPUs (x86_64 architecture supporting AVX2 instruction sets), 8 GB System RAM, and 50 GB NVMe SSD storage. An optional dedicated GPU (e.g., NVIDIA T4, RTX 3060, or RTX 4060 with $\\ge 6$ GB VRAM) achieves sub-25 ms P95 inference latency, though CPU TorchScript inference operates efficiently within bounded response times (< 120 ms).
* **Model Training & Validation Workstation:** Dedicated deep learning workstation equipped with an AMD Ryzen 5 5600X CPU (6 cores, 12 threads @ 3.7 GHz), 32 GB DDR4-3200 RAM, an NVIDIA GeForce RTX 3070 GPU (8 GB GDDR6 VRAM, Compute Capability 8.6), and 1 TB PCIe 4.0 NVMe SSD.

### 2.2 Proposed Management Process
The operational lifecycle of the CropLens V2 system is structured into an eight-stage pipeline, depicted sequentially below:

```
+-------------------------------------------------------------------------+
|        STAGE 1: PROGRESSIVE WEB APP INITIALIZATION & SERVICE WORKER     |
|  - User navigates to CropLens URL on mobile browser.                   |
|  - Service Worker installs and caches UI shell, icons, and CSS assets.  |
|  - System registers offline fallback listeners and IndexedDB schemas.  |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|        STAGE 2: GUIDED CAMERA ACQUISITION & FOLIAR RETICLE ALIGNMENT     |
|  - User launches diagnostic camera within the responsive web view.     |
|  - On-screen bounding reticle guides user to position a single leaf.    |
|  - User captures photo or uploads uncompressed image from gallery.     |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|         STAGE 3: CLIENT-SIDE PREPROCESSING & BANDWIDTH OPTIMIZATION     |
|  - HTML5 Canvas inspects image dimensions and EXIF orientation.        |
|  - Image is proportionally downsampled to maximum dimension of 1024px. |
|  - Compressed into JPEG format at 85% quality, reducing cellular data   |
|    transfer by over 75% without compromising pathology features.       |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|           STAGE 4: CONNECTIVITY DETECTION & ADAPTIVE ROUTING            |
|  - Browser queries navigator.onLine and tests HTTP ping to gateway.     |
|  - IF OFFLINE: Binary payload is serialized and appended to IndexedDB   |
|    PendingDiagnoses queue with UTC timestamp. User is notified.         |
|  - IF ONLINE: Payload is packaged as multipart/form-data and dispatched |
|    via HTTPS POST to /api/predict.                                      |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|         STAGE 5: INGESTION, TENSOR NORMALIZATION & HIGH-RES RESIZING     |
|  - FastAPI receives multipart payload and validates MIME type.          |
|  - Image decoded into RGB PIL buffer; resized to 512x512 via bicubic    |
|    interpolation; normalized to ImageNet mean [0.485, 0.456, 0.406] and  |
|    standard deviation [0.229, 0.224, 0.225].                            |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|        STAGE 6: VISION TRANSFORMER INFERENCE & OOD HYPERSPHERICAL GATE  |
|  - Tensor dispatched to TorchScript DINOv3 ViT-B/16 inference graph.    |
|  - Extracted 768-dimensional L2-normalized foliar feature embedding.    |
|  - Sub-Center ArcMargin head computes cosine similarities across 24     |
|    class prototype centroids.                                           |
|  - IF max cosine similarity < 0.50 (OOD threshold):                     |
|    Execution halts immediately; returns Out-of-Distribution rejection.  |
|  - IF max cosine similarity >= 0.50: Passes to classification head.     |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|      STAGE 7: CONFIDENCE-GATED HYBRID CLOUD VERIFICATION CASCADE        |
|  - Primary class prediction and Softmax confidence score are evaluated. |
|  - IF confidence >= 0.75: Result is marked 'local_resolved'; bypasses   |
|    cloud API entirely, minimizing system latency and operating expense. |
|  - IF confidence < 0.75: Diagnostic payload is escalated to Google      |
|    Gemini 2.5 Flash API with specialized plant pathology prompt for     |
|    differential visual diagnosis. Final outcome is synthesized.         |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|        STAGE 8: REMEDIATION FORMULATION, LOCALIZATION & PERSISTENCE      |
|  - Result mapped to agronomic advisory database (advisories.json).      |
|  - Generates Cultural, Organic, and DA-registered Chemical remedies.   |
|  - System formats bilingual Tagalog/English UI presentation cards.     |
|  - Record asynchronously inserted into Supabase PostgreSQL database    |
|    (diagnostic_scans table) and leaf image uploaded to storage bucket.  |
|  - User views comprehensive diagnostic prescription card.             |
+-------------------------------------------------------------------------+
```

### 2.3 Database Deployment Architecture

The system deployment architecture is engineered as an enterprise-grade, decoupled multi-tier topology designed for scalability, zero-trust security, and high-availability operational resilience:

```
+=======================================================================================================+
|                                        CLIENT TIER (PWA)                                              |
|                                                                                                       |
|   +------------------------------------+             +--------------------------------------------+   |
|   |   Mobile Browser (Chrome / Safari) |             |     Service Worker / Storage Subsystem     |   |
|   |  - Next.js 14 React UI Shell       |             |  - CacheStorage (Static HTML/CSS/JS/Icons) |   |
|   |  - Foliar Alignment Camera Reticle | <---------> |  - IndexedDB ('croplens_db')               |   |
|   |  - Client Downsampling (1024px)    |             |    - ObjectStore: 'PendingDiagnoses'       |   |
|   |  - Bilingual Tagalog/English Views |             |    - ObjectStore: 'OfflineAdvisories'      |   |
|   +------------------------------------+             +--------------------------------------------+   |
+=======================================================================================================+
                                     |
                         HTTPS (Port 443 / TLS 1.3)
                         JSON Web Tokens (JWT Bearer)
                                     v
+=======================================================================================================+
|                                    EDGE GATEWAY & WEB TIER                                            |
|                                                                                                       |
|   +------------------------------------+             +--------------------------------------------+   |
|   |       Nginx Reverse Proxy          |             |       Next.js 14 Server (Node.js 20)       |   |
|   |  - SSL/TLS Termination             | ----------> |  - App Router Architecture                 |   |
|   |  - Brotli & Gzip Compression       |             |  - Server Actions & Edge Route Handlers    |   |
|   |  - Rate Limiting (100 req/min)     |             |  - Prisma ORM 5.x Client Engine            |   |
|   +------------------------------------+             +--------------------------------------------+   |
+=======================================================================================================+
                         |                                                     |
             Internal Proxy (Port 8000)                             PostgreSQL (Port 6543 / 5432)
             multipart/form-data POST                               Supabase SSL / Connection Pool
                         v                                                     v
+================================================+   +==================================================+
|             INFERENCE SERVER TIER              |   |             DATABASE & STORAGE TIER              |
|                                                |   |                                                  |
|   +----------------------------------------+   |   |   +------------------------------------------+   |
|   |    FastAPI Asynchronous Web Engine     |   |   |   |        Supabase PostgreSQL 15            |   |
|   |  - Python 3.10+ ASGI Application       |   |   |   |  - Port 6543: PgBouncer Transaction Pool |   |
|   |  - Endpoints: /api/predict, /api/health|   |   |   |  - Port 5432: Direct Migration Session   |   |
|   +----------------------------------------+   |   |   |  - Row Level Security (RLS) Policies     |   |
|                        |                       |   |   |  - Security Definer Admin Functions      |   |
|                        v                       |   |   +------------------------------------------+   |
|   +----------------------------------------+   |   |                        |                         |
|   |     PyTorch TorchScript JIT Runtime    |   |   |                        v                         |
|   |  - DINOv3 ViT-B/16 (512x512, 2D RoPE)  |   |   |   +------------------------------------------+   |
|   |  - Sub-Center ArcMargin Metric Head    |   |   |   |     Supabase Storage Object Engine       |   |
|   |  - Hyperspherical OOD Filter (tau=0.50)|   |   |   |  - S3-Compliant 'scan-images' Bucket     |   |
|   |  - Local Execution (< 25 ms Latency)   |   |   |   |  - Public Read / Authenticated Write     |   |
|   +----------------------------------------+   |   |   +------------------------------------------+   |
+================================================+   +==================================================+
                         |
           Confidence < 0.75 Escalation
           HTTPS REST API (gRPC over HTTP/2)
                         v
+=======================================================================================================+
|                                      CLOUD VERIFIER TIER                                              |
|                                                                                                       |
|   +-----------------------------------------------------------------------------------------------+   |
|   |                             Google Cloud AI Platform                                          |   |
|   |  - Google Gemini 2.5 Flash Multimodal Vision-Language Model Service                           |   |
|   |  - Differential Folio-Pathology Diagnostic Reasoning & Fallback Disambiguation                |   |
|   |  - Automated Escalation Triggered on Low-Confidence Borderline Scans (< 0.75)                 |   |
|   +-----------------------------------------------------------------------------------------------+   |
+=======================================================================================================+
```

### 2.4 Data Model and Dictionary

#### 2.4.1 Entity Relationship Diagram (ERD)
The CropLens V2 conceptual and logical data model is designed to maintain relational integrity, high query concurrency, and strict user privacy. The schema is organized around five core entities:
1. **USERS (PROFILES):** Represents authenticated users of the system. In Supabase PostgreSQL, this entity maps to `public.profiles` and shares a one-to-one relationship with `auth.users(id)` via cascading foreign key deletion. It records the user's full name, email address, role designation (`urban_farmer` or `admin`), and account creation timestamps.
2. **CROPS:** Catalogs the target botanical species supported by the diagnostic engine: Okra (*Abelmoschus esculentus*), Tomato (*Solanum lycopersicum*), and Eggplant (*Solanum melongena*). It stores standard common names, botanical Latin nomenclature, and Tagalog vernacular names.
3. **FOLIAR_CONDITIONS:** Represents the 24 discrete diagnostic classes classified by the vision transformer. Each condition is child to a parent crop via foreign key `crop_id` (1:M relationship), defining the disease name, pathogen scientific name, clinical pathological description, and five morphological symptom attributes (spot diameter, chlorotic halo, concentric rings, sporulation, and leaf texture).
4. **DIAGNOSIS_LOGS (DIAGNOSTIC_SCANS):** Represents each individual leaf scan event. Each scan is child to an authenticated user via `user_id` (1:M relationship) and logs the leaf image storage URL, crop context, predicted condition, vernacular label, statistical confidence score, Out-of-Distribution flag (`is_ood`), verifier cascade execution status (`verifier_used`, `verification_status`), diagnostic rationale, and execution timestamps.
5. **REMEDIATION_ADVISORIES:** Stores the structured Three-Tiered Integrated Pest Management (IPM) guidelines corresponding to each foliar condition (1:1 relationship with `FOLIAR_CONDITIONS`). It records detailed Cultural, Organic, and DA-registered Chemical remedies in both English and Filipino/Tagalog text strings.

#### 2.4.2 Relational Model
The formal mathematical relational model specifying entity relations, primary keys (`PK`), and foreign keys (`FK`) is formulated as follows:

* **USERS** (<u>user_id</u>, email, full_name, role, created_at, updated_at)
* **CROPS** (<u>crop_id</u>, crop_name_en, crop_name_fil, scientific_name)
* **FOLIAR_CONDITIONS** (<u>condition_id</u>, *crop_id*, condition_name_en, condition_name_fil, scientific_name, pathogen_type, clinical_description_en, clinical_description_fil, spot_diameter, chlorotic_halo, concentric_rings, sporulation, leaf_texture)
  - *Foreign Key:* `crop_id` references **CROPS**(<u>crop_id</u>) ON DELETE CASCADE
* **DIAGNOSIS_LOGS** (<u>scan_id</u>, *user_id*, image_url, storage_path, crop_context, predicted_crop, predicted_condition, vernacular_name, confidence, is_ood, top_diagnoses, remediation, verifier_used, verification_status, diagnostic_rationale, is_synced_offline, created_at)
  - *Foreign Key:* `user_id` references **USERS**(<u>user_id</u>) ON DELETE CASCADE
* **REMEDIATION_ADVISORIES** (<u>advisory_id</u>, *condition_id*, cultural_remedy_en, cultural_remedy_fil, organic_remedy_en, organic_remedy_fil, chemical_remedy_en, chemical_remedy_fil, da_approved_active_ingredients, last_updated)
  - *Foreign Key:* `condition_id` references **FOLIAR_CONDITIONS**(<u>condition_id</u>) ON DELETE CASCADE

#### 2.4.3 Data Dictionaries

##### Table 1: USERS (PROFILES)
The `profiles` table stores extended account metadata for authenticated system users, synchronized directly with Supabase Auth.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique user identifier | UUID | 16 | RFC 4122 UUID | None | Yes | Yes | Yes | Yes (auth.users) |
| `email` | Registered email address | VARCHAR | 255 | Standard email format | None | Yes | Yes | No | No |
| `full_name` | User's full name | VARCHAR | 150 | Alphanumeric text | None | No | No | No | No |
| `role` | System authorization role | VARCHAR | 20 | 'urban_farmer', 'admin' | 'urban_farmer'| Yes | No | No | No |
| `created_at` | Account creation timestamp | TIMESTAMPTZ | 8 | ISO 8601 with timezone | CURRENT_TIMESTAMP | Yes | No | No | No |
| `updated_at` | Last account update timestamp| TIMESTAMPTZ | 8 | ISO 8601 with timezone | CURRENT_TIMESTAMP | Yes | No | No | No |

##### Table 2: CROPS
The `crops` table catalogs the three target agricultural vegetable crops supported by CropLens V2.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `crop_id` | Unique crop sequence ID | SERIAL | 4 | Integer (1, 2, 3) | Auto-increment | Yes | Yes | Yes | No |
| `crop_name_en` | English crop common name | VARCHAR | 50 | 'Okra', 'Tomato', 'Eggplant'| None | Yes | Yes | No | No |
| `crop_name_fil`| Filipino vernacular crop name| VARCHAR | 50 | 'Okra', 'Kamatis', 'Talong' | None | Yes | Yes | No | No |
| `scientific_name`| Botanical scientific binomial| VARCHAR | 100 | Genus species italicized | None | Yes | Yes | No | No |

##### Table 3: FOLIAR_CONDITIONS
The `foliar_conditions` table defines the 24 discrete pathological classes, morphological symptom profiles, and causal pathogens.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `condition_id` | Unique diagnostic class index| INT | 4 | Integer (0 to 23) | None | Yes | Yes | Yes | No |
| `crop_id` | Parent crop identifier | INT | 4 | Integer references crops | None | Yes | No | No | Yes (crops) |
| `condition_name_en`| English condition title | VARCHAR | 100 | Standard pathology name | None | Yes | No | No | No |
| `condition_name_fil`| Filipino vernacular title | VARCHAR | 100 | Vernacular pathology name | None | Yes | No | No | No |
| `scientific_name`| Pathogen scientific binomial | VARCHAR | 150 | Pathogen taxonomy | None | No | No | No | No |
| `pathogen_type` | Pathogen etiology category | VARCHAR | 30 | 'Fungal', 'Bacterial', 'Viral', 'Insect Pest', 'Healthy' | None | Yes | No | No | No |
| `clinical_description_en`| English clinical summary | TEXT | Variable | Detailed medical description| None | Yes | No | No | No |
| `clinical_description_fil`| Filipino clinical summary | TEXT | Variable | Detailed Filipino description| None | Yes | No | No | No |
| `spot_diameter` | Physical lesion spot size | VARCHAR | 100 | Millimeter / spread description| None | No | No | No | No |
| `chlorotic_halo` | Presence of yellowing margin | VARCHAR | 100 | Morphological description | None | No | No | No | No |
| `concentric_rings`| Target-like zonation pattern | VARCHAR | 100 | 'Present', 'Absent', etc. | None | No | No | No | No |
| `sporulation` | Visual fungal signs or mold | VARCHAR | 100 | Signs of fruiting structures | None | No | No | No | No |
| `leaf_texture` | Foliar textural deformation | VARCHAR | 100 | 'Brittle', 'Curled', etc. | None | No | No | No | No |

##### Table 4: DIAGNOSIS_LOGS (DIAGNOSTIC_SCANS)
The `diagnostic_scans` table logs every leaf inference event executed by users across the web platform.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique diagnostic scan ID | UUID | 16 | RFC 4122 UUID | gen_random_uuid()| Yes | Yes | Yes | No |
| `user_id` | Authenticated scanning user | UUID | 16 | UUID references profiles | None | Yes | No | No | Yes (profiles)|
| `image_url` | Full HTTP storage bucket URL | TEXT | Variable | Valid URL string | None | Yes | No | No | No |
| `storage_path` | S3 bucket relative object key | TEXT | Variable | e.g., 'scans/user/img.jpg' | None | No | No | No | No |
| `crop_context` | User selected crop filter | VARCHAR | 20 | 'auto', 'okra', 'tomato', 'eggplant'| 'auto' | Yes | No | No | No |
| `predicted_crop` | Model predicted crop genus | VARCHAR | 50 | 'Okra', 'Tomato', 'Eggplant'| None | Yes | No | No | No |
| `predicted_condition`| Primary diagnosed pathology | VARCHAR | 100 | Canonical condition title | None | Yes | No | No | No |
| `vernacular_name` | Filipino vernacular disease name| VARCHAR | 100 | Tagalog disease string | None | No | No | No | No |
| `confidence` | Model confidence probability | FLOAT8 | 8 | Floating point (0.0 to 1.0) | None | Yes | No | No | No |
| `is_ood` | Out-of-Distribution status flag | BOOLEAN | 1 | TRUE / FALSE | FALSE | Yes | No | No | No |
| `top_diagnoses` | Top-3 ranked candidate classes| JSONB | Variable | Structured JSON array | '[]'::jsonb | Yes | No | No | No |
| `remediation` | Prescribed 3-tiered IPM actions | JSONB | Variable | Structured JSON object | '{}'::jsonb | Yes | No | No | No |
| `verifier_used` | Cloud cascade invocation flag | BOOLEAN | 1 | TRUE / FALSE | FALSE | Yes | No | No | No |
| `verification_status`| Verification resolution state | VARCHAR | 30 | 'local_resolved', 'cloud_verified' | 'local_resolved' | Yes | No | No | No |
| `diagnostic_rationale`| Explanatory text from verifier| TEXT | Variable | Descriptive paragraph | None | No | No | No | No |
| `is_synced_offline`| Record staged from offline PWA| BOOLEAN | 1 | TRUE / FALSE | FALSE | Yes | No | No | No |
| `created_at` | Timestamp of scan execution | TIMESTAMPTZ | 8 | ISO 8601 with timezone | CURRENT_TIMESTAMP | Yes | No | No | No |

##### Table 5: REMEDIATION_ADVISORIES
The `remediation_advisories` table maintains the localized Integrated Pest Management protocols for each foliar condition.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `advisory_id` | Unique advisory identifier | SERIAL | 4 | Auto-increment integer | Auto-increment | Yes | Yes | Yes | No |
| `condition_id` | Associated pathology condition | INT | 4 | Integer references condition| None | Yes | Yes | No | Yes (condition)|
| `cultural_remedy_en`| English cultural protocols | TEXT | Variable | Actionable agronomic steps | None | Yes | No | No | No |
| `cultural_remedy_fil`| Filipino cultural protocols | TEXT | Variable | Hakbang sa pamamahala | None | Yes | No | No | No |
| `organic_remedy_en` | English organic treatments | TEXT | Variable | Botanical / biological sprays| None | Yes | No | No | No |
| `organic_remedy_fil` | Filipino organic treatments | TEXT | Variable | Organikong pamuksa | None | Yes | No | No | No |
| `chemical_remedy_en`| English chemical interventions| TEXT | Variable | Registered chemical actives | None | Yes | No | No | No |
| `chemical_remedy_fil`| Filipino chemical interventions| TEXT | Variable | Kemikal na lunas | None | Yes | No | No | No |
| `da_approved_active_ingredients`| Official DA-BPI active chemicals| TEXT | Variable | Active ingredient list | None | No | No | No | No |
| `last_updated` | Last agronomic review date | TIMESTAMPTZ | 8 | ISO 8601 with timezone | CURRENT_TIMESTAMP | Yes | No | No | No |
"""
