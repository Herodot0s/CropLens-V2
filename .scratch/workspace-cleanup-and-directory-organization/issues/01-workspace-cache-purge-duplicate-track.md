<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-cache-purge-tracker-dedup-gitignore -->
<!-- DSH-CREATED: 2026-11-08T07:42:40.000Z -->
# 01: Workspace Cache Purge, Duplicate Tracker Removal, and Gitignore Hardening

**What to build:** Purge all ephemeral test caches, Python bytecode directories, root package-manager stores, partial binary downloads inside the scratch workspace, and DrawIO temporary backup files; delete the stale duplicate root issue tracker and root exploration map so `.scratch/` is the single canonical issue tracker; and harden version-control ignore rules so transient caches and backup files never pollute the working tree again.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] All `pytest-cache-files-*`, `.pytest_cache/`, `__pycache__/`, `.impeccable-cache/`, root `.pnpm-store/`, `.scratch/impeccable/`, `.scratch/.dsh-write-probe`, and `.drawio.bkp` files/directories are removed from the workspace.
- [x] Duplicate root `issues/` directory and root `map.md` are deleted while preserving `.scratch/` as the canonical tracker.
- [x] Version-control ignore rules are updated to exclude `.pnpm-store/`, `.impeccable-cache/`, `.scratch/impeccable/`, `*.bkp`, and relocated test fixture paths.
- [x] The full test suite passes cleanly without creating stray cache directories at the root.
