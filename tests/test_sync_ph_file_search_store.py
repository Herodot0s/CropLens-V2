"""
Unit tests for scripts/sync_ph_file_search_store.py (Ticket 01 / ADR-0035).
Covers source extraction & classification, local drop-in & format normalization,
HTTP download validation, and mocked google-genai File Search Store synchronization.
"""

from __future__ import annotations

from pathlib import Path
import sys

import httpx
import openpyxl
import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

import scripts.sync_ph_file_search_store as sync_mod


def test_extract_and_classify_advisories_sources():
    advisories_path = REPO_ROOT / "advisories.json"
    sources = sync_mod.extract_ph_sources(advisories_path)

    assert len(sources) == 30
    by_id = {s.ref_id: s for s in sources}

    # Multi-crop aggregation sorted deterministically
    assert by_id["fpa-registered-pesticides-2026"].crops == ["Eggplant", "Okra", "Tomato"]
    assert by_id["da-bafs-gap-manual-2023"].crops == ["Eggplant", "Tomato"]

    strategies = {s.ref_id: sync_mod.classify_source(s) for s in sources}
    compendia = [k for k, v in strategies.items() if v == "compendium"]
    fpa_local = [k for k, v in strategies.items() if v == "fpa_local"]
    direct_urls = [k for k, v in strategies.items() if v == "direct_url"]

    assert sorted(compendia) == [
        "da-bar-uplb-pests-diseases-2015",
        "philrice-tangonan-host-index-1999",
    ]
    assert fpa_local == ["fpa-registered-pesticides-2026"]
    assert len(direct_urls) == 27

    for ref_id in direct_urls:
        sync_mod.validate_ph_url(by_id[ref_id].url)


@pytest.mark.parametrize(
    "bad_url",
    [
        "http://ati2.da.gov.ph/guide.pdf",
        "https://example.com/tomato.pdf",
        "https://evil-gov.ph.attacker.com/doc.pdf",
        "https://extension.uga.edu/publications/tomato.html",
        "ftp://ati2.da.gov.ph/doc.pdf",
        "",
    ],
)
def test_validate_ph_url_rejects_non_https_or_non_ph_institutional_domains(bad_url: str):
    with pytest.raises(ValueError):
        sync_mod.validate_ph_url(bad_url)


def test_download_pdf_and_reject_invalid_magic_bytes(tmp_path: Path):
    record = sync_mod.PhSourceRecord(
        ref_id="da-ati-ffj-2024",
        title="FFJ Guide",
        publisher="DA-ATI",
        year=2024,
        url="https://ati2.da.gov.ph/ati-4b/content/sites/default/files/2024-06/FFJ.pdf",
        kind="government",
        crops=["Tomato"],
    )
    cache_dir = tmp_path / "cache"

    def pdf_transport(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            headers={"Content-Type": "application/pdf"},
            content=b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n",
        )

    client = httpx.Client(transport=httpx.MockTransport(pdf_transport))
    artifact = sync_mod.download_and_normalize_url(record, cache_dir=cache_dir, http_client=client)
    assert artifact.mime_type == "application/pdf"
    assert artifact.path.exists()
    assert artifact.path.read_bytes().startswith(b"%PDF")

    def fake_html_at_pdf_url(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            headers={"Content-Type": "application/pdf"},
            content=b"<html><body>404 Not Found</body></html>",
        )

    bad_client = httpx.Client(transport=httpx.MockTransport(fake_html_at_pdf_url))
    with pytest.raises(ValueError, match="PDF magic bytes"):
        sync_mod.download_and_normalize_url(record, cache_dir=cache_dir, http_client=bad_client)


def test_download_html_strips_boilerplate_and_prepends_metadata_header(tmp_path: Path):
    record = sync_mod.PhSourceRecord(
        ref_id="dost-pcaarrd-tomato-2021",
        title="DOST-PCAARRD Tomato Yield",
        publisher="DOST-PCAARRD",
        year=2021,
        url="https://pcaarrd.dost.gov.ph/article/tomato",
        kind="government",
        crops=["Tomato"],
    )
    html_body = """
    <html>
      <head>
        <title>DOST Article</title>
        <style>.hidden { display: none; }</style>
        <script>console.log('tracking');</script>
      </head>
      <body>
        <header>Site Banner Navigation</header>
        <nav>Home | About | Contact</nav>
        <main>
          <h1>Tomato Integrated Crop Management</h1>
          <p>Use healthy seedlings and sanitation to reduce early blight.</p>
        </main>
        <footer>Copyright 2021 DOST-PCAARRD</footer>
      </body>
    </html>
    """

    def html_transport(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, headers={"Content-Type": "text/html; charset=utf-8"}, text=html_body)

    client = httpx.Client(transport=httpx.MockTransport(html_transport))
    artifact = sync_mod.download_and_normalize_url(record, cache_dir=tmp_path / "cache", http_client=client)

    assert artifact.mime_type == "text/plain"
    text = artifact.path.read_text(encoding="utf-8")
    assert "ref_id: dost-pcaarrd-tomato-2021" in text
    assert "publisher: DOST-PCAARRD" in text
    assert "crops: Tomato" in text
    assert "Tomato Integrated Crop Management" in text
    assert "Use healthy seedlings and sanitation" in text
    assert "Site Banner Navigation" not in text
    assert "Home | About | Contact" not in text
    assert "Copyright 2021" not in text
    assert "tracking" not in text
    assert ".hidden" not in text


def test_local_fpa_xlsx_and_manifest_resolution(tmp_path: Path):
    local_dir = tmp_path / "ph_sources"
    cache_dir = tmp_path / "cache"
    local_dir.mkdir()

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Registered Products"
    ws.append(["Active Ingredient", "Product Name", "Target Crop"])
    ws.append(["Copper hydroxide", "Kocide 3000", "Tomato"])
    ws.append(["Azoxystrobin", "Amistar", "Eggplant"])
    xlsx_path = local_dir / "FPA-Registered-Pesticides-List.xlsx"
    wb.save(xlsx_path)

    fpa_record = sync_mod.PhSourceRecord(
        ref_id="fpa-registered-pesticides-2026",
        title="List of Registered Agricultural Pesticides",
        publisher="Fertilizer and Pesticide Authority (FPA)",
        year=2026,
        url="https://fpa.da.gov.ph/resources/reports/registered-products/",
        kind="government",
        crops=["Eggplant", "Okra", "Tomato"],
    )

    matched = sync_mod.find_local_source_file(
        fpa_record.ref_id, local_dir=local_dir, strategy="fpa_local"
    )
    assert matched == xlsx_path

    normalized = sync_mod.normalize_local_file(matched, fpa_record, cache_dir=cache_dir)
    assert normalized.mime_type == "text/plain"
    content = normalized.path.read_text(encoding="utf-8")
    assert "ref_id: fpa-registered-pesticides-2026" in content
    assert "## Sheet: Registered Products" in content
    assert "Copper hydroxide | Kocide 3000 | Tomato" in content
    assert "Azoxystrobin | Amistar | Eggplant" in content


def _build_mini_advisories(tmp_path: Path) -> Path:
    import json

    payload = {
        "classes": {
            "0": {
                "crop": "Tomato",
                "condition": "Early Blight",
                "references": [
                    {
                        "id": "da-bpi-tomato-2024",
                        "title": "Tomato Production Guide",
                        "publisher": "DA-BPI",
                        "year": 2024,
                        "url": "https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf",
                        "kind": "government",
                    },
                    {
                        "id": "dost-pcaarrd-tomato-2021",
                        "title": "Tomato Yield Tech",
                        "publisher": "DOST-PCAARRD",
                        "year": 2021,
                        "url": "https://pcaarrd.dost.gov.ph/article/tomato",
                        "kind": "government",
                    },
                    {
                        "id": "da-bar-uplb-pests-diseases-2015",
                        "title": "Pests and Diseases Compendium",
                        "publisher": "DA-BAR & UPLB",
                        "year": 2015,
                        "url": "https://bar.gov.ph/",
                        "kind": "compendium",
                    },
                    {
                        "id": "fpa-registered-pesticides-2026",
                        "title": "List of Registered Agricultural Pesticides",
                        "publisher": "FPA",
                        "year": 2026,
                        "url": "https://fpa.da.gov.ph/resources/reports/registered-products/",
                        "kind": "government",
                    },
                ],
            },
            "1": {
                "crop": "Eggplant",
                "condition": "Leaf Spot",
                "references": [
                    {
                        "id": "da-bafs-gap-manual-2023",
                        "title": "GAP Manual",
                        "publisher": "DA-BAFS",
                        "year": 2023,
                        "url": "https://bafs.da.gov.ph/gap.pdf",
                        "kind": "government",
                    },
                    {
                        "id": "fpa-registered-pesticides-2026",
                        "title": "List of Registered Agricultural Pesticides",
                        "publisher": "FPA",
                        "year": 2026,
                        "url": "https://fpa.da.gov.ph/resources/reports/registered-products/",
                        "kind": "government",
                    },
                ],
            },
        }
    }
    adv_path = tmp_path / "advisories.json"
    adv_path.write_text(json.dumps(payload), encoding="utf-8")
    return adv_path


class _FakeDocument:
    def __init__(self, name: str, display_name: str, ref_id: str):
        from google.genai import types

        self.name = name
        self.display_name = display_name
        self.custom_metadata = [types.CustomMetadata(key="ref_id", string_value=ref_id)]


class _FakeStore:
    def __init__(self, name: str, display_name: str):
        self.name = name
        self.display_name = display_name


class _FakeOperation:
    def __init__(self, name: str, done: bool = False, error: object = None):
        self.name = name
        self.done = done
        self.error = error


class _FakeDocumentsClient:
    def __init__(self, initial_docs: list[_FakeDocument] | None = None):
        self.docs = list(initial_docs or [])
        self.deleted: list[tuple[str, object]] = []

    def list(self, *, parent: str, config=None):
        return list(self.docs)

    def delete(self, *, name: str, config=None):
        self.deleted.append((name, config))
        self.docs = [d for d in self.docs if d.name != name]


class _FakeStoresClient:
    def __init__(self, stores: list[_FakeStore] | None = None, docs: list[_FakeDocument] | None = None):
        self.stores = list(stores or [])
        self.documents = _FakeDocumentsClient(docs)
        self.created: list[object] = []
        self.uploads: list[dict] = []

    def list(self, *, config=None):
        return list(self.stores)

    def create(self, *, config=None):
        created = _FakeStore("fileSearchStores/ph-store-001", config.display_name)
        self.stores.append(created)
        self.created.append(config)
        return created

    def upload_to_file_search_store(self, *, file_search_store_name: str, file, config=None):
        self.uploads.append(
            {
                "store_name": file_search_store_name,
                "file": str(file),
                "config": config,
            }
        )
        op_id = f"operations/op-{len(self.uploads)}"
        return _FakeOperation(op_id, done=False)


class _FakeOperationsClient:
    def __init__(self):
        self.polls: list[str] = []

    def get(self, operation, *, config=None):
        self.polls.append(operation.name)
        return _FakeOperation(operation.name, done=True)


class _FakeGenAIClient:
    def __init__(self, stores=None, docs=None):
        self.file_search_stores = _FakeStoresClient(stores=stores, docs=docs)
        self.operations = _FakeOperationsClient()


def test_sync_store_creates_store_attaches_metadata_polls_ops_and_handles_failures(tmp_path: Path, capsys):
    adv_path = _build_mini_advisories(tmp_path)
    local_dir = tmp_path / "ph_sources"
    cache_dir = tmp_path / "cache"
    local_dir.mkdir()

    # Drop in a local PDF for a custom extra document via manifest.json
    extra_pdf = local_dir / "custom-da-guide.pdf"
    extra_pdf.write_bytes(b"%PDF-1.4\n%local\n")
    (local_dir / "manifest.json").write_text(
        '{"documents": [{"ref_id": "da-custom-local-2025", "file": "custom-da-guide.pdf", "title": "Local DA Guide", "publisher": "DA", "year": 2025, "url": "https://da.gov.ph/local.pdf", "kind": "government", "crops": ["Okra"]}]}',
        encoding="utf-8",
    )

    def transport(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url.endswith("Tomato.pdf"):
            return httpx.Response(200, headers={"Content-Type": "application/pdf"}, content=b"%PDF-1.7\nok\n")
        if url.endswith("gap.pdf"):
            return httpx.Response(503, text="Upstream Maintenance")
        return httpx.Response(
            200,
            headers={"Content-Type": "text/html"},
            text="<html><body><nav>Nav</nav><main>PCAARRD tomato IPM content.</main></body></html>",
        )

    http_client = httpx.Client(transport=httpx.MockTransport(transport))
    genai_client = _FakeGenAIClient()

    summary = sync_mod.sync_store(
        advisories_path=adv_path,
        local_dir=local_dir,
        cache_dir=cache_dir,
        store_name="croplens-ph-ipm-sources",
        dry_run=False,
        force_reupload=False,
        genai_client=genai_client,
        http_client=http_client,
        poll_interval=0.0,
    )

    assert summary.store_resource_name == "fileSearchStores/ph-store-001"
    # Uploaded: da-bpi-tomato-2024 (PDF), dost-pcaarrd-tomato-2021 (HTML->txt), da-custom-local-2025 (local PDF)
    assert sorted(summary.uploaded) == [
        "da-bpi-tomato-2024",
        "da-custom-local-2025",
        "dost-pcaarrd-tomato-2021",
    ]
    assert summary.skipped_compendium == ["da-bar-uplb-pests-diseases-2015"]
    assert summary.missing_fpa_local == ["fpa-registered-pesticides-2026"]
    assert summary.failed == ["da-bafs-gap-manual-2023"]
    assert len(genai_client.operations.polls) == 3

    # Verify custom_metadata on uploaded items
    bpi_upload = next(u for u in genai_client.file_search_stores.uploads if u["config"].display_name == "da-bpi-tomato-2024")
    meta_map = {m.key: m for m in bpi_upload["config"].custom_metadata}
    assert meta_map["ref_id"].string_value == "da-bpi-tomato-2024"
    assert meta_map["url"].string_value == "https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf"
    assert meta_map["publisher"].string_value == "DA-BPI"
    assert meta_map["year"].numeric_value == 2024
    assert meta_map["kind"].string_value == "government"
    assert meta_map["crops"].string_list_value.values == ["Tomato"]

    captured = capsys.readouterr().out
    assert "GEMINI_FILE_SEARCH_STORE_ID=fileSearchStores/ph-store-001" in captured
    assert "fpa.da.gov.ph/resources/reports/registered-products/" in captured


def test_sync_store_idempotent_dedup_and_force_reupload(tmp_path: Path):
    adv_path = _build_mini_advisories(tmp_path)
    local_dir = tmp_path / "ph_sources"
    cache_dir = tmp_path / "cache"
    local_dir.mkdir()
    (local_dir / "fpa-registered-pesticides-2026.csv").write_text("active_ingredient\ncopper\n", encoding="utf-8")

    existing_store = _FakeStore("fileSearchStores/existing-999", "croplens-ph-ipm-sources")
    existing_docs = [
        _FakeDocument("fileSearchStores/existing-999/documents/doc-1", "da-bpi-tomato-2024", "da-bpi-tomato-2024"),
        _FakeDocument("fileSearchStores/existing-999/documents/doc-2", "fpa-registered-pesticides-2026", "fpa-registered-pesticides-2026"),
    ]

    def transport(request: httpx.Request) -> httpx.Response:
        if str(request.url).endswith(".pdf"):
            return httpx.Response(200, headers={"Content-Type": "application/pdf"}, content=b"%PDF-1.7\nok\n")
        return httpx.Response(200, headers={"Content-Type": "text/html"}, text="<main>Article</main>")

    http_client = httpx.Client(transport=httpx.MockTransport(transport))
    genai_client = _FakeGenAIClient(stores=[existing_store], docs=existing_docs)

    # 1. Without force_reupload: skips already-indexed docs, uploads remaining 2 direct URLs
    summary_1 = sync_mod.sync_store(
        advisories_path=adv_path,
        local_dir=local_dir,
        cache_dir=cache_dir,
        store_name="croplens-ph-ipm-sources",
        dry_run=False,
        force_reupload=False,
        genai_client=genai_client,
        http_client=http_client,
        poll_interval=0.0,
    )
    assert sorted(summary_1.skipped_existing) == [
        "da-bpi-tomato-2024",
        "fpa-registered-pesticides-2026",
    ]
    assert sorted(summary_1.uploaded) == [
        "da-bafs-gap-manual-2023",
        "dost-pcaarrd-tomato-2021",
    ]
    assert genai_client.file_search_stores.documents.deleted == []

    # 2. With force_reupload: deletes prior docs before re-uploading
    genai_client_2 = _FakeGenAIClient(stores=[existing_store], docs=existing_docs)
    summary_2 = sync_mod.sync_store(
        advisories_path=adv_path,
        local_dir=local_dir,
        cache_dir=cache_dir,
        store_name="fileSearchStores/existing-999",
        dry_run=False,
        force_reupload=True,
        genai_client=genai_client_2,
        http_client=http_client,
        poll_interval=0.0,
    )
    deleted_names = [name for name, _cfg in genai_client_2.file_search_stores.documents.deleted]
    assert sorted(deleted_names) == [
        "fileSearchStores/existing-999/documents/doc-1",
        "fileSearchStores/existing-999/documents/doc-2",
    ]
    assert sorted(summary_2.uploaded) == [
        "da-bafs-gap-manual-2023",
        "da-bpi-tomato-2024",
        "dost-pcaarrd-tomato-2021",
        "fpa-registered-pesticides-2026",
    ]


def test_cli_dry_run_requires_no_api_key_and_writes_no_files(tmp_path: Path, monkeypatch, capsys):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    adv_path = _build_mini_advisories(tmp_path)
    cache_dir = tmp_path / "cache"
    local_dir = tmp_path / "ph_sources"

    exit_code = sync_mod.main(
        [
            "--dry-run",
            "--advisories-path",
            str(adv_path),
            "--local-dir",
            str(local_dir),
            "--cache-dir",
            str(cache_dir),
        ]
    )
    assert exit_code == 0
    assert not cache_dir.exists()
    out = capsys.readouterr().out
    assert "DRY RUN" in out
    assert "da-bpi-tomato-2024" in out
    assert "GEMINI_FILE_SEARCH_STORE_ID=" in out


def test_compendium_ingested_only_when_local_file_present(tmp_path: Path):
    adv_path = _build_mini_advisories(tmp_path)
    local_dir = tmp_path / "ph_sources"
    cache_dir = tmp_path / "cache"
    local_dir.mkdir()
    (local_dir / "da-bar-uplb-pests-diseases-2015.pdf").write_bytes(b"%PDF-1.5\ncompendium\n")

    def transport(request: httpx.Request) -> httpx.Response:
        if str(request.url).endswith(".pdf"):
            return httpx.Response(200, headers={"Content-Type": "application/pdf"}, content=b"%PDF-1.7\nok\n")
        return httpx.Response(200, headers={"Content-Type": "text/html"}, text="<main>Article</main>")

    http_client = httpx.Client(transport=httpx.MockTransport(transport))
    genai_client = _FakeGenAIClient()

    summary = sync_mod.sync_store(
        advisories_path=adv_path,
        local_dir=local_dir,
        cache_dir=cache_dir,
        store_name="croplens-ph-ipm-sources",
        dry_run=False,
        force_reupload=False,
        genai_client=genai_client,
        http_client=http_client,
        poll_interval=0.0,
    )
    assert "da-bar-uplb-pests-diseases-2015" in summary.uploaded
    assert summary.skipped_compendium == []


def test_manifest_rejects_non_ph_url_in_extra_records(tmp_path: Path):
    local_dir = tmp_path / "ph_sources"
    local_dir.mkdir()
    (local_dir / "bad.pdf").write_bytes(b"%PDF-1.4\n")
    (local_dir / "manifest.json").write_text(
        '{"documents": [{"ref_id": "foreign-doc", "file": "bad.pdf", "title": "Foreign", "publisher": "Ext", "year": 2025, "url": "https://example.com/bad.pdf", "kind": "extension", "crops": ["Tomato"]}]}',
        encoding="utf-8",
    )
    with pytest.raises(ValueError):
        sync_mod.load_local_manifest(local_dir)
