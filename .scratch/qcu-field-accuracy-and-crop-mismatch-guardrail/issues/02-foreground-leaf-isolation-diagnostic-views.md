<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-foreground-leaf-isolation-diagnostic-views -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 02: Foreground Leaf Isolation Diagnostic Views

**What to build:** When an Urban Farmer photographs a real QCU leaf with soil, pots, hydroponic pipes, or a hand in the background, the diagnostic engine's 3 test-time Diagnostic Views isolate the central leaf blade framed inside the Foliar Alignment Reticle instead of feeding peripheral clutter to the backbone. The views change from `(100% resize, 100% horizontal flip, 90% central crop)` to **Foreground Leaf Isolation** perspectives:

- **View 1**: `100%` canonical frame resized to 512×512.
- **View 2**: `85%` central crop resized to 512×512 with horizontal reflection.
- **View 3**: `70%` tight central crop resized to 512×512 (strips ~51% of the outer frame area).

Embeddings are still averaged across the 3 views as before (Diagnostic View, Foreground Leaf Isolation in `GLOSSARY.md`; ADR-0027).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] View preparation returns exactly 3 tensors of shape `(3, 512, 512)`.
- [x] A pytest verifies View 2 equals the horizontally flipped 85% central crop and View 3 equals the 70% central crop of a deterministic synthetic image (e.g., a patterned image where the expected crop contents are known).
- [x] Existing diagnostic engine and server contract tests remain green.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 525edfcff9c3f1619671774ca808fa3ebc0f583f
- **Verification:** Verified pytest `tests/test_server.py`, `tests/test_foreground_leaf_isolation_views.py`, and `tests/test_diagnostic_engine.py` (60 passed).

