<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Live Gemini Adversarial and Field Smoke Suite and Full-Stack Gate -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: specimen-integrity-guardrail/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: specimen-integrity-guardrail-ticket-05 -->
<!-- DSH-CREATED: 2026-11-30T11:52:00.000Z -->

# 05: Live Gemini Adversarial and Field Smoke Suite and Full-Stack Gate

**Parent:** [spec.md](../spec.md)

**What to build:** Add an opt-in live `gemini-3.5-flash-lite` adversarial and field-boundary smoke test suite and run a full-stack verification pass across Python, Next.js, i18n, and database governance to prove the end-to-end guardrail works against real composite and marked-up imagery without breaking valid QCU field photos (`ADR-0036`):
- Create an opt-in live smoke runner (skipped or excluded from offline CI unless explicitly invoked with a live Gemini key) that evaluates real or reproducibly constructed test specimens through the diagnostic engine against `gemini-3.5-flash-lite`:
  - Adversarial rejections: Okra + Tomato stitched collage (`composite_or_collage` / `multi_species_frame`), leaf with drawn marker strokes (`digitally_edited_or_annotated`), and phone-frame screenshot (`indirect_or_synthetic_media`).
  - Field allow-list passes: cropped single leaf, natural Tomato compound leaf, leaf with a non-overlapping corner phone watermark/timestamp, and field leaf with natural background clutter.
- Tune prompt phrasing only if the live smoke reveals false positives on the field allow-list or misses on collages/markers, keeping unit/prompt contracts in sync.
- Run and verify the full offline regression gate (`pytest`, `verify:i18n`, `tsc --noEmit`, `vitest`, Next.js production build, and `db:verify`).

**Blocked by:**
- `01: Always-On Multimodal Specimen Integrity Gate and FastAPI Contract`
- `02: ADR-0032 Database Migration, Immutability Trigger, and BFF Scan Persistence`
- `03: Farmer /scan Typed Rejection Alerts, Bilingual QC Taglish Copy, and Universal Gemini Disclosure`
- `04: /history Clean Rejected Dossiers and /admin Integrity Telemetry, Drawer, and CSV Export`

**Status:** ready-for-agent

- [ ] Opt-in live `gemini-3.5-flash-lite` smoke script executes cleanly and documents observed pass/reject outcomes across adversarial (collage, marker-drawn, screenshot) and valid QCU field-boundary cases
- [ ] Full Python `pytest` suite passes without regressions
- [ ] Web `verify:i18n`, `tsc --noEmit`, full `vitest` suite, Next.js production build, and `db:verify` all pass green
