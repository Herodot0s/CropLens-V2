"""
scripts/sync_ph_file_search_store.py - Philippine Agricultural Document Store Sync
CropLens V2 - Ticket 01 (ADR-0035)

Synchronizes verified Philippine institutional IPM publications (*.gov.ph / *.edu.ph)
and local drop-in files under data/ph_sources/ into a persistent Gemini File Search Store.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
import json
import os
from pathlib import Path
import re
import sys
import time
from typing import Any, Dict, FrozenSet, List, Literal, Optional, Sequence, Tuple
from urllib.parse import urlparse

from bs4 import BeautifulSoup
from google import genai
from google.genai import types
import httpx
import openpyxl

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

DEFAULT_ADVISORIES_PATH = REPO_ROOT / "advisories.json"
DEFAULT_LOCAL_DIR = REPO_ROOT / "data" / "ph_sources"
DEFAULT_CACHE_DIR = REPO_ROOT / ".cache" / "ph_sources"
DEFAULT_STORE_NAME = "croplens-ph-ipm-sources"

COMPENDIUM_REF_IDS: FrozenSet[str] = frozenset(
    {
        "da-bar-uplb-pests-diseases-2015",
        "philrice-tangonan-host-index-1999",
    }
)
FPA_LOCAL_REF_ID = "fpa-registered-pesticides-2026"
PH_ALLOWED_HOST_SUFFIXES: tuple[str, ...] = (".gov.ph", ".edu.ph")

SourceStrategy = Literal["compendium", "fpa_local", "direct_url"]


@dataclass(frozen=True)
class PhSourceRecord:
    """Canonical Philippine institutional document record aggregated from advisories.json."""

    ref_id: str
    title: str
    publisher: str
    year: int
    url: str
    kind: str
    crops: List[str] = field(default_factory=list)


def validate_ph_url(url: str) -> str:
    """
    Validates that a source URL uses HTTPS and belongs to a Philippine institutional
    domain (*.gov.ph or *.edu.ph). Raises ValueError otherwise.
    """
    if not url or not isinstance(url, str):
        raise ValueError("Source URL must be a non-empty string.")
    parsed = urlparse(url.strip())
    if parsed.scheme.lower() != "https":
        raise ValueError(f"Source URL must use https://, got '{url}'.")
    host = (parsed.hostname or "").strip().lower()
    if not host or not any(host.endswith(suffix) for suffix in PH_ALLOWED_HOST_SUFFIXES):
        raise ValueError(
            f"Source URL host '{host}' must end with .gov.ph or .edu.ph (got '{url}')."
        )
    return url.strip()


def classify_source(record: PhSourceRecord) -> SourceStrategy:
    """Classifies a Philippine source record deterministically into ingestion strategy."""
    if record.kind == "compendium" or record.ref_id in COMPENDIUM_REF_IDS:
        return "compendium"
    if record.ref_id == FPA_LOCAL_REF_ID:
        return "fpa_local"
    return "direct_url"


def extract_ph_sources(advisories_path: Path = DEFAULT_ADVISORIES_PATH) -> List[PhSourceRecord]:
    """
    Extracts all unique Advisory Reference entries from advisories.json["classes"],
    aggregating sorted unique crop names per ref_id.
    """
    payload = json.loads(Path(advisories_path).read_text(encoding="utf-8"))
    classes: Dict[str, Any] = payload.get("classes", {})

    aggregated: Dict[str, Dict[str, Any]] = {}
    for class_entry in classes.values():
        crop = str(class_entry.get("crop", "")).strip()
        for ref in class_entry.get("references", []):
            ref_id = str(ref.get("id", "")).strip()
            if not ref_id:
                continue
            bucket = aggregated.setdefault(
                ref_id,
                {
                    "ref_id": ref_id,
                    "title": str(ref.get("title", "")).strip(),
                    "publisher": str(ref.get("publisher", "")).strip(),
                    "year": int(ref.get("year", 0)),
                    "url": str(ref.get("url", "")).strip(),
                    "kind": str(ref.get("kind", "")).strip(),
                    "crops": set(),
                },
            )
            if crop:
                bucket["crops"].add(crop)

    records: List[PhSourceRecord] = []
    for ref_id in sorted(aggregated.keys()):
        item = aggregated[ref_id]
        records.append(
            PhSourceRecord(
                ref_id=item["ref_id"],
                title=item["title"],
                publisher=item["publisher"],
                year=item["year"],
                url=item["url"],
                kind=item["kind"],
                crops=sorted(item["crops"]),
            )
        )
    return records


LOCAL_SUPPORTED_EXTENSIONS: Tuple[str, ...] = (".pdf", ".xlsx", ".csv", ".txt", ".md", ".html", ".htm")
FPA_EXTENSIONS: FrozenSet[str] = frozenset({".pdf", ".csv", ".xlsx", ".txt", ".md"})
FPA_NAME_TOKENS: Tuple[str, ...] = ("fpa", "registered-products", "registered_products", "pesticide")
HTML_STRIP_TAGS: Tuple[str, ...] = ("script", "style", "nav", "footer", "header")


@dataclass(frozen=True)
class NormalizedDocument:
    """Normalized local artifact ready for upload to Gemini File Search Store."""

    path: Path
    mime_type: str


def format_metadata_header(record: PhSourceRecord) -> str:
    """Builds the canonical metadata header prepended to extracted text/markdown documents."""
    crops_str = ", ".join(record.crops)
    return (
        "---\n"
        f"ref_id: {record.ref_id}\n"
        f"title: {record.title}\n"
        f"publisher: {record.publisher}\n"
        f"year: {record.year}\n"
        f"url: {record.url}\n"
        f"kind: {record.kind}\n"
        f"crops: {crops_str}\n"
        "---\n\n"
    )


def _decode_text_bytes(raw: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def extract_clean_html_text(html_content: str) -> str:
    """Strips boilerplate layout tags and extracts clean UTF-8 readable text from HTML."""
    soup = BeautifulSoup(html_content, "html.parser")
    for tag_name in HTML_STRIP_TAGS:
        for el in soup.find_all(tag_name):
            el.decompose()
    raw_text = soup.get_text(separator="\n")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in raw_text.splitlines()]
    cleaned_lines: List[str] = []
    blank_run = 0
    for line in lines:
        if not line:
            blank_run += 1
            if blank_run <= 1 and cleaned_lines:
                cleaned_lines.append("")
        else:
            blank_run = 0
            cleaned_lines.append(line)
    return "\n".join(cleaned_lines).strip()


def convert_xlsx_to_text(xlsx_path: Path) -> str:
    """Converts all worksheets of an Excel workbook into clean pipe-delimited text rows."""
    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    sections: List[str] = []
    try:
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            rows_out: List[str] = []
            for row in ws.iter_rows(values_only=True):
                cells = [str(cell).strip() if cell is not None else "" for cell in row]
                if any(cells):
                    rows_out.append(" | ".join(cells))
            if rows_out:
                sections.append(f"## Sheet: {sheet_name}\n" + "\n".join(rows_out))
    finally:
        wb.close()
    return "\n\n".join(sections).strip()


def load_local_manifest(local_dir: Path) -> Tuple[Dict[str, Path], List[PhSourceRecord]]:
    """
    Loads optional data/ph_sources/manifest.json mapping filenames to ref_ids and
    optionally declaring additional official Philippine documents.
    """
    manifest_path = local_dir / "manifest.json"
    if not manifest_path.exists():
        return {}, []

    raw = json.loads(manifest_path.read_text(encoding="utf-8"))
    file_map: Dict[str, Path] = {}
    extra_records: List[PhSourceRecord] = []

    entries: List[Dict[str, Any]] = []
    if isinstance(raw, dict):
        if "documents" in raw and isinstance(raw["documents"], list):
            entries = [e for e in raw["documents"] if isinstance(e, dict)]
        elif "entries" in raw and isinstance(raw["entries"], list):
            entries = [e for e in raw["entries"] if isinstance(e, dict)]
        else:
            for ref_id, val in raw.items():
                if isinstance(val, str):
                    entries.append({"ref_id": ref_id, "file": val})
                elif isinstance(val, dict):
                    entries.append({"ref_id": ref_id, **val})
    elif isinstance(raw, list):
        entries = [e for e in raw if isinstance(e, dict)]

    resolved_local_dir = local_dir.resolve()
    for item in entries:
        ref_id = str(item.get("ref_id") or item.get("id") or "").strip()
        filename = str(item.get("file") or item.get("filename") or item.get("path") or "").strip()
        if not ref_id:
            continue
        if filename:
            candidate = (resolved_local_dir / filename).resolve()
            if candidate.is_relative_to(resolved_local_dir) and candidate.exists() and candidate.is_file():
                file_map[ref_id] = candidate
        if all(k in item for k in ("title", "publisher", "year", "url", "kind")):
            validated_url = validate_ph_url(str(item["url"]))
            crops_val = item.get("crops") or []
            if isinstance(crops_val, str):
                crops_list = [c.strip() for c in crops_val.split(",") if c.strip()]
            else:
                crops_list = sorted({str(c).strip() for c in crops_val if str(c).strip()})
            extra_records.append(
                PhSourceRecord(
                    ref_id=ref_id,
                    title=str(item["title"]).strip(),
                    publisher=str(item["publisher"]).strip(),
                    year=int(item["year"]),
                    url=validated_url,
                    kind=str(item["kind"]).strip(),
                    crops=crops_list,
                )
            )
    return file_map, extra_records


def find_local_source_file(
    ref_id: str,
    local_dir: Path,
    strategy: SourceStrategy,
    manifest_map: Optional[Dict[str, Path]] = None,
) -> Optional[Path]:
    """Resolves a drop-in local official file for ref_id under data/ph_sources/."""
    if manifest_map and ref_id in manifest_map and manifest_map[ref_id].exists():
        return manifest_map[ref_id]

    if not local_dir.exists() or not local_dir.is_dir():
        return None

    for ext in LOCAL_SUPPORTED_EXTENSIONS:
        candidate = local_dir / f"{ref_id}{ext}"
        if candidate.is_file():
            return candidate

    if strategy == "fpa_local":
        candidates = sorted(
            p
            for p in local_dir.iterdir()
            if p.is_file()
            and p.suffix.lower() in FPA_EXTENSIONS
            and any(token in p.name.lower() for token in FPA_NAME_TOKENS)
        )
        if candidates:
            return candidates[0]

    return None


def _verify_pdf_magic_bytes(raw_bytes: bytes, label: str) -> None:
    if not raw_bytes.lstrip().startswith(b"%PDF"):
        raise ValueError(f"Expected valid %PDF magic bytes for '{label}'.")


def normalize_local_file(
    source_path: Path,
    record: PhSourceRecord,
    cache_dir: Path,
) -> NormalizedDocument:
    """Normalizes a local drop-in file (.pdf, .xlsx, .csv, .txt, .md, .html) for upload."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    suffix = source_path.suffix.lower()

    if suffix == ".pdf":
        _verify_pdf_magic_bytes(source_path.read_bytes()[:64], str(source_path))
        return NormalizedDocument(path=source_path, mime_type="application/pdf")

    header = format_metadata_header(record)
    if suffix == ".xlsx":
        body = convert_xlsx_to_text(source_path)
        out_path = cache_dir / f"{record.ref_id}.txt"
        out_path.write_text(header + body + "\n", encoding="utf-8", newline="\n")
        return NormalizedDocument(path=out_path, mime_type="text/plain")

    raw_text = _decode_text_bytes(source_path.read_bytes())
    if suffix in (".html", ".htm"):
        body = extract_clean_html_text(raw_text)
        out_path = cache_dir / f"{record.ref_id}.txt"
        out_path.write_text(header + body + "\n", encoding="utf-8", newline="\n")
        return NormalizedDocument(path=out_path, mime_type="text/plain")

    if suffix == ".md":
        out_path = cache_dir / f"{record.ref_id}.md"
        content = raw_text if raw_text.startswith("---\nref_id:") else header + raw_text
        out_path.write_text(content, encoding="utf-8", newline="\n")
        return NormalizedDocument(path=out_path, mime_type="text/markdown")

    out_path = cache_dir / f"{record.ref_id}.txt"
    content = raw_text if raw_text.startswith("---\nref_id:") else header + raw_text
    out_path.write_text(content, encoding="utf-8", newline="\n")
    return NormalizedDocument(path=out_path, mime_type="text/plain")


def download_and_normalize_url(
    record: PhSourceRecord,
    cache_dir: Path,
    http_client: Optional[httpx.Client] = None,
) -> NormalizedDocument:
    """
    Validates a direct *.gov.ph / *.edu.ph URL, downloads the PDF or HTML article,
    verifies PDF magic bytes or strips HTML boilerplate, and writes a normalized file.
    """
    validated_url = validate_ph_url(record.url)
    cache_dir.mkdir(parents=True, exist_ok=True)

    owns_client = http_client is None
    client = http_client or httpx.Client(
        timeout=30.0,
        follow_redirects=True,
        headers={"User-Agent": "CropLensV2-PH-SourceSync/1.0 (+https://croplens.ph)"},
    )
    try:
        response = client.get(validated_url)
        response.raise_for_status()
        if response.url:
            validate_ph_url(str(response.url))
    finally:
        if owns_client:
            client.close()

    content_type = (response.headers.get("content-type") or "").split(";")[0].strip().lower()
    url_path = urlparse(validated_url).path.lower()
    raw_bytes = response.content

    is_pdf = (
        content_type == "application/pdf"
        or url_path.endswith(".pdf")
        or raw_bytes[:5] == b"%PDF-"
    )
    if is_pdf:
        _verify_pdf_magic_bytes(raw_bytes[:64], validated_url)
        pdf_path = cache_dir / f"{record.ref_id}.pdf"
        pdf_path.write_bytes(raw_bytes)
        return NormalizedDocument(path=pdf_path, mime_type="application/pdf")

    html_text = response.text or _decode_text_bytes(raw_bytes)
    clean_text = extract_clean_html_text(html_text)
    if not clean_text:
        raise ValueError(f"Extracted empty text from HTML response for '{record.ref_id}'.")

    txt_path = cache_dir / f"{record.ref_id}.txt"
    txt_path.write_text(
        format_metadata_header(record) + clean_text + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return NormalizedDocument(path=txt_path, mime_type="text/plain")


FPA_OPERATOR_INSTRUCTIONS = (
    "FPA Registered Pesticides local file not found in {local_dir}.\n"
    "To ingest the official FPA list:\n"
    "  1. Visit https://fpa.da.gov.ph/resources/reports/registered-products/\n"
    "  2. Download the latest Registered Agricultural Pesticides file (.xlsx, .csv, or .pdf).\n"
    "  3. Save it into {local_dir}/ (e.g., fpa-registered-pesticides-2026.xlsx or *fpa*.*).\n"
    "  4. Re-run: python scripts/sync_ph_file_search_store.py"
)


@dataclass
class SyncSummary:
    """Outcome counters and per-ref_id lists from a File Search Store sync run."""

    store_resource_name: str
    dry_run: bool = False
    uploaded: List[str] = field(default_factory=list)
    skipped_existing: List[str] = field(default_factory=list)
    skipped_compendium: List[str] = field(default_factory=list)
    missing_fpa_local: List[str] = field(default_factory=list)
    failed: List[str] = field(default_factory=list)
    planned: List[str] = field(default_factory=list)


def build_custom_metadata(record: PhSourceRecord) -> List[types.CustomMetadata]:
    """Builds Gemini File Search custom_metadata tags for a Philippine source record."""
    metadata: List[types.CustomMetadata] = [
        types.CustomMetadata(key="ref_id", string_value=record.ref_id),
        types.CustomMetadata(key="url", string_value=record.url),
        types.CustomMetadata(key="publisher", string_value=record.publisher),
        types.CustomMetadata(key="year", numeric_value=int(record.year)),
        types.CustomMetadata(key="kind", string_value=record.kind),
    ]
    if record.crops:
        metadata.append(
            types.CustomMetadata(
                key="crops",
                string_list_value=types.StringList(values=list(record.crops)),
            )
        )
    return metadata


def ensure_file_search_store(genai_client: Any, store_name: str) -> str:
    """Finds an existing File Search Store by resource name or display name, or creates one."""
    cleaned = store_name.strip()
    if cleaned.startswith("fileSearchStores/"):
        return cleaned

    for store in genai_client.file_search_stores.list():
        if getattr(store, "display_name", None) == cleaned and getattr(store, "name", None):
            return str(store.name)

    created = genai_client.file_search_stores.create(
        config=types.CreateFileSearchStoreConfig(display_name=cleaned)
    )
    return str(created.name)


def _extract_doc_ref_id(doc: Any) -> Optional[str]:
    for meta in getattr(doc, "custom_metadata", None) or []:
        if getattr(meta, "key", None) == "ref_id" and getattr(meta, "string_value", None):
            return str(meta.string_value)
    display_name = getattr(doc, "display_name", None)
    return str(display_name) if display_name else None


def list_indexed_documents_by_ref_id(
    genai_client: Any,
    store_resource_name: str,
) -> Dict[str, List[Any]]:
    """Lists existing documents in a File Search Store grouped by ref_id."""
    grouped: Dict[str, List[Any]] = {}
    for doc in genai_client.file_search_stores.documents.list(parent=store_resource_name):
        ref_id = _extract_doc_ref_id(doc)
        if ref_id:
            grouped.setdefault(ref_id, []).append(doc)
    return grouped


def upload_and_wait(
    genai_client: Any,
    store_resource_name: str,
    artifact: NormalizedDocument,
    record: PhSourceRecord,
    poll_interval: float = 2.0,
    timeout_seconds: float = 180.0,
) -> Any:
    """Uploads a normalized document to the File Search Store and polls until indexing completes."""
    config = types.UploadToFileSearchStoreConfig(
        display_name=record.ref_id,
        mime_type=artifact.mime_type,
        custom_metadata=build_custom_metadata(record),
    )
    op = genai_client.file_search_stores.upload_to_file_search_store(
        file_search_store_name=store_resource_name,
        file=str(artifact.path),
        config=config,
    )
    deadline = time.monotonic() + timeout_seconds
    while not getattr(op, "done", False):
        if time.monotonic() >= deadline:
            raise TimeoutError(
                f"Timed out waiting for File Search indexing of '{record.ref_id}'."
            )
        if poll_interval > 0:
            time.sleep(poll_interval)
        op = genai_client.operations.get(op)

    error = getattr(op, "error", None)
    if error:
        raise RuntimeError(f"Indexing failed for '{record.ref_id}': {error}")
    return op


def _merge_sources(
    advisories_path: Path,
    local_dir: Path,
) -> Tuple[List[PhSourceRecord], Dict[str, Path]]:
    base_records = extract_ph_sources(advisories_path)
    by_id: Dict[str, PhSourceRecord] = {r.ref_id: r for r in base_records}
    manifest_map, extra_records = load_local_manifest(local_dir)
    for extra in extra_records:
        by_id[extra.ref_id] = extra
    merged = [by_id[k] for k in sorted(by_id.keys())]
    return merged, manifest_map


def sync_store(
    advisories_path: Path = DEFAULT_ADVISORIES_PATH,
    local_dir: Path = DEFAULT_LOCAL_DIR,
    cache_dir: Path = DEFAULT_CACHE_DIR,
    store_name: str = DEFAULT_STORE_NAME,
    dry_run: bool = False,
    force_reupload: bool = False,
    genai_client: Optional[Any] = None,
    http_client: Optional[httpx.Client] = None,
    poll_interval: float = 2.0,
    timeout_seconds: float = 180.0,
) -> SyncSummary:
    """
    Synchronizes Philippine agricultural documents into the Gemini File Search Store.
    Returns a SyncSummary with per-source status lists.
    """
    sources, manifest_map = _merge_sources(advisories_path, local_dir)

    if dry_run:
        summary = SyncSummary(store_resource_name=store_name, dry_run=True)
        print(f"DRY RUN: Philippine File Search Store sync ({len(sources)} unique sources)")
        for record in sources:
            strategy = classify_source(record)
            local_file = find_local_source_file(
                record.ref_id,
                local_dir=local_dir,
                strategy=strategy,
                manifest_map=manifest_map,
            )
            if strategy == "compendium" and local_file is None:
                summary.skipped_compendium.append(record.ref_id)
                print(f"  [SKIP compendium] {record.ref_id} ({record.publisher}, {record.year})")
            elif strategy == "fpa_local" and local_file is None:
                summary.missing_fpa_local.append(record.ref_id)
                print(f"  [MISSING fpa_local] {record.ref_id}")
            elif local_file is not None:
                summary.planned.append(record.ref_id)
                print(f"  [PLAN local] {record.ref_id} <- {local_file.name} (crops={record.crops})")
            else:
                validate_ph_url(record.url)
                summary.planned.append(record.ref_id)
                print(f"  [PLAN download] {record.ref_id} <- {record.url} (crops={record.crops})")

        if summary.missing_fpa_local:
            print("\n" + FPA_OPERATOR_INSTRUCTIONS.format(local_dir=local_dir))

        print(
            f"\nDRY RUN summary: planned={len(summary.planned)}, "
            f"skipped_compendium={len(summary.skipped_compendium)}, "
            f"missing_fpa_local={len(summary.missing_fpa_local)}"
        )
        print(f"GEMINI_FILE_SEARCH_STORE_ID={store_name}")
        return summary

    if genai_client is None:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise ValueError("GEMINI_API_KEY is required when running without --dry-run.")
        genai_client = genai.Client(api_key=api_key)

    store_resource_name = ensure_file_search_store(genai_client, store_name)
    existing_docs = list_indexed_documents_by_ref_id(genai_client, store_resource_name)
    summary = SyncSummary(store_resource_name=store_resource_name, dry_run=False)

    owns_http_client = http_client is None
    active_http_client = http_client or httpx.Client(
        timeout=30.0,
        follow_redirects=True,
        headers={"User-Agent": "CropLensV2-PH-SourceSync/1.0 (+https://croplens.ph)"},
    )

    try:
        for record in sources:
            strategy = classify_source(record)
            local_file = find_local_source_file(
                record.ref_id,
                local_dir=local_dir,
                strategy=strategy,
                manifest_map=manifest_map,
            )

            if strategy == "compendium" and local_file is None:
                summary.skipped_compendium.append(record.ref_id)
                print(f"[SKIP compendium] {record.ref_id}")
                continue

            if strategy == "fpa_local" and local_file is None:
                summary.missing_fpa_local.append(record.ref_id)
                print(f"[MISSING fpa_local] {record.ref_id}")
                continue

            if record.ref_id in existing_docs and not force_reupload:
                summary.skipped_existing.append(record.ref_id)
                print(f"[SKIP existing] {record.ref_id}")
                continue

            try:
                if local_file is not None:
                    artifact = normalize_local_file(local_file, record, cache_dir=cache_dir)
                else:
                    artifact = download_and_normalize_url(
                        record,
                        cache_dir=cache_dir,
                        http_client=active_http_client,
                    )

                if force_reupload and record.ref_id in existing_docs:
                    for prior_doc in existing_docs[record.ref_id]:
                        genai_client.file_search_stores.documents.delete(
                            name=prior_doc.name,
                            config=types.DeleteDocumentConfig(force=True),
                        )

                upload_and_wait(
                    genai_client=genai_client,
                    store_resource_name=store_resource_name,
                    artifact=artifact,
                    record=record,
                    poll_interval=poll_interval,
                    timeout_seconds=timeout_seconds,
                )
                summary.uploaded.append(record.ref_id)
                print(f"[UPLOADED] {record.ref_id} ({artifact.mime_type})")
            except Exception as exc:
                summary.failed.append(record.ref_id)
                print(f"[FAILED] {record.ref_id}: {exc}", file=sys.stderr)
    finally:
        if owns_http_client:
            active_http_client.close()

    if summary.missing_fpa_local:
        print("\n" + FPA_OPERATOR_INSTRUCTIONS.format(local_dir=local_dir))

    print(
        f"\nSync summary: uploaded={len(summary.uploaded)}, "
        f"skipped_existing={len(summary.skipped_existing)}, "
        f"skipped_compendium={len(summary.skipped_compendium)}, "
        f"missing_fpa_local={len(summary.missing_fpa_local)}, "
        f"failed={len(summary.failed)}"
    )
    print(f"GEMINI_FILE_SEARCH_STORE_ID={store_resource_name}")
    return summary


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Sync official Philippine agricultural sources into a Gemini File Search Store."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Inspect source classification and planned uploads without downloading or calling Gemini.",
    )
    parser.add_argument(
        "--store-name",
        default=None,
        help="File Search Store display name or full resource name (fileSearchStores/...).",
    )
    parser.add_argument(
        "--force-reupload",
        action="store_true",
        help="Delete and re-upload documents whose ref_id already exists in the store.",
    )
    parser.add_argument(
        "--advisories-path",
        type=Path,
        default=DEFAULT_ADVISORIES_PATH,
        help="Path to advisories.json",
    )
    parser.add_argument(
        "--local-dir",
        type=Path,
        default=DEFAULT_LOCAL_DIR,
        help="Directory for drop-in local Philippine official documents (default: data/ph_sources).",
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=DEFAULT_CACHE_DIR,
        help="Cache directory for downloaded/normalized artifacts (default: .cache/ph_sources).",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)

    if not args.dry_run:
        try:
            from dotenv import load_dotenv

            load_dotenv()
        except ImportError:
            pass

    resolved_store_name = (
        args.store_name
        or os.environ.get("GEMINI_FILE_SEARCH_STORE_ID")
        or DEFAULT_STORE_NAME
    )

    sync_store(
        advisories_path=args.advisories_path,
        local_dir=args.local_dir,
        cache_dir=args.cache_dir,
        store_name=resolved_store_name,
        dry_run=args.dry_run,
        force_reupload=args.force_reupload,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
