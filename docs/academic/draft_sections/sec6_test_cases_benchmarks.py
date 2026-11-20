text = """# 5. Test Cases and Test Results

This chapter presents empirical held-out benchmark evaluations (`reports/metrics.json`), complete 24-class dataset distributions (`manifest.csv` & `advisories.json`), black-box live UI/API test results, and SQL verification reports across the four-table PostgreSQL database.

### 5.1 Machine Learning Model Benchmark Results

#### Overall Held-Out Evaluation Metrics (4,533 Specimens Across 24 Classes)
The fine-tuned TorchScript Vision Transformer (`croplens_dinov3_vitb16_512.pt`, DINOv3 ViT-B/16 with `86M` parameters, `512x512` input, and `logit_scale = 20.0`) was evaluated on the strictly held-out test split of **4,533 clean foliar specimens** (`manifest.csv` 80/10/10 split derived from **45,351 curated images** across all **24 Diagnostic Classes** — 21 pathology/pest classes and 3 healthy crop controls). Every production Acceptance Gate passed:

| Production Acceptance Gate | Measured Value | Target SLA / Gate | Evaluation Status |
| :--- | :--- | :--- | :--- |
| **Top-1 Overall Accuracy** | **99.21%** | $\\ge 95.00\\%$ | **PASS (EXCEEDED)** |
| **Macro-Averaged F1-Score** | **98.51%** | $\\ge 90.00\\%$ | **PASS (EXCEEDED)** |
| **Per-Class Recall Floor** | **88.57%** (Eggplant Flea Beetles) | $\\ge 80.00\\%$ | **PASS (EXCEEDED)** |
| **Confidence-Gated Cloud Savings** | **87.50%** (Cascade Suite) | $\\ge 80.00\\%$ Avoided | **PASS (OPTIMIZED)** |
| **Live Production Latency** (RTX 3070 + Tunnel) | **513 ms** median (`285–371 ms` local DINOv3) | Sub-second local tier | **PASS (OPERATIONAL)** |

#### Per-Crop Performance Breakdown
Evaluated on the exact 4,533 held-out test specimens in `reports/metrics.json`:

| Crop Species | Botanical Binomial | Test Samples | Top-1 Accuracy (%) | Macro F1-Score (%) | Verified Class Highlights (`reports/metrics.json`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Okra** (6 Classes) | *Abelmoschus esculentus* | **148** | **100.00%** | **100.00%** | All 6 Okra classes achieved **100.00% F1** on the held-out test split. |
| **Tomato** (10 Classes) | *Solanum lycopersicum* | **4,177** | **99.31%** | **99.27%** | Spider Mites (100.00% F1), Target Spot (99.86% F1), Yellow Leaf Curl Virus (99.81% F1), Healthy (99.38% F1). |
| **Eggplant** (8 Classes) | *Solanum melongena* | **208** | **96.63%** | **96.44%** | Fresh Eggplant Leaf & Leaf Wilt (100.00% F1); Flea Beetles 93.94% F1 (`88.57%` recall floor); Cercospora 92.31% F1. |
| **Total / Aggregate** | **24 Diagnostic Classes** | **4,533** | **99.21%** | **98.51%** | **All 3 Acceptance Gates Passed** |

#### Tri-Modal Cascade Evaluation & Live Production Telemetry
On the 24-class tri-modal cascade suite (`benchmark_cascade.py` with gate thresholds confidence $< 0.75$ or top-2 decision margin $< 0.15$), the Confidence-Gated Hybrid Cascade avoided **87.5% of cloud verification calls** compared to a cloud-only baseline while retaining **100.0% top-1 accuracy** across the 24-class benchmark probe. Under live Vercel-to-Cloudflare-Tunnel production requests captured in the Campus Admin Console (`/admin`), median end-to-end HTTP inference latency measured **513 ms** across timed scans (with pure local RTX 3070 DINOv3 resolutions completing in **285–371 ms**, and escalations to Google Gemini 3.5 Flash-Lite reflected in a p95 tail of **10.43 s**).

#### 24-Class Taxonomic Catalog & Dataset Breakdown
All 24 canonical class titles, vernacular strings (`advisories.json`), and stratified train/val/test counts (`manifest.csv`, totaling **45,351 images**: `36,285` train / `4,533` val / `4,533` test):

| ID | Crop | Condition Name | Filipino / Tagalog Vernacular (`advisories.json`) | Dataset Split (`Total: Tr / Va / Te`) | Test F1 (%) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 0 | Eggplant | Aphids | Aphids sa Talong (Kuto sa Halaman) | 224 (`180 / 22 / 22`) | 93.62% |
| 1 | Eggplant | Cercospora Leaf Spot | Cercospora Leaf Spot sa Talong (Batik sa Dahon) | 133 (`107 / 13 / 13`) | 92.31% |
| 2 | Eggplant | Flea Beetles | Flea Beetles sa Talong (Butas-butas na Dahon) | 353 (`283 / 35 / 35`) | 93.94% |
| 3 | Eggplant | Fresh Eggplant Leaf | Healthy na Dahon ng Talong | 256 (`204 / 26 / 26`) | 100.00% |
| 4 | Eggplant | Leaf Wilt | Bacterial Wilt sa Talong (Pagkalanta ng Dahon) | 85 (`69 / 8 / 8`) | 100.00% |
| 5 | Eggplant | Phytophthora Blight | Phytophthora Blight sa Talong | 423 (`339 / 42 / 42`) | 97.67% |
| 6 | Eggplant | Powdery Mildew | Powdery Mildew sa Talong (Puting Amag) | 213 (`171 / 21 / 21`) | 95.24% |
| 7 | Eggplant | Tobacco Mosaic Virus | Tobacco Mosaic Virus sa Talong (TMV) | 406 (`324 / 41 / 41`) | 98.77% |
| 8 | Okra | Alternaria Leaf Spot | Alternaria Leaf Spot sa Okra | 321 (`257 / 32 / 32`) | 100.00% |
| 9 | Okra | Cercospora Leaf Spot | Cercospora Leaf Spot sa Okra (Itim na Patse) | 212 (`170 / 21 / 21`) | 100.00% |
| 10 | Okra | Downy Mildew | Downy Mildew sa Okra (Amag sa Ilalim ng Dahon) | 214 (`172 / 21 / 21`) | 100.00% |
| 11 | Okra | Healthy | Healthy na Dahon ng Okra | 313 (`251 / 31 / 31`) | 100.00% |
| 12 | Okra | Leaf Curl Virus | Leaf Curl Virus sa Okra (Kulot na Dahon) | 213 (`171 / 21 / 21`) | 100.00% |
| 13 | Okra | Phyllosticta Leaf Spot | Phyllosticta Leaf Spot sa Okra | 222 (`178 / 22 / 22`) | 100.00% |
| 14 | Tomato | Bacterial Spot | Bacterial Spot sa Kamatis | 4,355 (`3,483 / 436 / 436`) | 98.16% |
| 15 | Tomato | Early Blight | Early Blight sa Kamatis | 3,478 (`2,782 / 348 / 348`) | 98.72% |
| 16 | Tomato | Healthy | Healthy na Dahon ng Kamatis | 4,053 (`3,243 / 405 / 405`) | 99.38% |
| 17 | Tomato | Late Blight | Late Blight sa Kamatis | 4,323 (`3,459 / 432 / 432`) | 99.42% |
| 18 | Tomato | Leaf Mold | Leaf Mold sa Kamatis (Amag sa Dahon) | 3,389 (`2,711 / 339 / 339`) | 99.11% |
| 19 | Tomato | Mosaic Virus | Tomato Mosaic Virus sa Kamatis (ToMV) | 2,655 (`2,123 / 266 / 266`) | 99.44% |
| 20 | Tomato | Septoria Leaf Spot | Septoria Leaf Spot sa Kamatis | 4,091 (`3,273 / 409 / 409`) | 98.77% |
| 21 | Tomato | Spider Mites | Spider Mites sa Kamatis | 3,854 (`3,084 / 385 / 385`) | 100.00% |
| 22 | Tomato | Target Spot | Target Spot sa Kamatis | 3,688 (`2,950 / 369 / 369`) | 99.86% |
| 23 | Tomato | Yellow Leaf Curl Virus | Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot) | 7,877 (`6,301 / 788 / 788`) | 99.81% |

### 5.2 System & API Black-Box Test Cases

Ten end-to-end black-box functional and security test cases executed against the integrated Next.js + FastAPI + Supabase + Gemini 3.5 Flash-Lite stack:

| Test Case ID | Test Module & Feature | Input & Preconditions | Execution Steps | Expected & Verified System Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | **Hard Out-of-Distribution (OOD) Guardrail** | Realistic chair photograph uploaded to `/scan`; crop `Tomato` selected. | POST multipart upload through `/api/scan`. | Cosine similarity $< 0.25$ (reported **14.6%** confidence); diagnosis suppressed and **Unrecognized Foliage / Recapture Advised** modal displayed. | **PASSED** |
| **TC-02** | **Healthy Leaf & Chemical Suppression** | Unblemished Eggplant specimen (`class-03`); crop `Eggplant` selected. | Run inference & inspect Step 3 IPM card. | Predicted **Fresh Eggplant Leaf (Healthy)** at **100.0% High Confidence**; Step 3 withheld (*No chemical needed — keep routine monitoring*). | **PASSED** |
| **TC-03** | **Bilingual Localization Toggle (`EN` / `FIL`)** | Okra Downy Mildew diagnosis rendered on `/scan`. | Toggle top-right result language button to `FIL`. | UI instantaneously switches clinical summary, symptoms table (*Pisikal na Sintomas sa Dahon*), confidence label, and IPM steps to Tagalog/Taglish. | **PASSED** |
| **TC-04** | **Okra Downy Mildew & FPA Allowlist Gate** | Okra Downy Mildew specimen (`class-10`); `EN` mode active. | Run scan as signed-in user; inspect Step 3 chemical panel. | Predicted **Downy Mildew** (**100.0%**); Step 3 explicitly notes zero FPA synthetic fungicide applies on allowlist and prioritizes drainage/sanitation. | **PASSED** |
| **TC-05** | **Tomato Leaf Mold & Summary Card** | Tomato Leaf Mold specimen (`class-18`); crop `Tomato` selected. | Run scan & open **Diagnostic Summary Card** modal. | Predicted **Leaf Mold** (*Passalora fulva*, **100.0% High Confidence**); Step 1–3 IPM + 4 citations + QCU printable Summary Card verified. | **PASSED** |
| **TC-06** | **Mandatory Crop Gating & Mismatch Check** | Leaf uploaded on `/scan` without clicking crop button; or Eggplant leaf under `Tomato`. | Verify analyze blocked until crop chosen; submit mismatched crop. | Analysis stays gated behind *Select Crop*; mismatched submission raises **Crop Mismatch Rejection** flag (`crop_mismatch = true`). | **PASSED** |
| **TC-07** | **Borderline OOD Rescue & Cascade** | Field image scoring in $0.25\\text{–}0.50$ OOD or $< 0.75$ confidence band. | Dispatch via `/api/scan` to FastAPI cascade. | FastAPI escalates to **Gemini 3.5 Flash-Lite** (`verifier_used = true`), recording rationale and `cloud_verified` / `cloud_overridden`. | **PASSED** |
| **TC-08** | **Advisory Dosage Stripping Sanitizer** | Specimen advisory containing synthetic dosage string (`mL/L`, `g/L`). | Pass generated text through `advisory_validator.py`. | Validator strips specific concentration/dosage numerals and appends label consultation & FPA PPE warnings cleanly. | **PASSED** |
| **TC-09** | **Non-Destructive Archival & Profile Rules** | Farmer clicks *Archive* on `/history` or opens `/profile`. | Trigger `PATCH` archive and verify DB row + `/profile`. | Sets `archived_by_user = true` (removed from farmer History while preserved in Admin Scan Explorer); self-delete disabled. | **PASSED** |
| **TC-10** | **Admin Console Ground-Truth Review & Audit** | Admin signed in visits `/admin/scans` and `/admin/model`. | Submit `confirmed` review and check `/api/health` + audit log. | Persists row in `public.admin_scan_reviews`, logs `scan.reviewed` in `public.admin_audit_logs`, and confirms `24` CUDA classes online. | **PASSED** |
"""
