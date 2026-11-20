# CropLens V2

Foliar pathology diagnostic system and Integrated Pest Management (IPM) advisory platform for smallholder vegetable crops (**Okra**, **Tomato**, and **Eggplant**) in the Philippines, covering **24 diagnostic classes** (21 disease and pest classes + 3 healthy leaf controls).

## Architecture

CropLens V2 follows a decoupled two-tier architecture (**ADR-0021**, **ADR-0026**, **ADR-0027**):

1. **Python ML & FastAPI Inference Service (`/`)**
   - **Edge Vision Model**: Fine-tuned **DINOv3 ViT-B/16** backbone (`models/dinov3.py`) with an ArcMargin cosine classifier head (`models/classifier.py`) at 512×512 resolution, 3-view Foreground Leaf Isolation TTA, calibrated cosine logit scaling (`logit_scale = 20.0`), Out-of-Distribution (OOD) rejection, and Taxonomic Crop Mismatch guardrails (`diagnostic_engine.py`).
   - **Confidence-Gated Cloud Cascade & Grounded Advisories**: Borderline, low-confidence (`< 0.75`), or narrow-margin (`< 0.15`) predictions escalate to Google Gemini multimodal verification (`verifier.py`, default `gemini-3.5-flash-lite`), grounded against the curated Philippine Department of Agriculture / FPA-reviewed corpus (`advisories.json`, `corpus.py`).
   - **HTTP Endpoints (`server.py`)**: `GET /api/health`, `POST /api/predict`, and `POST /api/advisory`.

2. **Next.js 14 BFF & Web Application (`web/`)**
   - App Router UI (`@ark-ui/react`, Tailwind CSS) with Redwood Botanical design tokens, bilingual English/Tagalog (`en` / `fil`) diagnostic findings, Scan History, Classes Catalog, and Campus Admin Console (`/admin`).
   - Prisma ORM (`web/prisma/schema.prisma`) + Supabase (Auth, PostgreSQL, Storage bucket `scan-images`). See [`web/DEPLOYMENT.md`](web/DEPLOYMENT.md) for Supabase + Vercel setup.

## Model Weights (Local Setup)

Model weights (`*.pt`, `*.pth`, `*.onnx`) exceed GitHub's 100 MB file limit and are excluded via `.gitignore`.

- Before running `server.py` locally, place the compiled TorchScript inference artifact **`croplens_dinov3_vitb16_512.pt`** at the repository root (or export one from a training checkpoint via `export.py`).
- Recorded held-out evaluation metrics in [`reports/metrics.json`](reports/metrics.json) (4,533 samples):
  - **Top-1 Accuracy**: `99.21%`
  - **Macro F1**: `98.51%`
  - **Per-Class Recall Floor**: `88.57%` (`gates.all_passed: true`)

## Local Development

### 1. Python FastAPI Inference Server

```bash
# Configure environment
cp .env.example .env
# Edit .env and set GEMINI_API_KEY (and optional GEMINI_MODEL)

# Ensure croplens_dinov3_vitb16_512.pt is at the repo root, then start:
python server.py
# Or: uvicorn server:app --host 0.0.0.0 --port 8000
```

### 2. Next.js Web App & BFF (`web/`)

```bash
cp web/.env.example web/.env.local
# Edit web/.env.local with Supabase, Postgres (DATABASE_URL / DIRECT_URL), and FASTAPI_BACKEND_URL

cd web
npm install
npm run dev
```

> **Windows PowerShell note**: Invoke npm via `npm.cmd` (for example `npm.cmd --prefix web run dev`) to avoid `npm.ps1` execution-policy restrictions.

Whenever `advisories.json` is updated, regenerate the web corpus artifacts with:

```bash
python scripts/sync_web_corpus.py
```

## Verification & Tests

```bash
# Python test suite
pytest

# Web unit & contract tests
npm.cmd --prefix web test

# Bilingual i18n parity check (en / fil)
npm.cmd --prefix web run i18n:verify

# Production Next.js build
npm.cmd --prefix web run build
```

## Repository Structure

| Path | Purpose |
| :--- | :--- |
| `server.py`, `diagnostic_engine.py`, `verifier.py`, `corpus.py` | FastAPI inference server, OOD/mismatch guardrails, Gemini cascade verifier, and advisory corpus engine |
| `models/`, `train.py`, `evaluate.py`, `export.py`, `dataset.py` | DINOv3 ViT-B/16 + ArcMargin model definition, training, evaluation, and TorchScript export |
| `advisories.json`, `manifest.csv` | Curated 24-class IPM advisory corpus and dataset split manifest |
| `web/` | Next.js 14 App Router UI, BFF API routes, Prisma schema, and Vitest suite |
| `tests/` | Unified `pytest` unit and contract test suite |
| `reports/` | Model Acceptance Gate metrics (`metrics.json`), cascade benchmark report, and confusion matrices |
| `docs/` | Architecture Decision Records (`docs/adr/`), diagrams, academic documentation, and agent conventions |
| `scripts/` | Corpus artifact sync (`sync_web_corpus.py`), dataset auditing, and ERD generators |
