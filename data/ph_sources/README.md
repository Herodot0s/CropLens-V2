# Philippine Agricultural Sources Staging (`data/ph_sources/`)

This directory stages official Philippine agricultural documents for ingestion into the persistent Gemini **Philippine Agricultural Document Store** (`GEMINI_FILE_SEARCH_STORE_ID`) via `scripts/sync_ph_file_search_store.py` (see [ADR-0035](../../docs/adr/0035-live-file-search-rag-ipm-citations.md)).

All downloaded or dropped-in binary/tabular files inside `data/ph_sources/` (and `.cache/`) are gitignored so large `.pdf` and `.xlsx` artifacts are never committed. Only this `README.md` is tracked.

## 1. FPA Registered Agricultural Pesticides (`fpa-registered-pesticides-2026`)

The FPA reports page (`https://fpa.da.gov.ph/resources/reports/registered-products/`) is an index page rather than a direct static file URL. Download the official list manually before syncing:

1. Open `https://fpa.da.gov.ph/resources/reports/registered-products/` in your browser.
2. Download the latest **List of Registered Agricultural Pesticides** (`.xlsx`, `.csv`, or `.pdf`).
3. Place the file in `data/ph_sources/` named either:
   - `fpa-registered-pesticides-2026.xlsx` (or `.csv`, `.pdf`, `.txt`, `.md`), **or**
   - Any filename containing `fpa`, `registered-products`, or `pesticide` with one of `.xlsx`, `.csv`, `.pdf`, `.txt`, `.md`.

When `.xlsx` files are supplied, `sync_ph_file_search_store.py` converts every worksheet via `openpyxl` into a clean UTF-8 `.txt` document with the canonical metadata header before uploading.

## 2. Optional Local Official PDFs & Print Compendia

To supply a local official Philippine publication (including digitized copies of `da-bar-uplb-pests-diseases-2015` or `philrice-tangonan-host-index-1999`, which are otherwise skipped without scraping generic homepages):

- **By `ref_id` filename**: save `<ref_id>.pdf` (or `.txt`, `.md`, `.csv`, `.xlsx`, `.html`) directly in `data/ph_sources/`.
- **Or via `data/ph_sources/manifest.json`**: map filenames to `ref_id`s or register additional official `*.gov.ph` / `*.edu.ph` documents:

```json
{
  "documents": [
    {
      "ref_id": "da-ati-custom-guide-2025",
      "file": "custom-guide.pdf",
      "title": "Custom DA-ATI Pest Management Guide",
      "publisher": "Department of Agriculture - Agricultural Training Institute (DA-ATI)",
      "year": 2025,
      "url": "https://ati2.da.gov.ph/example/custom-guide.pdf",
      "kind": "government",
      "crops": ["Eggplant", "Tomato"]
    }
  ]
}
```

## 3. Running the Sync

Preview classification and planned uploads offline (no API key or downloads):

```bash
python scripts/sync_ph_file_search_store.py --dry-run
```

Populate or incrementally update the Gemini File Search Store (`GEMINI_API_KEY` required in `.env`):

```bash
python scripts/sync_ph_file_search_store.py
```

Copy the printed `GEMINI_FILE_SEARCH_STORE_ID=fileSearchStores/...` line into `.env`. Use `--force-reupload` to delete and re-index already-uploaded `ref_id` documents.
