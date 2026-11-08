<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Workspace Cleanup, Directory Reorganization, and Domain Map Synchronization -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-workspace-cleanup-directory-org-20261108 -->
<!-- DSH-CREATED: 2026-11-08T07:42:00.000Z -->

## 维护者原话

出处：本会话（2026-11-08）
> /grill-with-docs lets do a clean up and organize the project here, and update whichever rule/file or map for updated directories.
> Round 1: yes (Option A keep core Python ML/FastAPI entrypoints and runtime weights/manifests at root; consolidate academic doc compilers and diagrams under docs/; move evaluation outputs to reports/, field test images to tests/fixtures/, oracle design and logo assets to docs/; remove duplicate root issues/ and map.md in favor of .scratch/; retire legacy vanilla static/ PWA and reconcile glossary/persona drift; purge transient caches and harden .gitignore)
> Round 2: yes (delete dead doc/diagram stubs; update secondary scripts; annotate superseded ADRs and publish Repository Directory Map to AGENTS.md and .scratch/map.md)

## Problem Statement

Developers, AI agents, and academic evaluators working in the CropLens V2 repository face significant navigation friction, documentation drift, and workspace clutter accumulated across multiple rapid prototyping and redesign iterations:
1. **Severe Root Directory Clutter**: Over forty non-runtime files—including academic documentation compilers, markdown paper drafts, Word templates, eight DrawIO database and architecture diagrams, HTML diagram previewers, tri-modal confusion matrices, benchmark reports, and dead script stubs—sit directly in the repository root alongside core Python machine learning and FastAPI inference entrypoints.
2. **Duplicate Issue Tracking & Map State**: A legacy issue directory and root exploration map duplicate the canonical local markdown tracker inside the scratch workspace, creating ambiguity over which map and ticket history is authoritative.
3. **Ephemeral Tool & Cache Pollution**: Eleven temporary pytest cache directories, leftover partial binary downloads inside the scratch workspace, DrawIO backup files, and root package-manager stores pollute directory listings and risk accidental version-control staging.
4. **Unstructured Test Fixtures & Legacy Static Assets**: Field validation leaf photographs reside in an ad-hoc space-delimited root folder, and a superseded vanilla JavaScript static Progressive Web App remains mounted by the FastAPI service despite the platform having migrated to a decoupled Next.js Backend-for-Frontend architecture.
5. **Domain Glossary, ADR, and Expert Persona Drift**: Custom expert persona definitions, registration scripts, and earlier Architecture Decision Records still reference 21 diagnostic classes instead of the canonical 24 Diagnostic Classes, an outdated Inference Artifact name, and a client-side IndexedDB Pending Diagnosis Queue that was intentionally removed from the web application. Furthermore, no canonical directory map exists in the workspace agent rules to guide human or AI navigation after reorganization.

## Solution

Reorganize the CropLens V2 workspace around clear architectural boundaries while keeping core machine learning and inference entrypoints stable at the root, and synchronize all domain documentation, Architecture Decision Records, custom expert personas, and workspace maps:
1. **Root-Anchored Core ML & Inference Runtime**: Retain the core Python DINOv3 training, evaluation, export, cascade benchmarking, and FastAPI inference entrypoints, model definitions, Ground Truth Manifest, Remediation Protocol advisories, and Inference Artifact weights at the repository root so CLI workflows and web Backend-for-Frontend integrations remain stable.
2. **Consolidated Documentation, Academic Compiler, and Diagram Subtrees**: Prune dead generator stubs and relocate the active academic paper assembly pipeline, DOCX compilers, templates, and reference samples into a dedicated academic documentation directory. Move all DrawIO Entity-Relationship and deployment diagrams plus HTML previewers into a dedicated diagrams directory, and organize reference design specifications and brand vector logos under structured documentation subdirectories.
3. **Dedicated Evaluation Reports & Test Fixtures Directories**: Consolidate local zero-dependency evaluation metrics, tri-modal cascade benchmark reports, and confusion matrix visualizations into a dedicated reports directory, and relocate field test leaf imagery into a structured test fixtures directory.
4. **Legacy Static PWA Retirement & Single Canonical Tracker**: Retire the superseded vanilla JavaScript static directory and its legacy test module, remove the static file mount from the FastAPI service, delete the duplicate root issue tracker and root exploration map in favor of the canonical scratch tracker, and purge all transient cache and backup directories with hardened ignore rules.
5. **Synchronized Domain Docs, ADRs, Personas, and Repository Map**: Align the Domain Glossary, Architecture Decision Records, and AI/Frontend custom expert personas with the current 24-class Foliar Pathology system and decoupled Next.js architecture, and publish an authoritative Repository Directory Map in the workspace agent rules and exploration map.

## User Stories

1. As a Developer, I want the repository root to contain only active runtime entrypoints, core configuration, and canonical top-level directories, so that I can immediately locate the FastAPI diagnostic service and DINOv3 training scripts without scrolling past dozens of diagrams and document drafts.
2. As an AI Engineer, I want the core Python machine learning modules, Ground Truth Manifest, Remediation Protocol advisory catalog, and TorchScript Inference Artifact to remain anchored at the root, so that existing CLI training, export, and diagnostic workflows execute without breaking import resolution.
3. As an Academic Author, I want all markdown draft sections, DOCX compilation scripts, paper blueprints, and Word templates grouped inside a dedicated academic documentation folder, so that I can compile the technical documentation package cleanly in one place.
4. As an Academic Author, I want obsolete four-line script stubs and superseded draft fragments deleted, so that there is no confusion about which script assembles and compiles the technical paper.
5. As a Database Architect, I want all DrawIO Entity-Relationship Diagrams, relational schemas, deployment diagrams, and interactive HTML ERD viewers stored in a dedicated diagrams directory, so that schema documentation is separated from application code.
6. As a Database Architect, I want the ERD generation scripts to output directly to the diagrams directory and temporary DrawIO backup files to be removed and ignored, so that regenerating diagrams never pollutes the repository root.
7. As an AI Engineer, I want `metrics.json`, `benchmark_report.md`, and all confusion matrix PNGs stored inside a dedicated reports directory, so that Model Acceptance Gate artifacts and Confidence-Gated Cascade benchmark outputs are organized in a single auditable location.
8. As an AI Engineer, I want the evaluation and cascade benchmark CLIs to default their output paths to the reports directory while still supporting custom CLI path overrides, so that running evaluations out-of-the-box keeps the root clean.
9. As an Academic Author, I want the DOCX documentation generator to automatically embed the confusion matrix visualization from the reports directory, so that rebuilding the technical paper includes the latest evaluation figures.
10. As a QA Engineer, I want field validation leaf photographs stored in a standard test fixtures directory without spaces in the path, so that automated diagnostic engine, FastAPI server, and reproduction scripts reference clean, predictable fixture paths.
11. As a Backend Maintainer, I want the superseded vanilla JavaScript static PWA directory and its FastAPI static mount removed, so that the FastAPI server operates purely as a dedicated inference microservice for the decoupled Next.js client.
12. As a QA Engineer, I want the obsolete vanilla static PWA test replaced by the comprehensive Next.js PWA and Ark UI contract test suite, so that test runs only validate active production architecture.
13. As a Project Maintainer, I want the duplicate root issues directory and root exploration map deleted, so that the local markdown tracker inside the scratch workspace serves as the single source of truth for specs, maps, and tickets.
14. As a Developer, I want all leftover pytest temporary cache folders, partial tool binary downloads, Python bytecode caches, and stray root package stores purged and added to version-control ignore rules, so that `git status` and directory searches stay fast and clean.
15. As a Frontend Designer, I want the active Redwood Botanical design system specification kept at the root for design skill discovery while the reference oracle document and raw brand logo SVGs are archived under structured documentation subdirectories, so that active design rules are separated from reference assets.
16. As an AI Agent consuming the Domain Glossary, I want obsolete terms such as the removed client-side Pending Diagnosis Queue purged from the glossary, so that domain vocabulary strictly reflects current system behavior.
17. As an AI Agent assuming the CropLens AI Engineer persona, I want my persona instructions and registration script to specify 24 Diagnostic Classes and the canonical 512x512 TorchScript Inference Artifact, so that my guidance matches the production model contract.
18. As an AI Agent assuming the CropLens Frontend Developer persona, I want my persona instructions to reflect the removal of the client-side IndexedDB offline queue and document the updated workspace layout, so that I never re-introduce deprecated offline queue patterns.
19. As an Architect reviewing Architecture Decision Records, I want superseded ADRs (the initial IndexedDB offline queue and unified FastAPI static hosting) clearly annotated as superseded and active ADRs updated with current artifact paths, so that historical trade-offs and current architectural truth are both transparent.
20. As an AI Agent or Developer onboarding to the repo, I want a concise Repository Directory Map published in the workspace agent rules and exploration map, so that every session immediately understands where code, tests, fixtures, reports, diagrams, and domain docs reside.

## Implementation Decisions

- **Root Runtime Preservation**: Keep the nine core Python machine learning and API modules, the neural network model package, the Ground Truth Manifest, the Remediation Protocol JSON catalog, the active design system specification, the Domain Glossary, and the compiled TorchScript / pretrained checkpoint weights at the repository root.
- **Academic Documentation Subtree**: Create a dedicated academic documentation directory under the docs tree to house the section-based draft assembler, the modular and standalone DOCX builders, the markdown table parser, the section modules, the compiled markdown draft, the paper blueprint, the DOCX deliverables, and the sample documentation archive. Update internal file references within the assembler and DOCX builders so they resolve relative to their new directory and pull the confusion matrix image from the reports directory. Delete the three dead/wrapper Python scripts from the root.
- **Architecture & ERD Diagrams Subtree**: Create a dedicated diagrams directory under the docs tree to store all DrawIO diagram files and standalone HTML diagram previewers. Update the four diagram generation scripts in the scripts directory so that reading and writing `.drawio` and `.html` files targets the diagrams directory relative to the repository root. Delete the leftover DrawIO `.bkp` file.
- **Design Reference & Brand Assets Subtrees**: Relocate the reference design oracle document into a design subdirectory under docs, and relocate the raw SVG brand logos into an assets subdirectory under docs.
- **Evaluation & Benchmark Reports Subtree**: Create a top-level reports directory and move the structured evaluation metrics JSON, the tri-modal benchmark markdown report, and all four confusion matrix PNGs into it. Update the default output arguments in the evaluation and cascade benchmark modules to write to the reports directory by default when invoked from the CLI.
- **Test Fixtures Standardization**: Relocate the three field validation leaf images into a dedicated fixtures subdirectory inside the tests tree. Update path references across the diagnostic engine test suite, the field leaf diagnosis test suite, the FastAPI server test suite, and the reproduction utility script.
- **Legacy Static PWA Retirement**: Delete the legacy root static directory and its corresponding legacy test module. Simplify the FastAPI application factory by removing the static directory parameter and static file mounting logic, leaving all `/api/health` and `/api/predict` contracts intact.
- **Issue Tracker Deduplication & Cache Purge**: Delete the duplicate root issues directory and root exploration map. Purge all eleven `pytest-cache-files-*` directories, bytecode caches, root `.pnpm-store`, `.impeccable-cache`, and transient binary folders inside the scratch workspace. Expand version-control ignore rules to cover transient tool caches, backup files, and the relocated test fixtures path.
- **Domain Model, ADR, Persona, and Map Synchronization**:
  - Maintain the Domain Glossary without the retired Pending Diagnosis Queue term.
  - Annotate the early offline-queue ADR and unified FastAPI static-hosting ADR as superseded by the decoupled Next.js Backend-for-Frontend architecture and streamlined farmer workstation decisions; update the local metric artifacts ADR to reference the reports directory; and refine the Ark UI headless architecture ADR to remove the retired IndexedDB queue requirement.
  - Update the AI Engineer persona and its registration script to reflect 24 Diagnostic Classes (21 foliar pathologies + 3 healthy controls) and the 512x512 TorchScript Inference Artifact.
  - Update the Frontend Developer persona to reflect the removal of the client-side IndexedDB queue and include the updated directory structure.
  - Publish a canonical Repository Directory Map in the root agent rules file and update the scratch exploration map to include all decisions through ADR-0025.

## Testing Decisions

- A good test validates external behavioral contracts, CLI and API boundaries, and repository invariants rather than internal implementation details.
- **Primary Testing Seam — Automated Pytest Contract & Integration Seam**:
  - The full `pytest` suite across the tests directory serves as the single unified verification seam:
    1. **FastAPI & Diagnostic Engine Seam**: Verifies `/api/health`, `/api/predict`, Out-of-Distribution Rejection, Confidence-Gated Cascade routing, Hierarchical Crop Gating, and real field leaf diagnosis using the relocated test fixtures.
    2. **Evaluation, Export & Benchmark Seam**: Verifies TorchScript parity, Model Acceptance Gate computation, confusion matrix rendering, and tri-modal cascade benchmark artifact generation.
    3. **Next.js BFF, PWA & Bilingual Contract Seam**: Verifies all 13 Next.js routes, Redwood Botanical design tokens, absence of deprecated offline queue modules, and 100% English/Filipino Vernacular Localization parity across all 24 Diagnostic Classes.
  - **Documentation & Diagram Script Seam**: Executing the relocated draft assembler and diagram generator scripts verifies that all relative path updates resolve cleanly without file-not-found errors.
- Prior art: Existing contract and integration suites in the tests directory and the bilingual verification script in the web workspace.

## Out of Scope

- Moving the core Python ML/FastAPI modules (`server.py`, `diagnostic_engine.py`, `train.py`, etc.) or `models/` out of the repository root into a nested Python package.
- Modifying neural network weights, DINOv3 ViT-B/16 architecture, Sub-Center ArcMargin hyperparameters, or training data splits.
- Altering Next.js 14 application routes, Prisma database schemas, or Redwood Botanical UI components inside the web workspace.
- Changing any of the 24 canonical Diagnostic Classes or Philippine IPM Remediation Protocol advisories.

## Further Notes

- All file moves and deletions should preserve clean git tracking where applicable and leave `pytest` passing at 100% across every vertical ticket slice.
