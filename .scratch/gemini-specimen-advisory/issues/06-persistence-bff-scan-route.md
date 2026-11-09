<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Diagnostic Scan Record advisory fields and BFF scan route (with Vitest) -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 06: Diagnostic Scan Record advisory fields and BFF scan route (with Vitest)

**Parent:** [spec.md](../spec.md)

**What to build:** The Diagnostic Scan Record gains three nullable fields (Specimen Advisory JSON, advisory source, verifier dissent JSON) via an additive migration; legacy records read as Standard-sourced. The BFF scan route sends generate_advisory true only for authenticated users, persists source/advisory/dissent, and returns the scan identifier so a pending advisory can be requested. Vitest is introduced to the web workspace.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Additive Prisma migration; legacy records treated as standard
- [ ] Aggregate telemetry keeps working with new fields
- [ ] Authenticated -> generate_advisory true; guest -> false
- [ ] Advisory source, Specimen Advisory, dissent persisted for authenticated users; guests not persisted
- [ ] Scan ID returned in response
- [ ] Existing timeout/unavailable error mapping preserved
- [ ] No Gemini env vars added to web tier
- [ ] Vitest added with test script; route handler tests with mocked Supabase/Prisma and stubbed fetch

