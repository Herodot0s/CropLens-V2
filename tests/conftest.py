"""
Pytest configuration and environment isolation for CropLens V2 tests.
Ensures local developer .env credentials (FASTAPI_API_KEY and GEMINI_API_KEY loaded by
verifier.py or benchmark_cascade.py via load_dotenv()) do not leak into offline unit
and FastAPI TestClient suites.
"""

import os
import pytest
import verifier  # noqa: F401 - triggers load_dotenv() before sanitizing test env

_ENV_KEYS_TO_ISOLATE = (
    "FASTAPI_API_KEY",
    "GEMINI_API_KEY",
    "GEMINI_FILE_SEARCH_STORE_ID",
)

# Clear local .env keys at collection time
for _k in _ENV_KEYS_TO_ISOLATE:
    os.environ.pop(_k, None)


@pytest.fixture(scope="session", autouse=True)
def _isolate_session_env_keys():
    """Removes .env-injected API keys after all module collections and before any fixtures."""
    saved = {k: os.environ.pop(k, None) for k in _ENV_KEYS_TO_ISOLATE}
    yield
    for k, v in saved.items():
        if v is not None:
            os.environ[k] = v


@pytest.fixture(scope="module", autouse=True)
def _isolate_module_env_keys():
    """Removes .env-injected API keys before module-scoped fixtures (e.g. FastAPI TestClient)."""
    for k in _ENV_KEYS_TO_ISOLATE:
        os.environ.pop(k, None)
    yield


@pytest.fixture(autouse=True)
def _isolate_test_env_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    """Removes .env-injected API keys before each test unless explicitly set by the test."""
    for k in _ENV_KEYS_TO_ISOLATE:
        monkeypatch.delenv(k, raising=False)
