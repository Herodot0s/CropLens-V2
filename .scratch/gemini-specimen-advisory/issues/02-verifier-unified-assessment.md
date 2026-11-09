<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Cloud Diagnostic Verifier upgrade: unified assessment with structured-output schema -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 02: Cloud Diagnostic Verifier upgrade: unified assessment with structured-output schema

**Parent:** [spec.md](../spec.md)

**What to build:** The Cloud Diagnostic Verifier moves to gemini-3.5-flash-lite (env-overridable) and exposes one unified assessment operation: image + ranked local candidates + effective crop + corpus entries + override-allowed flag in; verification outcome, bilingual Specimen Advisory (clinical description, five-trait Botanical Physical Symptom Profile, lesion distribution, Remediation Protocol, Foliar Severity, Disease Stage, prioritised Remediation Tier) and dissent out. The response format is enforced through the SDK structured-output schema; regex/repair parsing is retired. Any failure is fail-open to a Standard-fallback result.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Confirm gemini-3.5-flash-lite model ID, pricing, and structured-output + image support against current Gemini docs (record findings)
- [ ] Default model gemini-3.5-flash-lite, overridable via env
- [ ] Two configurable timeout budgets: borderline verification (8 s) and advisory generation (15 s)
- [ ] Schema-invalid output, timeout, error, or missing key yields Standard-fallback flag
- [ ] API key never appears in logs or error payloads
- [ ] Mock verifier gains modes: valid specimen advisory, non-allowlisted chemical + dose, dissent, schema-invalid (plus existing agreement/correction/timeout/error)
- [ ] Seam 2 tests with fake SDK client: model ID + schema in request, correct timeout per path, key redaction

