"""
server.py - Unified FastAPI Diagnostic Service
CropLens V2 - Mobile-Friendly Foliar Pathology Diagnostic System
ADR-0006, ADR-0011, ADR-0018, ADR-0019, ADR-0026
"""

import hmac
import io
import json
import os
from pathlib import Path
from typing import Dict, Any, Optional, List, Tuple
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field
from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware

from corpus import normalize_crop_name
from diagnostic_engine import FoliarDiagnosticEngine, resolve_inference_device
from verifier import CloudVisionVerifier, GeminiVisionVerifier, RejectionReason


class RemediationPlan(BaseModel):
    cultural: str
    organic: str
    chemical: str


class DiagnosticCandidate(BaseModel):
    crop: str
    condition: str
    vernacular_name: str
    confidence: float
    remediation: RemediationPlan


class DiagnosticResponse(BaseModel):
    crop: str
    condition: str
    vernacular_name: str
    confidence: float
    is_ood: bool
    crop_mismatch: bool = False
    detected_crop: Optional[str] = None
    remediation: RemediationPlan
    verifier_used: bool = False
    verification_status: str = "local_resolved"
    rejection_reason: Optional[RejectionReason] = None
    integrity_checked: bool = False
    diagnostic_rationale: Optional[str] = None
    top_diagnoses: List[DiagnosticCandidate] = Field(default_factory=list)
    advisory_source: str = "standard"
    standard_advisory: Optional[Dict[str, Any]] = None
    specimen_advisory: Optional[Dict[str, Any]] = None
    verifier_dissent: Optional[Dict[str, Any]] = None
    validator_removed_count: int = 0


class AdvisoryResponse(BaseModel):
    crop: str
    condition: str
    advisory_source: str = "standard"
    specimen_advisory: Optional[Dict[str, Any]] = None
    standard_advisory: Optional[Dict[str, Any]] = None
    verifier_dissent: Optional[Dict[str, Any]] = None
    validator_removed_count: int = 0


class HealthResponse(BaseModel):
    status: str
    model_ready: bool
    verifier_ready: bool = False
    device: str
    classes_loaded: int
    artifact_path: str


ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def _resolve_cors_settings() -> Tuple[List[str], bool]:
    """
    Resolves CORS allowed origins and credentials policy from CORS_ALLOWED_ORIGINS.
    Defaults to local Next.js origins without credentials; never pairs wildcard '*' with credentials.
    """
    raw_origins = (os.environ.get("CORS_ALLOWED_ORIGINS") or "").strip()
    if not raw_origins:
        return ["http://localhost:3000", "http://127.0.0.1:3000"], False

    origins = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]
    if not origins:
        return ["http://localhost:3000", "http://127.0.0.1:3000"], False

    if "*" in origins:
        return ["*"], False

    return origins, True


def create_app(
    artifact_path: str = "croplens_dinov3_vitb16_512.pt",
    advisories_path: str = "advisories.json",
    ood_threshold: float = 0.50,
    hard_ood_threshold: float = 0.25,
    device: Optional[str] = None,
    verifier: Optional[CloudVisionVerifier] = None,
    cascade_threshold: Optional[float] = None,
    margin_threshold: Optional[float] = None,
    logit_scale: float = 20.0,
    api_key: Optional[str] = None,
    metrics_path: str = "reports/metrics.json",
) -> FastAPI:
    app = FastAPI(
        title="CropLens V2 Diagnostic API",
        version="2.0.0",
        description="Foliar pathology diagnostic API for smallholder vegetable crops (Okra, Tomato, Eggplant)",
    )

    cors_origins, cors_allow_credentials = _resolve_cors_settings()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=cors_allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    if api_key is not None:
        resolved_api_key = api_key.strip() or None
    else:
        resolved_api_key = (os.environ.get("FASTAPI_API_KEY") or "").strip() or None

    async def verify_api_key(request: Request) -> None:
        expected_key: Optional[str] = getattr(app.state, "api_key", None)
        if not expected_key:
            return
        provided_key = (request.headers.get("x-croplens-api-key") or "").strip()
        if not provided_key or not hmac.compare_digest(provided_key, expected_key):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or missing API key.",
            )

    # Auto-instantiate GeminiVisionVerifier if GEMINI_API_KEY is present in env and verifier not supplied
    if verifier is None and os.environ.get("GEMINI_API_KEY"):
        try:
            verifier = GeminiVisionVerifier()
            print("Server auto-instantiated GeminiVisionVerifier from GEMINI_API_KEY")
        except Exception as e:
            print(f"Warning: Failed to auto-instantiate GeminiVisionVerifier: {e}")
            verifier = None

    resolved_device = resolve_inference_device(device)

    # Initialize diagnostic engine
    engine: Optional[FoliarDiagnosticEngine] = None
    try:
        if Path(artifact_path).exists() and Path(advisories_path).exists():
            engine = FoliarDiagnosticEngine(
                artifact_path=artifact_path,
                advisories_path=advisories_path,
                ood_threshold=ood_threshold,
                hard_ood_threshold=hard_ood_threshold,
                device=resolved_device,
                verifier=verifier,
                cascade_threshold=cascade_threshold,
                margin_threshold=margin_threshold,
                logit_scale=logit_scale,
            )
            print(f"Server initialized with artifact: {artifact_path} on device: {engine.device}")
        else:
            print("Warning: Artifact or advisories not found during startup. Operating in standby.")
    except Exception as e:
        print(f"Warning: Failed to initialize diagnostic engine: {e}")

    app.state.engine = engine
    app.state.artifact_path = artifact_path
    app.state.device = str(engine.device) if engine is not None else resolved_device
    app.state.verifier = verifier
    app.state.api_key = resolved_api_key
    app.state.metrics_path = metrics_path

    @app.get("/api/health", response_model=HealthResponse)
    async def health_check():
        eng: Optional[FoliarDiagnosticEngine] = app.state.engine
        model_ready = eng is not None
        classes_count = len(eng.classes_advisories) if eng else 0
        return HealthResponse(
            status="ok" if model_ready else "standby",
            model_ready=model_ready,
            verifier_ready=app.state.verifier is not None,
            device=app.state.device,
            classes_loaded=classes_count,
            artifact_path=Path(app.state.artifact_path).name,
        )

    @app.get("/api/metrics", dependencies=[Depends(verify_api_key)])
    async def get_metrics():
        metrics_file = Path(app.state.metrics_path)
        if not metrics_file.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Metrics artifact not found.",
            )
        try:
            with open(metrics_file, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to load metrics artifact.",
            )

    @app.post("/api/predict", response_model=DiagnosticResponse, dependencies=[Depends(verify_api_key)])
    async def predict_foliar_disease(
        request: Request,
        file: UploadFile = File(...),
        crop: Optional[str] = Form(None),
        generate_advisory: Optional[str] = Form(None),
    ):
        eng: Optional[FoliarDiagnosticEngine] = app.state.engine
        if eng is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Diagnostic model artifact not loaded. Service unavailable.",
            )

        # Extract crop from multipart form-data or query string (Ticket 11)
        raw_crop = crop if (crop is not None and crop.strip() != "") else request.query_params.get("crop")
        try:
            selected_crop = normalize_crop_name(raw_crop, strict=True)
        except ValueError as exc:
            raise HTTPException(
                status_code=422,
                detail=str(exc),
            )

        # Extract generate_advisory boolean flag from multipart form-data or query string (Ticket 04)
        raw_gen_adv = (
            generate_advisory
            if (generate_advisory is not None and str(generate_advisory).strip() != "")
            else request.query_params.get("generate_advisory")
        )
        should_generate_advisory = False
        if raw_gen_adv is not None:
            if isinstance(raw_gen_adv, bool):
                should_generate_advisory = raw_gen_adv
            else:
                s = str(raw_gen_adv).strip().lower()
                should_generate_advisory = s in ("true", "1", "yes")

        # 1. Filename validation
        filename = file.filename or ""
        ext = Path(filename).suffix.lower()
        if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file format '{ext}'. Allowed extensions: {sorted(ALLOWED_IMAGE_EXTENSIONS)}",
            )

        # 2. Content-Type and payload reading
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty upload: image payload contains 0 bytes.",
            )

        # 3. Image validation and decompression
        try:
            image = Image.open(io.BytesIO(contents))
            image.verify()  # verify integrity
            # Reopen after verify
            image = Image.open(io.BytesIO(contents))
            image.load()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or corrupted image file. Please provide a valid JPEG or PNG.",
            )

        # 4. Ingestion conforming to client compression contract (ADR-0006)
        # Client downsizes captures up to 768px. Server passes raw bytes to engine (ADR-0019, Ticket 11, Ticket 04)
        try:
            diagnosis = eng.diagnose(
                contents,
                crop_context=selected_crop,
                generate_advisory=should_generate_advisory,
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Inference failure: {str(e)}",
            )

        return DiagnosticResponse(**diagnosis)

    @app.post("/api/advisory", response_model=AdvisoryResponse, dependencies=[Depends(verify_api_key)])
    async def generate_advisory_endpoint(
        request: Request,
        file: UploadFile = File(...),
        crop: str = Form(...),
        condition: str = Form(...),
        candidates: Optional[str] = Form(None),
    ):
        eng: Optional[FoliarDiagnosticEngine] = app.state.engine
        if eng is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Diagnostic model artifact not loaded. Service unavailable.",
            )

        # 1. Filename validation
        filename = file.filename or ""
        ext = Path(filename).suffix.lower()
        if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file format '{ext}'. Allowed extensions: {sorted(ALLOWED_IMAGE_EXTENSIONS)}",
            )

        # 2. Content-Type and payload reading
        contents = await file.read()
        if not contents or len(contents) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty upload: image payload contains 0 bytes.",
            )

        # 3. Image validation and decompression
        try:
            image = Image.open(io.BytesIO(contents))
            image.verify()  # verify integrity
            # Reopen after verify
            image = Image.open(io.BytesIO(contents))
            image.load()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or corrupted image file. Please provide a valid JPEG or PNG.",
            )

        # 4. Parse candidates if provided
        parsed_candidates: Optional[List[Dict[str, Any]]] = None
        if candidates and isinstance(candidates, str) and candidates.strip():
            try:
                loaded = json.loads(candidates)
                if isinstance(loaded, list):
                    parsed_candidates = loaded
            except Exception:
                parsed_candidates = None

        # 5. Generate advisory via engine orchestration (ADR-0026, Ticket 05)
        try:
            advisory_result = eng.generate_advisory(
                image_input=contents,
                crop=crop,
                condition=condition,
                candidates=parsed_candidates,
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Advisory generation failure: {str(e)}",
            )

        return AdvisoryResponse(**advisory_result)

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=False)
