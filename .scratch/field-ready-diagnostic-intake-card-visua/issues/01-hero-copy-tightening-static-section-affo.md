<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-hero-affordances -->
<!-- DSH-CREATED: 2026-11-04T13:56:29.227Z -->
# 01: Hero Copy Tightening and Static Section Affordance Decoupling

**What to build:** Tighten hero editorial copy to "organic pest and disease remedies", decouple static section headers from button box styling so users do not mistake them for clickable elements, and clean demonstration specimen descriptions (`FIELD_DEMO_SAMPLES`) by purging redundant Latin binomials that repeat taxon subtitles.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Hero subheadline reads "organic pest and disease remedies" in English and updated natural phrasing in Filipino.
- [x] Section headers for Photography Directives no longer share the bordered box styling of interactive buttons.
- [x] Specimen descriptions in `FIELD_DEMO_SAMPLES` and UI render without repeated Latin botanical binomials.
- [x] Automated UI contract tests verify copy updates and section tag visual attributes.

## Comments

### local — 2026-11-04T14:33:13.474Z
Hero editorial copy tightened, static section tags decoupled from button styles, specimen descriptions cleaned, and contract tests verified.

## 进度

- 进度：100%（2026-11-04T22:33:13+08:00）：Completed all Ticket 01 implementation tasks and contract tests.
