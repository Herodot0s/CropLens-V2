<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-academic-docs-diagrams-assets-consolidation -->
<!-- DSH-CREATED: 2026-11-08T07:42:43.000Z -->
# 04: Academic Documentation Compiler, Architecture Diagrams, and Brand Assets Consolidation

**What to build:** Delete the three obsolete generator stubs/wrappers from the root; relocate the active academic paper assembly pipeline, DOCX compilers, section modules, markdown blueprints, Word templates, and sample documentation into `docs/academic/`; move all DrawIO diagrams and HTML ERD previewers into `docs/diagrams/`; move the reference design oracle and vector brand logos into `docs/design/` and `docs/assets/croplens-logo/`; and update internal script paths so both the academic compilers and ERD diagram generators execute cleanly against the new directory layout.

**Blocked by:** 03: Evaluation & Benchmark Artifact Consolidation into Reports Directory

**Status:** ready-for-agent

- [ ] Obsolete root stubs (`generate_academic_draft.py`, `draft_parts.py`, `create_drawio_diagrams.py`) are deleted.
- [ ] Active academic doc-builder scripts, `draft_sections/`, markdown drafts/blueprints, `.docx` files, and the sample documentation directory are organized under `docs/academic/`, with internal path references (including `reports/confusion_matrix.png`) updated and verified.
- [ ] All `.drawio` files and HTML ERD viewers are moved into `docs/diagrams/`, and the four ERD generator scripts in `scripts/` are updated to read/write in `docs/diagrams/`.
- [ ] `DESIGN-oracle.md` is moved to `docs/design/` (retaining `DESIGN.md` at root) and `Croplens logo/` is moved to `docs/assets/croplens-logo/`.
