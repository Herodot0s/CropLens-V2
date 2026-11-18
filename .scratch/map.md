# Exploration Map

## Destination
Deployable, field-grade CropLens V2 diagnostic system:
- High-precision DINOv3 ViT-B/16 foliar pathology model for Okra, Tomato, and Eggplant in the Philippines.
- Optimized TorchScript/ONNX inference artifact passing strict Macro F1 and minority recall gates.
- Mobile-friendly FastAPI + PWA web service tailored for Filipino farmers and agronomists.

## Notes
- Hardware: NVIDIA GeForce RTX 3070 (8GB VRAM) and AMD Ryzen 5 5600X CPU.
- Backbone: Meta DINOv3 ViT-B/16 (`dinov3_vitb16_pretrain_lvd1689m-73cec8be.pth`).

## Decisions so far
- **ADR-0001**: Strict foliar scope; eliminated fruit defect and fresh eggplant classes. Retained foliar pests (Aphids, Flea Beetles, Spider Mites). 24 diagnostic classes.
- **ADR-0002**: Discarded 10k pre-augmented images to eliminate test set contamination. Enforcing clean stratified 80/10/10 split on raw images.
- **ADR-0003**: Parameter-efficient fine-tuning (top 4-6 transformer blocks + head) using Ampere BF16/TF32 at high resolution (384px-512px).
- **ADR-0004**: Square-root class sampling ($p_y \propto \sqrt{N_y}$) + Class-Balanced Focal Loss + Cosine classifier to tackle >30:1 imbalance.
- **ADR-0005**: Strict quality gates: Macro F1 $\ge 90\%$, Top-1 Acc $\ge 95\%$, Per-class recall floor $\ge 80\%$.
- **ADR-0006**: Client-server architecture (FastAPI + mobile PWA with client-side image compression to 768px).
- **ADR-0007**: 512×512 input resolution with 2D Axial RoPE positional interpolation.
- **ADR-0008**: Foliar-safe augmentations (strict $\Delta \text{Hue} = 0.0$, dihedral flips, micro-cutout, no Mixup).
- **ADR-0009**: ArcMargin Cosine Classifier head ($s=16.0, m=0.30$) to prevent norm drift and separate spot phenotypes.
- **ADR-0010**: OOD rejection floor based on maximum cosine similarity ($\tau_{\text{reject}} = 0.50$).
- **ADR-0011**: Localized Philippine Department of Agriculture IPM remediation schema (Cultural, Organic, Chemical).
- **ADR-0012**: Two-phase training: 2-epoch head-only warmup + 8-epoch fine-tuning with 4-stage LLRD ($\lambda=0.75$) and Cosine Annealing.
- **ADR-0013**: 3-view Test-Time Augmentation (resize, flip, zoom) averaged in cosine embedding space.
- **ADR-0014**: Bit-exact TorchScript graph tracing (`croplens_dinov3_vitb16_512.pt`) with parity verification.
- **ADR-0015**: [Superseded by ADR-0021, ADR-0024] Offline-first PWA with Service Worker shell and client-side IndexedDB pending diagnosis queue (retired in favor of streamlined synchronous BFF scan flow with client compression).
- **ADR-0016**: Canonical flat `manifest.csv` referencing relative image paths, crops, conditions, class IDs, and splits.
- **ADR-0017**: Local zero-dependency metric artifacts in dedicated `reports/` directory (`reports/metrics.json`, `reports/benchmark_report.md`, and `reports/confusion_matrix*.png`).
- **ADR-0018**: [Superseded by ADR-0021] Single-process FastAPI application serving both REST prediction API and static mobile PWA assets (retired legacy root `static/` PWA mount in favor of decoupled Next.js 14 BFF).
- **ADR-0019**: Confidence-Gated Cascade architecture routing low-confidence / low-margin predictions to Google Gemini Flash-Lite multimodal cloud verifier.
- **ADR-0020**: Hierarchical Crop Gating conditioning disease prediction on verified crop taxonomy with dual-mode vision and user selection.
- **ADR-0021**: Decoupled Next.js 14 App Router Backend-for-Frontend (BFF) on Vercel with Prisma ORM, Supabase Storage, and dedicated Python FastAPI model backend.
- **ADR-0022**: Ark UI headless component architecture (`@ark-ui/react`, Zag.js state machines), vector brand identity, PWA manifest/shell, and optical foliar alignment reticle.
- **ADR-0023**: Strand-inspired diagnostic command center console, monoline vector brand identity, and hardware-accelerated foliar saliency split-curtain visualization.
- **ADR-0024**: Clutter-free single-diagnosis farmer workstation, elevation of Primary Confirmed Diagnosis with phased IPM remediation, clean leaf preview, and 5-trait botanical physical symptom profile.
- **ADR-0025**: English-default web application shell with scoped vernacular diagnostic localization (zero-reload Tagalog toggling exclusively on diagnostic findings and IPM remediation).
- [CropLens Redwood Botanical System App Redesign](redwood-redesign/map.md): Redwood Botanical design tokens, warm neutral ladders, and Ark UI headless component architecture.
- [Field-Ready Diagnostic Intake Card, Visual Scannability, and Mobile Ergonomics Overhaul](field-ready-diagnostic-intake-card-visua/spec.md): Clutter-free single-diagnosis workstation and vernacular localization.
- **ADR-0026**: Grounded scan-specific Specimen Advisory generation with Gemini 3.5 Flash-Lite; Curated Advisory Corpus as hidden grounding + Standard Advisory fallback; unified Gemini call with cascade-gated override authority (confidence < 0.75 or top-2 margin < 0.15).
- [Grounded Specimen Advisory Generation with Gemini 3.5 Flash-Lite](gemini-specimen-advisory/spec.md): Fully implemented and verified on `feature/gemini-specimen-advisory` (tickets 01–11 resolved: `corpus.py`, `verifier.py`, `advisory_validator.py`, `diagnostic_engine.py`, `server.py`, Next.js BFF routes + Vitest suite, API-driven Scan/History/Prescription Card UI, FPA agronomy allowlist review across all 24 classes, and real-Gemini 3.5 Flash-Lite cascade benchmark).
- [Workspace Cleanup, Directory Reorganization, and Domain Map Synchronization](workspace-cleanup-and-directory-organization/spec.md): Cleaned-up workspace layout, consolidated academic docs/diagrams, reports/ directory, and ADR/persona synchronization.
- [Navbar Mobile & Desktop UI Overhaul, SCAN CTA, and Classes (Soon) Library Navigation](navbar-mobile-desktop-ui-and-classes-soon/spec.md): Streamlined `Home`, `History`, `Classes (Soon)` navigation, `SCAN` CTA button, restored mobile pill header, and opaque mobile bottom dock.
- [Scan Page UX/UI Redesign, Sub-Navigation Removal, and Redwood Botanical Typography & Surface Alignment](scan-page-ux-ui-redesign-and-subnav-removal/spec.md): Removal of the sticky dark diagnostic sub-navigation bar beneath the navbar, warm neutral ladder surface hierarchy (`bg-canvas-soft`), Georgia serif editorial headers, Linnaean taxonomic crop selector subtitles, and Action Charcoal (`#2a2e2a`) visual alignment across `/scan`.
- **ADR-0027**: Zero-cost lab-to-field domain adaptation for QCU urban farms (amends ADR-0008, ADR-0010, ADR-0013, ADR-0019, ADR-0020, ADR-0022): strictly online hybrid pipeline, mandatory Step 1 crop selection with Taxonomic Crop Mismatch Rejection, 100%/85%/70% Foreground Leaf Isolation views, calibrated `logit_scale = 20.0`, verifier-assisted borderline OOD rescue (`0.25 <= cos < 0.50`), and scale/blur Foliar-Safe Augmentations with full minority-class training capacity.
- [Zero-Cost Lab-to-Field Domain Adaptation, Mandatory Crop Selection, and Taxonomic Crop Mismatch Rejection for QCU Urban Farms](qcu-field-accuracy-and-crop-mismatch-guardrail/spec.md): Formal specification (`ready-for-agent`) for QCU field accuracy upgrades, mandatory crop selection, cross-crop mismatch rejection, calibrated cascade escalation, and removal of remaining offline UI claims.
- [Home Page Viewport Proportions, Asymmetric Hero, and Redwood Botanical UI/UX Hierarchy Rebalance](home-page-viewport-hierarchy-and-ui-rebalance/spec.md): Fully implemented and verified on `feature/home-page-viewport-hierarchy-and-ui-rebalance` (tickets 01–05 resolved: 1140px layout expansion across navbar, hero, guarantees, directives, and crops; 2-column asymmetric hero with vertical 01-02-03 pipeline and eye-level intake console; dropzone solid Action Charcoal primary CTA; photo tips micro-checklist drawer; side-by-side visual Do/Avoid photography directives; crop conditions categorization with toggleable disclosure; directional smooth-scrolling CTAs; complete bilingual i18n parity; 137/137 vitest tests and 386/386 pytest contract tests green).
- [Home Craft-Floor Reconciliation, Token Substrate Integrity, and Directive Palette Discipline](home-craft-floor-and-token-reconciliation/spec.md): Fully implemented and verified (tickets 01–05 resolved: RGB alpha channel token substrate & `--primary` Action Charcoal remap in `globals.css`/`tailwind.config.js`, Canopy Forest pill masthead polish & wordmark `<svg width="auto">` fix, `themeColor: "#15803d"` + QCU institutional footer in `layout.tsx`, simplified hero header + toggleable crop scope + `onPaste` clipboard upload + balanced Okra specimen, opaque solid Band 3 captions, Redwood neutral hairline tokens across SupportedCropsRoster, 12px typography floor + zero `tracking-*` + borderless Band 7 metric wells; 138/138 Vitest tests, 133/133 Pytest contract tests, `verify-i18n.js`, and Next.js production build green).
- [Codebase Architecture Deepening: Corpus Safety Gate, Cascade Orchestration, Verifier Fallback, and BFF Advisory Resolution](codebase-architecture-deepening/spec.md): Fully implemented, code-reviewed, and verified on `feature/codebase-architecture-deepening` (`cbfdb67f`, tickets 01–04 resolved: deepened `corpus.py`, decoupled `verifier.py`, consolidated `diagnostic_engine.py`, deleted `advisory_validator.py` + `tests/test_advisory_validator.py`, deepened `resolveActiveAdvisory` across Scan/Prescription/History UI views; 80/80 Vitest tests, `i18n:verify`, Next.js build, and 413/413 runnable Pytest tests green).
- **ADR-0028**: Full-fledged multi-route Admin Console (`/admin`, `/admin/scans`, `/admin/surveillance`, `/admin/users`, `/admin/model`, `/admin/audit`), active-admin auth hardening, separation of personal `/history` from campus telemetry via soft-archiving, non-destructive `AdminScanReview` & `AdminAuditLog`, rolling 7-day Outbreak Signals, measured inference latency, and dual CSV exports.
- [Full-Fledged Admin Console, Pathology Surveillance, Non-Destructive Scan Review, and Governance Audit Loop](admin-console/spec.md): Active feature rework (`ready-for-agent`, tickets 01–06).
- [Remove HerbariumSpecimenTray Component and Consolidate Homepage Specimen Triggers](remove-herbarium-specimen-tray/spec.md): Active cleanup spec (`ready-for-agent`): retires `web/src/app/_components/HerbariumSpecimenTray.tsx`, `herbarium-specimen-tray.test.tsx`, and `home.demo.*` keys so `HeroIntakeConsole` quick-pick chips and `/scan` fallback serve as the sole demonstration specimen entry points.
- **ADR-0030**: Curated per-class Advisory References (Tier 1 PH authorities / Tier 2 international; Gemini never cites), review metadata, confidence bands, provenance labels, untracked suggested IPM steps, chemical tier withheld on Low confidence and Healthy classes (amends ADR-0011, ADR-0024, ADR-0026).
- [Scan Results Information Reliability, Advisory References, and Results UX Cleanup](scan-results-information-reliability/spec.md): Fully implemented, code-reviewed, and verified on `feature/scan-results-information-reliability` (`04dd2d35`, tickets 01–07 resolved: `advisory.ts` results view model, 51 verified Tier 1/Tier 2 Advisory References across all 24 classes in `advisories.json` with FPA allowlist & claim audit, mandatory `test_corpus.py` integrity gates, read-only Suggested IPM Actions, honest Primary Diagnosis & collapsed absent traits, scan layout cleanup, and Diagnostic Summary Card / History consistency; 214/214 Vitest tests across 18 files, `i18n:verify`, Next.js production build, and 395/395 Pytest tests green).
- [Unify the Curated Advisory Corpus, Taxonomic Aliases, and Dose Sanitizer Across Python and Web](unify-curated-advisory-corpus-and-sanitizer/spec.md): Fully implemented and code-reviewed on `feature/unify-curated-advisory-corpus-and-sanitizer` (tickets 01–05 resolved: unified four-pattern dose sanitizer, `(crop, condition)` lookup, and `normalize_crop_name` in `corpus.py`; `scripts/sync_web_corpus.py` emitting `web/src/generated/corpus-taxonomy.json` and `corpus-advisories.json` with Pytest drift gate; `@/lib/taxonomy` and pre-built `advisory-server.ts` retiring `BOTANICAL_TAXONOMY`, client `DOSE_PATTERN`, duplicate `HEALTHY_CONDITIONS`, and source-scraping contract checks).
- [Whole-App Flow Polish, Admin Telemetry Accuracy, and Mobile Ergonomics](whole-app-flow-audit-and-ux-polish/spec.md): Fully implemented and verified on `feature/whole-app-flow-audit-and-ux-polish` (tickets 01–06 resolved: `/admin/model` Acceptance Gate schema parity, legacy `[object object]` `predictedCrop` DB cleanup + `sanitizeCropLabel()`, `Guardrail / OOD` condition tiering, shared `AuthProfileProvider` + `/admin*` login redirect + `/auth/reset-password` + password toggles, `/history` guest callout & abort/sequence-safe filtering, mobile `390×844` layout + `?trigger=camera` + `resetScan()`, `FIL` `Vernacular Localization` parity + demo `Advisory References`, and HTML landmark/interactive nesting fixes; 325/325 Vitest tests across 23 files, `i18n:verify`, Next.js production build `17/17` pages, and 405/405 Pytest tests green).

## Not yet specified
*(None - the design tree frontier is completely resolved and ready for formal specification.)*

## Out of scope
- Fruit defect grading and non-foliar crop organs.
- Client-side in-browser WebAssembly/WebGPU weight execution (due to mobile RAM/bandwidth limits).
- Third-party cloud tracking platforms (Weights & Biases, MLflow) requiring external network authentication.

## Repository Directory Map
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
