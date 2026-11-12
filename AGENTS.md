## Agent skills

### Issue tracker

Local markdown files under `.scratch/` managed via deck tools. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical roles mapped 1:1 (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (one `GLOSSARY.md` at repo root + `docs/adr/`). See `docs/agents/domain.md`.

### Custom Experts & Personas

- **Creation Guide & Algorithm**: See `docs/agents/custom-expert-creation-guide.md` for registering and activating custom experts in DSH Agency.
- **CropLens AI Engineer**: See `docs/agents/croplens-ai-engineer.md`.
- **CropLens Frontend Developer**: See `docs/agents/croplens-frontend-developer.md`.

### Environment & Tooling Conventions

- **Windows PowerShell Node/NPM Runner**: On Windows, PowerShell resolves `npm` to `npm.ps1` which may be restricted by execution policies. Always invoke package tasks via `npm.cmd` (e.g. `npm.cmd --prefix web run build`, `npm.cmd --prefix web test`) or `cmd /c "npm ..."` in CLI commands.

### Repository Directory Map

The CropLens V2 codebase follows a modular, decoupled architecture organized across distinct top-level directories:

- **Root (`/`)**: Core Python ML & FastAPI runtime (`server.py`, `diagnostic_engine.py`, `verifier.py`, `train.py`, `evaluate.py`, `export.py`, `benchmark_cascade.py`, `dataset.py`, `prepare_manifest.py`), `models/` (`dinov3.py`, `classifier.py`), `manifest.csv`, `advisories.json`, `croplens_dinov3_vitb16_512.pt`, `checkpoints/`, `DESIGN.md`, `GLOSSARY.md`, `AGENTS.md`.
- **`web/`**: Decoupled Next.js 14 App Router BFF, Redwood Botanical UI, Prisma schema, and bilingual i18n verification (`web/scripts/verify-i18n.js`).
- **`reports/`**: Model Acceptance Gate metrics (`metrics.json`), tri-modal cascade benchmark report (`benchmark_report.md`), and confusion matrix PNGs (`confusion_matrix*.png`).
- **`tests/`**: Unified `pytest` contract & integration test suite and `tests/fixtures/internet_images/` field validation leaf specimens.
- **`docs/`**:
  - `docs/adr/`: Architecture Decision Records (`ADR-0001` through `ADR-0026`).
  - `docs/agents/`: Agent tracker conventions, triage labels, domain docs guide, and Custom Expert Personas.
  - `docs/academic/`: Academic technical documentation draft assembler, DOCX compilers, `draft_sections/`, blueprints, and templates.
  - `docs/diagrams/`: DrawIO architecture/ERD diagrams (`.drawio`) and interactive HTML ERD viewers.
  - `docs/design/`: Reference design specifications (`DESIGN-oracle.md`).
  - `docs/assets/croplens-logo/`: Vector brand logo assets.
- **`scripts/`**: Dataset auditing, reproduction utilities, custom expert registration, and ERD diagram generators.
- **`.scratch/`**: Single canonical local Markdown issue tracker (`map.md` and `<feature-slug>/`).
- **`.agents/`**: Workspace agent skills (`tdd`, `code-review`, `implement`, `domain-modeling`, etc.).
