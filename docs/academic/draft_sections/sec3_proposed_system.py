text = """# 2. Proposed System

To resolve the accuracy, safety, linguistic, and institutional surveillance gaps of traditional approaches, this project proposes **CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato, and Eggplant Using DINOv3 and Gemini 3.5 Flash-Lite**. CropLens V2 implements an online Lab-to-Field cloud-hybrid software architecture uniting a Next.js 14 Redwood Botanical frontend and BFF on Vercel (`arn1`), a Cloudflare-tunneled RTX 3070 FastAPI vision inference workstation running TorchScript DINOv3 ViT-B/16, **Google Gemini 3.5 Flash-Lite** multimodal verification and grounded advisory synthesis, and Supabase PostgreSQL 15 (`eu-north-1`) persistence with four core tables and Row Level Security.

### 2.1 Features and Requirements of the Proposed System

#### 2.1.1 Features
1. **Vision Transformer Foliar Classification Across 24 Classes:** High-resolution ($512 \\times 512$ RGB) classification across **24 Diagnostic Classes** (21 pathological/pest classes plus 3 healthy controls: 8 Eggplant, 6 Okra, 10 Tomato) powered by DINOv3 ViT-B/16 (`86M` parameters, 2D Axial RoPE, Sub-Center ArcMargin head with `logit_scale = 20.0`), evaluated with 3-view **Foreground Leaf Isolation** (`100%`, `85%`, and `70%` crops).
2. **Mandatory Crop Selection & Crop Mismatch Rejection:** Every scan requires the farmer to choose `Tomato`, `Eggplant`, or `Okra` on the **Foliar Optical HUD**. **Hierarchical Crop Gating** constrains pathology logits to the selected species to prevent cross-crop false positives, while an unmasked species check detects and warns the grower via **Crop Mismatch Rejection** if an off-species leaf is uploaded.
3. **Two-Stage Out-of-Distribution (OOD) Guardrail:** Evaluates cosine similarity against learned class prototypes: inputs below $\\tau_{\\text{hard}} = 0.25$ are immediately blocked as *Unrecognized Foliage / Recapture Advised*, while borderline scores ($0.25$ to $0.50$) invoke **Verifier-Assisted Borderline OOD Rescue** via Gemini 3.5 Flash-Lite before accepting or rejecting the scan.
4. **Confidence-Gated Hybrid Cloud Cascade:** Diagnoses achieving Top-1 confidence $\\ge 0.75$ and Top-1/Top-2 margin $\\ge 0.15$ resolve directly on the RTX 3070 node (`local_resolved`). Ambiguous scans escalate via HTTPS to **Gemini 3.5 Flash-Lite** (`cloud_verified` / `cloud_overridden`), reducing cloud inference volume by 87.5% on benchmarked 24-class evaluations while strengthening differential accuracy.
5. **Corpus-Grounded Specimen & Standard IPM Advisories:** Signed-in scans synthesize a tailored **Specimen Advisory** backed by curated citations in `advisories.json` (with automatic fallback to curated **Standard Advisory** entries). Post-generation validation enforces Philippine DA/FPA allowlists, strips dosage numbers, appends PPE & Municipal Agriculturist safety notices, and automatically withholds Step 3 Chemical Controls on Healthy leaves and Low-confidence ($< 0.50$) scans.
6. **Bilingual Agronomic Localization (`EN | FIL`) & Leaf Disease Guide (`/classes`):** Instantaneous switching between English scientific terminology and canonical Filipino/Tagalog vernacular names across scan results, history modals, summary cards, and the filterable 24-class **Diagnostic Class Catalog** (`/classes`).
7. **Botanical Physical Symptom Profile & Zoomable Inspection:** Presents four objective physical traits (*Spot Diameter*, *Chlorotic Halo*, *Sporulation*, *Leaf Texture*, plus absent traits) alongside interactive high-resolution lesion zoom (`Inspect Lesion Details`) and printable PDF **Diagnostic Summary Cards**.
8. **Cloud Scan History & Non-Destructive Archival (`/history`, `/profile`):** Authenticated accounts store leaf imagery and telemetry in Supabase, with personal profile management (`/profile`) and soft archival (`archived_by_user = TRUE`) that hides clutter from personal views without erasing institutional surveillance records.
9. **Multi-Route Campus Admin Console (`/admin/*`):** Role-gated dashboards for QCU administrators spanning Overview KPIs, **Scan Explorer** with non-destructive pathologist ground-truth review (`confirmed`, `disputed`, `unusable_specimen`), 7-day **Outbreak Surveillance** signals (3+ matching confirmed scans across farmers), **User Account Status** governance (`active` vs. `suspended`), **Model Health** probes, CSV exports, and an immutable **Admin Action Log**.

#### 2.1.2 Knowledge Requirements
* **Urban Farmer / Smallholder Cultivator:** Basic smartphone literacy to open a web browser, select one of the three crops (`Tomato`, `Eggplant`, `Okra`), frame a single leaf in bright daylight using the **Foliar Optical HUD**, and read the three-step `EN | FIL` IPM action sheet.
* **Agricultural Coordinator / Plant Pathologist (`admin`):** Agronomic familiarity with Solanaceous and Malvaceous pathology traits, Philippine DA-BPI / FPA pesticide regulations, and reviewing disputed diagnoses in `/admin/scans`.
* **System Engineering & Maintenance Team:** Proficiency in Next.js 14 App Router, TypeScript 5, Prisma ORM 5, Tailwind CSS, Python 3.10+, FastAPI, PyTorch TorchScript JIT, Supabase PostgreSQL RLS, Vercel deployment, and Cloudflare Tunnel administration.

#### 2.1.3 Software Requirements
* **Frontend & BFF Tier:** Next.js `14.2.15` (App Router & BFF routes), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.14`, `@ark-ui/react ^5.40.0`, Lucide Icons, HTML5 Canvas compression (`1024px` max dimension, `< 4 MB` upload cap), Node.js `22.x`.
* **Cloud Web Hosting & Edge Routing:** Vercel Hobby (`arn1` region) hosting SSR routes and API gateways (`/api/scan`, `/api/scans`, `/api/profile`, `/api/admin/*`).
* **AI Inference Server & Tunnel:** Python `3.10+`, FastAPI, Uvicorn ASGI (`127.0.0.1:8000`), exposed securely via encrypted Cloudflare Tunnel (`cloudflared`) using `X-CropLens-Api-Key` header verification.
* **Deep Learning Runtime & Model:** PyTorch `2.x`, TorchScript JIT (`croplens_dinov3_vitb16_512.pt`), torchvision, Pillow (`PIL`), fine-tuned DINOv3 `ViT-B/16` (`86M` parameters, `512x512` RGB, `logit_scale = 20.0`).
* **Multimodal Generative AI Service:** **Google Gemini 3.5 Flash-Lite API** (`GEMINI_API_KEY`) for Confidence-Gated Cascade verification, Borderline OOD Rescue (`0.25–0.50`), and grounded **Specimen Advisory** synthesis with `advisory_validator.py` sanitization.
* **Database, Auth, Storage & ORM:** Supabase PostgreSQL 15 (`eu-north-1`) with Row Level Security (RLS), Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`), Supabase Storage (`leaf-scans` bucket), Prisma ORM `5.21.1` (pooled runtime + direct migration URLs), and file-backed `advisories.json` agronomic corpus.

#### 2.1.4 Hardware Requirements (Minimum and Recommended)
The hardware specifications required for client field operation, local GPU inference tunneling, and model training are categorized into Minimum and Recommended tiers below:

| Deployment Tier | Component | Minimum Specification | Recommended Specification (Live Production / Lab) |
| :--- | :--- | :--- | :--- |
| **End-User Client** (Farmer / Admin Browser) | Device, Camera & RAM | Any smartphone, tablet, or PC with Chrome/Safari/Edge, `5 MP` camera, `2 GB RAM`, active 3G/4G or Wi-Fi | Smartphone or laptop with `8+ MP` autofocus camera, `4+ GB RAM`, hardware Canvas acceleration, stable 4G/LTE or Wi-Fi |
| **AI Inference Workstation** (`127.0.0.1:8000` + Tunnel) | CPU, GPU, RAM & Storage | 4-core x86_64 CPU, `8 GB RAM`, `50 GB SSD`, 4 GB VRAM CUDA GPU (or multi-core CPU fallback), broadband uplink | **AMD Ryzen 5 5600X** (or Intel 11th Gen i5+), **16 GB DDR4 RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)**, **256+ GB NVMe SSD**, stable Ethernet fiber for `cloudflared` |
| **Model Training & Dev Node** (PyTorch + Export) | CPU, GPU, RAM & Storage | 4-core CPU, `16 GB RAM`, `8 GB VRAM` CUDA GPU (local or cloud VM), `64 GB SSD` | **AMD Ryzen 5 5600X+**, **16–32 GB RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)+**, **128+ GB NVMe SSD** for 45,351-image `512x512` fine-tuning |

### 2.2 Proposed Management Process
The live online operational workflow proceeds sequentially through six integrated stages:

```
+-------------------------------------------------------------------------+
|     STAGE 1: ONLINE WEB ACCESS, AUTHENTICATION & CLIENT COMPRESSION     |
|  - Farmer opens CropLens on Vercel (Next.js 14 Redwood Botanical UI).   |
|  - Client uploads or captures leaf image (up to 10 MB intake); HTML5    |
|    Canvas downscales to <= 1024px edge under a strict 4 MB transfer cap.|
|  - Farmer MUST select crop (Tomato, Eggplant, or Okra) before inference.|
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 2: VERCEL BFF & CLOUDFLARE TUNNEL DISPATCH (/api/scan)        |
|  - Vercel Edge BFF verifies Supabase Auth session (guest or signed-in). |
|  - Dispatches multipart image + crop_context over Cloudflare Tunnel to  |
|    local FastAPI engine (127.0.0.1:8000) signed with X-CropLens-Api-Key.|
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 3: 3-VIEW FOREGROUND LEAF ISOLATION & DINOV3 INFERENCE        |
|  - FastAPI computes 3 center-weighted views (100%, 85%, 70%), resizes   |
|    to 512x512 RGB, normalizes, and runs TorchScript DINOv3 ViT-B/16.    |
|  - Applies logit_scale = 20.0, Hierarchical Crop Gating to selected     |
|    crop, and raw cross-crop check for Crop Mismatch Rejection.          |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|       STAGE 4: TWO-STAGE OUT-OF-DISTRIBUTION (OOD) GUARDRAIL            |
|  - Hard OOD (< 0.25 cosine sim): Immediate Unrecognized Foliage alert.  |
|  - Borderline OOD (0.25..0.50): Triggers Verifier-Assisted Borderline   |
|    OOD Rescue via Gemini 3.5 Flash-Lite to rescue valid field foliage.  |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|   STAGE 5: CONFIDENCE-GATED CASCADE & SANITIZED IPM ADVISORY SYNTHESIS  |
|  - High certainty (Top-1 >= 0.75 & margin >= 0.15): 'local_resolved'.   |
|  - Ambiguous (< 0.75 or margin < 0.15): Escalates to Gemini 3.5 Flash-  |
|    Lite ('cloud_verified' / 'cloud_overridden').                        |
|  - Signed-in scans synthesize grounded Specimen Advisory (or Standard   |
|    Advisory fallback), enforcing FPA allowlists, dosage stripping, and  |
|    chemical suppression on Healthy leaves or Low confidence (< 0.50).   |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 6: SUPABASE PERSISTENCE, SOFT ARCHIVAL & ADMIN GOVERNANCE     |
|  - Image persisted to Supabase Storage ('leaf-scans'); telemetry logged |
|    to public.diagnostic_scans (23 attributes) in PostgreSQL 15.         |
|  - Farmers view EN|FIL cards, print Diagnostic Summary Cards, or Archive|
|    scans; Admins review ground truth and audit 7-day outbreak signals.  |
+-------------------------------------------------------------------------+
```

### 2.3 Database Deployment Architecture

CropLens V2 separates low-latency UI delivery, managed cloud relational persistence, and GPU-accelerated vision inference across three interconnected tiers without storing training corpora on the web host or exposing local GPU ports directly to the public internet:

```
+=======================================================================================================+
|                          CLIENT TIER (Browser — Mobile & Desktop)                                     |
|  - Next.js 14 Redwood Botanical UI (/, /scan, /classes, /history, /profile, /admin/*)                 |
|  - HTML5 Canvas Image Compression (1024px max, < 4 MB) & Mandatory Crop Selection (Tomato/Eggplant/   |
|    Okra) + EN | FIL Localization Toggle + Printable Diagnostic Summary Card PDF Export                |
+=======================================================================================================+
                                     |  HTTPS (TLS 1.3) + Supabase SSR Cookie
                                     v
+=======================================================================================================+
|                  VERCEL HOBBY HOSTING & NEXT.JS BFF TIER (Region: arn1)                               |
|  - Next.js 14 App Router SSR + API Routes (/api/scan, /api/scans, /api/profile, /api/admin/*)         |
|  - Prisma ORM 5.21 Client (PgBouncer pooled connection + Supabase SSR Auth verification)              |
+=======================================================================================================+
               |  Encrypted Cloudflare Tunnel                      |  PostgreSQL SSL (Port 6543 / 5432)
               |  (cloudflared HTTPS + X-CropLens-Api-Key)         |  & Supabase HTTPS Storage/Auth API
               v                                                   v
+================================================+   +==================================================+
|    LOCAL AI INFERENCE NODE (127.0.0.1:8000)    |   |  SUPABASE CLOUD TIER (Region: eu-north-1)        |
|  - FastAPI + Uvicorn (RTX 3070 8 GB CUDA Host) |   |  - Supabase PostgreSQL 15 + Row Level Security   |
|  - TorchScript DINOv3 ViT-B/16 (24 Classes)    |   |    * public.profiles (role & status)             |
|  - 3-View Foreground Leaf Isolation            |   |    * public.diagnostic_scans (23 attrs)          |
|  - Crop Gating & Two-Stage OOD Gate            |   |    * public.admin_scan_reviews (ground truth)    |
|  - Local Static Corpus: advisories.json        |   |    * public.admin_audit_logs (audit trail)       |
|  - FPA Allowlist & Dosage Sanitizer            |   |  - Supabase Auth (auth.users 1:1 -> profiles)    |
+================================================+   |  - Supabase Storage ('leaf-scans' object bucket) |
               |                                     +==================================================+
               |  Borderline OOD (0.25..0.50), Confidence < 0.75 / Margin < 0.15,
               |  or Signed-in Specimen Advisory Synthesis (HTTPS)
               v
+=======================================================================================================+
|                     CLOUD MULTIMODAL VERIFIER TIER (Google Gemini 3.5 Flash-Lite)                     |
|  - Borderline OOD Rescue & Confidence-Gated Differential Verification                                 |
|  - Corpus-Grounded Specimen Advisory Generation -> Validated & Sanitized by Local Advisory Engine     |
+=======================================================================================================+
```

### 2.4 Data Model and Dictionary

#### 2.4.1 Entity Relationship Diagram (ERD)
The live relational data model implemented in `web/prisma/schema.prisma` and `web/supabase/schema.sql` spans four core public application tables linked to Supabase internal identity (`auth.users`) and storage (`storage.buckets` / `storage.objects`) primitives, alongside the file-backed `advisories.json` knowledge base:
1. **`auth.users` to `public.profiles` (1:1):** Synchronized via database trigger so every Supabase Auth account has an authoritative profile record containing `role` (`'urban_farmer' | 'admin'`) and moderation `status` (`'active' | 'suspended'`).
2. **`public.profiles` to `public.diagnostic_scans` (1:0..N, Nullable `ON DELETE SET NULL`):** Each registered user may accumulate any number of persisted scans, while `user_id` is nullable and configured with `ON DELETE SET NULL` so institutional campus disease telemetry survives account deactivation without foreign-key breakage.
3. **`public.diagnostic_scans` to `public.admin_scan_reviews` (1:0..1, Unique FK `ON DELETE CASCADE`):** Every scan can receive at most one non-destructive ground-truth pathology review (`confirmed`, `disputed`, `unusable_specimen`) authored by an administrator (`reviewer_id` referencing `public.profiles.id`, `ON DELETE RESTRICT`).
4. **`public.profiles` to `public.admin_audit_logs` (1:N, `ON DELETE RESTRICT`):** Every administrative governance action (scan review, user role promotion/demotion, user suspension/reactivation) appends an immutable audit record keyed by `actor_id`.
5. **External Asset & Corpus Bindings:** `storage_path` and `image_url` point to objects stored inside the Supabase `leaf-scans` bucket (`storage.objects`), while condition IDs (0–23) resolve clinical descriptions, physical symptom traits, citations, and baseline 3-step IPM protocols from `advisories.json`.

#### 2.4.2 Relational Model
Formally expressed relational schemas, primary keys (`PK`), foreign keys (`FK`), and referential actions:

* **`auth.users`** (<u>id</u>, email, encrypted_password, created_at, ...)
* **`public.profiles`** (<u>id</u>, email, full_name, role, status, created_at, updated_at)
  - *PK/FK:* `id` references `auth.users(id)` `ON DELETE CASCADE`
* **`public.diagnostic_scans`** (<u>id</u>, *user_id*, image_url, storage_path, crop_context, predicted_crop, predicted_condition, vernacular_name, confidence, is_ood, crop_mismatch, detected_crop, top_diagnoses, remediation, verifier_used, verification_status, diagnostic_rationale, specimen_advisory, advisory_source, verifier_dissent, inference_latency_ms, archived_by_user, created_at)
  - *FK:* `user_id` references `public.profiles(id)` `ON DELETE SET NULL`
* **`public.admin_scan_reviews`** (<u>id</u>, *scan_id*, *reviewer_id*, verdict, corrected_crop, corrected_condition, notes, created_at, updated_at)
  - *FK:* `scan_id` (UNIQUE) references `public.diagnostic_scans(id)` `ON DELETE CASCADE`; `reviewer_id` references `public.profiles(id)` `ON DELETE RESTRICT`
* **`public.admin_audit_logs`** (<u>id</u>, *actor_id*, action, target_type, target_id, summary, metadata, created_at)
  - *FK:* `actor_id` references `public.profiles(id)` `ON DELETE RESTRICT`

#### 2.4.3 Data Dictionaries

##### Table 1: `public.profiles`
Stores authenticated user metadata, RBAC role assignments, and governance account status synchronized 1:1 with `auth.users`.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique user identifier matching Auth UUID | UUID | 16 | RFC 4122 UUID | None | Yes | Yes | Yes | Yes (`auth.users`) |
| `email` | Registered account email address | TEXT | Variable | Standard email | None | Yes | Yes | No | No |
| `full_name` | User's display / full name | TEXT | Variable | UTF-8 string | None | No | No | No | No |
| `role` | Role-Based Access Control role | TEXT | Variable | `'urban_farmer'`, `'admin'` | `'urban_farmer'` | Yes | No | No | No |
| `status` | Account moderation status | TEXT | Variable | `'active'`, `'suspended'` | `'active'` | Yes | No | No | No |
| `created_at` | Profile creation timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |
| `updated_at` | Most recent profile update timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 2: `public.diagnostic_scans`
Records every persisted foliar diagnostic scan, crop-gating check, cascade verification audit, grounded advisory payload, latency telemetry, and soft archival state.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique diagnostic scan identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `user_id` | Performing user ID (preserved if deleted) | UUID | 16 | Nullable UUID | None | No | No | No | Yes (`public.profiles`, `SET NULL`) |
| `image_url` | Public or signed URL of leaf photo | TEXT | Variable | HTTPS URL | None | Yes | No | No | No |
| `storage_path` | Object key inside `leaf-scans` bucket | TEXT | Variable | `{userId}/{uuid}.{ext}` | None | No | No | No | No |
| `crop_context` | User-selected target crop context | TEXT | Variable | `'tomato'`, `'eggplant'`, `'okra'`, `'auto'` | `'auto'` | Yes | No | No | No |
| `predicted_crop` | Diagnosed or gated crop species | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | Yes | No | No | No |
| `predicted_condition` | Primary predicted condition or disease | TEXT | Variable | 24 canonical names | None | Yes | No | No | No |
| `vernacular_name` | Filipino/Tagalog localized name | TEXT | Variable | Tagalog/Taglish string | None | No | No | No | No |
| `confidence` | Calibrated prediction probability score | DOUBLE PRECISION | 8 | Float `[0.0, 1.0]` | None | Yes | No | No | No |
| `is_ood` | Two-stage Out-of-Distribution rejection flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `crop_mismatch` | Unmasked species vs. selected crop conflict flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `detected_crop` | Unmasked top raw crop detected prior to gating | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | No | No | No | No |
| `top_diagnoses` | Top-k candidate classes and probabilities | JSONB | Variable | JSON array | `'[]'` | Yes | No | No | No |
| `remediation` | Base 3-step IPM protocols & references | JSONB | Variable | Structured JSON object | `'{}'` | Yes | No | No | No |
| `verifier_used` | Whether Gemini cloud cascade executed | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `verification_status` | Final cascade resolution outcome string | TEXT | Variable | `'local_resolved'`, `'cloud_verified'`, etc. | `'local_resolved'` | Yes | No | No | No |
| `diagnostic_rationale` | Explanation from local engine or Gemini verifier | TEXT | Variable | Clinical explanation | None | No | No | No | No |
| `specimen_advisory` | Corpus-grounded sanitized Specimen Advisory | JSONB | Variable | Structured bilingual JSON | None | No | No | No | No |
| `advisory_source` | Advisory provenance badge source | TEXT | Variable | `'specimen_grounded'`, `'standard'`, etc. | None | No | No | No | No |
| `verifier_dissent` | Structured dissent payload when verifier disagrees | JSONB | Variable | JSON diff object | None | No | No | No | No |
| `inference_latency_ms` | Measured end-to-end backend inference duration | INTEGER | 4 | Milliseconds `>= 0` | None | No | No | No | No |
| `archived_by_user` | Non-destructive farmer History archive flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `created_at` | Scan execution timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 3: `public.admin_scan_reviews`
Stores non-destructive pathologist ground-truth verdicts and optional disease corrections linked 1:1 per reviewed scan.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique review record identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `scan_id` | Target diagnostic scan being audited | UUID | 16 | RFC 4122 UUID | None | Yes | Yes | No | Yes (`public.diagnostic_scans`, `CASCADE`) |
| `reviewer_id` | Admin user authoring the review | UUID | 16 | RFC 4122 UUID | None | Yes | No | No | Yes (`public.profiles`, `RESTRICT`) |
| `verdict` | Pathology evaluation outcome | TEXT | Variable | `'confirmed'`, `'disputed'`, `'unusable_specimen'` | None | Yes | No | No | No |
| `corrected_crop` | Override crop species when verdict is disputed | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | No | No | No | No |
| `corrected_condition` | Override condition when verdict is disputed | TEXT | Variable | Canonical class label | None | No | No | No | No |
| `notes` | Optional agronomist observation notes | TEXT | Variable | UTF-8 prose | None | No | No | No | No |
| `created_at` | Initial review timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |
| `updated_at` | Last modification timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 4: `public.admin_audit_logs`
Immutable accountability ledger capturing administrative scan reviews, role promotions/demotions, and account status suspensions.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique audit event identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `actor_id` | Admin profile executing the action | UUID | 16 | RFC 4122 UUID | None | Yes | No | No | Yes (`public.profiles`, `RESTRICT`) |
| `action` | Categorized governance action key | TEXT | Variable | `'scan.reviewed'`, `'user.role_changed'`, `'user.suspended'`, `'user.reactivated'` | None | Yes | No | No | No |
| `target_type` | Domain entity class acted upon | TEXT | Variable | `'scan'`, `'user'` | None | Yes | No | No | No |
| `target_id` | Identifier of target scan or user | TEXT | Variable | UUID string | None | Yes | No | No | No |
| `summary` | Human-readable summary of event | TEXT | Variable | Audit description | None | Yes | No | No | No |
| `metadata` | Structured before/after state delta payload | JSONB | Variable | JSON object | `'{}'` | Yes | No | No | No |
| `created_at` | Audit event timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |
"""
