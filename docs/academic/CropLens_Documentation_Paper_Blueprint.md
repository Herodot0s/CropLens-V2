# QUEZON CITY UNIVERSITY COLLEGE OF COMPUTER STUDIES
## IPT102 - Integrative Programming And Technologies 2

---

# CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato and Eggplant Using DinoV2 and Gemini 2.5 Flash

**Project Members:**
- Sabinorio, Lhar Eric
- Bogay, Joshua M.
- Camu, Chrisjim C.
- Gregory, Marion Stephen
- Martinez, Carlos James A.
- Pahunang, Pamela S.
- Picoc, Bryan C.
- Rosal, Ronalyn B.
- Samar, Liezel Joy T.

**Project Adviser:**
- Marilou Mangrobang, MIT

---

## Table of Contents

- [Overview](#overview)
  - [System Name](#system-name)
  - [Purpose](#purpose)
  - [Key Features](#key-features)
  - [Target Users](#target-users)
  - [Impact](#impact)
- [Introduction](#introduction)
- [1. Analysis of Existing Solutions](#1-analysis-of-existing-solutions)
  - [1.1 Features](#11-features)
  - [1.2 Existing Management Process](#12-existing-management-process)
  - [1.3 Existing Deployment Architecture](#13-existing-deployment-architecture)
- [2. Proposed System](#2-proposed-system)
  - [2.1 Features and Requirements of the Proposed System](#21-features-and-requirements-of-the-proposed-system)
    - [2.1.1 Features](#211-features)
    - [2.1.2 Knowledge Requirements](#212-knowledge-requirements)
    - [2.1.3 Software Requirements](#213-software-requirements)
    - [2.1.4 Hardware Requirements](#214-hardware-requirements)
  - [2.2 Proposed Management Process](#22-proposed-management-process)
  - [2.3 Database Deployment Architecture](#23-database-deployment-architecture)
  - [2.4 Data Model and Dictionary](#24-data-model-and-dictionary)
    - [2.4.1 Entity Relationship Diagram (ERD)](#241-entity-relationship-diagram-erd)
    - [2.4.2 Relational Model](#242-relational-model)
    - [2.4.3 Data Dictionaries](#243-data-dictionaries)
- [3. Detailed Design](#3-detailed-design)
  - [3.1 Management Requirements](#31-management-requirements)
  - [3.2 Objectives](#32-objectives)
    - [3.2.1 General Objective](#321-general-objective)
    - [3.2.2 Specific Objectives](#322-specific-objectives)
  - [3.3 Scope and Limitations](#33-scope-and-limitations)
  - [3.4 Process and Control](#34-process-and-control)
  - [3.5 System Configuration](#35-system-configuration)
- [4. Prototype](#4-prototype)
- [5. Test Cases and Test Results](#5-test-cases-and-test-results)

---

# Overview

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> The Overview acts as the executive summary of the system. In this section, your team must define the formal system identity, its primary agricultural problem-solving purpose, high-level capabilities, beneficiaries, and tangible societal/economic impact. Do not include implementation-level code here; focus on value proposition and functionality.

### System Name
**CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Advisory System for Okra, Tomato, and Eggplant Using Computer Vision and Generative AI**

### Purpose
To develop and deploy an accessible, mobile-first, and offline-capable diagnostic web platform that leverages state-of-the-art vision models (DINOv3 / DINOv2) to detect foliar crop diseases from leaf images, coupled with Generative AI (Gemini 2.5 Flash) to provide actionable, multi-tiered (Cultural, Organic, Chemical) Integrated Pest Management (IPM) advisories translated into Filipino/Tagalog for local farmers.

### Key Features
* **Automated Foliar Disease Identification:** Instant classification of foliar diseases, pests, and healthy leaf conditions across Okra, Tomato, and Eggplant using deep vision transformer embeddings.
* **Out-of-Distribution (OOD) Guardrail:** Detection and rejection of non-leaf or non-target images to avoid false positive diagnoses.
* **Three-Tiered Remediation Protocols:** Actionable management guidance structured into cultural sanitation, organic home preparations, and Department of Agriculture (DA)-registered chemical interventions.
* **Bilingual Diagnostic Output:** Dual English and localized Filipino (Tagalog) vernacular disease naming and instructions for accessibility.
* **Offline-Ready Progressive Web App (PWA):** Service worker-backed offline caching and pending diagnostic queue allowing farmers in low-connectivity rural fields to capture photos and sync when online.
* **Historical Scan Tracking & Recovery Monitoring:** User history logs allowing agricultural extension workers and growers to monitor plant health progress over time.

### Target Users
* **Smallholder Vegetable Farmers:** Primary end-users requiring fast, low-cost disease identification in the field without waiting days for laboratory agronomists.
* **Agricultural Extension Workers & Technicians:** Field personnel from local government units (LGU) and the Department of Agriculture (DA) providing rural assistance.
* **Urban Gardeners & Backyard Growers:** Community growers requiring guidance on organic home remedies for vegetable plots.
* **Academic & Agricultural Researchers:** Faculty and students conducting plant pathology studies and evaluating automated visual diagnostic tools.

### Impact
* **Reduces Crop Yield Loss:** Provides timely early detection of catastrophic blights, bacterial wilts, and virus vectors before systemic field-wide damage occurs.
* **Prevents Overuse and Misuse of Agrochemicals:** Encourages cultural and organic remedies first, recommending registered synthetic chemicals only when economic thresholds are breached.
* **Bridging the Agronomic Knowledge Gap:** Democratizes access to specialized plant pathology expertise through everyday mobile devices in local languages.

---

# Introduction

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> The Introduction establishes the context, the economic importance of the target crops in the Philippines, the traditional hurdles farmers face in identifying diseases, and the technical justification for your solution.
> 
> **What to write here:**
> 1. Discuss why Okra, Tomato, and Eggplant (Solanaceous and Malvaceous crops) are critical to Philippine agricultural food security and farmer livelihoods.
> 2. Detail the common threats: bacterial wilt, leaf spots, virus-transmitting whiteflies, aphids, and blights that wipe out up to 30-80% of harvests.
> 3. Explain the problem with current field practices: reliance on guesswork, delayed visits from scarce agricultural technicians, or indiscriminate spraying of costly and toxic chemical pesticides.
> 4. Introduce CropLens as an integrative technology bridging Computer Vision (DINOv2/DINOv3 vision transformers) for visual classification and Large Language Models (Gemini 2.5 Flash) for tailored agronomic remediation advisories.

*(Team members should write 3–5 cohesive paragraphs expanding upon the points above.)*

---

# 1. Analysis of Existing Solutions

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> This chapter examines how plant disease diagnosis is currently performed in real-world agricultural settings and why existing approaches fail or fall short.

## 1.1 Features
* **Manual Visual Scouting by Farmers:** Farmers walk the fields and rely on personal experience or visual memory to diagnose leaf symptoms.
* **Government Extension Worker In-Person Visits:** Technicians from municipal agricultural offices (MAO) conduct scheduled ocular visits or accept physical samples for inspection.
* **Printed Agricultural Pamphlets and Reference Charts:** Visual flyers distributed by government bodies (DA-BPI, PCARRD) depicting disease photos and generic recommendations.
* **Existing Commercial Smartphone Apps (e.g., Plantix, Agrio):** Proprietary applications offering multi-crop disease detection through cloud-based APIs.

## 1.2 Existing Management Process
* **Symptom Discovery:** The grower notices chlorosis, wilting, or necrotic spots on leaves during routine field watering or weeding.
* **Subjective Assessment / Guesswork:** Without technical pathology training, the farmer guesses the causal pathogen (e.g., confusing fungal early blight with bacterial spot).
* **Sample Transport or Agrochemical Store Consultation:** The farmer cuts a diseased branch, carries it to a local agricultural supply retailer, and asks the shopkeeper for advice. Retailers frequently recommend high-margin chemical pesticides regardless of whether the disease is fungal, bacterial, or viral.
* **Delayed Laboratory Confirmation:** If sent to a regional crop protection center, diagnostic cultures take 5–14 days, by which time the crop may already be devastated.

## 1.3 Existing Deployment Architecture
* **Decentralized and Paper-Based Records:** Diagnostic records and crop health assessments are maintained in logbooks or not recorded at all.
* **Cloud-Dependent Proprietary Apps:** Most existing mobile tools require continuous high-speed cellular data (4G/5G), rendering them unusable in remote rural farm plots with intermittent or zero connectivity.
* **Generic English-Only Content:** Existing commercial applications provide generic global chemical advice that does not align with Philippine Department of Agriculture (DA) pesticide registrations, lacking local vernacular names (e.g., *Halamanong Kuto*, *Luksong Hanip*, *Bakteryal na Batik*).

---

# 2. Proposed System

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> This chapter outlines the proposed CropLens architecture, functional features, operational workflows, deployment topology, and complete relational database schemas.

## 2.1 Features and Requirements of the Proposed System

### 2.1.1 Features
* **Foliar Leaf Photo Capture:** In-browser camera access and file upload with live framing guidelines to capture clear leaf surfaces.
* **Vision Transformer Diagnostic Inference:** Integration of a fine-tuned DINOv3 / DINOv2 ViT-B/16 architecture trained on 21 distinct crop-disease classes across Okra, Tomato, and Eggplant.
* **Out-of-Distribution (OOD) Guardrail:** Automatic detection and rejection when an uploaded picture is not a supported crop leaf (e.g., human faces, soil, random objects).
* **Three-Tiered IPM Remediation Protocol:** Instant generation of structured agronomic solutions:
  1. *Cultural:* Sanitation, crop rotation, pruning, spacing, and irrigation adjustments.
  2. *Organic:* Botanical extracts (neem oil, chili-garlic spray, baking soda, compost teas).
  3. *Chemical:* Registered active ingredients and preventive chemical applications adhering to DA regulations.
* **Bilingual Display (English & Filipino/Tagalog):** Every diagnosis returns canonical English terms alongside Tagalog vernacular names to ensure clarity for grassroots farmers.
* **Offline Pending Queue (PWA):** Automatic local staging of captured diagnoses in browser storage (IndexedDB) when network is unavailable, with automatic background synchronization when reconnecting.
* **Scan History & Profile Tracking:** Registered users can track previous diagnostic scans, view treatment notes, and log plant recovery.

### 2.1.2 Knowledge Requirements
* **Farmer / End-User:** Basic familiarity with smartphone operation (launching a web browser, tapping camera permissions, capturing a steady photograph in natural lighting).
* **Agricultural Extension Worker / Admin:** Understanding of integrated pest management (IPM) concepts to review and update remediation protocols.
* **Development / Maintenance Team:** Proficiency in Python (FastAPI, PyTorch), JavaScript/TypeScript (Service Workers, IndexedDB, Tailwind CSS), and relational database administration.

### 2.1.3 Software Requirements
* **Frontend:** Progressive Web App (PWA), HTML5, Modern CSS / Tailwind CSS, JavaScript (ES6+), Service Workers, IndexedDB API.
* **Backend Framework:** FastAPI (Python 3.10+) asynchronous REST API service.
* **Deep Learning Runtime:** PyTorch 2.x, TorchScript JIT runtime, torchvision, PIL/Pillow for image processing.
* **Foundation Vision Model:** DINOv3 / DINOv2 Vision Transformer (ViT-B/16 with 2D Axial RoPE positional encoding).
* **Generative AI / Advisory Engine:** Google Gemini 2.5 Flash API (for dynamic synthesis) combined with local fallback agronomic advisory schema (`advisories.json`).
* **Database Management System:** SQLite3 (local development) / PostgreSQL 15+ (production).
* **Web Server & Reverse Proxy:** Uvicorn (ASGI) and Nginx.

### 2.1.4 Hardware Requirements
* **Client Device (Farmer / User):** Any mobile smartphone, tablet, or laptop equipped with an integrated camera and modern web browser (Google Chrome, Safari, Edge), requiring minimum 2 GB RAM.
* **Inference Server (Production):** Cloud VPS or on-premise workstation with minimum 4 vCPUs, 8 GB System RAM, and optional NVIDIA GPU (or CPU AVX2 support for TorchScript inference).
* **Model Training Workstation:** NVIDIA GeForce RTX 3070 (8 GB VRAM), AMD Ryzen 5 5600X CPU, 32 GB DDR4 RAM, 1 TB NVMe SSD.

## 2.2 Proposed Management Process
1. **User Access:** User navigates to the CropLens web address; the PWA Service Worker installs and caches static assets for offline readiness.
2. **Image Acquisition:** User selects camera capture or gallery upload. The client performs initial resolution normalization (max dimension 1024px) to optimize cellular bandwidth.
3. **Connectivity Verification:**
   - *If Online:* Image is transmitted via `multipart/form-data` POST to `/api/predict`.
   - *If Offline:* Image payload is stored locally in the IndexedDB `PendingDiagnoses` queue with an offline timestamp.
4. **Server Diagnostic Pipeline:**
   - Image is validated for format and converted into RGB tensor.
   - Resized to 512×512 using bicubic interpolation and normalized to ImageNet statistics.
   - Passed through TorchScript-compiled Vision Transformer backbone.
   - Classification head outputs class probabilities and cosine similarity metric.
   - If maximum similarity is below threshold ($\tau = 0.50$), an Out-of-Distribution (OOD) response is returned.
5. **Advisory Synthesis:** Causal condition is mapped to localized 3-tiered IPM guidelines. Gemini 2.5 Flash augments the advisory with weather-adaptive suggestions if requested.
6. **Result Presentation:** User receives the crop type, disease name, Tagalog vernacular label, confidence score, and expandable Cultural/Organic/Chemical action cards.

## 2.3 Database Deployment Architecture

```
+-------------------------------------------------------------------------+
|                           CLIENT TIER (PWA)                             |
|  - HTML5 / CSS3 / JavaScript App                                        |
|  - Service Worker (Asset Caching & Network Detection)                   |
|  - IndexedDB (Offline Pending Queue & Local History)                    |
+------------------------------------+------------------------------------+
                                     | HTTPS / REST API
                                     v
+-------------------------------------------------------------------------+
|                        APPLICATION SERVER TIER                          |
|  FastAPI REST API Gateway (Uvicorn / Nginx)                             |
|  - /api/health     - /api/predict     - /api/history    - /api/sync     |
+------------------+----------------------------------+-------------------+
                   |                                  |
                   v                                  v
+----------------------------------+  +-----------------------------------+
|      AI INFERENCE ENGINE         |  |       DATABASE TIER (DBMS)        |
|  - TorchScript DINOv3 ViT-B/16   |  |  PostgreSQL / SQLite Database     |
|  - 512x512 FixRes + ArcMargin    |  |  - Users & Roles                  |
|  - OOD Cosine Guardrail          |  |  - Crop Taxonomy & Classes        |
|  - Advisories Knowledge Base     |  |  - Diagnostic Scan Records        |
+------------------+---------------+  |  - Remediation Advisory Logs      |
                   |                  +-----------------------------------+
                   v
+-------------------------------------------------------------------------+
|                      EXTERNAL AI SERVICES TIER                          |
|  - Google Gemini 2.5 Flash API (Dynamic Remediation Synthesis)          |
+-------------------------------------------------------------------------+
```

## 2.4 Data Model and Dictionary

### 2.4.1 Entity Relationship Diagram (ERD)

> **TEAM GUIDANCE:**
> Include your ERD diagram image here (`erd.png`). The primary entities are:
> - `USERS` (User accounts and authentication)
> - `CROPS` (Catalog of target crops: Okra, Tomato, Eggplant)
> - `FOLIAR_CONDITIONS` (21 discrete diagnostic classes and pathogens)
> - `DIAGNOSIS_LOGS` (Historical records of scans, confidence, images)
> - `REMEDIATION_ADVISORIES` (Three-tiered cultural, organic, and chemical recommendations)

### 2.4.2 Relational Model
* **USERS** (`user_id` [PK], `username`, `email`, `password_hash`, `role`, `created_at`)
* **CROPS** (`crop_id` [PK], `crop_name`, `scientific_name`, `local_name`)
* **FOLIAR_CONDITIONS** (`condition_id` [PK], `crop_id` [FK], `condition_name`, `vernacular_name`, `pathogen_type`, `class_index`)
* **DIAGNOSIS_LOGS** (`diagnosis_id` [PK], `user_id` [FK], `condition_id` [FK], `image_path`, `confidence_score`, `is_ood`, `is_synced_offline`, `scanned_at`)
* **REMEDIATION_ADVISORIES** (`advisory_id` [PK], `condition_id` [FK], `cultural_remedy`, `organic_remedy`, `chemical_remedy`, `last_updated`)

### 2.4.3 Data Dictionaries

#### Table 1: USERS
| Attribute Name | Description | Data Type | Size | Format | Default | Mandatory | Unique |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `user_id` | Primary identifier for user account | INT | 4 | Integer | Auto-inc | Yes | Yes |
| `username` | Unique account login handle | VARCHAR | 50 | Alphanumeric | None | Yes | Yes |
| `email` | Registered email address | VARCHAR | 100 | email@domain | None | Yes | Yes |
| `password_hash`| Bcrypt hashed password string | VARCHAR | 255 | Hash string | None | Yes | No |
| `role` | Access level (Farmer, Admin, Worker)| VARCHAR | 20 | Text | 'Farmer' | Yes | No |
| `created_at` | Timestamp of account registration | TIMESTAMP | 8 | YYYY-MM-DD | CURRENT | Yes | No |

#### Table 2: CROPS
| Attribute Name | Description | Data Type | Size | Format | Default | Mandatory | Unique |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `crop_id` | Primary identifier for crop | INT | 4 | Integer | Auto-inc | Yes | Yes |
| `crop_name` | Standard English crop name | VARCHAR | 50 | Text | None | Yes | Yes |
| `scientific_name`| Botanical scientific name | VARCHAR | 100 | Italic text | None | Yes | Yes |
| `local_name` | Local Filipino name (e.g., Kamatis)| VARCHAR | 50 | Text | None | Yes | No |

#### Table 3: FOLIAR_CONDITIONS
| Attribute Name | Description | Data Type | Size | Format | Default | Mandatory | Unique |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `condition_id` | Unique ID of disease/condition | INT | 4 | Integer | Auto-inc | Yes | Yes |
| `crop_id` | Foreign Key referencing CROPS | INT | 4 | Integer | None | Yes | No |
| `condition_name`| English disease label | VARCHAR | 100 | Text | None | Yes | No |
| `vernacular_name`| Tagalog vernacular label | VARCHAR | 150 | Text | None | Yes | No |
| `pathogen_type` | Fungal, Bacterial, Viral, Pest, Healthy| VARCHAR | 30 | Text | None | Yes | No |
| `class_index` | 0-20 deep learning class index | INT | 2 | Integer | None | Yes | Yes |

#### Table 4: DIAGNOSIS_LOGS
| Attribute Name | Description | Data Type | Size | Format | Default | Mandatory | Unique |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `diagnosis_id` | Unique identifier of scan | INT | 8 | Integer | Auto-inc | Yes | Yes |
| `user_id` | Foreign Key referencing USERS (Nullable)| INT | 4 | Integer | Null | No | No |
| `condition_id` | Foreign Key to FOLIAR_CONDITIONS | INT | 4 | Integer | None | Yes | No |
| `image_path` | Storage path or hash of image | VARCHAR | 255 | File path | None | Yes | No |
| `confidence_score`| Softmax confidence probability | DECIMAL | (5,4) | 0.0000-1.0000| None | Yes | No |
| `is_ood` | Flag if image failed OOD gate | BOOLEAN | 1 | True / False | False | Yes | No |
| `is_synced_offline`| Flag if queued offline prior to upload | BOOLEAN | 1 | True / False | False | Yes | No |
| `scanned_at` | Date and time of diagnosis | TIMESTAMP | 8 | YYYY-MM-DD | CURRENT | Yes | No |

#### Table 5: REMEDIATION_ADVISORIES
| Attribute Name | Description | Data Type | Size | Format | Default | Mandatory | Unique |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `advisory_id` | Unique identifier for advisory | INT | 4 | Integer | Auto-inc | Yes | Yes |
| `condition_id` | Foreign Key to FOLIAR_CONDITIONS | INT | 4 | Integer | None | Yes | Yes |
| `cultural_remedy`| Sanitation, pruning, crop rotation | TEXT | Var | Sentence text | None | Yes | No |
| `organic_remedy` | Biological/organic home solutions | TEXT | Var | Sentence text | None | Yes | No |
| `chemical_remedy`| DA-registered chemical fungicides | TEXT | Var | Sentence text | None | Yes | No |
| `last_updated` | Timestamp of latest agronomic review| TIMESTAMP | 8 | YYYY-MM-DD | CURRENT | Yes | No |

---

# 3. Detailed Design

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> This chapter defines the formal project objectives, boundaries (Scope and Limitations), system process controls, and runtime configurations.

## 3.1 Management Requirements
* **Development Environment:**
  - Integrated Development Environment (IDE): VS Code / PyCharm.
  - Runtime Environment: Python 3.10 virtual environment (`venv`).
  - Containerization / Process Management: Systemd service or Docker.
* **Operational Monitoring:**
  - `/api/health` endpoint monitoring model memory footprint, TorchScript graph status, and latency.

## 3.2 Objective

### 3.2.1 General Objective
To design, implement, and validate an integrated, web-based foliar plant disease diagnostic and multi-tiered remediation advisory system for Okra, Tomato, and Eggplant utilizing deep vision transformers and generative artificial intelligence to support Philippine vegetable production.

### 3.2.2 Specific Objectives
1. **Dataset Engineering:** To curate and stratify a leak-free multi-crop foliar image dataset across 21 conditions (healthy, fungal, bacterial, viral, and pest damage) with verified botanical ground truth.
2. **Model Training & Optimization:** To fine-tune a foundation Vision Transformer (DINOv3/DINOv2 ViT-B/16) using foliar-safe augmentations, square-root sampling, and Sub-Center ArcMargin loss to achieve $>90\%$ diagnostic accuracy.
3. **Out-of-Distribution Guardrail:** To implement an anomaly detection gate using hyperspherical cosine similarities to withhold disease classifications on invalid or non-leaf imagery.
4. **Agronomic Advisory Formulation:** To structure a 3-tiered IPM remediation engine providing localized Cultural, Organic, and Chemical countermeasures translated into Filipino/Tagalog.
5. **Progressive Web App Deployment:** To construct an offline-first mobile web interface with client-side image compression and IndexedDB staging for rural farm environments.
6. **System Evaluation:** To validate system latency ($<25$ ms inference), reliability, and usability through standard machine learning benchmarks and end-to-end black-box test cases.

## 3.3 Scope and Limitations

### Scope
* **Target Crops:** Restricted exclusively to three high-value vegetable crops in the Philippines: Okra (*Abelmoschus esculentus*), Tomato (*Solanum lycopersicum*), and Eggplant (*Solanum melongena*).
* **Foliar Pathology Boundary:** Restricted strictly to foliar leaf blade and petiole tissue symptoms; excludes whole-plant structural wilt, stem rot, root galling, and post-harvest fruit grading.
* **Taxonomy:** Covers 21 discrete diagnostic classes across the 3 crops (including healthy controls, fungal leaf spots, blights, bacterial wilts, viruses, and insect pest feeding).
* **Localized Remediation:** All remediation protocols provide tiered actions (Cultural, Organic, Chemical) verified against Philippine DA-BPI recommendations.
* **Platform Delivery:** Cross-platform web application optimized for mobile smartphone screens via Progressive Web Application (PWA) standards.

### Limitations
* **Early Asymptomatic Infection:** Diseases can only be visually identified once visible chlorosis, necrosis, stippling, or structural lesions physically manifest on the leaf blade.
* **Image Quality Dependency:** Severe motion blur, extreme underexposure, or extreme glare will trigger the Out-of-Distribution guardrail or reduce confidence.
* **Real-Time Generative LLM Requirements:** While model classification and baseline 3-tiered advisories are fully functional offline or on the local server, real-time dynamic conversational synthesis via Gemini 2.5 Flash requires an active internet connection.
* **Single-Leaf Focus:** The vision model is optimized to evaluate an individual primary leaf filling at least 60% of the frame, rather than multi-hectare drone aerial canopy photography.

## 3.4 Process and Control

### Module 1: Foliar Image Capture & Preprocessing
* **CONTROL:**
  - Client accepts only valid image MIME types (`image/jpeg`, `image/png`, `image/webp`).
  - Client automatically downsizes images larger than 1920px before transmission to preserve rural mobile bandwidth.
  - Server validates image headers using Pillow to block corrupted or malicious binary files.
* **PROCESS:**
  1. User selects "Kamera" or "Galerya".
  2. Canvas element renders image preview; image blob is serialized.
  3. Image is normalized into a 3-channel RGB float tensor and scaled to 512×512 resolution.

### Module 2: Vision Model Diagnostic Classification
* **CONTROL:**
  - Forward pass executes strictly within TorchScript JIT graph without Python runtime dependency.
  - Cosine classifier projects features onto unit hypersphere ($||\mathbf{x}|| = 1$).
  - OOD threshold ($\tau = 0.50$) validates whether maximum cosine similarity belongs to the known training distribution.
* **PROCESS:**
  1. Tensor is passed through ViT-B/16 backbone.
  2. Head outputs 21 class logit scores.
  3. Softmax generates normalized class probabilities.
  4. Top-1 class index, English condition name, and Tagalog vernacular label are extracted.

### Module 3: Remediation Formulation
* **CONTROL:**
  - Chemical recommendations must strictly state DA registration notice and precautionary warnings.
  - Healthy diagnoses must suppress chemical recommendations and highlight soil nutrition/irrigation upkeep.
* **PROCESS:**
  1. System queries condition ID against `advisories.json`.
  2. Cultural, Organic, and Chemical remedies are retrieved.
  3. Dynamic prompt is optionally sent to Gemini 2.5 Flash for environmental tailoring.

### Module 4: Offline Queue & Sync Management
* **CONTROL:**
  - IndexedDB storage quota checked prior to storing offline image payloads.
  - Network state monitored continuously via `navigator.onLine` and `window.addEventListener('online')`.
* **PROCESS:**
  1. If network is offline, scan details and base64 image are persisted into `PendingDiagnoses` object store.
  2. Interface displays "Offline - Na-save sa Queue" badge.
  3. Upon network restoration, Service Worker triggers bulk synchronization with `/api/predict`.

## 3.5 System Configuration

* **Network & API Configuration:**
  - Host IP / Domain: `0.0.0.0` / `localhost:8000` (Production reverse proxy on Port 443 with SSL).
  - CORS Middleware: Configured to allow cross-origin requests from authenticated client domains.
* **Model Inference Configuration:**
  - Serialized Artifact: `croplens_dinov3_vitb16_512.pt` (TorchScript traced model).
  - Target Resolution: $512 \times 512 \times 3$.
  - Inference Execution: PyTorch evaluation mode (`model.eval()`, `torch.inference_mode()`).
* **Environment Variables (`.env`):**
  - `GEMINI_API_KEY`: Secure API key for Gemini 2.5 Flash integration.
  - `OOD_SIMILARITY_THRESHOLD`: `0.50`.
  - `DATABASE_URL`: Connection string for PostgreSQL / SQLite storage.

---

# 4. Prototype

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> Replace the old Fireguard inventory screenshots with the real CropLens PWA mobile UI screenshots. For each screen, insert your screenshot image and provide an explanatory caption describing user interaction, UI elements, and data flow.

### Screen 1: Home & Foliar Capture Page
*Insert Image: `prototype_home_capture.png`*
* **Description:** The landing interface showing the brand header, live network connectivity badge ("Online / Offline"), camera selection button ("Kamera"), gallery upload button ("Galerya"), and leaf positioning guidelines.

### Screen 2: Image Preview & Diagnostic Processing State
*Insert Image: `prototype_preview_loading.png`*
* **Description:** Displays the uploaded leaf photograph inside the preview container with an animated spinner indicating active vision model feature extraction and classification.

### Screen 3: Diagnostic Outcome & Confidence Display
*Insert Image: `prototype_diagnostic_result.png`*
* **Description:** The primary diagnostic result card displaying the detected crop badge (e.g., "Kamatis"), the English disease title ("Bacterial Spot"), the Tagalog vernacular name ("Bakteryal na Batik / Patse ng Kamatis"), and the animated confidence percentage meter.

### Screen 4: Out-of-Distribution (OOD) Rejection Alert
*Insert Image: `prototype_ood_alert.png`*
* **Description:** The warning banner displayed when a user uploads a non-crop object or unidentifiable leaf, advising the user to hold the camera closer under daylight conditions.

### Screen 5: Three-Tiered Remediation Accordion (IPM Advisories)
*Insert Image: `prototype_remediation_cards.png`*
* **Description:** Expandable color-coded advisory cards detailing:
  1. *Pamamaraang Kultural* (Blue) - sanitation and pruning.
  2. *Organikong Lunas* (Green) - botanical and bio-rational treatments.
  3. *Kemikal na Lunas* (Amber/Red) - DA-approved chemical guidelines.

### Screen 6: Offline Staging & Pending Queue View
*Insert Image: `prototype_offline_queue.png`*
* **Description:** The queue management screen showing scans captured without internet connectivity, with pending sync badges and manual "I-sync Ngayon" trigger buttons.

### Screen 7: Scan History & Plant Monitoring Log
*Insert Image: `prototype_history_log.png`*
* **Description:** Historical timeline listing past diagnoses, dates, thumbnail images, and recovery progress notes for farmer monitoring.

---

# 5. Test Cases and Test Results

> **SECTION OVERVIEW & TEAM GUIDANCE:**
> This chapter presents both Machine Learning Model performance benchmarks and System Black-Box Test Cases, proving that CropLens satisfies all functional and non-functional requirements.

## 5.1 Machine Learning Model Benchmark Results

### Overall Evaluation Metrics (Held-Out Test Set: 6,461 Images across 21 Classes)
* **Top-1 Classification Accuracy:** **92.88%** (3-View TTA) / **92.85%** (Standard Single View).
* **Overall Macro F1-Score:** **84.61%**
* **Minority-5 Disease Macro F1:** **78.77%**
* **Inference Latency (P95 SLA):** **22.11 ms** (Target: $<25$ ms).
* **Peak GPU VRAM Utilization:** **699.6 MB** (Target: $<1024$ MB).
* **TorchScript Tracing Parity:** Exact numerical match ($0.00e+00$ diff).

### Per-Crop Performance Breakdown
| Crop | Test Samples | Accuracy | Macro F1-Score | Key Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Okra** | 1,842 | 96.12% | 84.91% | Cercospora and Leaf Curl Virus $>95\%$ F1 |
| **Tomato** | 2,710 | 92.40% | 88.55% | Fusarium Wilt 100% F1, Healthy 99.0% F1 |
| **Eggplant** | 1,909 | 89.84% | 78.41% | Wilt Disease 89.4% F1, White Mold 76.6% F1 |

### Confusion Matrix & Key Confusion Reductions
*Insert Image: `confusion_matrix.png`*
* *Finding:* By upgrading input resolution from $384\times384$ to $512\times512$ with Sub-Center ArcMargin ($K=3, m=0.40$), the visual confusion between Tomato Bacterial Spot and Septoria Leaf Spot was reduced by 61.7% (errors dropped from 128 to 49).

## 5.2 System & API Black-Box Test Cases

| Test Case ID | Test Description | Input / Condition | Expected Output | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | System Health Check | GET `/api/health` | HTTP 200, `status: "ok"`, `model_ready: true` | Model status verified active | **PASSED** |
| **TC-02** | Valid Leaf Image Diagnosis | Upload clear tomato leaf with Early Blight | HTTP 200, Crop: Tomato, Disease: Early Blight, Confidence $>85\%$ | Correct disease and Tagalog label returned | **PASSED** |
| **TC-03** | Unsupported Image Format | Upload `.pdf` or `.docx` file | HTTP 400 Bad Request, "Invalid image format" | Rejected with descriptive error | **PASSED** |
| **TC-04** | Non-Plant / OOD Rejection | Upload photo of shoe, desk, or face | HTTP 200, `is_ood: true`, prompt to recapture foliar image | OOD alert triggered; diagnosis suppressed | **PASSED** |
| **TC-05** | Offline Staging & Sync | Capture leaf while device is in Airplane Mode | Image saved to IndexedDB; synced automatically when online | Staged locally; uploaded upon reconnection | **PASSED** |
| **TC-06** | Remediation Retrieval | Request diagnosis for Eggplant Flea Beetle | 3-tiered cards populated with Cultural, Organic, Chemical remedies | Correct IPM advisory rendered | **PASSED** |

## 5.3 Database Verification Queries & Reports

### Report 1: Total Diagnoses Grouped by Crop
```sql
SELECT c.crop_name, COUNT(d.diagnosis_id) AS total_scans
FROM DIAGNOSIS_LOGS d
INNER JOIN FOLIAR_CONDITIONS fc ON d.condition_id = fc.condition_id
INNER JOIN CROPS c ON fc.crop_id = c.crop_id
GROUP BY c.crop_name
ORDER BY total_scans DESC;
```

### Report 2: Top 5 Most Prevalent Foliar Diseases Scanned
```sql
SELECT fc.condition_name, fc.vernacular_name, c.crop_name, COUNT(d.diagnosis_id) AS incident_count
FROM DIAGNOSIS_LOGS d
INNER JOIN FOLIAR_CONDITIONS fc ON d.condition_id = fc.condition_id
INNER JOIN CROPS c ON fc.crop_id = c.crop_id
WHERE fc.condition_name NOT LIKE '%Healthy%'
GROUP BY fc.condition_name, fc.vernacular_name, c.crop_name
ORDER BY incident_count DESC
LIMIT 5;
```

### Report 3: High-Confidence Diagnoses vs. Low-Confidence Distribution
```sql
SELECT 
    CASE 
        WHEN confidence_score >= 0.90 THEN 'High Confidence (>= 90%)'
        WHEN confidence_score >= 0.70 THEN 'Moderate Confidence (70-89%)'
        ELSE 'Low Confidence (< 70%)'
    END AS confidence_tier,
    COUNT(*) AS scan_count
FROM DIAGNOSIS_LOGS
WHERE is_ood = FALSE
GROUP BY confidence_tier;
```

### Report 4: Offline Staged vs. Direct Real-Time Uploads
```sql
SELECT 
    is_synced_offline, 
    COUNT(*) AS total_count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM DIAGNOSIS_LOGS), 2) AS percentage
FROM DIAGNOSIS_LOGS
GROUP BY is_synced_offline;
```

---
*End of Documentation Blueprint & Template.*
