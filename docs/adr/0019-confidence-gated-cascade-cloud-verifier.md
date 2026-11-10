# Confidence-Gated Cascade Cloud Diagnostic Verifier

Relying exclusively on edge vision models leaves visually ambiguous micro-lesions (such as early-stage Bacterial Spot versus Septoria Leaf Spot) prone to error, while querying a cloud multimodal vision-language model on every image introduces prohibitive round-trip latency, network dependency, and recurring cloud API costs. We decided to implement a Confidence-Gated Cascade architecture where the fine-tuned edge DINOv3 ViT-B/16 model resolves clear-cut foliar pathology locally in real time (P50 = 22.11 ms on GPU / 2,297 ms on CPU), while ambiguous specimens exhibiting low peak confidence ($< 0.75$) or narrow decision margins between the top-2 candidate hypotheses (margin $< 0.15$) are escalated to Google Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) as a prior-conditioned verifier. The cloud multimodal prompt is seeded with the local model's candidate hypotheses and curated grounding facts to perform differential pathology inspection, while preserving strict offline-first fail-open degradation to the local prediction whenever network connectivity is degraded or unavailable.

## Considered Options

- **Local Edge Alone (0% Cloud):** Sub-millisecond inference and complete offline autonomy, but remains vulnerable to ambiguous lesion convergence on borderline disease stages (e.g. bacterial spot vs. septoria).
- **Cloud Alone (100% Cloud):** Expensive at scale ($0.6750 per 10k verification queries, $2.85 per 10k full advisory queries), slower end-to-end response (P50 $\sim 12.9$ s over internet latency and retry backoff), non-functional offline, and empirically lower top-1 accuracy (79.17% vs. 83.33% local edge on held-out test data) due to zero/few-shot prompt hallucination on fine-grained distinctions.
- **Confidence-Gated Hybrid Cascade:** Optimal hybrid balance. Unambiguous foliar scans remain 100% offline at zero API cost; only borderline cases ($< 0.75$ confidence or $< 0.15$ top-2 margin) invoke the cloud verifier.

## Empirical Benchmark Evidence & Operational Metrics

Empirically validated in Ticket 11 on the stratified held-out test split using real Google Gemini 3.5 Flash-Lite:

1. **Cloud Escalation & Call Avoidance:** Exactly 2 of 24 stratified test classes triggered escalation (Okra Cercospora Leaf Spot at 0.569 confidence, Okra Downy Mildew at 0.719 confidence), achieving an empirical **91.67% cloud call reduction** (exceeding the $\ge 80.0\%$ SLA target).
2. **Diagnostic Accuracy:** Cascade achieved **83.33% Top-1 accuracy** and **80.56% Macro F1**, outperforming Cloud Alone (79.17% Top-1, 75.00% Macro F1). The local model's authority is preserved on high-confidence scans, preventing cloud overrides on proven local features.
3. **Dual Cost Model:**
   - *Guest / Verification-Only Scans:* **$0.0562 per 10,000 queries** under empirical 8.33% escalation ($0.1012 at a conservative 15% escalation budget), delivering a **91.67% API cost reduction** compared to 100% cloud alone ($0.6750 per 10k queries).
   - *Signed-In Scans (ADR-0026 Specimen Advisory):* **$2.8500 per 10,000 scans** (~1,200 input tokens + ~650 output tokens at $0.075 / $0.30 per 1M tokens), generating leaf-specific bilingual clinical descriptions, 5-trait symptom profiles, and 3-tier localized IPM remediation.
4. **Timeouts & Deadlines:**
   - *Borderline Verification Timeout:* Configured to **10.0s** (adjusted from provisional 8.0s due to the Google GenAI SDK's hard 10,000 ms minimum HTTP client deadline constraint), providing ample buffer over normal ~3.5s–4.5s HTTPS calls while preventing UI lockups.
   - *Advisory Generation Timeout:* Configured to **15.0s**, accommodating complex bilingual JSON generation (empirical P50 = 3,923 ms, P95 = 5,074 ms) in background execution.
