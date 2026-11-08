<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-fixtures-relocation-static-pwa-retirement -->
<!-- DSH-CREATED: 2026-11-08T07:42:41.000Z -->
# 02: Test Fixtures Relocation, Legacy Static PWA Retirement, and FastAPI Server Cleanup

**What to build:** Relocate the field validation leaf specimens from the root space-delimited folder into a structured test fixtures directory, update all test suites and reproduction scripts to resolve fixtures from the new path, retire the superseded vanilla JavaScript static PWA directory and its legacy test module, and remove the obsolete static file mount from the FastAPI diagnostic service while keeping all FastAPI and Next.js PWA contract tests passing.

**Blocked by:** 01: Workspace Cache Purge, Duplicate Tracker Removal, and Gitignore Hardening

**Status:** ready-for-agent

- [ ] Field validation leaf images are relocated into the dedicated test fixtures directory (`tests/fixtures/internet_images/`) and the legacy root folder is removed.
- [ ] Diagnostic engine tests, field leaf diagnosis tests, FastAPI server tests, and the reproduction utility script resolve field test images from the new fixtures directory.
- [ ] The superseded root `static/` directory and its legacy test module (`tests/test_pwa.py`) are removed, and the obsolete static asset mount is removed from the FastAPI app factory.
- [ ] All FastAPI server, diagnostic engine, field leaf diagnosis, and Next.js PWA contract tests pass with zero regressions.
