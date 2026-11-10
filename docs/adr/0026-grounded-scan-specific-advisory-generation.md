---
status: accepted
---

# Grounded Scan-Specific Advisory Generation

Static per-class advisories cannot describe the leaf actually photographed (severity, stage, lesion distribution), so we decided to have Gemini 3.5 Flash-Lite generate the diagnostic content (clinical description, Botanical Physical Symptom Profile, Remediation Protocol, Foliar Severity, Disease Stage) in English and Filipino for every in-distribution scan, persisted immutably per scan. To prevent hallucination the curated `advisories.json` is retained as a hidden Curated Advisory Corpus injected into the prompt, chemical active ingredients are validated against the class allowlist after generation, dosages are never generated, and the corpus content is shown verbatim as a Standard Advisory whenever Gemini is unavailable. The same single call performs verification, but the Confidence-Gated Cascade (peak confidence < 0.75 or top-2 margin < 0.15) still decides whether Gemini may override the local DINOv3 diagnosis; at high confidence the local diagnosis is authoritative and Gemini's dissent is recorded silently as a retraining candidate.

## Considered Options

- **Pure LLM generation without a corpus**: rejected; no factual anchor, chemical recommendations unverifiable.
- **Google Search grounding**: deferred; added latency and per-query cost, citation quality hard to validate, structured-output compatibility on Flash-Lite unconfirmed.
- **Gemini override on every scan**: rejected; a general VLM is less reliable than the fine-tuned 24-class model on high-confidence fine-grained distinctions.

## Consequences

Amends ADR-0011 (remediation becomes generated, corpus-grounded), ADR-0019 (Gemini is now called on every non-OOD scan; override authority remains gated, and the top-2 margin gate is now implemented), and ADR-0024 (symptom profile is scan-specific). The frontend hard-coded bilingual copies are removed; the server is the single source of diagnostic content. Specimen Advisories are generated only for signed-in Urban Farmers (guests receive the Standard Advisory) to bound API exposure, and failed generations are never retried because Diagnostic Scan Records are immutable. Because every signed-in scan image now leaves the device, a paid-tier Gemini key is required (no prompt data used for product improvement) and the scan page discloses Gemini processing; thresholds (0.75 peak confidence / 0.15 top-2 margin) and timeouts (10.0s borderline verification deadline, 15.0s advisory generation deadline) have been empirically validated in benchmark Ticket 11 against real `gemini-3.5-flash-lite`, confirming 91.67% cloud call avoidance on held-out test data, 3,923 ms P50 / 5,074 ms P95 advisory latency, 25.0% active chemical allowlist stripping by the advisory validator, and exact $2.85 / 10k signed-in advisory scan cost predictability.
