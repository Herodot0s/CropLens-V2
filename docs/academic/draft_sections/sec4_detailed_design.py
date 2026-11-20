text = """# 3. Detailed Design

This chapter establishes the management requirements (including verified hardware and software specifications), objectives, scope and limitations, modular process and control rules, and production system configuration of CropLens V2.

### 3.1 Management Requirements

#### Hardware & Software Environment Summary
* **Minimum Hardware Requirements:**
  - *End-User Browser Device:* Smartphone, tablet, or computer equipped with a `5 MP` camera, modern HTML5 Canvas browser, `2 GB RAM`, and active internet access.
  - *Local AI Inference Server:* `4-core` x86_64 processor, `8 GB RAM`, `50 GB SSD`, `4 GB VRAM` CUDA GPU (or CPU fallback), and stable broadband connection for Cloudflare Tunnel (`cloudflared`).
* **Recommended Hardware Requirements (Live Deployment & Training Spec):**
  - *End-User Browser Device:* `8+ MP` autofocus smartphone camera, `4+ GB RAM`, fast 4G/LTE or Wi-Fi connection.
  - *AI Inference & Model Training Workstation:* **AMD Ryzen 5 5600X** (6-core/12-thread), **16 GB DDR4 RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)**, **256+ GB NVMe SSD**.
* **Software Requirements:** Next.js `14.2.15` (App Router), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.14`, `@ark-ui/react ^5.40.0`, Prisma ORM `5.21.1`, Node.js `22.x`, Vercel Hobby Hosting (`arn1`), Python `3.10+` with FastAPI & Uvicorn ASGI, PyTorch `2.x` + TorchScript JIT (`croplens_dinov3_vitb16_512.pt`), Google Gemini `3.5 Flash-Lite` API, Cloudflare Tunnel (`cloudflared`), and Supabase (`eu-north-1` PostgreSQL 15 + Auth + Storage `leaf-scans`).

#### Operational Controls
1. **Unified Development Standards & Testing:** Frontend and BFF code strictly uses TypeScript `5.x` and Next.js 14 App Router contracts with bilingual key verification (`web/scripts/verify-i18n.js`). Backend Python services (`server.py`, `diagnostic_engine.py`, `verifier.py`, `advisory_validator.py`) are covered by a unified `pytest` suite.
2. **Server-to-Server Tunnel Security:** The local RTX 3070 FastAPI engine binds strictly to `127.0.0.1:8000` behind an encrypted Cloudflare Tunnel (`cloudflared`) and validates the shared `FASTAPI_API_KEY` header (`X-CropLens-Api-Key`) on all requests from Vercel BFF routes.
3. **Continuous Health & Acceptance Telemetry:** FastAPI exposes `/api/health` and `/api/metrics`, inspected live on `/admin/model` to monitor DINOv3 TorchScript readiness, CUDA allocation, Gemini verifier availability, loaded class count (`24`), and held-out acceptance gates.
4. **PostgreSQL Row Level Security & Soft Governance:** Database tables enforce strict PostgreSQL RLS using `(SELECT auth.uid())` and a pinned `SECURITY DEFINER` check (`public.is_admin()`). Regular users read/archive only their own non-archived scans (`archived_by_user = FALSE`), while active administrators perform non-destructive ground-truth validation (`public.admin_scan_reviews`), account status moderation, and audit logging (`public.admin_audit_logs`).

### 3.2 Objectives

#### 3.2.1 General Objective
To design, implement, and validate an integrated online Lab-to-Field web platform that combines deep Vision Transformers (DINOv3 ViT-B/16) and multimodal Generative AI (Google Gemini 3.5 Flash-Lite) for accurate foliar disease identification, bilingual IPM guidance, and auditable QCU campus disease surveillance across Okra, Tomato, and Eggplant.

#### 3.2.2 Specific Objectives
1. **Stratified Multi-Crop Dataset Curation:** Curate a leak-free `45,351`-image dataset (`36,285` train / `4,533` validation / `4,533` held-out test) spanning all 24 diagnostic classes across Eggplant (8), Okra (6), and Tomato (10).
2. **High-Resolution Vision Transformer Optimization:** Fine-tune DINOv3 ViT-B/16 (`86M` parameters, `512x512` RGB, 2D Axial RoPE, `logit_scale = 20.0`, 3-view Foreground Leaf Isolation) and verify held-out Acceptance Gates (`>= 95%` Top-1 Accuracy, `>= 90%` Macro F1, `>= 80%` Per-Class Recall Floor).
3. **Crop Gating & Two-Stage OOD Guardrails:** Enforce Mandatory Crop Selection, Hierarchical Crop Gating, Crop Mismatch Rejection, Hard OOD rejection ($< 0.25$), and Verifier-Assisted Borderline OOD Rescue ($0.25\\text{–}0.50$).
4. **Grounded & Sanitized Bilingual IPM Advisories:** Deliver `EN | FIL` Three-Step IPM advisories backed by `advisories.json` references, corpus-grounded Gemini 3.5 Flash-Lite Specimen Advisories, FPA active-ingredient allowlists, dosage stripping, and automatic chemical suppression on Healthy or Low-confidence ($< 0.50$) scans.
5. **Cloud Governance & Validation Reporting:** Support personal scan history archival (`/history`), profile controls (`/profile`), the filterable 24-class catalog (`/classes`), and full administrative review/surveillance workspaces (`/admin/*`).

### 3.3 Scope and Limitations

#### 3.3.1 Scope
* **Target Vegetable Species:** Covers **Eggplant** (*Solanum melongena*, 8 classes), **Okra** (*Abelmoschus esculentus*, 6 classes), and **Tomato** (*Solanum lycopersicum*, 10 classes) — **24 Diagnostic Classes** (21 pathological/pest classes plus 3 healthy leaf controls).
* **Foliar Tissue Boundary:** Analyzes symptomatic and healthy leaf blades and petioles captured close-up under natural daylight.
* **Three-Step IPM & Bilingual Support:** Outputs Cultural & Sanitation, Organic & Biological, and FPA-cautioned Chemical Controls (Last Resort) in both English (`EN`) and Filipino/Tagalog (`FIL`).
* **Online Lab-to-Field Delivery:** Accessible from mobile smartphones and desktop browsers via Vercel hosting with persistent Supabase History, PDF Summary Card export, and role-gated Admin monitoring.

#### 3.3.2 Limitations
* **Online Connectivity Requirement:** End-to-end diagnostics require internet connectivity for the Vercel BFF, Cloudflare-tunneled FastAPI GPU server, Supabase Auth/Storage/PostgreSQL, and Gemini 3.5 Flash-Lite verifier (though static `advisories.json` still provides deterministic Standard Advisories if Gemini advisory generation times out).
* **Pre-Symptomatic & Non-Foliar Boundaries:** Pathogens can only be detected after visible leaf symptoms manifest; fruit rot, root galling, and subterranean stem necrosis lie outside scope.
* **Single-Leaf Framing & Lighting Sensitivity:** Severe blur, extreme glare, or wide multi-plant canopy shots reduce confidence or trigger OOD recapture prompts.
* **Safety Chemical Suppression:** Step 3 chemical controls are intentionally withheld on Healthy leaves, Low-confidence ($< 0.50$) predictions, or diseases lacking an FPA-registered synthetic match on the curated allowlist, and dosage figures are automatically stripped.

### 3.4 Process and Control

#### Module 1: Foliar Image Acquisition, Mandatory Crop Selection, and Compression
* **CONTROL:** Accepts JPEG, PNG, and WebP uploads up to `10 MB` intake; HTML5 Canvas downscales max dimension to `1024px` under a `4 MB` transfer cap. Users MUST choose `Tomato`, `Eggplant`, or `Okra` before inference executes (`Auto-Detect` is disabled to enforce species priors).
* **PROCESS:**
  1. User stages an image on `/` or `/scan` and aligns/reviews it in the **Foliar Optical HUD**.
  2. Browser canvas compresses the image to `<= 1024px` / `< 4 MB`.
  3. Clicking a crop pill dispatches `POST /api/scan` with `file` and `crop_context` to the Vercel BFF.

#### Module 2: Foreground Leaf Isolation, DINOv3 Inference, Crop Gating, and Two-Stage OOD Guardrail
* **CONTROL:** Runs `croplens_dinov3_vitb16_512.pt` in `torch.inference_mode()` using `logit_scale = 20.0`. Applies **3-view Foreground Leaf Isolation** (`100%`, `85%`, `70%` center-weighted crops) and evaluates both Hard OOD ($< 0.25$) and Borderline OOD ($0.25\\text{–}0.50$).
* **PROCESS:**
  1. Image bytes decode into RGB via Pillow and generate three center-focused views resized to `512x512` normalized with ImageNet mean/std.
  2. DINOv3 extracts L2-normalized embeddings and computes cosine similarities across all 24 class prototypes.
  3. **Hierarchical Crop Gating** restricts predictions to the user-selected species while checking raw unmasked logits for **Crop Mismatch Rejection**.
  4. If max similarity $< 0.25$, immediately return OOD rejection; if $0.25 \\le S_{\\max} < 0.50$, invoke **Gemini 3.5 Flash-Lite** for **Verifier-Assisted Borderline OOD Rescue**.

#### Module 3: Confidence-Gated Cascade and Grounded IPM Advisory Sanitization
* **CONTROL:** Cascade triggers if Top-1 confidence $< 0.75$ or Top-1/Top-2 margin $< 0.15$. Timeout guards enforce `10.0s` verifier / `15.0s` advisory limits with deterministic fallback (`local_timeout_fallback`). `advisory_validator.py` strips dosage strings, enforces curated FPA allowlists, and suppresses Step 3 Chemical Controls when Healthy or Low confidence ($< 0.50$).
* **PROCESS:**
  1. Uncertain predictions escalate to Gemini 3.5 Flash-Lite (`cloud_verified` / `cloud_overridden`, logging any `verifier_dissent`).
  2. Signed-in sessions generate a corpus-grounded **Specimen Advisory** cited against `advisories.json` (guests receive **Standard Advisory**).
  3. Curated bilingual payload returns English + Filipino clinical text, 4-row Botanical Symptom Profile, and 3-step IPM list.

#### Module 4: Cloud Persistence, Soft Archival, and Campus Admin Governance
* **CONTROL:** Enforces Supabase Auth session validation and Prisma PostgreSQL constraints (`ON DELETE SET NULL` on `diagnostic_scans.user_id`, `ON DELETE CASCADE` on `admin_scan_reviews.scan_id`, `ON DELETE RESTRICT` on actor/reviewer audit trails).
* **PROCESS:**
  1. Authenticated `/api/scan` uploads the leaf photo to Supabase `leaf-scans` and inserts a 23-attribute telemetry row into `public.diagnostic_scans`.
  2. Farmers review `/history`, generate printable PDF **Diagnostic Summary Cards**, or archive (`archived_by_user = true`) scans non-destructively.
  3. Administrators inspect `/admin/*` overview metrics, submit pathologist reviews in `public.admin_scan_reviews`, manage user roles/statuses, and log immutable events in `public.admin_audit_logs`.

### 3.5 System Configuration

#### Production Network & Cloud Topology Endpoints
| Component | Host / Deployment Target | Protocol / Auth | Role in Live Architecture |
| :--- | :--- | :--- | :--- |
| **Next.js 14 Web & BFF** | Vercel Hobby (`arn1`) | HTTPS + Supabase SSR Cookies | Serves UI routes (`/`, `/scan`, `/classes`, `/history`, `/profile`, `/admin/*`) and BFF handlers |
| **Cloudflare Tunnel** | Encrypted HTTPS Tunnel (`cloudflared`) | TLS 1.3 + `X-CropLens-Api-Key` | Bridges Vercel BFF to the local RTX 3070 inference workstation without exposing open firewall ports |
| **FastAPI Inference Engine** | `127.0.0.1:8000` (RTX 3070 Host) | HTTP/ASGI (Internal) | Executes TorchScript DINOv3 (`croplens_dinov3_vitb16_512.pt`), 3-view isolation, and sanitization |
| **Supabase Cloud Platform** | `eu-north-1` (`pooler.supabase.com`) | PostgreSQL SSL + RLS | Houses Auth, Storage (`leaf-scans`), and 4 PostgreSQL tables via pooled (`6543`) & direct (`5432`) URLs |
| **Google Cloud AI API** | `generativelanguage.googleapis.com` | HTTPS + `GEMINI_API_KEY` | Runs **Gemini 3.5 Flash-Lite** for Cascade Verification, Borderline OOD Rescue, and Specimen Advisories |

#### Runtime Environment Parameters (Keys Redacted)
```bash
# Vercel / Next.js BFF Configuration
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT_REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[REDACTED_ANON_KEY]"
SUPABASE_SERVICE_ROLE_KEY="[REDACTED_SERVICE_ROLE_KEY]"
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-eu-north-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-eu-north-1.pooler.supabase.com:5432/postgres"
FASTAPI_URL="https://[CLOUDFLARE_TUNNEL_HOSTNAME]"
FASTAPI_API_KEY="[REDACTED_SHARED_SECRET]"

# Local RTX 3070 FastAPI Inference Node
DEVICE="cuda"
MODEL_PATH="croplens_dinov3_vitb16_512.pt"
OOD_HARD_THRESHOLD=0.25
OOD_BORDERLINE_THRESHOLD=0.50
CASCADE_CONFIDENCE_THRESHOLD=0.75
CASCADE_MARGIN_THRESHOLD=0.15
GEMINI_API_KEY="[REDACTED_GEMINI_KEY]"
```
"""
