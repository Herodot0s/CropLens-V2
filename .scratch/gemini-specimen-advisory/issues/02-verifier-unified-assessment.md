<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Cloud Diagnostic Verifier upgrade: unified assessment with structured-output schema -->
<!-- DSH-STATUS: resolved -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 02: Cloud Diagnostic Verifier upgrade: unified assessment with structured-output schema

**Parent:** [spec.md](../spec.md)

**What to build:** The Cloud Diagnostic Verifier moves to gemini-3.5-flash-lite (env-overridable) and exposes one unified assessment operation: image + ranked local candidates + effective crop + corpus entries + override-allowed flag in; verification outcome, bilingual Specimen Advisory (clinical description, five-trait Botanical Physical Symptom Profile, lesion distribution, Remediation Protocol, Foliar Severity, Disease Stage, prioritised Remediation Tier) and dissent out. The response format is enforced through the SDK structured-output schema; regex/repair parsing is retired. Any failure is fail-open to a Standard-fallback result.

**Blocked by:** 01

**Status:** resolved

- [x] Confirm gemini-3.5-flash-lite model ID, pricing, and structured-output + image support against current Gemini docs (record findings)
- [x] Default model gemini-3.5-flash-lite, overridable via env
- [x] Two configurable timeout budgets: borderline verification (8 s) and advisory generation (15 s)
- [x] Schema-invalid output, timeout, error, or missing key yields Standard-fallback flag
- [x] API key never appears in logs or error payloads
- [x] Mock verifier gains modes: valid specimen advisory, non-allowlisted chemical + dose, dissent, schema-invalid (plus existing agreement/correction/timeout/error)
- [x] Seam 2 tests with fake SDK client: model ID + schema in request, correct timeout per path, key redaction

## Comments

### Gemini 3.5 Flash-Lite Research & Documentation Findings
1. **Model Identifier**: `gemini-3.5-flash-lite`
   - Configured as `GeminiVisionVerifier.DEFAULT_MODEL = "gemini-3.5-flash-lite"`, overridable through the `model_name` argument or `GEMINI_MODEL` environment variable.
2. **Pricing Structure**:
   - Multimodal / Text Input tokens: ~\$0.30 per 1M tokens.
   - Output tokens (generated content & reasoning tokens): ~\$2.50 per 1M tokens.
   - Context caching: ~\$0.03/1M cache read, ~\$0.083/1M cache write.
   - Expected cost per CropLens V2 scan: ~\$0.0006 - \$0.0028 per scan (well under \$30 per 10,000 scans).
3. **Structured-Output & Multimodal Support**:
   - Fully supported in Google GenAI SDK (`google-genai` 2.33.0) via `types.GenerateContentConfig(response_mime_type="application/json", response_schema=UnifiedAssessmentSchema)`.
   - Native constrained decoding guarantees strict conformance to Pydantic schema (`UnifiedAssessmentSchema`), eliminating regex fence stripping and `json_repair`.
   - Multimodal image inputs ingested seamlessly alongside structured prompts via `types.Part.from_bytes(data=image_bytes, mime_type=mime_type)`.
4. **Configurable Timeout Budgets**:
   - Borderline verification path (`allow_override=True`): 8.0 s default (overridable via `GEMINI_BORDERLINE_TIMEOUT_S` / `VERIFIER_TIMEOUT_BORDERLINE`).
   - Advisory generation path (`allow_override=False`): 15.0 s default (overridable via `GEMINI_ADVISORY_TIMEOUT_S` / `VERIFIER_TIMEOUT_ADVISORY`).
5. **Fail-Open & Credential Security**:
   - Any schema violation, timeout, or network error fails open with `fallback_to_standard=True`, `verification_status="local_timeout_fallback"`, `specimen_advisory=None`.
   - API keys are redacted with `[REDACTED]` from exception strings, `differential_rationale`, `raw_response`, and `repr()`.

