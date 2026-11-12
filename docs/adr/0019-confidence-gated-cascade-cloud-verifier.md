# Confidence-Gated Cascade Cloud Diagnostic Verifier

Relying exclusively on a lab-trained vision model leaves visually ambiguous micro-lesions and background-cluttered urban farm captures prone to error, while querying a cloud multimodal vision-language model without local taxonomic priors sacrifices fine-grained 24-class boundary precision. We decided to implement an online Confidence-Gated Cascade architecture where the fine-tuned DINOv3 ViT-B/16 model resolves clear-cut foliar pathology using calibrated cosine logits (`logit_scale = 20.0`), while ambiguous or domain-shifted specimens exhibiting borderline cosine similarity ($0.25 \le \cos\theta < 0.50$), low peak confidence ($< 0.75$), narrow top-2 decision margins ($< 0.15$), or cross-crop probability conflict are escalated to Google Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) as a prior-conditioned verifier. The cloud multimodal prompt is seeded with the local model's candidate hypotheses, the complete canonical condition list for the target crop, and curated grounding facts to perform differential pathology inspection, crop mismatch verification, and non-foliar OOD rejection.

## Considered Options

- **Local Model Alone (0% Cloud Verifier):** Fast inference, but vulnerable to lab-to-field domain shift when urban farm backgrounds (soil, mulch, hydroponic pipes) dilute global patch embeddings or when early-stage lesions converge visually.
- **Cloud VLM Alone (No Local DINOv3 Priors):** Slower end-to-end response and empirically lower top-1 accuracy (79.17% vs. 83.33% local edge on held-out test data) when unseeded by fine-tuned 24-class metric priors.
- **Online Confidence-Gated Hybrid Cascade:** Optimal accuracy balance. High-certainty foliar scans retain proven local DINOv3 metric authority, while borderline, background-shifted, or cross-crop conflicted captures invoke the prior-seeded Cloud Diagnostic Verifier.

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
