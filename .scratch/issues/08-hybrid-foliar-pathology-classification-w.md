<!-- DSH-IDEMPOTENCY-KEY: deck-418d07a0-5977814 -->
<!-- DSH-ISSUE-KIND: spec -->
<!-- created: 2026-10-30T07:13:04.762Z -->
# Hybrid Foliar Pathology Classification with Gemini Flash-Lite Cascade and Hierarchical Crop Gating


## 维护者原话

出处：本会话 (2026-10-30)
> I want to strengthen and improve the classification and accuracy by using a gemini 3.5 Flash-Lite (Api-key: ...) to help with the classification not just our model working but the gemini 3.5 Flash-lite and if possible of ways to increase the classification accuracy of our models just by fine tuning or tweaking it here that would be good

## Problem Statement

Smallholder farmers and extension workers in the Philippines inspecting Okra, Tomato, and Eggplant crops experience misclassifications when diseases present subtle, micro-lesion, or visually identical foliar symptoms (such as Tomato Bacterial Spot vs Septoria Leaf Spot, or Eggplant Wilt vs Early Blight). While the local 512x512 DINOv3 ViT-B/16 model achieves 92.88% accuracy on clear symptoms, difficult boundary cases and cross-crop confusions require deeper multimodal reasoning. However, routing all images to cloud LLMs causes high latency, drains cellular data, incurs expensive API costs, and completely breaks in offline rural fields with poor connectivity.

## Solution

CropLens V2 introduces a Confidence-Gated Cascade Cloud Verifier architecture combined with local Hierarchical Crop Gating. The edge DINOv3 model serves as a high-speed (~22ms) primary classifier. When local confidence is high (>= 0.75), results return immediately without cloud calls. When borderline or ambiguous symptoms (< 0.75) are encountered, the system escalates to Google Gemini Flash-Lite as a prior-conditioned verifier seeded with top local candidate hypotheses, returning structured differential rationale. If the network drops or times out, the system fails open to the local prediction. Concurrently, hierarchical crop gating eliminates cross-species misclassifications, and deeper local fine-tuning (blocks 4..11, pathology cutout) enhances edge accuracy.

## User Stories

1. As a tomato farmer in Laguna, I want ambiguous leaf spots on my tomato plant verified by an agronomic AI rationale, so that I can confidently distinguish Bacterial Spot from Septoria Leaf Spot without second-guessing.
2. As a field extension worker in Batangas, I want high-confidence leaf scans to return results in milliseconds, so that I can inspect hundreds of healthy and clearly diseased plants quickly without eating through my cellular data quota.
3. As a smallholder farmer in an isolated upland barangay with no cellular reception, I want the system to seamlessly use the local model even if cloud verification cannot be reached, so that my field diagnostics are never blocked by a network outage.
4. As an okra grower in Pangasinan, I want to filter my diagnosis specifically to Okra conditions, so that symptoms on my okra leaves are never erroneously diagnosed as tomato or eggplant diseases.
5. As an agricultural researcher, I want the system to explain why a specific disease was chosen when symptoms are ambiguous, so that I can inspect the differential morphological evidence (such as halo presence, lesion geometry, or fungal fruiting bodies).
6. As a system operator, I want the cloud verifier to operate with strict timeouts, so that a slow external API does not hang the mobile user interface.
7. As a privacy-conscious administrator, I want cloud API credentials managed via secure environment variables rather than hardcoded in source code or client bundles, so that security breaches and quota abuse are prevented.
8. As a farm co-op technician, I want diagnostic outputs to clearly disclose whether the assessment was computed locally or validated by cloud AI, so that I understand the provenance of the recommendation.
9. As a mobile phone user with low battery, I want cloud queries to only occur when genuinely necessary, so that radio power consumption is minimized during long field sessions.
10. As a developer verifying system safety, I want automated regression tests to run without active internet connections or billable API calls, so that our CI/CD pipeline remains fast, deterministic, and free.

## Implementation Decisions

- Cloud Diagnostic Verifier: Multimodal Gemini Flash-Lite integration via an injectable CloudVisionVerifier interface (ADR-0019).
- Prior-Conditioned Prompting: Escalated requests pass the leaf image along with the local DINOv3 model's top-3 candidate classes, confidence scores, and crop identity, requesting structured JSON confirmation or differential correction.
- Resilience and Graceful Fallback: 3.0-second timeout on cloud verification calls; upon timeout, rate-limiting, or network disconnect, system automatically returns the local prediction with verification_status="local_timeout_fallback".
- Response Schema Extension: Non-breaking addition of verifier_used: bool, verification_status: str, and diagnostic_rationale: Optional[str] to the diagnostic payload.
- Hierarchical Crop Gating: Support for both automatic crop prediction and client-supplied crop constraint (ADR-0020), masking logits from non-target crops.
- Local Representation Upgrades: Expansion of fine-tuning depth to ViT-B blocks 4 through 11 with 8-stage Layer-Wise Learning Rate Decay (LLRD) and pathology-safe Cutout augmentation.
- Configuration and Security: GEMINI_API_KEY and GEMINI_MODEL sourced strictly from server environment configuration (.env).

## Testing Decisions

- Only external behavior and API contracts are tested, mocking the cloud network interface at the CloudVisionVerifier seam.
- Unit and integration tests cover:
  1) Instant bypass when local confidence >= 0.75 (0 mock calls made).
  2) Escalation when local confidence < 0.75 (mock verifier called with candidate priors).
  3) Graceful degradation upon verifier exception or timeout.
  4) Logit masking under hierarchical crop gating.
  5) Smoke test for live Gemini API connection (conditional on environment key presence).
- Prior art: tests/test_server.py, tests/test_diagnostic_engine.py, tests/test_train.py.

## Out of Scope

- Replacing the offline-first DINOv3 edge model with a cloud-only pipeline.
- Interactive multi-turn chat sessions with Gemini.
- Non-foliar plant organ classification (fruit, root, stem).

## Further Notes

- Benchmarking should compare local-only, gemini-only, and cascade accuracy on the held-out clean test split (6,461 images).

## 进度

- 进度：100%（2026-10-30T17:00:31+08:00）：Completed Spec #08: all 5 child tickets implemented and verified with 85 passing tests

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-30T09:00:31.457Z
收口核对结论 (Reconciliation Report for Spec #08):
All 5 child implementation tickets under Spec #08 have been completed, verified, and closed:
- Ticket #09 (Injectable Cloud Vision Verifier): Implemented verifier.py with CloudVisionVerifier protocol, CloudVerificationResult, GeminiVisionVerifier (3.0s timeout, environment-only keys, fail-open fallbacks), and MockVisionVerifier. 22 unit tests passing in tests/test_verifier.py.
- Ticket #10 (Confidence-Gated Cascade Diagnostic Engine & API Schema): Injected CloudVisionVerifier into FoliarDiagnosticEngine, added confidence-gated cascade (>= 0.75 local bypass, < 0.75 cloud escalation, fail-open degradation), extended DiagnosticResponse schema in server.py. Tested with zero network calls.
- Ticket #11 (Hierarchical Crop Gating & Interactive Selector): Implemented hard logit masking (-1e9) in diagnostic_engine.py eliminating 100% of cross-crop false positives, dual query/form crop ingestion in server.py, and single-tap responsive crop selector chips in PWA UI.
- Ticket #12 (DINOv3 Deeper Fine-Tuning & Botanical Cutout): Implemented deeper unfreezing of transformer blocks 4..11 with 8-stage LLRD in train.py and botanical pathology Cutout/GridMask preserving foliar pigments in dataset.py.
- Ticket #13 (Statistical Benchmark & Tri-Modal Evaluation): Created benchmark_cascade.py evaluating Local Edge, Cloud Alone, and Hybrid Cascade paradigms, tracking accuracy, Macro F1, Minority-5 F1, Bacterial vs Septoria disambiguation, cloud call reduction (>= 80% avoided), and Gemini Flash-Lite API cost; generated metrics.json, confusion matrix PNGs, and 12 unit tests in tests/test_benchmark.py.

Full test suite: 85 passed, 1 skipped (live network smoke test), 0 failed.
Fallback route note: Non-git workspace detected; baseline established at $env:TEMP\croplens_v2_baseline, changes remain uncommitted per fallback route guidelines. User prompt will follow for final spec wrap-up check.


## Answer

