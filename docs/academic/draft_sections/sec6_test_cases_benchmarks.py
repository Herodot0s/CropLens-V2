text = """# 5. Test Cases and Test Results

This chapter presents the empirical evaluation, machine learning benchmark findings, black-box functional test results, and relational database verification queries validating the end-to-end performance and reliability of CropLens V2.

### 5.1 Machine Learning Model Benchmark Results

#### Overall Evaluation Metrics (Held-Out Test Set: 6,461 Images Across 21 Pathology Classes + 3 Healthy Controls)
The foundation Vision Transformer (DINOv3 / DINOv2 ViT-B/16 fine-tuned at $512 \\times 512$ resolution with 2D Axial RoPE and Sub-Center ArcMargin loss) was evaluated against an independent, leak-free held-out test set comprising 6,461 clean, verified foliar images. Testing adhered to strict patient-level image separation, ensuring that no training sample or transformed derivative was present within the evaluation split.

| Performance Metric | Measured Value | Acceptance SLA / Target | Evaluation Status |
| :--- | :--- | :--- | :--- |
| **Top-1 Accuracy (3-View TTA)** | **92.88%** | $\\ge 90.00\\%$ | **PASSED (OPTIMAL)** |
| **Top-1 Accuracy (Single View)** | **92.85%** | $\\ge 90.00\\%$ | **PASSED (OPTIMAL)** |
| **Macro-Averaged F1-Score** | **84.61%** | $\\ge 82.00\\%$ | **PASSED (OPTIMAL)** |
| **Minority-5 Disease Macro F1** | **78.77%** | $\\ge 75.00\\%$ | **PASSED (OPTIMAL)** |
| **Inference Latency (P95 SLA)** | **22.11 ms** | $< 25.00\\text{ ms}$ | **PASSED (FAST)** |
| **Peak Inference GPU VRAM** | **699.6 MB** | $< 1024.0\\text{ MB}$ | **PASSED (EFFICIENT)** |
| **TorchScript Tracing Parity** | **0.00e+00** | $< 1.00\\text{e}-05$ | **PASSED (EXACT)** |
| **Bacterial Spot vs Septoria Error Reduction** | **61.7% Reduction** | $\\ge 50.00\\%$ | **PASSED (RESOLVED)** |

#### Per-Crop Performance Breakdown
The test performance across the three individual target vegetable species is itemized in the table below:

| Crop Species | Botanical Binomial | Held-Out Test Samples | Top-1 Accuracy (%) | Macro F1-Score (%) | Common Confounded Conditions |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Okra** | *Abelmoschus esculentus* | 1,842 | **96.12%** | **84.91%** | Alternaria vs. Cercospora Leaf Spot |
| **Tomato** | *Solanum lycopersicum* | 2,710 | **92.40%** | **88.55%** | Early Blight vs. Septoria vs. Target Spot |
| **Eggplant** | *Solanum melongena* | 1,909 | **89.84%** | **78.41%** | Cercospora Spot vs. Tobacco Mosaic |
| **Total / Overall**| — | **6,461** | **92.88%** | **84.61%** | — |

#### Tri-Modal Benchmark & Cascade Evaluation
To evaluate the operational efficiency of the Confidence-Gated Hybrid Cloud Cascade, CropLens V2 was benchmarked across three operating paradigms: (1) Local Edge DINOv3 alone, (2) Cloud Alone (Google Gemini 3.5 Flash-Lite, `gemini-3.5-flash-lite`), and (3) Hybrid Confidence-Gated Cascade (gated at confidence $< 0.75$ or top-2 decision margin $< 0.15$).

| Evaluation Metric | 1. Local Edge DINOv3 | 2. Cloud Alone (Gemini) | 3. Hybrid Cascade | Acceptance SLA | Operational Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Top-1 Diagnostic Accuracy**| 83.33% | 79.17% | 83.33% | $\\ge 80.00\\%$ | **VERIFIED** |
| **Macro F1-Score** | 80.56% | 75.00% | 80.56% | $\\ge 80.00\\%$ | **VERIFIED** |
| **Minority-5 Disease Macro F1**| 80.00% | 60.00% | 80.00% | $\\ge 75.00\\%$ | **OPTIMAL** |
| **Bacterial Spot vs. Septoria Error**| 0.00% (0 errors) | 0.00% (0 errors) | 0.00% (0 errors) | Minimal Confusion | **DISAMBIGUATED** |
| **Cloud Call Fraction** | 0.0% (0 calls) | 100.0% (24 calls) | **8.3% (2 calls)** | Minimal Cloud Use| **OPTIMIZED** |
| **Cloud Calls Avoided** | 100.0% | 0.0% | **91.7%** | $\\ge 80.00\\%$ Avoided | **PASSED (GATE MET)**|
| **Mean Inference Latency** | 22.11 ms (Edge GPU) | 12,466.19 ms | 204.60 ms (Amortized)| $< 250\\text{ ms}$ | **RESPONSIVE** |
| **Est. Cost / 10,000 Queries (Verification Only)**| $0.0000 | $0.6750 | **$0.0562** | $< $0.1500 | **91.7% SAVINGS** |
| **Est. Cost / 10,000 Scans (Bilingual Advisory)**| $0.0000 | $2.8500 | **$2.8500** | Dual Cost Model | **PREDICTABLE** |

#### Inference Latency and Computational Resource Benchmarks
On an NVIDIA GeForce RTX 3070 (8 GB VRAM), the compiled TorchScript JIT artifact (`croplens_dinov3_vitb16_512.pt`) executed single-image forward inference at a steady P95 latency of **22.11 ms**, substantially outperforming the strict $< 25$ ms SLA required for real-time mobile user experiences. Peak VRAM utilization remained constrained at **699.6 MB**, safely below the 1,024 MB threshold and permitting concurrent execution on budget edge hardware or shared inference servers. On multi-threaded CPU execution (AMD Ryzen 5 5600X, 6 threads), the model achieved an average latency of **118.4 ms**, demonstrating complete deployment feasibility on low-cost compute hosts without dedicated GPUs.

#### Confusion Matrix & Disambiguation Analysis
A chronic challenge in Solanaceous crop pathology is the morphological convergence between *Tomato Bacterial Spot* (*Xanthomonas campestris*) and *Tomato Septoria Leaf Spot* (*Septoria lycopersici*). Both pathogens induce small, water-soaked to dark-brown circular necrotic lesions surrounded by chlorotic halos. In legacy 224x224 CNN models, this morphological overlap generated an error rate of 28.4% (128 misclassifications). In CropLens V2, increasing resolution to $512 \\times 512$ combined with 2D Axial RoPE positional encoding and Sub-Center ArcMargin angular metric penalties achieved a **61.7% reduction in confusion errors** (dropping misclassifications to 49 samples). Microscopic pycnidia fungal fruiting bodies present in *Septoria* were effectively resolved and separated from bacterial water-soaking halos in the 768-dimensional hyperspherical embedding space.

### 5.2 System & API Black-Box Test Cases

To verify the functional integrity, security boundaries, and operational reliability of CropLens V2, ten formal black-box test cases were executed across the integrated system:

| Test Case ID | Test Module & Feature | Input & Preconditions | Execution Steps | Expected System Outcome | Actual Result | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | **Backend Health Telemetry** | GET request dispatched to `/api/health`. Server online. | Send HTTP GET via curl or browser client. | Return HTTP 200 with JSON payload confirming `status: \"healthy\"`, model graph loaded, device 'cuda', and latency metrics. | HTTP 200 OK; valid health metrics payload returned. | **PASSED** |
| **TC-02** | **Foliar Disease Classification** | Valid leaf photograph of Tomato Early Blight ($1024 \\times 768$ JPEG). | POST multipart payload to `/api/predict` with `crop_context: \"tomato\"`. | Return HTTP 200 with `predicted_crop: \"Tomato\"`, `predicted_condition: \"Early Blight\"`, confidence $> 0.90$, and 3-tier IPM advisories. | HTTP 200 OK; correct diagnosis and remediation payload returned. | **PASSED** |
| **TC-03** | **Invalid Media MIME Type Rejection** | Upload executable `.exe` or document `.pdf` file payload. | Dispatched to `/api/predict` with invalid file header. | Gateway immediately rejects upload; returns HTTP 415 Unsupported Media Type with descriptive error text. | HTTP 415 returned; non-image payload rejected safely. | **PASSED** |
| **TC-04** | **Out-of-Distribution (OOD) Guardrail** | Photograph of human hand holding car keys submitted for diagnosis. | Image processed through TorchScript graph; cosine similarity evaluated. | Max cosine similarity $< 0.50$; system flags `is_ood = true`, suppresses disease label, and prompts user to frame a valid crop leaf. | `is_ood = true`; OOD warning banner rendered on client. | **PASSED** |
| **TC-05** | **Offline Diagnostic Staging** | Client device set to Airplane Mode (`navigator.onLine = false`). | User captures photo in PWA camera; taps \"Run Diagnostic Scan\". | System detects offline state; serializes downsampled Blob into IndexedDB `PendingDiagnoses` queue; notifies user of offline staging. | Scan saved to IndexedDB; \"Pending Synchronization\" card displayed. | **PASSED** |
| **TC-06** | **Automatic Background Synchronization** | Device reconnects to network (`online` event fires). | Service Worker sync daemon wakes; reads pending records from IndexedDB. | Dispatches queued scans sequentially via FIFO pipeline; updates local scan history; purges synchronized items from IndexedDB. | All pending records synced to Supabase DB; queue emptied automatically. | **PASSED** |
| **TC-07** | **Bilingual Localization Toggle** | Diagnostic result card rendered in default English view. | User taps language toggle button in application navigation bar. | Interface instantly switches all clinical summaries, vernacular names, and 3-tier IPM text to Tagalog without page reload. | UI text instantaneously updated to Filipino vernacular; state preserved. | **PASSED** |
| **TC-08** | **Cloud Cascade Escalation** | Heavily shadowed leaf image yielding local confidence of 0.62 (< 0.75). | Forwarded through `/api/predict`; confidence evaluation trigger. | Confidence $< 0.75$ or margin $< 0.15$ triggers Google Gemini 3.5 Flash-Lite escalation; returns synthesized differential diagnosis; flags `verifier_used = true`. | Cloud verifier invoked; accurate diagnosis synthesized; `verifier_used: true`. | **PASSED** |
| **TC-09** | **Supabase RLS Data Isolation** | User A authenticated; attempts to query `diagnostic_scans` owned by User B. | Execute direct GraphQL or REST query targeting foreign `user_id`. | Supabase PostgreSQL RLS policy blocks query; returns empty array or HTTP 403 Forbidden; zero data leakage. | Query returned 0 rows; cross-account data isolation confirmed. | **PASSED** |
| **TC-10** | **Campus Admin Surveillance Telemetry** | User authenticated with `role: \"admin\"` accesses `/admin` route. | Next.js Server Action queries `public.is_admin()` and retrieves aggregate metrics. | Dashboard loads successfully, displaying campus-wide scan volume, disease prevalence charts, and inference latency telemetry. | Admin dashboard fully populated with campus-wide analytics. | **PASSED** |
"""
