<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Backend Curated Advisory Corpus module and Standard Advisory in prediction response -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 01: Backend Curated Advisory Corpus module and Standard Advisory in prediction response

**Parent:** [spec.md](../spec.md)

**What to build:** The curated per-class advisory data becomes the Curated Advisory Corpus, served from one backend module. Each Diagnostic Class gains a structured chemical active-ingredient allowlist (canonical IDs + bilingual names; provisional until agronomy review). The prediction endpoint returns advisory_source (standard for in-distribution, none for OOD) and a complete bilingual standard_advisory payload, so any client always has actionable fallback content.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Corpus module exposes per-class grounding payload and bilingual Standard Advisory builder
- [ ] Each of the 24 Diagnostic Classes has an explicit, reviewable chemical allowlist marked as pending review
- [ ] Prediction response includes advisory_source and standard_advisory; OOD returns advisory_source none and no advisory
- [ ] Existing response fields unchanged (backward compatible)
- [ ] Advisories-completeness test extended: complete EN/FIL Standard Advisory for all 24 classes; Latin binomials preserved in Filipino (ADR-0025)

