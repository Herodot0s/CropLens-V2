<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: BFF per-scan advisory route with immutable once-only persistence -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 07: BFF per-scan advisory route with immutable once-only persistence

**Parent:** [spec.md](../spec.md)

**What to build:** Signed-in farmers' pending scans get their Specimen Advisory through a per-scan BFF route. It enforces auth and ownership, refuses already-resolved scans, fetches the stored image, calls the FastAPI advisory endpoint, and persists exactly once via a conditional update (only while source is pending). Any failure persists the Standard Advisory permanently with no retry.

**Blocked by:** 05, 06

**Status:** ready-for-agent

- [ ] Unauthenticated -> 401; another user's scan -> 404
- [ ] Scan with Specimen Advisory or non-pending source -> 409
- [ ] Happy path persists Specimen Advisory once
- [ ] Two concurrent requests -> exactly one persisted advisory; other gets 409
- [ ] Missing stored image -> persisted Standard Advisory
- [ ] Backend failure/timeout -> persisted Standard Advisory, no retry
- [ ] Vitest coverage for all cases

