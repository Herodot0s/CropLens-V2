<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-domain-adrs-personas-repository-map-sync -->
<!-- DSH-CREATED: 2026-11-08T07:42:44.000Z -->
# 05: Domain ADRs, Custom Expert Personas, and Repository Directory Map Synchronization

**What to build:** Synchronize the AI Engineer and Frontend Developer custom expert personas (and registration script) with the canonical 24 Diagnostic Classes, the `croplens_dinov3_vitb16_512.pt` Inference Artifact, the removal of the client-side Pending Diagnosis Queue, and the updated directory structure; annotate superseded ADRs (`ADR-0015`, `ADR-0018`) and update active ADRs (`ADR-0017`, `ADR-0022`); and publish an authoritative Repository Directory Map in `AGENTS.md` and `.scratch/map.md`, verified by a full green `pytest` and bilingual verification run.

**Blocked by:** 02: Test Fixtures Relocation, Legacy Static PWA Retirement, and FastAPI Server Cleanup; 03: Evaluation & Benchmark Artifact Consolidation into Reports Directory; 04: Academic Documentation Compiler, Architecture Diagrams, and Brand Assets Consolidation

**Status:** ready-for-agent

- [ ] `docs/agents/croplens-ai-engineer.md` and `scripts/register_croplens_ai_engineer.js` are updated to specify 24 Diagnostic Classes, `croplens_dinov3_vitb16_512.pt`, and `reports/` evaluation paths.
- [ ] `docs/agents/croplens-frontend-developer.md` is updated to reflect the removal of the client-side IndexedDB Pending Diagnosis Queue and the cleaned-up workspace layout.
- [ ] `ADR-0015` and `ADR-0018` are annotated as superseded, `ADR-0017` is updated to reference `reports/metrics.json` and `reports/confusion_matrix.png`, and `ADR-0022` is updated to reflect removal of the IndexedDB queue.
- [ ] `AGENTS.md` and `.scratch/map.md` include the canonical Repository Directory Map and complete ADR index through `ADR-0025`, and both `pytest` and `node web/scripts/verify-i18n.js` pass 100%.
